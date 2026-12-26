package app.stash.links;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.*;
import java.util.*;

/** Jobs and quick actions never overwrite the UI's live library. It acknowledges a batch only after its atomic save. */
final class Inbox {
    static final String SIGNAL="revision";
    private static final int MAX_QUEUE=5000;
    static SharedPreferences store(Context context){
        return context.getSharedPreferences("stash-inbox",Context.MODE_PRIVATE);
    }
    private static JSONArray queue(SharedPreferences p)throws JSONException {
        return new JSONArray(p.getString("pending","[]"));
    }
    private static SharedPreferences.Editor saveQueue(SharedPreferences p,JSONArray arr){
        return p.edit().putString("pending",arr.toString()).putLong(SIGNAL,p.getLong(SIGNAL,0)+1);
    }
    static synchronized String capture(Context c,String url)throws JSONException {
        return capture(c,url,"");
    }
    static synchronized String capture(Context c,String url,String hint)throws JSONException {
        SharedPreferences p=store(c);
        JSONArray arr=queue(p);
        for(int i=0;i<arr.length();i++)if(url.equals(arr.getJSONObject(i).optString("url")))return "Already saved to Stash";
        if(arr.length()>=MAX_QUEUE)return "Open Stash to finish importing";
        arr.put(new JSONObject().put("id",UUID.randomUUID().toString()).put("url",url)
            .put("hint",hint).put("time",System.currentTimeMillis()));
        return saveQueue(p,arr).commit()?"Saved to Stash":"Couldn’t save. Check available space.";
    }
    /** Keep a looked-up video title with the waiting link. */
    static synchronized void describe(Context c,String url,String title,String author)throws JSONException {
        SharedPreferences p=store(c);
        JSONArray arr=queue(p);
        for(int i=0;i<arr.length();i++){
            JSONObject item=arr.getJSONObject(i);
            if(!url.equals(item.optString("url")))continue;
            item.put("title",title).put("author",author);
            p.edit().putString("pending",arr.toString()).commit();
            return;
        }
    }
    /** Record a chosen folder. If the library already imported the link, queue the choice so it moves there. */
    static synchronized boolean choose(Context c,String url,String folder)throws JSONException {
        SharedPreferences p=store(c);
        JSONArray arr=queue(p);
        JSONObject item=null;
        for(int i=0;i<arr.length()&&item==null;i++)if(url.equals(arr.getJSONObject(i).optString("url")))item=arr.getJSONObject(i);
        if(item==null){
            if(arr.length()>=MAX_QUEUE)return false;
            item=new JSONObject().put("id",UUID.randomUUID().toString()).put("url",url).put("time",System.currentTimeMillis());
            arr.put(item);
        }
        item.put("folder",folder);
        return saveQueue(p,arr).commit();
    }
    static synchronized String peek(Context context) {
        try {
            JSONArray all=queue(store(context)), first=new JSONArray();
            for(int i=0;i<Math.min(80,all.length());i++)first.put(all.get(i));
            return first.toString();
        }catch(JSONException e){return "[]";}
    }
    static synchronized boolean acknowledge(Context c,String ids){
        try{
            SharedPreferences p=store(c);
            JSONArray all=queue(p), keep=new JSONArray(), done=new JSONArray(ids);
            Set<String> finished=new HashSet<>();
            for(int i=0;i<done.length();i++)finished.add(done.getString(i));
            for(int i=0;i<all.length();i++){
                JSONObject item=all.getJSONObject(i);
                if(!finished.contains(item.getString("id")))keep.put(item);
            }
            return p.edit().putString("pending",keep.toString()).commit();
        }catch(JSONException e){return false;}
    }
    static synchronized void insertFeed(Context c,PlaylistFeed feed)throws Exception {
        SharedPreferences p=store(c);
        boolean same=feed.id.equals(p.getString("playlist",""));
        Set<String> seen=new HashSet<>();
        if(same)seen.addAll(p.getStringSet("seen",Collections.emptySet()));
        JSONArray arr=queue(p);
        long time=System.currentTimeMillis();
        for(PlaylistFeed.Video v:feed.entries.values()){
            if(!seen.add(v.id))continue;
            if(arr.length()>=MAX_QUEUE)throw new java.io.IOException("Queue full");
            arr.put(new JSONObject().put("id",UUID.randomUUID().toString())
                .put("url","https://www.youtube.com/watch?v="+v.id)
                .put("title",v.title).put("author",v.author).put("time",time--).put("video",v.id));
        }
        if(!saveQueue(p,arr).putString("playlist",feed.id).putString("name",feed.title)
            .putStringSet("seen",seen).putLong("lastSuccess",System.currentTimeMillis()).remove("error").commit())
            throw new java.io.IOException("Could not save");
    }
}
