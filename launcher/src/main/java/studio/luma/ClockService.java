package studio.luma;

import android.app.*;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.os.IBinder;
import android.provider.Settings;
import android.view.*;
import android.widget.*;

public class ClockService extends Service {
    static boolean active;
    private WindowManager windows;
    private LinearLayout panel;
    private final WindowManager.LayoutParams layout = new WindowManager.LayoutParams(
            -2, -2, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE, PixelFormat.TRANSLUCENT);
    private final BroadcastReceiver lock = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            panel.setVisibility(Intent.ACTION_USER_PRESENT.equals(i.getAction()) ? View.VISIBLE : View.GONE);
        }
    };

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int id) {
        if ("stop".equals(intent.getAction()) || !Settings.canDrawOverlays(this)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (active) return START_NOT_STICKY;
        NotificationManager manager = getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel("clock", "Jam mengambang", NotificationManager.IMPORTANCE_LOW));
        PendingIntent stop = PendingIntent.getService(this, 0, new Intent(this, ClockService.class).setAction("stop"),
                PendingIntent.FLAG_IMMUTABLE);
        Notification notification = new Notification.Builder(this, "clock").setSmallIcon(R.drawable.clock)
                .setContentTitle("Jam Luma aktif").setContentText("Geser jam untuk memindahkannya.")
                .setOngoing(true).addAction(new Notification.Action.Builder(null, "Matikan", stop).build()).build();
        startForeground(1, notification);
        windows = getSystemService(WindowManager.class);
        panel = new LinearLayout(this);
        panel.setGravity(Gravity.CENTER_VERTICAL);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xe6181b2c);
        bg.setStroke(dp(1), 0x55ffffff);
        bg.setCornerRadius(dp(28));
        panel.setBackground(bg);

        TextClock clock = new TextClock(this);
        clock.setTextColor(Color.WHITE);
        clock.setTextSize(17);
        clock.setTypeface(Typeface.createFromAsset(getAssets(), "manrope.ttf"));
        String format = getSharedPreferences("luma", MODE_PRIVATE).getBoolean("h12", false) ? "h:mm a" : "HH:mm";
        clock.setFormat12Hour(format);
        clock.setFormat24Hour(format);
        clock.setPadding(dp(16), dp(10), 0, dp(10));
        panel.addView(clock);
        TextView close = new TextView(this);
        close.setText("×");
        close.setTextSize(22);
        close.setTextColor(Color.WHITE);
        close.setContentDescription("Matikan jam");
        close.setGravity(Gravity.CENTER);
        close.setOnClickListener(v -> stopSelf());
        panel.addView(close, dp(44), dp(46));

        layout.gravity = Gravity.TOP | Gravity.LEFT;
        layout.y = dp(120);
        layout.x = dp(14);
        clock.setOnTouchListener(new View.OnTouchListener() {
            float dx, dy;
            public boolean onTouch(View v, MotionEvent e) {
                if (e.getAction() == MotionEvent.ACTION_DOWN) {
                    dx = e.getRawX() - layout.x;
                    dy = e.getRawY() - layout.y;
                } else if (e.getAction() == MotionEvent.ACTION_MOVE) {
                    Rect bounds = windows.getCurrentWindowMetrics().getBounds();
                    layout.x = Math.max(0, Math.min(bounds.width() - panel.getWidth(), (int)(e.getRawX() - dx)));
                    layout.y = Math.max(0, Math.min(bounds.height() - panel.getHeight(), (int)(e.getRawY() - dy)));
                    windows.updateViewLayout(panel, layout);
                }
                return true;
            }
        });
        try {
            windows.addView(panel, layout);
            IntentFilter events = new IntentFilter(Intent.ACTION_SCREEN_OFF);
            events.addAction(Intent.ACTION_USER_PRESENT);
            registerReceiver(lock, events);
            active = true;
        } catch (WindowManager.BadTokenException | SecurityException e) {
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    @Override public void onDestroy() {
        if (active) {
            unregisterReceiver(lock);
            windows.removeView(panel);
        }
        active = false;
        super.onDestroy();
    }
}
