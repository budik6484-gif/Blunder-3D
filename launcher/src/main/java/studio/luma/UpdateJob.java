package studio.luma;

import android.app.*;
import android.app.job.*;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.security.cert.CertificateFactory;
import java.util.Base64;
import java.util.concurrent.*;
import javax.net.ssl.HttpsURLConnection;

public final class UpdateJob extends JobService {
    static final String BASE = "https://raw.githubusercontent.com/budik6484-gif/Blunder-3D/luma-updates/";
    private static final int JOB_ID = 418;
    private static final int NOTICE_ID = 419;
    private static final long DAY = TimeUnit.DAYS.toMillis(1);
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private Future<?> task;

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("updates", MODE_PRIVATE);
    }

    static PackageInfo installed(Context c) {
        try {
            return c.getPackageManager().getPackageInfo(c.getPackageName(), PackageManager.GET_SIGNING_CERTIFICATES);
        } catch (PackageManager.NameNotFoundException e) {
            throw new IllegalStateException(e);
        }
    }

    static boolean enabled(Context c) {
        return prefs(c).getBoolean("notify", false) &&
                c.getSystemService(NotificationManager.class).areNotificationsEnabled();
    }

    static void schedule(Context c) {
        JobScheduler scheduler = c.getSystemService(JobScheduler.class);
        if (!enabled(c)) {
            scheduler.cancel(JOB_ID);
            c.getSystemService(NotificationManager.class).cancel(NOTICE_ID);
        } else if (scheduler.getPendingJob(JOB_ID) == null) {
            scheduler.schedule(new JobInfo.Builder(JOB_ID, new ComponentName(c, UpdateJob.class))
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(DAY).build());
        }
    }

    // Only offer a release authenticated by the certificate of this installed app.
    static JSONObject read(PackageInfo app, String body) throws Exception {
        JSONObject release = new JSONObject(body);
        int code = release.getInt("code");
        String version = release.getString("version");
        if (code <= 0 || !version.matches("[0-9]{1,5}([.][0-9]{1,5}){1,2}")) throw new IOException();
        byte[] cert = app.signingInfo.getApkContentsSigners()[0].toByteArray();
        java.security.Signature verifier = java.security.Signature.getInstance("SHA256withRSA");
        verifier.initVerify(CertificateFactory.getInstance("X.509").generateCertificate(new ByteArrayInputStream(cert)));
        verifier.update((app.packageName + "|" + code + "|" + version).getBytes(java.nio.charset.StandardCharsets.UTF_8));
        if (!verifier.verify(Base64.getDecoder().decode(release.getString("signature")))) throw new IOException();
        return release;
    }

    static Intent download(int code) {
        return new Intent(Intent.ACTION_VIEW, Uri.parse(BASE + "Luma-" + code + ".apk"));
    }

    static synchronized boolean check(Context c, boolean manual) {
        SharedPreferences p = prefs(c);
        long now = System.currentTimeMillis();
        if (!manual && now >= p.getLong("checked", 0) && now - p.getLong("checked", 0) < DAY/2) {
            notifyIfNew(c);
            return true;
        }
        try {
            HttpsURLConnection conn = (HttpsURLConnection)new URL(BASE + "latest.json").openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setUseCaches(false);
            conn.setConnectTimeout(7000);
            conn.setReadTimeout(7000);
            try {
                if (conn.getResponseCode() != 200) return false;
                try (InputStream input = conn.getInputStream()) {
                    byte[] data = new byte[4096];
                    int n = 0, len;
                    while (n < data.length && (len = input.read(data, n, data.length-n)) != -1) n += len;
                    if (n == data.length) return false;
                    JSONObject release = read(installed(c), new String(data, 0, n, "UTF-8"));
                    p.edit().putLong("checked",now).putInt("code",release.getInt("code"))
                            .putString("version",release.getString("version")).apply();
                }
            } finally {
                conn.disconnect();
            }
            notifyIfNew(c);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    static void notifyIfNew(Context c) {
        SharedPreferences p = prefs(c);
        int code = p.getInt("code",0);
        NotificationManager manager = c.getSystemService(NotificationManager.class);
        if (code <= installed(c).getLongVersionCode()) {
            manager.cancel(NOTICE_ID);
            return;
        }
        if (!enabled(c) || p.getInt("notified",0) >= code) return;
        manager.createNotificationChannel(new NotificationChannel("updates","Versi baru Luma",NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent link = PendingIntent.getActivity(c,code,download(code),PendingIntent.FLAG_IMMUTABLE);
        String message = "Hai, pengguna Luma OS! Ada versi baru nih. Yuk, coba sekarang!";
        Notification note = new Notification.Builder(c,"updates").setSmallIcon(R.drawable.spark)
                .setContentTitle("Luma OS " + p.getString("version","") + " tersedia")
                .setContentText(message).setStyle(new Notification.BigTextStyle().bigText(message))
                .setAutoCancel(true).setContentIntent(link)
                .addAction(new Notification.Action.Builder(null,"Unduh versi terbaru",link).build()).build();
        try {
            manager.notify(NOTICE_ID,note);
            p.edit().putInt("notified",code).apply();
        } catch (SecurityException ignored) { }
    }

    @Override public boolean onStartJob(JobParameters params) {
        task = executor.submit(() -> {
            if (enabled(this)) check(this,false);
            if (!Thread.currentThread().isInterrupted()) jobFinished(params,false);
        });
        return true;
    }

    @Override public boolean onStopJob(JobParameters params) {
        if (task != null) task.cancel(true);
        return false;
    }

    @Override public void onDestroy() {
        executor.shutdownNow();
        super.onDestroy();
    }
}
