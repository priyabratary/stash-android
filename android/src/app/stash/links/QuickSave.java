package app.stash.links;

import android.app.Activity;
import android.content.*;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.TextView;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class QuickSave extends Activity {
    private boolean handled;
    private TextView status;
    private int dp(int n){return Math.round(getResources().getDisplayMetrics().density*n);}
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        setResult(RESULT_CANCELED);
        status=new TextView(this);
        status.setTextSize(16);
        status.setTextColor(0xffffffff);
        status.setText("Saving link…");
        status.setGravity(Gravity.CENTER);
        status.setPadding(dp(20),dp(14),dp(20),dp(14));
        GradientDrawable pill=new GradientDrawable();
        pill.setCornerRadius(dp(18));
        pill.setColor(0xff20212e);
        status.setBackground(pill);
        setContentView(status);
        getWindow().setGravity(Gravity.BOTTOM|Gravity.CENTER_HORIZONTAL);
        getWindow().getAttributes().y=dp(92);
        getWindow().setLayout(-2,-2);
        status.setOnClickListener(v -> finish());
    }
    @Override public void onWindowFocusChanged(boolean focused){
        super.onWindowFocusChanged(focused);
        if(!focused||handled||isFinishing())return;
        handled=true;
        boolean selected=this instanceof Selection;
        boolean shared=this instanceof ShareTarget;
        String result=selected?"Select a web address first":"Copy a web address first";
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
                if(text==null||text.length()>64000){status.setText("Share a link to save it");status.postDelayed(this::finish,1200);return;}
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
            String url=link(text);
            if(shared&&!ShareLink.canSaveDirectly(url)){
                // Send playlist setup and unrecognized text to the full interface.
                Intent open=new Intent(this,MainActivity.class).setAction(Intent.ACTION_SEND).setType("text/plain")
                    .putExtra(Intent.EXTRA_TEXT,text.toString()).putExtra(Intent.EXTRA_SUBJECT,subject);
                startActivity(open);
                finish();
                return;
            }
            if(shared&&subject.isEmpty())subject=ShareLink.title(text.toString(),url);
            if(url!=null)result=Inbox.capture(this,url,subject);
        } catch(Exception ignored){result="Couldn’t save. Try Paste link in Stash.";}
        status.setText(result);
        status.announceForAccessibility(result);
        status.postDelayed(this::finish, result.startsWith("Saved")?800:1500);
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
