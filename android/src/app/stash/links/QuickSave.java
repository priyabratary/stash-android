package app.stash.links;

import android.app.Activity;
import android.content.*;
import android.content.res.Configuration;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.text.TextUtils;
import android.view.*;
import android.view.accessibility.AccessibilityManager;
import android.webkit.*;
import android.widget.*;
import org.json.JSONObject;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Saves first, then shows the suggested folder on a small card. Tapping another folder moves the link. */
public class QuickSave extends Activity {
    private final Map<String,TextView> chips=new LinkedHashMap<>();
    private final ExecutorService lookup=Executors.newSingleThreadExecutor();
    private final Runnable close=this::finish;
    private boolean handled, chosen, looked;
    private LinearLayout card;
    private TextView status, detail;
    private HorizontalScrollView picker;
    private WebView sorter;
    private String url, hint="";
    private int ink, muted, surface, line;

    private int dp(int n){return Math.round(getResources().getDisplayMetrics().density*n);}
    private void closeIn(int ms){
        if(Build.VERSION.SDK_INT>=29)
            ms=getSystemService(AccessibilityManager.class).getRecommendedTimeoutMillis(ms,
                AccessibilityManager.FLAG_CONTENT_TEXT|AccessibilityManager.FLAG_CONTENT_CONTROLS);
        card.removeCallbacks(close);
        card.postDelayed(close,ms);
    }
    private GradientDrawable shape(int color,int radius,int stroke){
        GradientDrawable d=new GradientDrawable();
        d.setCornerRadius(dp(radius));
        d.setColor(color);
        d.setStroke(dp(1),stroke);
        return d;
    }
    private TextView label(int size,int color){
        TextView t=new TextView(this);
        t.setTextSize(size);
        t.setTextColor(color);
        t.setSingleLine(true);
        t.setEllipsize(TextUtils.TruncateAt.END);
        return t;
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        setResult(RESULT_CANCELED);
        String theme=getSharedPreferences("appearance",MODE_PRIVATE).getString("theme","system");
        boolean night=theme.equals("system")
            ?(getResources().getConfiguration().uiMode&Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES
            :theme.equals("dark");
        ink=night?0xfff3f5fb:0xff181923;
        muted=night?0xffa7aebf:0xff696c79;
        surface=night?0xff1a1d26:0xffffffff;
        line=night?0xff333844:0xffdfe2ea;

        card=new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(0,dp(16),0,dp(16));
        card.setBackground(shape(surface,22,line));
        card.setElevation(dp(8));
        status=label(17,ink);
        status.setTypeface(null,Typeface.BOLD);
        status.setText("Saving link…");
        status.setPadding(dp(18),0,dp(18),0);
        card.addView(status);
        detail=label(14,muted);
        detail.setPadding(dp(18),dp(2),dp(18),0);
        detail.setVisibility(View.GONE);
        card.addView(detail);
        LinearLayout row=new LinearLayout(this);
        row.setPadding(dp(14),0,dp(14),0);
        for(Map.Entry<String,String> folder:QuickOptions.folders(this).entrySet()){
            TextView chip=label(15,ink);
            chip.setText(folder.getValue());
            chip.setGravity(Gravity.CENTER);
            chip.setMinHeight(dp(48));
            chip.setMaxWidth(dp(190));
            chip.setPadding(dp(16),0,dp(16),0);
            chip.setOnClickListener(v -> choose(folder.getKey(),folder.getValue()));
            chips.put(folder.getKey(),chip);
            LinearLayout.LayoutParams space=new LinearLayout.LayoutParams(-2,dp(48));
            space.setMargins(dp(4),0,dp(4),0);
            row.addView(chip,space);
        }
        mark(null);
        picker=new HorizontalScrollView(this);
        picker.setHorizontalScrollBarEnabled(false);
        picker.setClipToPadding(false);
        picker.setPadding(0,dp(14),0,0);
        picker.addView(row);
        picker.setVisibility(View.GONE);
        card.addView(picker);
        // Leave room for the card's shadow.
        FrameLayout frame=new FrameLayout(this);
        frame.setPadding(dp(12),dp(12),dp(12),dp(14));
        frame.setClipToPadding(false);
        frame.addView(card,-1,-2);
        setContentView(frame);

        Window window=getWindow();
        // YouTube or Chrome stays usable. The first touch outside also dismisses the card.
        window.addFlags(WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL|WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH);
        window.setGravity(Gravity.BOTTOM|Gravity.CENTER_HORIZONTAL);
        window.setLayout(Math.min(getResources().getDisplayMetrics().widthPixels,dp(464)),-2);
    }
    @Override public boolean onTouchEvent(MotionEvent event){
        if(event.getActionMasked()==MotionEvent.ACTION_OUTSIDE){finish();return true;}
        return super.onTouchEvent(event);
    }
    @Override public boolean dispatchTouchEvent(MotionEvent event){
        // Don't close while someone is scrolling through folders.
        if(event.getActionMasked()!=MotionEvent.ACTION_OUTSIDE&&picker.getVisibility()==View.VISIBLE)closeIn(5000);
        return super.dispatchTouchEvent(event);
    }
    @Override protected void onDestroy(){
        card.removeCallbacks(close);
        lookup.shutdownNow();
        if(sorter!=null){sorter.destroy();sorter=null;}
        super.onDestroy();
    }
    @Override public void onWindowFocusChanged(boolean focused){
        super.onWindowFocusChanged(focused);
        if(!focused||handled||isFinishing())return;
        handled=true;
        boolean selected=this instanceof Selection;
        boolean shared=this instanceof ShareTarget;
        String result=selected?"Select a web address first":"Copy a web address first";
        boolean saved=false;
        try {
            CharSequence text=null;
            String subject="";
            if(shared){
                Intent request=getIntent();
                if(!Intent.ACTION_SEND.equals(request.getAction())
                        ||(request.getFlags()&Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY)!=0){finish();return;}
                text=request.getCharSequenceExtra(Intent.EXTRA_TEXT);
                if(text==null&&request.getClipData()!=null&&request.getClipData().getItemCount()>0)
                    text=request.getClipData().getItemAt(0).getText();
                if(text==null||text.length()>64000){show("Share a link to save it",false);return;}
                String title=request.getStringExtra(Intent.EXTRA_SUBJECT);
                if(title==null)title=request.getStringExtra(Intent.EXTRA_TITLE);
                if(title!=null)subject=title.substring(0,Math.min(180,title.length()));
            }else if(selected) {
                if(Intent.ACTION_PROCESS_TEXT.equals(getIntent().getAction()))
                    text=getIntent().getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT);
            } else {
                // Only the private activity launched by our Quick Settings tile reads the clipboard.
                ClipData c=getSystemService(ClipboardManager.class).getPrimaryClip();
                if(c!=null && c.getItemCount()>0){
                    ClipData.Item item=c.getItemAt(0);
                    text=item.getText();
                    if(text==null&&item.getUri()!=null)text=item.getUri().toString();
                }
            }
            url=link(text);
            if(shared&&!ShareLink.canSaveDirectly(url)){
                // Send playlist setup and unrecognized text to the full interface.
                Intent open=new Intent(this,MainActivity.class).setAction(Intent.ACTION_SEND).setType("text/plain")
                    .putExtra(Intent.EXTRA_TEXT,text.toString()).putExtra(Intent.EXTRA_SUBJECT,subject);
                startActivity(open);
                finish();
                return;
            }
            if(shared&&subject.isEmpty())subject=ShareLink.title(text.toString(),url);
            if(url!=null){
                hint=subject;
                result=Inbox.capture(this,url,subject);
                saved=result.startsWith("Saved")||result.startsWith("Already");
            }
        } catch(Exception ignored){result="Couldn’t save. Try Paste link in Stash.";}
        show(result,saved);
        // The link is already safe, so sorting can start after the card has been drawn.
        if(saved)card.post(this::startSorter);
    }
    private void show(String message,boolean saved){
        status.setText(message);
        status.announceForAccessibility(message);
        if(saved){
            describe(hint.isEmpty()?Uri.parse(url).getHost():hint);
            picker.setVisibility(View.VISIBLE);
        }
        closeIn(saved?5000:1500);
    }
    private void describe(String title){
        detail.setText(title);
        detail.setVisibility(TextUtils.isEmpty(title)?View.GONE:View.VISIBLE);
    }
    private void mark(String folder){
        for(Map.Entry<String,TextView> entry:chips.entrySet()){
            boolean on=entry.getKey().equals(folder);
            TextView chip=entry.getValue();
            chip.setSelected(on);
            chip.setTextColor(on?surface:ink);
            chip.setTypeface(null,on?Typeface.BOLD:Typeface.NORMAL);
            chip.setBackground(shape(on?ink:surface,14,on?ink:line));
            if(on&&picker!=null)picker.post(()->picker.requestChildRectangleOnScreen((View)chip.getParent(),
                new android.graphics.Rect(chip.getLeft(),0,chip.getRight(),chip.getHeight()),false));
        }
    }
    private void choose(String folder,String name){
        chosen=true;
        boolean moved=false;
        try{moved=Inbox.choose(this,url,folder);}catch(Exception ignored){}
        if(moved)mark(folder);
        String message=moved?"Saved to "+name:"Couldn’t move. Use Edit or move in Stash.";
        status.setText(message);
        status.announceForAccessibility(message);
        closeIn(moved?1000:2500);
    }
    /** Uses the library's own sorting rules. If WebView is unavailable the link stays saved and sorts later. */
    private void startSorter(){
        if(isFinishing()||isDestroyed())return;
        try{
            String rules;
            try(InputStream in=getAssets().open("quick.js")){
                ByteArrayOutputStream bytes=new ByteArrayOutputStream();
                byte[] buf=new byte[8192];
                for(int size;(size=in.read(buf))!=-1;)bytes.write(buf,0,size);
                rules=bytes.toString("UTF-8");
            }
            sorter=new WebView(this);
            sorter.getSettings().setJavaScriptEnabled(true);
            sorter.getSettings().setAllowFileAccess(false);
            sorter.getSettings().setAllowContentAccess(false);
            sorter.getSettings().setBlockNetworkLoads(true);
            sorter.setWebViewClient(new WebViewClient(){
                private boolean ready;
                @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
                @Override public void onPageFinished(WebView v,String page){
                    if(ready||sorter==null)return;
                    ready=true;
                    sorter.evaluateJavascript(rules,done -> sort("",""));
                }
            });
            sorter.loadDataWithBaseURL("https://stash.localhost/","<!doctype html>","text/html","UTF-8",null);
        }catch(Exception unavailable){sorter=null;}
    }
    private void sort(String title,String author){
        if(sorter==null||isFinishing())return;
        try{
            JSONObject input=new JSONObject().put("url",url).put("hint",hint).put("title",title).put("author",author);
            sorter.evaluateJavascript("StashQuick.sort("+input+")",raw -> {
                if(isFinishing()||isDestroyed()||raw==null||raw.equals("null"))return;
                try{suggest(new JSONObject(raw));}catch(Exception ignored){}
            });
        }catch(Exception ignored){}
    }
    private void suggest(JSONObject found)throws Exception {
        String folder=found.getString("folder"), video=found.optString("video","");
        boolean search=!video.isEmpty()&&!looked&&QuickOptions.lookup(this);
        // Without a title a video only looks generic, so wait for the lookup before naming a folder.
        boolean waiting=search&&folder.equals("web");
        describe(waiting&&hint.isEmpty()?"Finding the video title…":found.getString("title"));
        TextView chip=chips.get(folder);
        if(!chosen&&!waiting&&chip!=null){
            mark(folder);
            status.setText("Saved to "+chip.getText());
            closeIn(5000);
        }
        if(!search)return;
        looked=true;
        lookup.execute(() -> {
            JSONObject info=VideoTitle.fetch(video);
            String title=info.optString("title",""), author=info.optString("author","");
            if(!title.isEmpty())try{Inbox.describe(this,url,title,author);}catch(Exception ignored){}
            runOnUiThread(() -> sort(title,author));
        });
    }
    private static String link(CharSequence raw) {
        if(raw==null||raw.length()>64000)return null;
        String text=raw.toString().trim();
        Matcher match=Pattern.compile("(?i)https?://[^\\s<>\"]+").matcher(text);
        String address;
        if(match.find()){
            address=match.group();
            if(!text.equals(address))address=address.replaceFirst("[,.!;]+$","");
        } else if(text.matches("(?i)(?:[\\p{L}0-9_-]+\\.)+[\\p{L}]{2,}(?::[0-9]+)?(?:[/?#][^\\s<>\"]*)?")) {
            address="https://"+text;
        } else return null;
        if(address.length()>12000||address.contains("\\"))return null;
        Uri u=Uri.parse(address);
        if(u.getHost()==null || u.getHost().isEmpty()||u.getUserInfo()!=null)return null;
        return address;
    }
}
