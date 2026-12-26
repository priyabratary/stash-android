package app.stash.links;

import org.json.JSONObject;
import java.io.*;
import java.net.*;

/** Looks up a public video's title and channel. Only the video ID is sent, always to YouTube. */
final class VideoTitle {
    /** Returns an empty object when offline, private or unavailable. */
    static JSONObject fetch(String id) {
        JSONObject out=new JSONObject();
        if(id==null||!id.matches("[a-zA-Z0-9_-]{11}"))return out;
        HttpURLConnection conn=null;
        try {
            URL url=new URL("https://www.youtube.com/oembed?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3D"+id+"&format=json");
            conn=(HttpURLConnection)url.openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(4500);
            conn.setReadTimeout(4500);
            conn.setUseCaches(false);
            if(conn.getResponseCode()==200) try(InputStream body=conn.getInputStream()){
                ByteArrayOutputStream bytes=new ByteArrayOutputStream();
                byte[] buf=new byte[8192];
                for(int size;(size=body.read(buf))!=-1;){
                    if(bytes.size()+size>64000)throw new IOException("Too large");
                    bytes.write(buf,0,size);
                }
                JSONObject response=new JSONObject(bytes.toString("UTF-8"));
                out.put("title",response.optString("title",""));
                out.put("author",response.optString("author_name",""));
            }
        } catch(Exception ignored) {
            // Saving always works offline. A later launch can retry.
        } finally {if(conn!=null)conn.disconnect();}
        return out;
    }
}
