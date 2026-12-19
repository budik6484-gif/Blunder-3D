package io.github.budik6484.velarift;
import android.app.*;
import android.content.*;
import android.graphics.*;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.widget.*;

public final class SessionService extends Service {
    private static final int ID=21;
    private WindowManager wm;
    private NotificationManager nm;
    private android.content.SharedPreferences pref;
    private View panel, reticle;
    private boolean expanded, cross, hideBar;
    private int oldFilter=-1, setFilter=-1, profile;
    private String app="Game";
    private int dp(int n){return MainActivity.dp(this,n);}
    @Override public IBinder onBind(Intent i){ return null; }
    @Override public void onCreate(){super.onCreate();wm=getSystemService(WindowManager.class);nm=getSystemService(NotificationManager.class);pref=MainActivity.prefs(this);
      nm.createNotificationChannel(new NotificationChannel("session","Sesi game",NotificationManager.IMPORTANCE_LOW));}
    private PendingIntent action(String verb,int code){return PendingIntent.getService(this,code,new Intent(this,SessionService.class).setAction(verb),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);}
    private Notification notification(){
        return new Notification.Builder(this,"session").setSmallIcon(R.drawable.crest).setContentTitle("Velarift · "+app)
        .setContentText(Profiles.NAME[profile]+" · Sesi aktif").setOngoing(true)
        .setContentIntent(PendingIntent.getActivity(this,31,new Intent(this,MainActivity.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT))
        .addAction(new Notification.Action.Builder(null,hideBar?"Tampilkan panel":"Sembunyikan panel",action("PANEL",32)).build())
        .addAction(new Notification.Action.Builder(null,"Akhiri sesi",action("STOP",33)).build()).build();
    }
    @Override public int onStartCommand(Intent intent,int flags,int startId){
        if(intent==null||"STOP".equals(intent.getAction())){stopSelf();return START_NOT_STICKY;}
        if("PANEL".equals(intent.getAction())){hideBar=!hideBar;expanded=false;show();nm.notify(ID,notification());return START_NOT_STICKY;}
        app=intent.getStringExtra("name");if(app==null)app="Game";
        profile=Profiles.sanitize(intent.getIntExtra("profile",0));
        if(android.os.Build.VERSION.SDK_INT>=34)startForeground(ID,notification(),android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);else startForeground(ID,notification());
        hideBar=false;expanded=false;setMode(profile);show();return START_NOT_STICKY;
    }
    private void setMode(int p){
        restore();
        if(p<2)return;
        dnd(p==2?NotificationManager.INTERRUPTION_FILTER_PRIORITY:NotificationManager.INTERRUPTION_FILTER_NONE);
    }
    private void dnd(int f){
        if(!nm.isNotificationPolicyAccessGranted()){toast("Aktifkan akses Jangan Ganggu di Velarift.");return;}
        try{if(oldFilter<0)oldFilter=nm.getCurrentInterruptionFilter();nm.setInterruptionFilter(f);setFilter=f;}catch(RuntimeException e){toast("Mode fokus tidak didukung perangkat ini.");}
    }
    private void restore(){
        if(setFilter<0)return;
        try{if(nm.isNotificationPolicyAccessGranted()){
            if(Build.VERSION.SDK_INT>=35)nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_ALL);
            else if(oldFilter>0&&nm.getCurrentInterruptionFilter()==setFilter)nm.setInterruptionFilter(oldFilter);
        }}catch(RuntimeException ignored){}finally{oldFilter=-1;setFilter=-1;}
    }
    private void show(){
        remove(panel);panel=null;remove(reticle);reticle=null;
        if(!Settings.canDrawOverlays(this)){stopSelf();return;}
        if(cross){
            View v=new View(this){@Override protected void onDraw(Canvas c){Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);float x=getWidth()/2f,y=getHeight()/2f;for(int i=0;i<2;i++){p.setColor(i==0?Color.BLACK:Color.WHITE);p.setStrokeWidth(dp(i==0?4:2));float a=dp(11),b=dp(4);c.drawLine(x-a,y,x-b,y,p);c.drawLine(x+b,y,x+a,y,p);c.drawLine(x,y-a,x,y-b,p);c.drawLine(x,y+b,x,y+a,p);}p.setColor(Color.WHITE);c.drawCircle(x,y,dp(1),p);}};
            WindowManager.LayoutParams aim=new WindowManager.LayoutParams(dp(32),dp(32),WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE|WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,PixelFormat.TRANSLUCENT);
            aim.gravity=Gravity.CENTER;aim.alpha=.58f;
            try{wm.addView(v,aim);reticle=v;}catch(RuntimeException e){cross=false;}
        }
        if(hideBar)return;
        LinearLayout stack=new LinearLayout(this);stack.setOrientation(LinearLayout.VERTICAL);stack.setPadding(dp(7),dp(3),dp(7),dp(4));stack.setBackground(MainActivity.tile(this,0xff1a2d48,16));
        TextView handle=line(stack,expanded?"▲  Velarift · "+app:(profile==1?"▼  V":"▼  Velarift"),()->{expanded=!expanded;show();});
        handle.setOnTouchListener(new View.OnTouchListener(){float y;public boolean onTouch(View v,android.view.MotionEvent e){
           if(e.getAction()==MotionEvent.ACTION_DOWN){y=e.getRawY();return true;}
           if(e.getAction()==MotionEvent.ACTION_UP){float m=e.getRawY()-y;if(Math.abs(m)>dp(14)){expanded=m>0;show();}else v.performClick();return true;}
           return true;
        }});
        if(expanded){
            line(stack,"Profil: "+Profiles.NAME[profile],()->{profile=(profile+1)%Profiles.NAME.length;pref.edit().putInt("profile",profile).apply();setMode(profile);nm.notify(ID,notification());show();});
            line(stack,"Fokus · Prioritas",()->dnd(NotificationManager.INTERRUPTION_FILTER_PRIORITY));
            line(stack,"Jangan Ganggu",()->dnd(NotificationManager.INTERRUPTION_FILTER_NONE));
            line(stack,"Pulihkan notifikasi",()->restore());
            line(stack,cross?"Crosshair: aktif":"Crosshair: mati",()->{cross=!cross;show();});
            line(stack,"Buka YouTube · multi-window",this::openVideo);
            line(stack,"Akhiri sesi",this::stopSelf);
        }
        WindowManager.LayoutParams w=new WindowManager.LayoutParams(expanded?dp(252):-2,-2,WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,PixelFormat.TRANSLUCENT);
        w.gravity=Gravity.TOP|Gravity.CENTER_HORIZONTAL;
        try{wm.addView(stack,w);panel=stack;}catch(RuntimeException e){stopSelf();}
    }
    private TextView line(LinearLayout root,String text,Runnable r){TextView t=new TextView(this);t.setText(text);t.setTextColor(MainActivity.INK);t.setTextSize(14);t.setGravity(Gravity.CENTER_VERTICAL);t.setPadding(dp(11),0,dp(11),0);t.setMinHeight(dp(42));t.setOnClickListener(v->r.run());root.addView(t);return t;}
    private void openVideo(){
        Intent yt=getPackageManager().getLaunchIntentForPackage("com.google.android.youtube");
        if(yt==null){toast("Aplikasi YouTube tidak ditemukan.");return;}
        yt.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_LAUNCH_ADJACENT);
        if(getPackageManager().hasSystemFeature(PackageManagerFreeform.FEATURE)){
            DisplayMetricsCompat metrics=new DisplayMetricsCompat();
            int x=metrics.width, y=metrics.height;
            ActivityOptions opts=ActivityOptions.makeBasic();opts.setLaunchBounds(new Rect(x/8,y/7,x*7/8,y*4/7));
            try{startActivity(yt,opts.toBundle());return;}catch(RuntimeException ignored){}
        }
        try{startActivity(yt);toast("Jendela kecil bergantung pada dukungan HP dan YouTube.");}catch(RuntimeException e){toast("YouTube tidak dapat dibuka.");}
    }
    private final class DisplayMetricsCompat {final int width=getResources().getDisplayMetrics().widthPixels,height=getResources().getDisplayMetrics().heightPixels;}
    private static final class PackageManagerFreeform {static final String FEATURE="android.software.freeform_window_management";}
    private void toast(String t){Toast.makeText(this,t,Toast.LENGTH_SHORT).show();}
    private void remove(View v){if(v!=null)try{wm.removeViewImmediate(v);}catch(IllegalArgumentException ignored){}}
    @Override public void onDestroy(){remove(panel);remove(reticle);restore();stopForeground(STOP_FOREGROUND_REMOVE);super.onDestroy();}
}
