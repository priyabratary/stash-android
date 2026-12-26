package app.stash.links;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.*;
import java.util.*;

/** Folder names and the title lookup choice, copied from the library whenever they change. */
final class QuickOptions {
    private static final String BASE="[{\"id\":\"music\",\"name\":\"Music\"},{\"id\":\"web\",\"name\":\"Websites\"},"
        +"{\"id\":\"ai\",\"name\":\"AI\"},{\"id\":\"fx\",\"name\":\"Effects\"}]";
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences("quick",Context.MODE_PRIVATE);}

    static void save(Context c,String raw){
        try{
            JSONObject options=new JSONObject(raw);
            prefs(c).edit().putString("folders",options.getJSONArray("folders").toString())
                .putBoolean("lookup",options.getBoolean("lookup")).apply();
        }catch(JSONException ignored){}
    }
    /** Folder names by ID, in library order. */
    static Map<String,String> folders(Context c){
        Map<String,String> all=new LinkedHashMap<>();
        for(String raw:new String[]{prefs(c).getString("folders",BASE),BASE}){
            try{
                JSONArray list=new JSONArray(raw);
                for(int i=0;i<list.length();i++)all.put(list.getJSONObject(i).getString("id"),list.getJSONObject(i).getString("name"));
                if(!all.isEmpty())return all;
            }catch(JSONException invalid){all.clear();}
        }
        return all;
    }
    /** Stays off until the library has confirmed the user's setting. */
    static boolean lookup(Context c){return prefs(c).getBoolean("lookup",false);}
}
