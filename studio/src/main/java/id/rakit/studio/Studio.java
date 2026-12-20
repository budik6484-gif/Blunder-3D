package id.rakit.studio;

import android.app.*;
import android.content.*;
import android.graphics.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.security.keystore.*;
import android.text.InputType;
import android.view.*;
import android.webkit.*;
import android.widget.EditText;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.cert.X509Certificate;
import java.util.*;
import java.util.concurrent.*;
import java.util.zip.*;
import javax.net.ssl.HttpsURLConnection;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import org.json.*;

public class Studio extends Activity {
    static final String ORIGIN="https://studio.rakit.invalid";
    static final String STORE="https://rakit-market.vercel.app";
    final ExecutorService jobs=Executors.newSingleThreadExecutor();
    WebView web;
    WebMessagePort channel;
    File pending;
    SharedPreferences prefs;
    boolean waiting;
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        prefs=getSharedPreferences("studio",MODE_PRIVATE);
        web=new WebView(this);
        getWindow().setDecorFitsSystemWindows(false);
        web.setBackgroundColor(0xff101219);
        android.widget.FrameLayout container=new android.widget.FrameLayout(this);
        container.addView(web);
        container.setOnApplyWindowInsetsListener((v,i)->{
            Insets b=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
            v.setPadding(b.left,b.top,b.right,b.bottom);
            return WindowInsets.CONSUMED;
        });
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
        s.setDomStorageEnabled(true);s.setBlockNetworkLoads(true);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                Uri u=r.getUrl();
                String path=u.getLastPathSegment();
                if(u.toString().startsWith(ORIGIN+"/") && path!=null && path.matches("index.html|ui.css|studio.js|manrope.ttf")){
                    String type=path.endsWith("js")?"text/javascript":path.endsWith("css")?"text/css":
                            path.endsWith("ttf")?"font/ttf":"text/html";
                    try{return new WebResourceResponse(type,null,getAssets().open(path));}catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Missing",null,null);
            }
            @Override public void onPageFinished(WebView v,String url){
                if(!url.equals(ORIGIN+"/index.html")) return;
                // Only the trusted top-level editor receives the native port, never the preview iframe.
                WebMessagePort[] pair=web.createWebMessageChannel();
                channel=pair[0];
                channel.setWebMessageCallback(new WebMessagePort.WebMessageCallback(){
                    @Override public void onMessage(WebMessagePort port,WebMessage message){
                        try{handle(new JSONObject(message.getData()));}catch(Exception e){failure(e);}
                    }
                });
                web.postWebMessage(new WebMessage("studio",new WebMessagePort[]{pair[1]}),Uri.parse(ORIGIN));
                send("ready",prefs.contains("key")?"yes":"no");
            }
        });
        setContentView(container);
        web.loadUrl(ORIGIN+"/index.html");
        for(File f:getCacheDir().listFiles()) if(f.getName().matches("[0-9a-f-]{36}[.](apk|zip|aab)") && f.lastModified()<System.currentTimeMillis()-86400000L) f.delete();
    }
    void send(String event,String data){
        runOnUiThread(()->{
            if(channel!=null&&!isDestroyed()) channel.postMessage(new WebMessage(new JSONArray().put(event).put(data).toString()));
        });
    }
    void failure(Exception e){
        if ((getApplicationInfo().flags & 2)!=0) android.util.Log.e("RakitError",e.getClass().getName(),e);
        String message=e.getMessage();
        send("error",message==null?e.getClass().getSimpleName():message);
    }
    void handle(JSONObject cmd) throws Exception {
        String type=cmd.getString("type");
        if((getApplicationInfo().flags & 2)!=0)android.util.Log.d("RakitEvent",type);
        switch(type){
            case "icon": startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE),2); break;
            case "store": case "publish":
                startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(STORE+("publish".equals(type)?"/developer":"/")))); break;
            case "key": editKey(); break;
            case "ai": case "export":
                jobs.execute(()->{
                    try{ if(type.equals("ai")) assistant(cmd); else build(cmd); }
                    catch(Exception e){failure(e);}
                }); break;
        }
    }
    KeyStore keys() throws Exception {
        KeyStore store=KeyStore.getInstance("AndroidKeyStore");store.load(null);return store;
    }
    synchronized void sign(Builder builder,File dest,boolean bundle,byte[] html,byte[] icon) throws Exception {
        String alias="RakitProjects";
        KeyStore store=keys();
        if(!store.containsAlias(alias)){
            KeyPairGenerator gen=KeyPairGenerator.getInstance("RSA","AndroidKeyStore");
            gen.initialize(new KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_SIGN|KeyProperties.PURPOSE_VERIFY)
                .setDigests(KeyProperties.DIGEST_SHA256,KeyProperties.DIGEST_SHA512)
                .setSignaturePaddings(KeyProperties.SIGNATURE_PADDING_RSA_PKCS1)
                .setCertificateNotAfter(new Date(System.currentTimeMillis()+1262304000000L)).setKeySize(2048).build());
            gen.generateKeyPair();
        }
        builder.build(getAssets().open(bundle?"aab.bin":"apk.bin"),dest,bundle,html,icon,
            (PrivateKey)store.getKey(alias,null),(X509Certificate)store.getCertificate(alias));
    }
    void build(JSONObject cmd) throws Exception {
        JSONObject p=cmd.getJSONObject("project");
        String mode=cmd.getString("mode");
        String ext=mode.equals("run")?"apk":mode;
        if(!ext.matches("apk|aab|zip")) throw new IOException("Format ekspor salah");
        String id=p.getString("id");
        Builder builder=new Builder(id,p.getString("name"),p.getString("version"),p.getInt("code"));
        byte[] html=cmd.getString("html").getBytes(StandardCharsets.UTF_8);
        byte[] icon=Base64.getDecoder().decode(p.getString("icon").split(",")[1]);
        File file=new File(getCacheDir(),UUID.randomUUID()+"."+ext);
        if(ext.equals("zip")){
            try(ZipOutputStream zip=new ZipOutputStream(new FileOutputStream(file))){
                Builder.add(zip,"index.html",html);Builder.add(zip,"icon.png",icon);
                Builder.add(zip,"project.json",p.toString(2).getBytes(StandardCharsets.UTF_8));
                for(String name:new String[]{"html","css","js"}) Builder.add(zip,"src/index."+name,p.getString(name).getBytes(StandardCharsets.UTF_8));
            }
        }else sign(builder,file,ext.equals("aab"),html,icon);
        runOnUiThread(()->{
            pending=file;
            try{
                if(mode.equals("run")) install();
                else startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType(ext.equals("apk")?"application/vnd.android.package-archive":"application/octet-stream")
                        .putExtra(Intent.EXTRA_TITLE,id+"-"+p.optInt("code")+"."+ext),3);
            }catch(Exception e){failure(e);}
        });
    }
    void install(){
        if(!getPackageManager().canRequestPackageInstalls()){
            waiting=true;
            startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+getPackageName())));
            return;
        }
        Uri url=Uri.parse("content://id.rakit.studio.output/"+pending.getName());
        startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(url,"application/vnd.android.package-archive")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
        send("done","APK siap. Konfirmasi di Android.");
    }
    @Override public void onResume(){
        super.onResume();
        if(waiting){
            waiting=false;
            if(getPackageManager().canRequestPackageInstalls()) install();
            else send("error","Izin pemasangan belum diberikan.");
        }
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(result!=RESULT_OK||data==null||data.getData()==null){send("done","Dibatalkan");return;}
        Uri uri=data.getData();
        jobs.execute(()->{
            try{
                if(request==2){
                    {
                        ImageDecoder.Source source=ImageDecoder.createSource(getContentResolver(),uri);
                        Bitmap image=ImageDecoder.decodeBitmap(source,(decoder,info,s)->decoder.setTargetSize(192,192));
                        ByteArrayOutputStream out=new ByteArrayOutputStream();
                        image.compress(Bitmap.CompressFormat.PNG,100,out);
                        send("icon","data:image/png;base64,"+Base64.getEncoder().encodeToString(out.toByteArray()));
                    }
                }else if(request==3&&pending!=null){
                    try(OutputStream out=getContentResolver().openOutputStream(uri,"wt");InputStream in=new FileInputStream(pending)){
                        byte[] buf=new byte[65536];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);
                    }
                    send("done","Berkas berhasil disimpan.");
                }
            }catch(Exception e){failure(e);}
        });
    }
    void editKey(){
        EditText field=new EditText(this);field.setHint("sk-or-…");
        field.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);
        new AlertDialog.Builder(this).setTitle("API key OpenRouter")
            .setMessage("Disimpan terenkripsi di perangkat. Saat Anda mengirim perintah, kode proyek ikut dikirim ke Meta Muse Ember melalui OpenRouter. Biaya mengikuti akun Anda.")
            .setView(field).setNegativeButton("Batal",null).setNeutralButton("Hapus",(d,w)->{
                prefs.edit().remove("key").remove("iv").apply();send("key","no");
            }).setPositiveButton("Simpan",(d,w)->{
                try{
                    String value=field.getText().toString().trim();
                    if(!value.startsWith("sk-or-"))throw new IOException("Format API key tidak valid.");
                    KeyStore store=keys();
                    if(!store.containsAlias("Muse")){
                        KeyGenerator gen=KeyGenerator.getInstance("AES","AndroidKeyStore");
                        gen.init(new KeyGenParameterSpec.Builder("Muse",KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
                            .setBlockModes("GCM").setEncryptionPaddings("NoPadding").build());gen.generateKey();
                    }
                    Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
                    c.init(Cipher.ENCRYPT_MODE,store.getKey("Muse",null));
                    prefs.edit().putString("key",Base64.getEncoder().encodeToString(c.doFinal(value.getBytes(StandardCharsets.UTF_8))))
                        .putString("iv",Base64.getEncoder().encodeToString(c.getIV())).apply();send("key","yes");
                }catch(Exception e){failure(e);}
            }).show();
    }
    void assistant(JSONObject cmd)throws Exception {
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE,keys().getKey("Muse",null),new GCMParameterSpec(128,Base64.getDecoder().decode(prefs.getString("iv",""))));
        String token=new String(c.doFinal(Base64.getDecoder().decode(prefs.getString("key",""))),StandardCharsets.UTF_8);
        String system="You edit a mobile HTML app. Return ONLY JSON with keys html (body fragment), css, js and summary (Indonesian). Supply the full new contents. Existing visual blocks appear before html. Use no external dependencies.";
        JSONArray messages=new JSONArray().put(new JSONObject().put("role","system").put("content",system))
            .put(new JSONObject().put("role","user").put("content",cmd.toString()));
        JSONObject body=new JSONObject().put("model","meta/muse-ember").put("messages",messages).put("max_tokens",6000);
        HttpsURLConnection conn=(HttpsURLConnection)new java.net.URL("https://openrouter.ai/api/v1/chat/completions").openConnection();
        conn.setConnectTimeout(15000);conn.setReadTimeout(90000);conn.setDoOutput(true);conn.setInstanceFollowRedirects(false);
        conn.setRequestProperty("Content-Type","application/json");conn.setRequestProperty("Authorization","Bearer "+token);
        try{
            try(OutputStream out=conn.getOutputStream()){out.write(body.toString().getBytes(StandardCharsets.UTF_8));}
            int status=conn.getResponseCode();
            if(status!=200)throw new IOException("OpenRouter HTTP "+status+". Periksa kunci, saldo, dan akses model.");
            try(InputStream in=conn.getInputStream()){
                String reply=new JSONObject(new String(Builder.bytes(in),StandardCharsets.UTF_8)).getJSONArray("choices")
                    .getJSONObject(0).getJSONObject("message").getString("content");
                send("ai",reply);
            }
        }finally{conn.disconnect();}
    }
    @Override public void onBackPressed(){
        web.evaluateJavascript("window.back && back()",r->{if(!"true".equals(r))finish();});
    }
    @Override protected void onDestroy(){if(channel!=null)channel.close();jobs.shutdownNow();web.destroy();super.onDestroy();}
}
