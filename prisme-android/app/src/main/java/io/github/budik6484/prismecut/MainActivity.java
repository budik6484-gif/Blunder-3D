package io.github.budik6484.prismecut;
import android.app.Activity;
import android.content.*;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.*;
import android.widget.*;
import android.graphics.Color;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.io.OutputStream;
import java.util.Collections;
import java.util.Locale;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import org.json.JSONObject;

public final class MainActivity extends Activity {
 private static final String SITE="https://prisme-cut-studio.vercel.app";
 private static final long MAX=160L*1024*1024;
 private static final int PICK=8;
 private final ExecutorService io=Executors.newSingleThreadExecutor();
 private WebView web;
 private ValueCallback<Uri[]> picker;
 private Save save;
 private boolean destroyed;
 private static final class Save {
  Uri uri; OutputStream stream; String id; long expected,written;
 }
 static boolean trusted(Uri u){
  return "https".equals(u.getScheme())&&"prisme-cut-studio.vercel.app".equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443)&&u.getUserInfo()==null;
 }
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  getWindow().setStatusBarColor(Color.rgb(19,19,27));
  getWindow().setNavigationBarColor(Color.rgb(19,19,27));
  web=new WebView(this);setContentView(web);web.setBackgroundColor(Color.rgb(19,19,27));
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(true);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setMediaPlaybackRequiresUserGesture(false);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest request){
    return !trusted(request.getUrl());
   }
   @Override public void onReceivedError(WebView v,WebResourceRequest req,WebResourceError error){
    if(req.isForMainFrame())Toast.makeText(MainActivity.this,"Tidak dapat membuka studio. Periksa internet, lalu buka kembali.",Toast.LENGTH_LONG).show();
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
    @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> reply,FileChooserParams params){
      if(picker!=null)picker.onReceiveValue(null);
      picker=reply;
      Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);
      String[] allowed=params.getAcceptTypes();
      boolean singleVideo=allowed!=null&&allowed.length==1&&"video/*".equals(allowed[0]);
      i.setType(singleVideo?"video/*":"*/*");i.addCategory(Intent.CATEGORY_OPENABLE);
      if(!singleVideo)i.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"video/*","image/png","image/jpeg","image/webp","image/gif","audio/*","application/pdf","application/json","text/plain","text/vtt"});
      i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
      try{startActivityForResult(i,PICK);}catch(ActivityNotFoundException e){picker.onReceiveValue(null);picker=null;}
      return true;
    }
  });
  if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))
   WebViewCompat.addWebMessageListener(web,"Prismesave",Collections.singleton(SITE),(v,message,origin,main,reply)->{
    if(!main||!trusted(origin)||destroyed)return;
    String data=message.getData();
    if(data==null||data.length()>145000)return;
    io.execute(()->handle(data,(result)->runOnUiThread(()->{if(!destroyed)reply.postMessage(result);})));
   });
  else Toast.makeText(this,"Perbarui Android System WebView untuk menyimpan hasil render.",Toast.LENGTH_LONG).show();
  if(state==null||web.restoreState(state)==null)web.loadUrl(SITE);
 }
 @Override protected void onActivityResult(int code,int result,Intent intent){
  super.onActivityResult(code,result,intent);
  if(code!=PICK||picker==null)return;
  java.util.ArrayList<Uri> items=new java.util.ArrayList<>();
  if(result==RESULT_OK&&intent!=null){
   if(intent.getClipData()!=null){for(int i=0;i<Math.min(8,intent.getClipData().getItemCount());i++){
     Uri u=intent.getClipData().getItemAt(i).getUri();if(u!=null&&"content".equals(u.getScheme()))items.add(u);
   }}else{Uri u=intent.getData();if(u!=null&&"content".equals(u.getScheme()))items.add(u);}
  }
  picker.onReceiveValue(items.isEmpty()?null:items.toArray(new Uri[0]));picker=null;
 }
 @Override protected void onSaveInstanceState(Bundle state){super.onSaveInstanceState(state);web.saveState(state);}
 @Override public void onBackPressed(){
  web.evaluateJavascript("(function(){const e=document.getElementById('editor'),b=document.getElementById('back');if(!e||!b||e.hidden)return false;if(!b.disabled)b.click();return true})()",r->{if(!"true".equals(r))super.onBackPressed();});
 }
 @Override protected void onDestroy(){
  destroyed=true;
  if(picker!=null){picker.onReceiveValue(null);picker=null;}
  io.execute(()->discard());io.shutdown();
  if(web!=null)web.destroy();
  super.onDestroy();
 }
 private void discard(){
  if(save==null)return;Save old=save;save=null;
  try{if(old.stream!=null)old.stream.close();}catch(Exception ignored){}
  try{if(old.uri!=null)getContentResolver().delete(old.uri,null,null);}catch(Exception ignored){}
 }
 interface Reply{void send(String payload);}
 private void handle(String raw,Reply reply){
  JSONObject result=new JSONObject();
  try{
   JSONObject x=new JSONObject(raw);String id=x.getString("id"),op=x.getString("op");
   if(!id.matches("[0-9a-f-]{36}"))return;
   result.put("id",id);
   if("start".equals(op)){
    if(save!=null)throw new IllegalStateException();
    String name=x.getString("name").replaceAll("[\\p{Cntrl}/\\\\]","_");long size=x.getLong("size");
    String kind=name.toLowerCase(Locale.ROOT),mime=kind.endsWith(".mp3")?"audio/mpeg":kind.endsWith(".webm")?"video/webm":kind.endsWith(".mp4")?"video/mp4":null;
    if(name.length()>100||name.startsWith(".")||size<1||size>MAX||mime==null)throw new IllegalArgumentException();
    save=new Save();save.id=id;save.expected=size;
    ContentValues cv=new ContentValues();cv.put(MediaStore.Downloads.DISPLAY_NAME,name);cv.put(MediaStore.Downloads.MIME_TYPE,mime);
    cv.put(MediaStore.Downloads.RELATIVE_PATH,Environment.DIRECTORY_DOWNLOADS+"/Prisme Cut");cv.put(MediaStore.Downloads.IS_PENDING,1);
    save.uri=getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,cv);
    if(save.uri==null)throw new IllegalStateException();
    save.stream=getContentResolver().openOutputStream(save.uri,"w");
    if(save.stream==null)throw new IllegalStateException();
   }else{
    if(save==null||!id.equals(save.id))throw new IllegalArgumentException();
    if("chunk".equals(op)){
     byte[] bytes=Base64.decode(x.getString("data"),Base64.DEFAULT);
     if(bytes.length==0||bytes.length>96*1024||save.written+bytes.length>save.expected)throw new IllegalArgumentException();
     save.stream.write(bytes);save.written+=bytes.length;
    }else if("finish".equals(op)){
     if(save.written!=save.expected)throw new IllegalStateException();
     save.stream.close();ContentValues cv=new ContentValues();cv.put(MediaStore.Downloads.IS_PENDING,0);
     if(getContentResolver().update(save.uri,cv,null,null)!=1)throw new IllegalStateException();save=null;
    }else if("abort".equals(op))discard();
    else throw new IllegalArgumentException();
   }
   result.put("ok",true);
  }catch(Exception e){if(save!=null&&save.id.equals(result.optString("id")))discard();try{result.put("ok",false);result.put("error","File gagal disimpan. Periksa ruang penyimpanan dan coba lagi.");}catch(Exception ignored){}}
  reply.send(result.toString());
 }
}