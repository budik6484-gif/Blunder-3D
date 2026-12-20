package id.rakit.runtime;
import android.app.Activity;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.*;

public final class Main extends Activity {
    WebView web;
    public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setOnApplyWindowInsetsListener((v,i)->{
            android.graphics.Insets b = i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
            v.setPadding(b.left,b.top,b.right,b.bottom);
            return i;
        });
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return !"https".equals(req.getUrl().getScheme()) && !"about".equals(req.getUrl().getScheme());
            }
        });
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else finish();
    }
}
