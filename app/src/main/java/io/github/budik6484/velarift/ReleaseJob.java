package io.github.budik6484.velarift;
import android.app.*;
import android.app.job.*;
import android.content.*;
import android.net.Uri;
import android.os.Build;
import java.net.*;
import java.io.*;
import java.util.concurrent.*;
import org.json.*;

public final class ReleaseJob extends JobService {
    private static final String REPO="https://github.com/budik6484-gif/Blunder-3D/releases";
    private static final String API="https://api.github.com/repos/budik6484-gif/Blunder-3D/releases?per_page=15";
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private final ConcurrentHashMap<Integer,Future<?>> requests=new ConcurrentHashMap<>();
    static void plan(Context c,boolean now){
        JobInfo.Builder b=new JobInfo.Builder(now?62:61,new ComponentName(c,ReleaseJob.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY);
        if(!now)b.setPeriodic(24L*60*60*1000);
        c.getSystemService(JobScheduler.class).schedule(b.build());
    }
    @Override public boolean onStartJob(JobParameters params){
        int id=params.getJobId();
        FutureTask<Void> task=new FutureTask<>(()->{boolean retry=false;
            try{if(id==62||MainActivity.prefs(this).getBoolean("updates",false))check();}
            catch(Exception e){retry=id==61;}
            finally{final boolean again=retry;new android.os.Handler(getMainLooper()).post(()->{if(requests.remove(id)!=null)jobFinished(params,again);});}
            return null;
        });
        requests.put(id,task);worker.execute(task);return true;
    }
    @Override public boolean onStopJob(JobParameters p){Future<?> f=requests.remove(p.getJobId());if(f!=null)f.cancel(true);return p.getJobId()==61;}
    private void check()throws Exception{
        HttpURLConnection c=(HttpURLConnection)new URL(API).openConnection();
        c.setConnectTimeout(6000);c.setReadTimeout(6000);c.setRequestProperty("Accept","application/vnd.github+json");
        try {
            if(c.getResponseCode()!=200)throw new IOException("HTTP "+c.getResponseCode());
            ByteArrayOutputStream buffer=new ByteArrayOutputStream();
            try(InputStream in=c.getInputStream()){byte[] b=new byte[4096];int n;while((n=in.read(b))!=-1){if(buffer.size()+n>512000)throw new IOException("Release response too large");buffer.write(b,0,n);}}
            JSONArray releases=new JSONArray(buffer.toString("UTF-8"));String best=null;
            for(int i=0;i<releases.length();i++){
                JSONObject row=releases.getJSONObject(i);if(row.optBoolean("draft")||row.optBoolean("prerelease"))continue;
                String tag=row.optString("tag_name");if(!tag.startsWith("velarift-v"))continue;
                String v=tag.substring(10);
                try{if(Profiles.compare(v,getPackageManager().getPackageInfo(getPackageName(),0).versionName)>0 && (best==null||Profiles.compare(v,best)>0))best=v;}catch(IllegalArgumentException ignored){}
            }
            if(best==null||Thread.currentThread().isInterrupted())return;
            android.content.SharedPreferences pref=MainActivity.prefs(this);
            if(best.equals(pref.getString("last_seen_version","")))return;
            if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED)return;
            NotificationManager m=getSystemService(NotificationManager.class);
            if(!m.areNotificationsEnabled())return;
            m.createNotificationChannel(new NotificationChannel("updates","Versi baru",NotificationManager.IMPORTANCE_DEFAULT));
            if(m.getNotificationChannel("updates").getImportance()==NotificationManager.IMPORTANCE_NONE)return;
            Intent open=new Intent(Intent.ACTION_VIEW,Uri.parse(REPO+"/tag/velarift-v"+best));
            PendingIntent pi=PendingIntent.getActivity(this,63,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
            m.notify(64,new Notification.Builder(this,"updates").setSmallIcon(R.drawable.crest).setContentTitle("Velarift versi baru telah rilis").setContentText("Versi "+best+" · Lihat halaman rilis resmi").setContentIntent(pi).setAutoCancel(true).build());
            pref.edit().putString("last_seen_version",best).apply();
        }finally{c.disconnect();}
    }
    @Override public void onDestroy(){worker.shutdownNow();super.onDestroy();}
}
