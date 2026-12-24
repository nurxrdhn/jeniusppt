package online.jeniusppt.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ComponentName;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.animation.DecelerateInterpolator;
import android.widget.*;
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsCallback;
import androidx.browser.customtabs.CustomTabsServiceConnection;
import androidx.browser.customtabs.CustomTabsSession;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;
import java.util.Arrays;

public class MainActivity extends Activity {
 private final Handler handler=new Handler(Looper.getMainLooper());
 private final Uri target=Uri.parse("https://www.jeniusppt.online/?source=android");
 private CustomTabsSession session;
 private CustomTabsServiceConnection connection;
 private boolean bound=false,opened=false,rendered=false;
 private ImageView logo;
 private TextView text,subtitle;
 private ProgressBar progress;
 private int dp(float x){return (int)(x*getResources().getDisplayMetrics().density+0.5f);}

 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  getWindow().setStatusBarColor(Color.rgb(20,5,10));getWindow().setNavigationBarColor(Color.rgb(20,5,10));
  LinearLayout wrap=new LinearLayout(this);wrap.setOrientation(LinearLayout.VERTICAL);wrap.setGravity(Gravity.CENTER);wrap.setPadding(dp(24),dp(24),dp(24),dp(24));
  GradientDrawable bg=new GradientDrawable(GradientDrawable.Orientation.TL_BR,new int[]{Color.rgb(20,5,10),Color.rgb(62,7,22),Color.rgb(19,5,10)});wrap.setBackground(bg);
  logo=new ImageView(this);logo.setImageResource(R.drawable.jp_logo);logo.setScaleType(ImageView.ScaleType.FIT_CENTER);logo.setContentDescription("Jenius PPT");
  LinearLayout.LayoutParams iconParams=new LinearLayout.LayoutParams(dp(164),dp(164));iconParams.bottomMargin=dp(28);wrap.addView(logo,iconParams);
  text=new TextView(this);text.setText("JeniusPPT");text.setTextColor(Color.WHITE);text.setTypeface(Typeface.create("sans-serif-medium",Typeface.BOLD));text.setTextSize(35);text.setGravity(Gravity.CENTER);wrap.addView(text);
  subtitle=new TextView(this);subtitle.setText("Presentasi dan pembelajaran interaktif");subtitle.setTextColor(Color.rgb(224,191,201));subtitle.setTextSize(13);subtitle.setGravity(Gravity.CENTER);LinearLayout.LayoutParams sp=new LinearLayout.LayoutParams(-1,-2);sp.topMargin=dp(10);sp.bottomMargin=dp(25);wrap.addView(subtitle,sp);
  progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);progress.setMax(100);progress.setProgressTintList(android.content.res.ColorStateList.valueOf(Color.rgb(255,62,89)));wrap.addView(progress,new LinearLayout.LayoutParams(dp(110),dp(3)));
  setContentView(wrap);
  logo.setAlpha(0f);logo.setScaleX(.45f);logo.setScaleY(.45f);logo.setRotationY(-30f);logo.setTranslationY(dp(25));logo.animate().alpha(1f).scaleX(1f).scaleY(1f).rotationY(0).translationY(0).setDuration(1650).setInterpolator(new DecelerateInterpolator(1.8f)).start();
  text.setAlpha(0);text.setTranslationY(dp(12));text.animate().alpha(1).translationY(0).setStartDelay(740).setDuration(750).start();
  subtitle.setAlpha(0);subtitle.animate().alpha(1).setStartDelay(1040).setDuration(650).start();
  android.animation.ObjectAnimator.ofInt(progress,"progress",0,100).setDuration(2300).start();
  connectBrowser();
  handler.postDelayed(this::launch,2500);
 }
 private void connectBrowser(){
  try{
   String pkg=CustomTabsClient.getPackageName(this,null);
   if(pkg==null)return;
   connection=new CustomTabsServiceConnection(){
    @Override public void onCustomTabsServiceConnected(ComponentName component,CustomTabsClient client){
     client.warmup(0);session=client.newSession(new CustomTabsCallback());if(session!=null)session.mayLaunchUrl(target,null,null);
    }
    @Override public void onServiceDisconnected(ComponentName name){session=null;}
   };
   bound=CustomTabsClient.bindCustomTabsService(this,pkg,connection);
  }catch(Exception ignored){session=null;}
 }
 private void launch(){
  if(opened||isFinishing())return;opened=true;
  try{
   TrustedWebActivityIntentBuilder builder=new TrustedWebActivityIntentBuilder(target);
   builder.setAdditionalTrustedOrigins(Arrays.asList("https://jeniusppt.vercel.app"));
   if(session!=null)builder.build(session).launchTrustedWebActivity(this);
   else builder.buildCustomTabsIntent().launchUrl(this,target);
   finish();
  }catch(Exception e){
   try{startActivity(new Intent(Intent.ACTION_VIEW,target));finish();}
   catch(Exception ex){opened=false;progress.setVisibility(View.GONE);new AlertDialog.Builder(this).setTitle("Browser diperlukan").setMessage("Pasang atau aktifkan browser Android untuk membuka Jenius PPT. Login Google dilakukan melalui browser resmi.").setPositiveButton("Coba lagi",(d,w)->{connectBrowser();handler.postDelayed(this::launch,500);}).setNegativeButton("Tutup",(d,w)->finish()).show();}
  }
 }
 @Override protected void onDestroy(){handler.removeCallbacksAndMessages(null);if(bound&&connection!=null)try{unbindService(connection);}catch(Exception ignored){}super.onDestroy();}
}
