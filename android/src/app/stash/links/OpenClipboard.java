package app.stash.links;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.*;
import android.os.PersistableBundle;
import org.json.JSONObject;

/** One foreground check per visit. No clipboard listener, worker, or access to Gboard history. */
final class OpenClipboard {
    private static final String ENABLED="enabled", SEEN="lastHandled";
    private static final String OUR_LABEL="Stash saved link";
    private final SharedPreferences prefs;
    private String pending;
    private long pendingTime;

    OpenClipboard(Context context) {
        prefs=context.getSharedPreferences("open_clip",Context.MODE_PRIVATE);
    }
    boolean enabled(){return prefs.getBoolean(ENABLED,true);}
    synchronized void setEnabled(boolean enabled){
        if(!enabled)pending=null;
        prefs.edit().putBoolean(ENABLED,enabled).apply();
    }
    static ClipData copiedByStash(String url){return ClipData.newPlainText(OUR_LABEL,url);}
    private boolean eligible(ClipDescription d){
        if(d==null || !d.hasMimeType("text/*") || OUR_LABEL.contentEquals(d.getLabel()==null?"":d.getLabel()))return false;
        PersistableBundle extras=d.getExtras();
        if(extras!=null&&extras.getBoolean("android.content.extra.IS_SENSITIVE",false))return false;
        return d.getTimestamp()==0 || d.getTimestamp()!=prefs.getLong(SEEN,0);
    }

    // Only called by MainActivity after Android grants it input focus.
    synchronized boolean check(Activity activity) {
        pending=null;
        if(!enabled() || !activity.hasWindowFocus() || activity.isFinishing()
                || activity.getSystemService(KeyguardManager.class).isDeviceLocked())return false;
        try{
            ClipboardManager manager=activity.getSystemService(ClipboardManager.class);
            if(!eligible(manager.getPrimaryClipDescription()))return false;
            ClipData clip=manager.getPrimaryClip();
            if(clip==null||clip.getItemCount()!=1||!eligible(clip.getDescription()))return false;
            ClipData.Item item=clip.getItemAt(0);
            CharSequence chars=item.getText();
            if(chars==null&&item.getUri()!=null)chars=item.getUri().toString();
            if(chars==null||chars.length()>12000)return false;
            String text=chars.toString().trim();
            if(!(text.regionMatches(true,0,"https://",0,8)||text.regionMatches(true,0,"http://",0,7)))return false;
            for(int i=0;i<text.length();i++)if(Character.isWhitespace(text.charAt(i))||Character.isISOControl(text.charAt(i)))return false;
            pendingTime=clip.getDescription().getTimestamp();
            if(pendingTime==0){
                // Fallback for devices without clipboard timestamps. Do not persist another copy of the URL.
                pendingTime=-1L-Integer.toUnsignedLong(text.hashCode());
                if(pendingTime==prefs.getLong(SEEN,0))return false;
            }
            pending=new JSONObject().put("url",text).put("stamp",Long.toString(pendingTime)).toString();
            return true;
        }catch(Exception unavailable){return false;}
    }
    synchronized String read(){return pending;}
    synchronized void acknowledge(String stamp){
        if(pending==null || !Long.toString(pendingTime).equals(stamp))return;
        prefs.edit().putLong(SEEN,pendingTime).apply();
        pending=null;
    }
}
