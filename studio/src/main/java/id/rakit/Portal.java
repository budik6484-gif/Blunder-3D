package id.rakit;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.webkit.*;
import java.io.File;
import androidx.core.content.FileProvider;
public class Portal extends Activity {
 WebView w;
 public void onCreate(android.os.Bundle b){
 super.onCreate(b);
 File apk=new File(getCacheDir(),"out/"+getIntent().getStringExtra("apk"));
 String url=getIntent().getStringExtra("url");
 if(!apk.isFile()||url==null||!url.startsWith("https://rakit-market.vercel.app/developer.html#")){finish();return;}
 w=new WebView(this);setContentView(w);
 w.setOnApplyWindowInsetsListener((v,i)->{v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;});
 w.getSettings().setJavaScriptEnabled(true);w.getSettings().setDomStorageEnabled(true);
 w.getSettings().setAllowFileAccess(false);
 w.setWebViewClient(new WebViewClient(){
 public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest r){
 if(!r.isForMainFrame())return true;
 if(r.getUrl().toString().startsWith("https://rakit-market.vercel.app/"))startActivity(new Intent(Intent.ACTION_VIEW,r.getUrl()));
 return true;}
 public void onPageFinished(WebView view,String address){
 if(address.startsWith("https://rakit-market.vercel.app/developer.html#")){
 String js="if(typeof image!=='undefined'){image="+org.json.JSONObject.quote(getIntent().getStringExtra("icon"))+";document.getElementById('icon').parentElement.setAttribute('hidden','');document.getElementById('apk').parentElement.firstChild.textContent='Ketuk Pilih file untuk memakai APK yang baru dibuat ';}";
 view.evaluateJavascript(js,null);}
 }
 });
 w.setWebChromeClient(new WebChromeClient(){
 public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
 if(v.getUrl()==null||!v.getUrl().startsWith("https://rakit-market.vercel.app/developer.html#"))return false;
 new android.app.AlertDialog.Builder(Portal.this).setTitle("Lampirkan APK ke Rakit Market?").setMessage(apk.getName()).setPositiveButton("Lampirkan",(d,i)->cb.onReceiveValue(new Uri[]{FileProvider.getUriForFile(Portal.this,"id.rakit.studio.files",apk)})).setNegativeButton("Batal",(d,i)->cb.onReceiveValue(null)).setOnCancelListener(d->cb.onReceiveValue(null)).show();
 return true;}
 });
 w.loadUrl(url);
 }
}
