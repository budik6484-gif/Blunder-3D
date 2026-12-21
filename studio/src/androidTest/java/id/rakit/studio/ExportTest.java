package id.rakit.studio;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.TimeUnit;

/** Runs only inside the separate instrumentation APK on a clean emulator. */
public final class ExportTest extends Instrumentation {
    String mode;
    Studio studio;
    @Override public void onCreate(Bundle args) {
        super.onCreate(args);
        mode=args.getString("format");
        start();
    }
    String evaluate(String script) throws Exception {
        ArrayBlockingQueue<String> result=new ArrayBlockingQueue<>(1);
        runOnMainSync(()->studio.web.evaluateJavascript(script, text->result.offer(String.valueOf(text))));
        return result.poll(8,TimeUnit.SECONDS);
    }
    @Override public void onStart() {
        Bundle result=new Bundle();
        try {
            if (!mode.matches("apk|zip|aab")) throw new IllegalArgumentException(mode);
            Intent launch=new Intent(getTargetContext(),Studio.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TASK);
            studio=(Studio)startActivitySync(launch);
            for (int i=0;i<60;i++) {
                if ("true".equals(evaluate("!!(typeof port !== 'undefined' && port && document.getElementById('splash').hidden)"))) break;
                SystemClock.sleep(500);
            }
            if (!"true".equals(evaluate("document.querySelector('#projects button').click(); !document.getElementById('editor').hidden")))
                throw new AssertionError("Could not open saved project");
            SystemClock.sleep(700);
            String action=mode.equals("apk") ? "$('#run').click()" :
                "$('#export').click(); $('[data-out="+mode+"]').click()";
            if (!"true".equals(evaluate(action+"; busy"))) throw new AssertionError("Export not queued");
            for (int i=0;i<90;i++) {
                boolean[] ready={false};
                runOnMainSync(()->ready[0]=studio.pending!=null && studio.pending.getName().endsWith("."+mode));
                if (ready[0]) {
                    SystemClock.sleep(1500);
                    result.putString("output",studio.pending.getName());
                    finish(Activity.RESULT_OK,result);
                    return;
                }
                SystemClock.sleep(400);
            }
            throw new AssertionError("No export: "+evaluate("document.getElementById('toast').textContent"));
        } catch(Throwable error) {
            result.putString("error",Log.getStackTraceString(error));
            finish(Activity.RESULT_CANCELED,result);
        }
    }
}
