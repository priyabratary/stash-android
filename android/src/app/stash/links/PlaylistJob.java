package app.stash.links;

import android.app.job.*;
import android.content.*;
import org.json.*;
import java.util.concurrent.*;

public final class PlaylistJob extends JobService {
    private static final int JOB=2408;
    private static final ExecutorService worker=Executors.newSingleThreadExecutor();
    private static int epoch;
    private static boolean busy;
    private static final long PERIOD=30L*60*1000;
    private static void signal(SharedPreferences prefs){
        prefs.edit().putLong(Inbox.SIGNAL,prefs.getLong(Inbox.SIGNAL,0)+1).apply();
    }
    private static void schedule(Context c){
        JobScheduler jobs=c.getSystemService(JobScheduler.class);
        if(jobs.getPendingJob(JOB)!=null)return;
        JobInfo job=new JobInfo.Builder(JOB,new ComponentName(c,PlaylistJob.class))
            .setPersisted(true).setPeriodic(PERIOD).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).build();
        try {
            if(jobs.schedule(job)==JobScheduler.RESULT_SUCCESS)return;
        }catch(RuntimeException ignored){}
        Inbox.store(c).edit().putString("error","Background checks unavailable. Reopen Stash or tap Sync now.").apply();
    }
    static synchronized void foreground(Context c){
        SharedPreferences p=Inbox.store(c);
        String id=p.getString("playlist","");
        if(id.isEmpty())return;
        schedule(c);
        // Each visit can follow a new Save in YouTube, including short round-trips.
        // sync() coalesces overlapping requests. No polling while the app is open.
        sync(c,id,null);
    }
    static synchronized String status(Context c){
        SharedPreferences p=Inbox.store(c);
        try{
            return new JSONObject().put("id",p.getString("playlist","")).put("name",p.getString("name",""))
                .put("last",p.getLong("lastSuccess",0)).put("error",p.getString("error","")).put("busy",busy).toString();
        }catch(JSONException e){return "{}";}
    }
    static synchronized void unlink(Context c){
        epoch++;
        busy=false;
        c.getSystemService(JobScheduler.class).cancel(JOB);
        SharedPreferences p=Inbox.store(c);
        p.edit().remove("playlist").remove("name").remove("seen").remove("lastSuccess")
            .remove("attempt").remove("error").apply();
        signal(p);
    }
    static synchronized boolean sync(Context context,String id,Runnable finished){
        if(busy||id==null||!id.matches("PL[a-zA-Z0-9_-]{8,62}"))return false;
        Context c=context.getApplicationContext();
        SharedPreferences p=Inbox.store(c);
        busy=true;
        int request=++epoch;
        p.edit().remove("error").apply();
        signal(p);
        worker.execute(()->{
            String error="";
            try{
                PlaylistFeed feed=PlaylistFeed.load(id);
                synchronized(PlaylistJob.class){
                    if(request!=epoch)return;
                    Inbox.insertFeed(c,feed);
                    schedule(c);
                }
            }catch(PlaylistFeed.NotAvailable e){
                error="YouTube couldn’t share this playlist. Check its link and visibility, or try again later.";
            }catch(Exception e){
                error="Couldn’t read the playlist. Check your connection and try again.";
            }finally{
                synchronized(PlaylistJob.class){
                    if(request==epoch){
                        busy=false;
                        if(!error.isEmpty())p.edit().putString("error",error).apply();
                        signal(p);
                    }
                }
                if(finished!=null)finished.run();
            }
        });
        return true;
    }
    @Override public boolean onStartJob(JobParameters params) {
        String id=Inbox.store(this).getString("playlist","");
        return sync(this,id,()->jobFinished(params,false));
    }
    @Override public boolean onStopJob(JobParameters params){return false;}
}
