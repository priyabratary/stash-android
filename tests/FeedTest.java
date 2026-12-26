package app.stash.links;
public final class FeedTest {
    public static void main(String[] args) throws Exception {
        String id="PL123456789abcde";
        String entry="<entry><yt:videoId>jNQXAC9IVRw</yt:videoId><title>Music &amp; art</title><author><name>Example</name></author></entry>";
        String xml="<feed xmlns:yt='http://www.youtube.com/xml/schemas/2015'><yt:playlistId>"+id+"</yt:playlistId><title>My playlist</title>"+entry+entry+"<entry><yt:videoId>x</yt:videoId></entry></feed>";
        PlaylistFeed f=PlaylistFeed.parse(xml,id);
        assert f.entries.size()==1;
        assert f.title.equals("My playlist");
        assert f.entries.get("jNQXAC9IVRw").title.equals("Music & art");
        assert f.entries.get("jNQXAC9IVRw").author.equals("Example");
        for(String bad: new String[]{xml.replace(id,"PLwrongid000"),"<html/>","<!DOCTYPE feed>"+xml}){
            boolean thrown=false;
            try { PlaylistFeed.parse(bad,id); } catch(Exception expected){thrown=true;}
            assert thrown;
        }
        System.out.println("Feed tests passed");
    }
}
