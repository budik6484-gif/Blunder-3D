package studio.luma;

import android.app.KeyguardManager;
import android.content.*;
import android.graphics.*;
import android.os.*;
import android.service.wallpaper.WallpaperService;
import android.view.SurfaceHolder;

public class LumaWallpaper extends WallpaperService {
    @Override public Engine onCreateEngine() { return new Scene(); }

    private final class Scene extends Engine implements SharedPreferences.OnSharedPreferenceChangeListener {
        private final SharedPreferences prefs = getSharedPreferences("luma", MODE_PRIVATE);
        private final Handler timer = new Handler(Looper.getMainLooper());
        private final Runnable tick = this::draw;
        private final ClockArtwork artwork = new ClockArtwork(LumaWallpaper.this);
        private boolean visible;

        @Override public void onCreate(SurfaceHolder surface) {
            super.onCreate(surface);
            prefs.registerOnSharedPreferenceChangeListener(this);
            registerReceiver(unlock, new IntentFilter(Intent.ACTION_USER_PRESENT));
        }
        private final BroadcastReceiver unlock = new BroadcastReceiver() {
            @Override public void onReceive(Context c, Intent i) { draw(); }
        };

        @Override public void onSharedPreferenceChanged(SharedPreferences p, String key) {
            if ("ui".equals(key)) draw();
        }
        @Override public void onVisibilityChanged(boolean shown) {
            visible = shown;
            draw();
        }
        @Override public void onSurfaceChanged(SurfaceHolder holder, int format, int width, int height) {
            draw();
        }
        @Override public void onSurfaceRedrawNeeded(SurfaceHolder holder) { draw(); }

        private void draw() {
            timer.removeCallbacks(tick);
            SurfaceHolder holder = getSurfaceHolder();
            if (!visible || !holder.getSurface().isValid()) return;
            Canvas canvas = holder.lockCanvas();
            if (canvas == null) return;
            try {
                boolean clock = prefs.getBoolean("clock",true) &&
                        (isPreview() || getSystemService(KeyguardManager.class).isKeyguardLocked());
                artwork.draw(canvas,clock,false,0,0);
                if (clock) timer.postDelayed(tick,60000 - System.currentTimeMillis()%60000);
            } finally {
                holder.unlockCanvasAndPost(canvas);
            }
        }

        @Override public void onDestroy() {
            timer.removeCallbacks(tick);
            prefs.unregisterOnSharedPreferenceChangeListener(this);
            unregisterReceiver(unlock);
            super.onDestroy();
        }
    }
}
