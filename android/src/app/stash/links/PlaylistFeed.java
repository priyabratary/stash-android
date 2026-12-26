package app.stash.links;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import javax.xml.parsers.SAXParserFactory;
import org.xml.sax.*;
import org.xml.sax.helpers.DefaultHandler;

/** Parses YouTube Atom metadata. No account, API key, thumbnails, or media requests. */
public final class PlaylistFeed {
    static final class Video {
        String id="", title="", author="";
    }
    String id="",title="";
    final Map<String,Video> entries=new LinkedHashMap<>();

    static PlaylistFeed parse(String xml,String expected) throws Exception {
        if(xml.contains("<!DOCTYPE")||xml.contains("<!ENTITY")||xml.length()>1048576)throw new IOException("Invalid feed");
        PlaylistFeed feed=new PlaylistFeed();
        SAXParserFactory factory=SAXParserFactory.newInstance();
        factory.setNamespaceAware(true);
        factory.setValidating(false);
        factory.newSAXParser().parse(new InputSource(new StringReader(xml)),new DefaultHandler(){
            int depth;
            final StringBuilder content=new StringBuilder();
            Video video;
            @Override public InputSource resolveEntity(String a,String b)throws SAXException{throw new SAXException("External data");}
            @Override public void startElement(String ns,String name,String qname,Attributes a)throws SAXException{
                if(++depth>15||depth==1&&!"feed".equals(name))throw new SAXException("Invalid feed");
                content.setLength(0);
                if(depth==2&&"entry".equals(name))video=new Video();
            }
            @Override public void characters(char[] data,int start,int length){content.append(data,start,length);}
            @Override public void endElement(String ns,String name,String qname) {
                String value=content.toString().trim();
                if(depth==2){
                    if("playlistId".equals(name))feed.id=value;
                    if("id".equals(name)&&value.startsWith("yt:playlist:"))feed.id=value.substring(12);
                    if("title".equals(name))feed.title=value;
                    if("entry".equals(name)&&video!=null){
                        if(video.id.matches("[a-zA-Z0-9_-]{11}")&&video.title.length()>0&&feed.entries.size()<100)
                            feed.entries.put(video.id,video);
                        video=null;
                    }
                } else if(video!=null){
                    if(depth==3&&"videoId".equals(name))video.id=value;
                    if(depth==3&&"title".equals(name))video.title=value;
                    if(depth==4&&"name".equals(name))video.author=value;
                }
                depth--;
            }
        });
        if(!expected.equals(feed.id))throw new IOException("Unexpected playlist");
        return feed;
    }
    static final class NotAvailable extends IOException {}
    static PlaylistFeed load(String id)throws Exception{
        if(!id.matches("PL[a-zA-Z0-9_-]{8,62}"))throw new NotAvailable();
        URL endpoint=new URL("https://www.youtube.com/feeds/videos.xml?playlist_id="+id);
        HttpURLConnection c=(HttpURLConnection)endpoint.openConnection();
        try{
            c.setConnectTimeout(7000);
            c.setReadTimeout(10000);
            c.setUseCaches(false);
            c.setInstanceFollowRedirects(false);
            c.setRequestProperty("Accept","application/atom+xml, application/xml, text/xml");
            int status=c.getResponseCode();
            if(status==400||status==403||status==404||status==410)throw new NotAvailable();
            if(status!=200)throw new IOException("Feed not responding");
            try(InputStream stream=c.getInputStream()){
                ByteArrayOutputStream buffer=new ByteArrayOutputStream();
                byte[] part=new byte[8192];
                int n;
                while((n=stream.read(part))!=-1){
                    if(buffer.size()+n>1048576)throw new IOException("Feed too large");
                    buffer.write(part,0,n);
                }
                return parse(buffer.toString(StandardCharsets.UTF_8.name()),id);
            }
        } finally {c.disconnect();}
    }
}
