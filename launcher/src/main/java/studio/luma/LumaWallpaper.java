package studio.luma;

import android.app.KeyguardManager;
import android.content.*;
import android.graphics.*;
import android.os.*;
import android.service.wallpaper.WallpaperService;
import android.view.SurfaceHolder;
import java.io.*;
import java.text.SimpleDateFormat;
import java.util.*;

public class LumaWallpaper extends WallpaperService {
    @Override public Engine onCreateEngine() { return new Scene(); }

    private final class Scene extends Engine implements SharedPreferences.OnSharedPreferenceChangeListener {
        private final SharedPreferences prefs = getSharedPreferences("luma", MODE_PRIVATE);
        private final Handler timer = new Handler(Looper.getMainLooper());
        private final Runnable tick = this::draw;
        private final Typeface font = Typeface.createFromAsset(getAssets(), "manrope.ttf");
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        private Bitmap image;
        private String current;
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
            String wall = prefs.getString("wall", "senja");
            if (!wall.equals(current)) {
                try (InputStream stream = getAssets().open(wall + ".png")) {
                    image = BitmapFactory.decodeStream(stream);
                    current = wall;
                } catch (IOException e) { return; }
            }
            if (image == null) return;
            Canvas canvas = holder.lockCanvas();
            if (canvas == null) return;
            try {
                float w = canvas.getWidth(), h = canvas.getHeight();
                float scale = Math.max(w / image.getWidth(), h / image.getHeight());
                float x = (w - image.getWidth()*scale)/2, y = (h - image.getHeight()*scale)/2;
                paint.clearShadowLayer();
                canvas.drawBitmap(image, null, new RectF(x, y, w-x, h-y), paint);
                if (prefs.getBoolean("clock", true)
                        && (isPreview() || getSystemService(KeyguardManager.class).isKeyguardLocked())) {
                    boolean h12 = prefs.getBoolean("h12", false);
                    String face = prefs.getString("face", "bold");
                    float size = Math.min(w, h);
                    paint.setColor(Color.WHITE);
                    paint.setShadowLayer(size*.035f, 0, 4, 0x99000000);
                    paint.setTextAlign(Paint.Align.CENTER);
                    paint.setTypeface("serif".equals(face) ? Typeface.SERIF :
                            Typeface.create(font, "light".equals(face) ? 250 : 750, false));
                    paint.setTextSize(size * (h12 ? .16f : .21f));
                    Locale locale = new Locale("id", "ID");
                    Date now = new Date();
                    String time = new SimpleDateFormat(h12 ? "h:mm a" : "HH:mm", locale).format(now);
                    canvas.drawText(time, w/2, h*.71f, paint);
                    paint.setTypeface(Typeface.create(font, 600, false));
                    paint.setTextSize(size*.04f);
                    canvas.drawText(new SimpleDateFormat("EEEE, d MMMM", locale).format(now),
                            w/2, h*.71f + size*.078f, paint);
                    timer.postDelayed(tick, 60000 - System.currentTimeMillis()%60000);
                }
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
