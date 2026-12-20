package id.rakit;
import android.app.*;
import android.os.*;
import android.net.Uri;
import android.content.*;
import android.webkit.*;
import android.security.keystore.*;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import androidx.core.content.FileProvider;
import java.util.*;
import java.io.*;
import java.security.*;
import java.security.cert.X509Certificate;
import java.util.zip.*;
import org.json.JSONObject;
public class Main extends Activity {
 WebView w;File pending;ValueCallback<Uri[]> image;
 static final String ORIGIN="https://appassets.androidplatform.net";
 public void onCreate(Bundle b){
 if((getApplicationInfo().flags&android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE)!=0)WebView.setWebContentsDebuggingEnabled(true);
 super.onCreate(b);w=new WebView(this);w.setBackgroundColor(0xff101120);setContentView(w);
 w.setOnApplyWindowInsetsListener((v,i)->{v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;});
 WebSettings s=w.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
 WebViewAssetLoader loader=new WebViewAssetLoader.Builder().addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
 w.setWebViewClient(new WebViewClient(){
 public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){return loader.shouldInterceptRequest(r.getUrl());}
 public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
 if(r.isForMainFrame()&&r.getUrl().toString().startsWith("https://rakit-market.vercel.app/"))startActivity(new Intent(Intent.ACTION_VIEW,r.getUrl()));return true;}
 });
 w.setWebChromeClient(new WebChromeClient(){
 public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){
 image=cb;startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE),2);return true;}
 });
 if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))
 WebViewCompat.addWebMessageListener(w,"Rakit",Collections.singleton(ORIGIN),(view,msg,origin,top,reply)->{
 if(top)new Thread(()->{try{export(new JSONObject(msg.getData()));}catch(Exception e){note("Gagal • "+e.getMessage());}}).start();});
 w.loadUrl(ORIGIN+"/assets/index.html");
 }
 void note(String t){runOnUiThread(()->w.evaluateJavascript("info("+JSONObject.quote(t)+")",null));}
 synchronized void export(JSONObject p)throws Exception{
 String fmt=p.getString("fmt"),id=p.getString("id");boolean install=fmt.equals("install");
 boolean publish=fmt.equals("publish");if(install||publish)fmt="apk";if(!fmt.matches("apk|zip|aab")||!id.matches("[a-f0-9]{24}"))throw new IOException("Format salah");
 File dir=new File(getCacheDir(),"out");dir.mkdirs();
 File f=new File(dir,p.getString("name").replaceAll("[^a-zA-Z0-9_-]","_")+"-"+id.substring(0,6)+"."+fmt);
 byte[] html=p.getString("code").getBytes("UTF-8"),png=android.util.Base64.decode(p.getString("icon").split(",")[1],0);
 if(fmt.equals("zip")){
 try(ZipOutputStream z=new ZipOutputStream(new FileOutputStream(f))){Pack.entry(z,"index.html",html);Pack.entry(z,"icon.png",png);Pack.entry(z,"project.json",p.toString().getBytes("UTF-8"));}
 }else{
 KeyStore k=KeyStore.getInstance("AndroidKeyStore");k.load(null);
 if(!k.containsAlias(id)){
 KeyPairGenerator g=KeyPairGenerator.getInstance("RSA","AndroidKeyStore");
 g.initialize(new KeyGenParameterSpec.Builder(id,KeyProperties.PURPOSE_SIGN|KeyProperties.PURPOSE_VERIFY).setKeySize(2048).setDigests("SHA-256","SHA-512").setSignaturePaddings("PKCS1").setCertificateNotAfter(new Date(System.currentTimeMillis()+1576800000000L)).build());g.generateKeyPair();}
 Pack.build(getAssets().open("base."+fmt),new File(dir,"work.tmp"),f,fmt.equals("aab"),id,p.getString("name"),p.getString("version"),p.getInt("number"),html,png,(PrivateKey)k.getKey(id,null),(X509Certificate)k.getCertificate(id));
 }
 runOnUiThread(()->{try{
 if(publish){startActivity(new Intent(this,Portal.class).putExtra("apk",f.getName()).putExtra("url",p.optString("url")).putExtra("icon",p.optString("icon")));}
 else if(install){startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(FileProvider.getUriForFile(this,"id.rakit.studio.files",f),"application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));}
 else {pending=f;startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE,f.getName()),1);}
 note("Build berhasil • "+f.getName());}catch(Exception e){note(e.toString());}});
 }
 protected void onActivityResult(int req,int res,Intent data){
 super.onActivityResult(req,res,data);
 if(req==2&&image!=null){image.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res,data));image=null;}
 if(req==1&&res==RESULT_OK&&pending!=null){
 try(InputStream in=new FileInputStream(pending);OutputStream out=getContentResolver().openOutputStream(data.getData())){
 byte[] b=new byte[32768];int n;while((n=in.read(b))!=-1)out.write(b,0,n);note("Tersimpan • "+pending.getName());}catch(Exception e){note(e.toString());}}
 }
 public void onBackPressed(){w.evaluateJavascript("back()",v->{if(!"true".equals(v))finish();});}
}
