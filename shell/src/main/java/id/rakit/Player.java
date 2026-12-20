package id.rakit;
import android.webkit.*;
public class Player extends android.app.Activity {
 WebView w;
 public void onCreate(android.os.Bundle b){
 super.onCreate(b);w=new WebView(this);setContentView(w);
 w.getSettings().setJavaScriptEnabled(true);w.getSettings().setDomStorageEnabled(true);
 w.getSettings().setAllowFileAccess(false);w.getSettings().setAllowContentAccess(false);
 w.setWebChromeClient(new WebChromeClient());
 w.setWebViewClient(new WebViewClient());
 w.loadUrl("file:///android_asset/index.html");
 }
 public void onBackPressed(){if(w.canGoBack())w.goBack();else finish();}
}
