package studio.blunder;
import android.app.Activity;
import android.os.Bundle;
import android.content.res.Configuration;
import android.webkit.*;
import android.view.WindowInsets;

public class MainActivity extends Activity {
    private WebView view;
    public void onCreate(Bundle state) {
        super.onCreate(state);
        view = new WebView(this);
        view.setOnApplyWindowInsetsListener((v,i)->{
            android.graphics.Insets b=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
            v.setPadding(b.left,b.top,b.right,b.bottom);
            return i;
        });
        setContentView(view);
        WebSettings settings=view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        view.setWebChromeClient(new WebChromeClient());
        view.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            public void onPageFinished(WebView v,String url){syncTheme();}
        });
        view.loadUrl("file:///android_asset/index.html");
    }
    private void syncTheme(){
        boolean dark=(getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
        view.evaluateJavascript("window.setDark?.("+dark+")",null);
    }
    public void onConfigurationChanged(Configuration config){super.onConfigurationChanged(config);syncTheme();}
    protected void onPause(){view.onPause();super.onPause();}
    protected void onResume(){super.onResume();view.onResume();}
    protected void onDestroy(){view.destroy();super.onDestroy();}
}
