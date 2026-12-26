package app.stash.links;

import java.net.URI;
import java.util.Locale;

/** Route YouTube playlist invitations to the library for confirmation. */
final class ShareLink {
    static boolean canSaveDirectly(String url){
        if(url==null||url.length()>12000)return false;
        try{
            URI uri=new URI(url);
            if(!("http".equalsIgnoreCase(uri.getScheme())||"https".equalsIgnoreCase(uri.getScheme()))
                    ||uri.getHost()==null||uri.getUserInfo()!=null||uri.getPort()>65535)return false;
            String host=uri.getHost().toLowerCase(Locale.ROOT);
            if(host.equals("youtube.com")||host.endsWith(".youtube.com")||
                    host.equals("youtube-nocookie.com")||host.endsWith(".youtube-nocookie.com")){
                String query=uri.getQuery();
                if(query!=null&&query.matches("(?s)(?:.*&)?list=[^&]+(?:&.*)?")
                        &&!query.matches("(?s)(?:.*&)?v=[a-zA-Z0-9_-]{11}(?:&.*)?")
                        &&!uri.getPath().matches("/(shorts|live|embed)/.+"))return false;
            }
            return true;
        }catch(Exception invalid){return false;}
    }
    static String title(String text,String url){
        int index=text.indexOf(url);
        if(index<=0)return "";
        String title=text.substring(0,index).trim();
        return title.length()<=180?title:"";
    }
}
