package studio.luma;

import android.app.*;
import android.app.role.RoleManager;
import android.content.*;
import android.content.pm.*;
import android.graphics.*;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import android.media.AudioManager;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.webkit.*;
import android.widget.Toast;

import org.json.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;

public class HomeActivity extends Activity {
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final ExecutorService updateWorker = Executors.newSingleThreadExecutor();
    private volatile Map<String, ResolveInfo> apps = Collections.emptyMap();
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private WebView web;
    private SharedPreferences prefs;
    private boolean ready;
    private boolean resetOnReturn;
    private boolean homeVisible;
    private final BroadcastReceiver screenOff = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent intent) {
            if (homeVisible && !isFinishing() && prefs.getBoolean("glance", false)
                    && getSystemService(RoleManager.class).isRoleHeld(RoleManager.ROLE_HOME)) {
                open(new Intent(HomeActivity.this, GlanceActivity.class));
            }
        }
    };
    private boolean waitingForOverlay;
    private int generation;

    private final BroadcastReceiver updates = new BroadcastReceiver() {
        @Override public void onReceive(Context context, Intent intent) {
            if (intent.getData() != null) loadApps();
            else refresh();
        }
    };

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getSharedPreferences("luma", MODE_PRIVATE);
        getWindow().setDecorFitsSystemWindows(false);
        getWindow().setNavigationBarContrastEnforced(false);
        web = new WebView(this);
        web.setBackgroundColor(0xff111c38);
        web.setOnApplyWindowInsetsListener((v, insets) -> {
            if (ready) applyInsets(insets);
            return insets;
        });
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return localResponse(r.getUrl());
            }
            @Override public void onPageFinished(WebView v, String url) {
                ready = true;
                v.requestApplyInsets();
                refresh();
                controls();
                loadApps();
                checkVersion(false);
            }
        });
        web.addJavascriptInterface(new Bridge(), "Luma");
        setContentView(web);
        registerReceiver(screenOff,new IntentFilter(Intent.ACTION_SCREEN_OFF));
        web.loadUrl(ORIGIN + "index.html");
    }

    private void applyInsets(WindowInsets insets) {
        Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
        int ime = insets.getInsets(WindowInsets.Type.ime()).bottom;
        float d = getResources().getDisplayMetrics().density;
        js("insets(" + bars.top/d + "," + bars.right/d + "," + bars.bottom/d
                + "," + bars.left/d + "," + ime/d + ")");
    }

    private void js(String code) {
        if (ready && !isDestroyed()) web.evaluateJavascript("window.luma." + code, null);
    }

    private void refresh() {
        if (!ready) return;
        RoleManager roles = getSystemService(RoleManager.class);
        int battery = getSystemService(BatteryManager.class).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);
        js("status(" + roles.isRoleHeld(RoleManager.ROLE_HOME) + "," + Settings.canDrawOverlays(this)
                + "," + ClockService.active + "," + battery + ")");
    }

    private void loadApps() {
        if (!ready) return;
        int current = ++generation;
        worker.execute(() -> {
            PackageManager pm = getPackageManager();
            Intent filter = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
            Map<String, ResolveInfo> found = new HashMap<>();
            JSONArray list = new JSONArray();
            for (ResolveInfo info : pm.queryIntentActivities(filter, 0)) {
                ActivityInfo a = info.activityInfo;
                if (!a.exported || a.packageName.equals(getPackageName())) continue;
                String id = new ComponentName(a.packageName, a.name).flattenToString();
                if (found.put(id, info) != null) continue;
                list.put(new JSONArray().put(id).put(info.loadLabel(pm).toString()));
            }
            runOnUiThread(() -> {
                if (generation != current || isDestroyed()) return;
                apps = found;
                js("apps(" + list + ")");
            });
        });
    }

    // Keep the JavaScript interface on a single offline origin, with no file access.
    private WebResourceResponse localResponse(Uri uri) {
        if (uri.toString().startsWith(ORIGIN)) {
            String path = uri.getLastPathSegment();
            if ("icon".equals(path)) {
                WebResourceResponse result = icon(uri.getQueryParameter("id"));
                if (result != null) return result;
            } else if (path != null) {
                String mime = null;
                switch (path) {
                    case "index.html": mime = "text/html"; break;
                    case "glass.css": case "style.css": mime = "text/css"; break;
                    case "panel.js": case "main.js": case "icons.js": mime = "text/javascript"; break;
                    case "manrope.ttf": mime = "font/ttf"; break;
                    case "pesisir.png": case "senja.png": case "aurora.png": case "sutra.png": mime = "image/png"; break;
                }
                if (mime != null) {
                    try {
                        return new WebResourceResponse(mime, mime.startsWith("text/") ? "UTF-8" : null,
                                getAssets().open(path));
                    } catch (IOException ignored) {}
                }
            }
        }
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, null);
    }

    private WebResourceResponse icon(String id) {
        if (id == null) return null;
        ResolveInfo info = apps.get(id);
        if (info == null) return null;
        try {
            Drawable drawable = info.loadIcon(getPackageManager());
            Bitmap bitmap = Bitmap.createBitmap(144, 144, Bitmap.Config.ARGB_8888);
            drawable.setBounds(0, 0, 144, 144);
            drawable.draw(new Canvas(bitmap));
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            bitmap.compress(Bitmap.CompressFormat.PNG, 100, out);
            bitmap.recycle();
            return new WebResourceResponse("image/png", null, new ByteArrayInputStream(out.toByteArray()));
        } catch (RuntimeException e) {
            return null;
        }
    }

    private void message(String text) {
        Toast.makeText(this, text, Toast.LENGTH_LONG).show();
    }

    private void open(Intent intent) {
        try {
            startActivity(intent);
        } catch (ActivityNotFoundException | SecurityException e) {
            message("Pilihan ini tidak tersedia di perangkat Anda.");
        }
    }

    private void startClock() {
        try {
            startForegroundService(new Intent(this, ClockService.class));
            web.postDelayed(this::refresh, 450);
        } catch (RuntimeException e) {
            message("Jam tidak bisa dimulai. Periksa izin tampil di atas aplikasi lain.");
        }
    }

    private void staticWallpaper() {
        String file = prefs.getString("wall", "pesisir") + ".png";
        worker.execute(() -> {
            try (InputStream input = getAssets().open(file)) {
                WallpaperManager.getInstance(this).setStream(input, null, false, WallpaperManager.FLAG_LOCK);
                runOnUiThread(() -> message("Wallpaper layar kunci diterapkan."));
            } catch (IOException | RuntimeException e) {
                runOnUiThread(() -> message("Perangkat tidak mengizinkan perubahan wallpaper."));
            }
        });
    }

    private boolean checking;
    private long lastAttempt;

    private void updateStatus(String status) {
        SharedPreferences state = UpdateJob.prefs(this);
        PackageInfo installed = UpdateJob.installed(this);
        int next = state.getInt("code",0);
        boolean available = next > installed.getLongVersionCode();
        String version = available ? state.getString("version","") : "";
        js("updates(" + JSONObject.quote(installed.versionName) + "," + JSONObject.quote(version)
                + "," + UpdateJob.enabled(this) + "," + JSONObject.quote(status) + ")");
    }

    private void checkVersion(boolean manual) {
        if (!ready || checking) return;
        if (!"studio.luma".equals(getPackageName())) {
            updateStatus("Build pengujian");
            return;
        }
        updateStatus("");
        long now = SystemClock.elapsedRealtime();
        if (!manual && lastAttempt > 0 && now - lastAttempt < 1800000) return;
        lastAttempt = now;
        checking = true;
        if (manual) updateStatus("Memeriksa versi…");
        updateWorker.execute(() -> {
            boolean ok = UpdateJob.check(getApplicationContext(),manual);
            runOnUiThread(() -> {
                checking = false;
                if (!isDestroyed()) updateStatus(!ok ? "Versi belum bisa diperiksa" :
                        manual ? "Versi terbaru sudah terpasang" : "");
            });
        });
    }

    private void notifications(boolean on) {
        UpdateJob.prefs(this).edit().putBoolean("notify",on).apply();
        UpdateJob.schedule(this);
        if (on) UpdateJob.notifyIfNew(this);
        updateStatus("");
    }

    @Override public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request,permissions,results);
        if (request == 41) notifications(results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED);
    }

    private final android.net.ConnectivityManager.NetworkCallback networkChanges =
            new android.net.ConnectivityManager.NetworkCallback() {
                @Override public void onCapabilitiesChanged(android.net.Network n, android.net.NetworkCapabilities caps) {
                    runOnUiThread(HomeActivity.this::controls);
                }
                @Override public void onLost(android.net.Network n) {
                    runOnUiThread(HomeActivity.this::controls);
                }
            };

    private void controls() {
        if (!ready) return;
        android.net.wifi.WifiManager wifi = getApplicationContext().getSystemService(android.net.wifi.WifiManager.class);
        android.net.ConnectivityManager net = getSystemService(android.net.ConnectivityManager.class);
        android.net.NetworkCapabilities caps = net.getNetworkCapabilities(net.getActiveNetwork());
        boolean connected = caps != null && caps.hasTransport(android.net.NetworkCapabilities.TRANSPORT_WIFI);
        boolean mobile = caps != null && caps.hasTransport(android.net.NetworkCapabilities.TRANSPORT_CELLULAR);
        boolean online = caps != null && caps.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_VALIDATED);
        int light = Settings.System.getInt(getContentResolver(), Settings.System.SCREEN_BRIGHTNESS, 128);
        float override = getWindow().getAttributes().screenBrightness;
        if (override >= 0) light = Math.round(255*override);
        AudioManager audio = getSystemService(AudioManager.class);
        int volume = audio.getStreamVolume(AudioManager.STREAM_MUSIC);
        int max = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
        int flight = Settings.Global.getInt(getContentResolver(),Settings.Global.AIRPLANE_MODE_ON,0);
        int rotate = Settings.System.getInt(getContentResolver(),Settings.System.ACCELEROMETER_ROTATION,0);
        boolean night = (getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_NIGHT_MASK)
                == android.content.res.Configuration.UI_MODE_NIGHT_YES;
        boolean power = getSystemService(PowerManager.class).isPowerSaveMode();
        js("controls(" + (wifi != null && wifi.isWifiEnabled()) + "," + connected + "," + mobile
                + "," + online + "," + light + "," + volume + "," + max + "," + flight + ","
                + rotate + "," + night + "," + power + "," + (override >= 0) + ")");
    }

    private void panel(String panel, String fallback) {
        try {
            startActivity(new Intent(panel));
        } catch (ActivityNotFoundException | SecurityException e) {
            open(new Intent(fallback));
        }
    }

    private void launchApp(String id, int x, int y, int size) {
        if (!apps.containsKey(id)) return;
        Intent intent = Intent.makeMainActivity(ComponentName.unflattenFromString(id))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
        try {
            if (size > 0 && android.animation.ValueAnimator.areAnimatorsEnabled()) {
                float d = getResources().getDisplayMetrics().density;
                int side = Math.round(size*d);
                startActivity(intent,ActivityOptions.makeScaleUpAnimation(web, Math.round(x*d),
                        Math.round(y*d),side,side).toBundle());
            } else startActivity(intent);
            resetOnReturn = true;
        } catch (ActivityNotFoundException | SecurityException e) {
            message("Aplikasi tidak bisa dibuka.");
            loadApps();
        }
    }

    private void action(String name) {
        switch (name) {
            case "controls": controls(); break;
            case "wifi": panel(Settings.Panel.ACTION_WIFI,Settings.ACTION_WIFI_SETTINGS); break;
            case "net": panel(Settings.Panel.ACTION_INTERNET_CONNECTIVITY,Settings.ACTION_WIRELESS_SETTINGS); break;
            case "wifiSettings": open(new Intent(Settings.ACTION_WIFI_SETTINGS)); break;
            case "bluetooth": open(new Intent(Settings.ACTION_BLUETOOTH_SETTINGS)); break;
            case "sound": panel(Settings.Panel.ACTION_VOLUME,Settings.ACTION_SOUND_SETTINGS); break;
            case "flight": open(new Intent(Settings.ACTION_AIRPLANE_MODE_SETTINGS)); break;
            case "power": open(new Intent(Settings.ACTION_BATTERY_SAVER_SETTINGS)); break;
            case "focus": open(new Intent(Settings.ACTION_ZEN_MODE_PRIORITY_SETTINGS)); break;
            case "display": open(new Intent(Settings.ACTION_DISPLAY_SETTINGS)); break;
            case "system": open(new Intent(Settings.ACTION_SETTINGS)); break;
            case "glancePreview": open(new Intent(this,GlanceActivity.class)); break;
            case "check": checkVersion(true); break;
            case "download":
                int next = UpdateJob.prefs(this).getInt("code",0);
                if (next > UpdateJob.installed(this).getLongVersionCode()) open(UpdateJob.download(next));
                break;
            case "updates":
                if (UpdateJob.enabled(this)) notifications(false);
                else if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)
                        != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},41);
                } else if (!getSystemService(NotificationManager.class).areNotificationsEnabled()) {
                    open(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));
                } else notifications(true);
                break;
            case "home":
                RoleManager roles = getSystemService(RoleManager.class);
                if (roles.isRoleAvailable(RoleManager.ROLE_HOME) && !roles.isRoleHeld(RoleManager.ROLE_HOME)) {
                    startActivityForResult(roles.createRequestRoleIntent(RoleManager.ROLE_HOME), 1);
                } else open(new Intent(Settings.ACTION_HOME_SETTINGS));
                break;
            case "homes": open(new Intent(Settings.ACTION_HOME_SETTINGS)); break;
            case "overlay":
                if (ClockService.active) {
                    stopService(new Intent(this, ClockService.class));
                    web.postDelayed(this::refresh, 250);
                } else if (Settings.canDrawOverlays(this)) startClock();
                else {
                    waitingForOverlay = true;
                    open(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
                }
                break;
            case "permission":
                open(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
                break;
            case "live":
                open(new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER)
                        .putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,
                                new ComponentName(this, LumaWallpaper.class)));
                break;
            case "static":
                new AlertDialog.Builder(this).setTitle("Ganti wallpaper layar kunci?")
                        .setMessage("Gambar ini akan menggantikan wallpaper layar kunci saat ini. Jam bawaan tetap tampil.")
                        .setNegativeButton("Batal", null).setPositiveButton("Terapkan", (d, w) -> staticWallpaper()).show();
                break;
        }
    }

    private final class Bridge {
        @JavascriptInterface public String settings() {
            return prefs.getString("ui", "{}");
        }
        @JavascriptInterface public void save(String json) {
            try {
                JSONObject ui = new JSONObject(json);
                String wall = ui.getString("wall");
                if (!wall.matches("senja|aurora|sutra|pesisir")) return;
                prefs.edit().putString("ui", json).putString("wall", wall)
                        .putString("face", ui.getString("face")).putBoolean("clock", ui.getBoolean("clock"))
                        .putBoolean("glance", ui.optBoolean("glance", false))
                        .putString("position", ui.optString("position", "top"))
                        .putBoolean("h12", ui.getBoolean("h12")).apply();
            } catch (JSONException ignored) {}
        }
        @JavascriptInterface public void request(String name) {
            runOnUiThread(() -> action(name));
        }
        @JavascriptInterface public void launch(String id, int x, int y, int size) {
            runOnUiThread(() -> launchApp(id,x,y,size));
        }
        @JavascriptInterface public void adjust(String key, int value) {
            runOnUiThread(() -> {
                if ("light".equals(key)) {
                    WindowManager.LayoutParams p = getWindow().getAttributes();
                    p.screenBrightness = value < 0 ? -1f : Math.max(.05f, Math.min(1f,value/255f));
                    getWindow().setAttributes(p);
                    if (value < 0) controls();
                } else if ("volume".equals(key)) {
                    AudioManager audio = getSystemService(AudioManager.class);
                    try {
                        audio.setStreamVolume(AudioManager.STREAM_MUSIC,value,0);
                    } catch (SecurityException e) {
                        controls();
                    }
                }
            });
        }
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        js("home()");
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.luma && window.luma.back()", handled -> {
            if (!"true".equals(handled) && !getSystemService(RoleManager.class).isRoleHeld(RoleManager.ROLE_HOME)) {
                finish();
            }
        });
    }

    @Override protected void onResume() {
        super.onResume();
        web.onResume();
        homeVisible = true;
        getSystemService(android.net.ConnectivityManager.class).registerDefaultNetworkCallback(networkChanges);
        if (resetOnReturn) js("home()");
        resetOnReturn = false;
        controls();
        IntentFilter packages = new IntentFilter(Intent.ACTION_PACKAGE_ADDED);
        packages.addAction(Intent.ACTION_PACKAGE_REMOVED);
        packages.addAction(Intent.ACTION_PACKAGE_CHANGED);
        packages.addDataScheme("package");
        registerReceiver(updates, packages);
        registerReceiver(updates, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        registerReceiver(updates, new IntentFilter(Intent.ACTION_TIME_TICK));
        if (waitingForOverlay && Settings.canDrawOverlays(this)) startClock();
        if (ClockService.active && !Settings.canDrawOverlays(this)) {
            stopService(new Intent(this, ClockService.class));
            web.postDelayed(this::refresh, 250);
        }
        waitingForOverlay = false;
        UpdateJob.schedule(this);
        checkVersion(false);
        refresh();
        loadApps();
    }

    @Override protected void onPause() {
        getSystemService(android.net.ConnectivityManager.class).unregisterNetworkCallback(networkChanges);
        unregisterReceiver(updates);
        web.onPause();
        super.onPause();
    }

    @Override protected void onStop() {
        homeVisible = false;
        super.onStop();
    }

    @Override protected void onDestroy() {
        unregisterReceiver(screenOff);
        ready = false;
        worker.shutdownNow();
        updateWorker.shutdownNow();
        web.destroy();
        super.onDestroy();
    }
}
