package app.stash.links;

public final class ShareTest {
    public static void main(String[] args){
        String playlist="list=PL123456789abc";
        for(String link:new String[]{"https://example.org/", "https://youtu.be/abcdefghijk?si=123",
            "https://www.youtube.com/watch?v=abcdefghijk&"+playlist,
            "https://youtube.com/watch?"+playlist+"&v=abcdefghijk",
            "https://youtube.com/shorts/abcdefghijk?"+playlist,
            "https://example.com/books?"+playlist,"https://www.example.com:8080/page#top"})
            assert ShareLink.canSaveDirectly(link):link;
        for(String link:new String[]{null,"","javascript:alert(1)","file:///test",
            "https://user:pw@example.org/","https://example.org:69000/",
            "https://music.youtube.com/playlist?"+playlist+"&si=1",
            "https://youtube.com/playlist?si=1&"+playlist,
            "https://www.youtube.com/playlist?list=LL"})
            assert !ShareLink.canSaveDirectly(link):link;
        assert "Title".equals(ShareLink.title("Title\nhttps://example.org/","https://example.org/"));
        assert "".equals(ShareLink.title("https://example.org/","https://example.org/"));
        System.out.println("Share routing passed");
    }
}
