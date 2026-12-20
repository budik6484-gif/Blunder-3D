package studio.luma;

import android.app.*;
import android.content.*;
import android.graphics.Canvas;
import android.graphics.Insets;
import android.os.Bundle;
import android.view.*;

// Only the clock is shown above keyguard. Finishing this activity reveals Android's own lock UI.
public final class GlanceActivity extends Activity {
    private View art;
    private final BroadcastReceiver unlock = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) { finish(); }
    };

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setDecorFitsSystemWindows(false);
        ClockArtwork clock = new ClockArtwork(this);
        art = new View(this) {
            float startY;
            @Override protected void onDraw(Canvas canvas) {
                WindowInsets wi = getRootWindowInsets();
                Insets bars = wi == null ? Insets.NONE :
                        wi.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                clock.draw(canvas,true,true,bars.top,bars.bottom);
                postInvalidateDelayed(60000 - System.currentTimeMillis()%60000);
            }
            @Override public boolean onTouchEvent(MotionEvent e) {
                if (e.getAction() == MotionEvent.ACTION_DOWN) startY = e.getY();
                if (e.getAction() == MotionEvent.ACTION_UP && startY >= e.getY()-20) performClick();
                return true;
            }
        };
        art.setContentDescription("Jam Luma. Ketuk untuk kembali ke Android.");
        art.setOnClickListener(v -> finish());
        setContentView(art);
        registerReceiver(unlock,new IntentFilter(Intent.ACTION_USER_PRESENT));
    }
    @Override protected void onResume() {
        super.onResume();
        art.invalidate();
    }
    @Override protected void onDestroy() {
        unregisterReceiver(unlock);
        super.onDestroy();
    }
}
