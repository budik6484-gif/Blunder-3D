package io.github.budik6484.velarift;

import android.Manifest;
import android.app.*;
import android.os.*;
import android.content.*;
import android.content.pm.*;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.net.Uri;
import android.provider.Settings;
import android.view.*;
import android.widget.*;
import java.util.*;

public final class MainActivity extends Activity {
    static final int BG=0xff0e1828, CARD=0xff192a42, INK=0xffeef4ff, SOFT=0xffafc3de, ACCENT=0xffadcaf3;
    private LinearLayout body;
    private SharedPreferences pref;
    private boolean first = true;
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("velarift",MODE_PRIVATE);}
    static int dp(Context c,int n){return Math.round(n*c.getResources().getDisplayMetrics().density);}
    int dp(int n){return dp(this,n);}
    static GradientDrawable tile(Context c,int color,int radius){
        GradientDrawable g=new GradientDrawable(); g.setColor(color);g.setCornerRadius(dp(c,radius));return g;
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);pref=prefs(this);getWindow().setStatusBarColor(BG);getWindow().setNavigationBarColor(BG);
        if(Build.VERSION.SDK_INT>=35) getWindow().setDecorFitsSystemWindows(false);
    }
    @Override public void onResume(){super.onResume();render();}
    private TextView label(String s,int size,int color,boolean bold){
        TextView t=new TextView(this);t.setText(s);t.setTextSize(size);t.setTextColor(color);if(bold)t.setTypeface(Typeface.DEFAULT,Typeface.BOLD);return t;
    }
    private void gap(int n){body.addView(new View(this),new LinearLayout.LayoutParams(1,dp(n)));}
    private Button action(String text, View.OnClickListener f) {
        Button b=new Button(this);b.setAllCaps(false);b.setText(text);b.setTextColor(INK);b.setBackground(tile(this,CARD,14));b.setMinHeight(dp(48));b.setOnClickListener(f);
        LinearLayout.LayoutParams l=new LinearLayout.LayoutParams(-1,-2);l.topMargin=dp(8);body.addView(b,l);return b;
    }
    private void render(){
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);scroll.setBackgroundColor(BG);
        LinearLayout root=new LinearLayout(this);root.setPadding(dp(22),dp(15),dp(22),dp(18));scroll.addView(root);
        boolean wide=getResources().getConfiguration().screenWidthDp>=560;
        root.setOrientation(wide?LinearLayout.HORIZONTAL:LinearLayout.VERTICAL);
        LinearLayout controls=new LinearLayout(this), library=new LinearLayout(this);
        controls.setOrientation(LinearLayout.VERTICAL);library.setOrientation(LinearLayout.VERTICAL);
        if(wide){
            root.addView(controls,new LinearLayout.LayoutParams(0,-2,1));
            LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-2,1.12f);lp.setMarginStart(dp(22));root.addView(library,lp);
        }else{
            root.addView(controls,new LinearLayout.LayoutParams(-1,-2));
            root.addView(library,new LinearLayout.LayoutParams(-1,-2));
        }
        body=controls;
        scroll.setOnApplyWindowInsetsListener((v,i)->{android.graphics.Insets s=i.getInsets(WindowInsets.Type.systemBars());v.setPadding(s.left,s.top,s.right,s.bottom);return i;});
        setContentView(scroll);scroll.requestApplyInsets();
        TextView stamp=label("V   /   GAME DECK",13,ACCENT,true);stamp.setLetterSpacing(.20f);body.addView(stamp);gap(8);
        TextView hero=label("Velarift",48,INK,true);hero.setLetterSpacing(-.06f);body.addView(hero);
        body.addView(label("Game Mode ringan untuk Android 11 ke atas.",16,SOFT,false));gap(18);
        boolean overlay=Settings.canDrawOverlays(this);
        boolean dnd=getSystemService(NotificationManager.class).isNotificationPolicyAccessGranted();
        boolean notify=android.os.Build.VERSION.SDK_INT<33||checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED;
        if(!overlay || !dnd || !notify){
            body.addView(label("Siapkan izin fitur",19,INK,true));
            if(!overlay) action("Aktifkan panel mengambang",v->open(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:"+getPackageName()))));
            if(!dnd) action("Aktifkan akses Jangan Ganggu",v->open(new Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)));
            if(!notify) action("Izinkan notifikasi sesi dan update",v->requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},10));
            gap(17);
        }
        final int mode=Profiles.sanitize(pref.getInt("profile",0));
        body.addView(label("PROFIL SESI",13,ACCENT,true));
        action(Profiles.NAME[mode]+"  ·  Pilih profil",v->new AlertDialog.Builder(this).setTitle("Profil sesi")
          .setSingleChoiceItems(Profiles.NAME,mode,(dialog,which)->{pref.edit().putInt("profile",which).apply();dialog.dismiss();render();}).setNegativeButton("Batal",null).show());
        body.addView(label(Profiles.DESC[mode],14,SOFT,false));gap(18);
        body=library;
        if(wide){body.setPadding(dp(18),dp(14),dp(18),dp(15));body.setBackground(tile(this,0xff14233a,18));}
        body.addView(label("GAME SAYA",13,ACCENT,true));
        action("+  Tambahkan game",v->pick());
        Set<String> saved=games();
        if(saved.isEmpty()){gap(9);body.addView(label("Belum ada game. Tambahkan dari daftar aplikasi terpasang.",15,SOFT,false));}
        ArrayList<String> ordered=new ArrayList<>(saved);ordered.sort(Comparator.comparing(this::appLabel,String.CASE_INSENSITIVE_ORDER));
        for(String pkg:ordered){
            Button b=action("Mainkan  ·  "+appLabel(pkg),v->launch(pkg));
            b.setOnLongClickListener(v->{new AlertDialog.Builder(this).setMessage("Hapus "+appLabel(pkg)+" dari daftar game?").setNegativeButton("Batal",null).setPositiveButton("Hapus",(d,w)->{Set<String> set=games();set.remove(pkg);pref.edit().putStringSet("games",set).apply();render();}).show();return true;});
        }
        gap(18);body.addView(label("PENGATURAN",13,ACCENT,true));
        toggle("Audio saat masuk game", "sound",true);
        toggle("Periksa rilis baru otomatis","updates",false);
        action("Periksa versi sekarang",v->{ReleaseJob.plan(this,true);Toast.makeText(this,"Pemeriksaan dijadwalkan saat internet tersedia.",Toast.LENGTH_SHORT).show();});
        action("Akhiri sesi aktif",v->stopService(new Intent(this,SessionService.class)));
        gap(8);body.addView(label("Tahan nama game untuk menghapusnya dari daftar. Profil tidak mengubah CPU, GPU, atau FPS game.",13,SOFT,false));
        if(first){first=false;boolean reduce=!android.animation.ValueAnimator.areAnimatorsEnabled();if(!reduce){hero.setAlpha(0);hero.setTranslationY(dp(18));hero.animate().alpha(1).translationY(0).setDuration(520).start();}}
    }
    private void toggle(String title,String key,boolean def){
        Switch s=new Switch(this);s.setText(title);s.setTextColor(INK);s.setTextSize(15);s.setMinHeight(dp(50));s.setChecked(pref.getBoolean(key,def));body.addView(s);
        s.setOnCheckedChangeListener((v,on)->{pref.edit().putBoolean(key,on).apply();if(key.equals("updates")){if(on)ReleaseJob.plan(this,false);else getSystemService(android.app.job.JobScheduler.class).cancel(61);}});
    }
    private Set<String> games(){return new HashSet<>(pref.getStringSet("games",Collections.emptySet()));}
    private String appLabel(String pkg){try{return getPackageManager().getApplicationLabel(getPackageManager().getApplicationInfo(pkg,0)).toString();}catch(PackageManager.NameNotFoundException e){return pkg;}}
    private void pick(){
        Intent i=new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        Map<String,String> map=new HashMap<>();
        for(ResolveInfo r:getPackageManager().queryIntentActivities(i,0)){
            String pkg=r.activityInfo.packageName;if(!pkg.equals(getPackageName()))map.put(pkg,r.loadLabel(getPackageManager()).toString());
        }
        List<String> list=new ArrayList<>(map.keySet());list.sort(Comparator.comparing(map::get,String.CASE_INSENSITIVE_ORDER));
        if(list.isEmpty()){Toast.makeText(this,"Tidak menemukan aplikasi yang bisa dibuka.",Toast.LENGTH_SHORT).show();return;}
        String[] names=new String[list.size()];boolean[] picked=new boolean[list.size()];Set<String> set=games();
        for(int k=0;k<list.size();k++){String pkg=list.get(k);names[k]=map.get(pkg)+"\n"+pkg;picked[k]=set.contains(pkg);}
        new AlertDialog.Builder(this).setTitle("Pilih game").setMultiChoiceItems(names,picked,(d,w,c)->{if(c)set.add(list.get(w));else set.remove(list.get(w));})
        .setPositiveButton("Simpan",(d,w)->{pref.edit().putStringSet("games",set).apply();render();}).setNegativeButton("Batal",null).show();
    }
    private void launch(String pkg){
        Intent target=getPackageManager().getLaunchIntentForPackage(pkg);
        if(target==null){Toast.makeText(this,"Aplikasi sudah tidak tersedia.",Toast.LENGTH_LONG).show();return;}
        openAfterIntro(target,pkg);
    }
    private void openAfterIntro(Intent target,String pkg){
        FrameLayout splash=new FrameLayout(this);splash.setBackgroundColor(BG);
        LinearLayout stack=new LinearLayout(this);stack.setOrientation(1);stack.setGravity(Gravity.CENTER);
        FrameLayout.LayoutParams p=new FrameLayout.LayoutParams(-1,-1);splash.addView(stack,p);
        TextView title=label("V  /  "+appLabel(pkg),29,INK,true);title.setGravity(Gravity.CENTER);stack.addView(title);
        ProgressBar progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);stack.addView(progress,new LinearLayout.LayoutParams(dp(195),dp(8)));progress.setIndeterminate(true);
        setContentView(splash);
        boolean anim=android.animation.ValueAnimator.areAnimatorsEnabled();
        if(anim){title.setAlpha(0);title.setScaleX(.85f);title.setScaleY(.85f);title.animate().alpha(1).scaleX(1).scaleY(1).setDuration(390).start();}
        if(pref.getBoolean("sound",true)){
            try{ToneGenerator t=new ToneGenerator(AudioManager.STREAM_MUSIC,27);t.startTone(ToneGenerator.TONE_PROP_ACK,150);new Handler(Looper.getMainLooper()).postDelayed(t::release,230);}catch(RuntimeException ignored){}
        }
        splash.postDelayed(()->{
            if(isFinishing()||isDestroyed()||!hasWindowFocus())return;
            if(Settings.canDrawOverlays(this)){
                Intent service=new Intent(this,SessionService.class).putExtra("name",appLabel(pkg)).putExtra("profile",pref.getInt("profile",0));
                try{startForegroundService(service);}catch(RuntimeException e){Toast.makeText(this,"Panel tidak bisa dimulai.",Toast.LENGTH_SHORT).show();}
            }
            try{startActivity(target);}catch(RuntimeException e){stopService(new Intent(this,SessionService.class));Toast.makeText(this,"Game tidak bisa dibuka.",Toast.LENGTH_SHORT).show();render();}
        },anim?680:100);
    }
    private void open(Intent i){try{startActivity(i);}catch(ActivityNotFoundException e){Toast.makeText(this,"Pengaturan tidak tersedia di perangkat ini.",Toast.LENGTH_LONG).show();}}
}
