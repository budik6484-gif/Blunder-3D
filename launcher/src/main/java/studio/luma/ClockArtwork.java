package studio.luma;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.*;
import android.os.BatteryManager;
import java.io.*;
import java.text.SimpleDateFormat;
import java.util.*;

final class ClockArtwork {
    private final Context context;
    private final SharedPreferences prefs;
    private final Typeface font;
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private Bitmap image;
    private String current;

    ClockArtwork(Context c) {
        context = c;
        prefs = c.getSharedPreferences("luma", Context.MODE_PRIVATE);
        font = Typeface.createFromAsset(c.getAssets(), "manrope.ttf");
    }

    void draw(Canvas canvas, boolean clock, boolean glance, int top, int bottom) {
        String wall = prefs.getString("wall","pesisir");
        if (!wall.equals(current)) {
            try (InputStream stream = context.getAssets().open(wall + ".png")) {
                image = BitmapFactory.decodeStream(stream);
                current = wall;
            } catch (IOException ignored) {}
        }
        int w = canvas.getWidth(), h = canvas.getHeight();
        float size = Math.min(w,h*.55f);
        float mid = w/2f;
        if (image == null) canvas.drawColor(0xff101730);
        else {
            float scale = Math.max((float)w/image.getWidth(),(float)h/image.getHeight());
            float x = (w - image.getWidth()*scale)/2, y = (h - image.getHeight()*scale)/2;
            paint.clearShadowLayer();
            paint.setColor(Color.WHITE);
            canvas.drawBitmap(image,null,new RectF(x,y,w-x,h-y),paint);
        }
        if (!clock) return;
        String position = prefs.getString("position","top");
        float anchor = "center".equals(position) ? .5f : "low".equals(position) ? .71f : .21f;
        float baseline = top + (h-top-bottom)*anchor;
        boolean h12 = prefs.getBoolean("h12",false);
        String face = prefs.getString("face","bold");
        Locale locale = Locale.forLanguageTag("id-ID");
        Date now = new Date();
        String time = new SimpleDateFormat(h12 ? "h:mm" : "HH:mm",Locale.US).format(now);
        paint.setTextAlign(Paint.Align.CENTER);
        paint.setShadowLayer(size*.035f,0,4,0x77001643);
        paint.setColor(0xfff6fbff);
        paint.setTypeface(Typeface.create(font,640,false));
        paint.setTextSize(size*.047f);
        paint.setLetterSpacing(0);
        canvas.drawText(new SimpleDateFormat("EEEE, d MMMM",locale).format(now),mid,baseline-size*.24f,paint);
        paint.setTypeface("serif".equals(face) ? Typeface.SERIF :
                Typeface.create(font, "light".equals(face) ? 250 : 750, false));
        paint.setTextSize(size*.285f);
        paint.setLetterSpacing(-.066f);
        canvas.drawText(time,mid-(h12 ? size*.046f : 0),baseline,paint);
        paint.setLetterSpacing(0);
        paint.setTypeface(Typeface.create(font,650,false));
        paint.setTextSize(size*.043f);
        if (h12) {
            canvas.drawText(new SimpleDateFormat("a",Locale.US).format(now),mid+size*.35f,baseline,paint);
        }
        if (!glance) return;

        int power = context.getSystemService(BatteryManager.class).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);
        float radius = size*.048f;
        float centerY = baseline + size*.104f;
        paint.setTextSize(size*.036f);
        String text = "Luma OS" + (power >= 0 && power <= 100 ? "   ·   " + power + "%" : "");
        float width = paint.measureText(text)/2+radius;
        paint.clearShadowLayer();
        paint.setColor(0x55203458);
        canvas.drawRoundRect(mid-width,centerY-radius,mid+width,centerY+radius,radius,radius,paint);
        paint.setColor(Color.WHITE);
        canvas.drawText(text,mid,centerY+size*.013f,paint);
        float base = h-bottom-size*.078f;
        paint.setShadowLayer(12,0,2,0xcc000000);
        canvas.drawText("Usap ke atas atau ketuk untuk lanjut",mid,base,paint);
        paint.setStrokeWidth(size*.008f);
        paint.setStrokeCap(Paint.Cap.ROUND);
        canvas.drawLine(mid-size*.024f,base-size*.084f,mid,base-size*.105f,paint);
        canvas.drawLine(mid,base-size*.105f,mid+size*.024f,base-size*.084f,paint);
    }
}
