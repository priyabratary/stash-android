package app.stash.links;

import android.app.Activity;
import android.app.Dialog;
import android.graphics.Color;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.content.*;
import android.content.pm.*;
import android.content.res.Configuration;
import android.graphics.Insets;
import android.net.Uri;
import android.os.*;
import android.util.AtomicFile;
import android.view.*;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;
import org.json.JSONObject;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;

public final class MainActivity extends Activity {
    private static final int EXPORT = 41, IMPORT = 42;
    private static final int MAX_SIZE = 16 * 1024 * 1024;
    private final ExecutorService requests = Executors.newFixedThreadPool(3);
    private final Queue<String> shares = new ConcurrentLinkedQueue<>();
    private WebView view;
    private FrameLayout frame;
    private SharedPreferences appearance;
    private String selectedTheme(){return appearance.getString("theme","system");}
    private boolean systemDark(){
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
    }
    private boolean dark(){
        String choice=selectedTheme();
        return choice.equals("system")?systemDark():choice.equals("dark");
    }
    private void applyTheme(){
        boolean night=dark();
        int color=night?0xff0f1119:Color.WHITE;
        Window window=getWindow();
        window.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(color));
        frame.setBackgroundColor(color);
        view.setBackgroundColor(color);
        if(Build.VERSION.SDK_INT<35){
            window.setStatusBarColor(color);
            window.setNavigationBarColor(color);
        }
        if(Build.VERSION.SDK_INT>=30){
            WindowInsetsController controller=window.getInsetsController();
            int lightBars=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if(controller!=null)controller.setSystemBarsAppearance(night?0:lightBars,lightBars);
        }else{
            int lightBars=View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            window.getDecorView().setSystemUiVisibility(night?0:lightBars);
        }
    }
    @Override public void onConfigurationChanged(Configuration config){
        super.onConfigurationChanged(config);
        applyTheme();
        eval("window.stashAppearance && window.stashAppearance()");
    }
    private OpenClipboard clipboard;
    private boolean resumed, entering, explicitShare;
    private final SharedPreferences.OnSharedPreferenceChangeListener syncObserver=(p,k)->{
        if(Inbox.SIGNAL.equals(k))refresh();
    };
    private void refresh(){eval("window.stashInbox && window.stashInbox()");}
    @Override public void onStart(){
        super.onStart();
        entering=true;
        PlaylistJob.foreground(this);
        eval("window.stashVisit && window.stashVisit()");
    }
    @Override public void onWindowFocusChanged(boolean focused){
        super.onWindowFocusChanged(focused);
        if(focused)checkLinkOnOpen();
    }
    private void checkLinkOnOpen(){
        if(!entering||!resumed||!hasWindowFocus())return;
        entering=false;
        // A share should save just the link the user chose.
        if(explicitShare){explicitShare=false;return;}
        if(clipboard.check(this))eval("window.stashAuto && window.stashAuto()");
    }
    @Override public void onResume(){
        super.onResume();
        resumed=true;
        Inbox.store(this).registerOnSharedPreferenceChangeListener(syncObserver);
        refresh();
        view.post(this::checkLinkOnOpen);
    }
    @Override public void onPause(){
        resumed=false;
        Inbox.store(this).unregisterOnSharedPreferenceChangeListener(syncObserver);
        super.onPause();
    }
    private void addTile(){
        String guide="Swipe down twice, tap Edit and add Save to Stash.";
        if(Build.VERSION.SDK_INT<33){toast(guide);return;}
        try{
            getSystemService(android.app.StatusBarManager.class).requestAddTileService(
                new ComponentName(this,SaveTile.class),"Save to Stash",
                android.graphics.drawable.Icon.createWithResource(this, getResources().getIdentifier("stash_tile","drawable",getPackageName())),
                getMainExecutor(), result -> {
                    if(result==android.app.StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ADDED)toast("Save to Stash added");
                    else if(result==android.app.StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ALREADY_ADDED)toast("Save to Stash is already in Quick Settings");
                    else toast(guide);
                });
        }catch(RuntimeException e){toast(guide);}
    }
    private AtomicFile library;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        clipboard=new OpenClipboard(this);
        explicitShare=saved==null && isShare(getIntent());
        library = new AtomicFile(new File(getFilesDir(), "library.json"));
        appearance=getSharedPreferences("appearance",MODE_PRIVATE);
        frame = new FrameLayout(this);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v, w) -> {
                Insets i = w.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left,i.top,i.right,i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
        view = new WebView(this);
        frame.addView(view, -1, -1);
        setContentView(frame);
        applyTheme();
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        view.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {return true;}
        });
        view.setVerticalScrollBarEnabled(false);
        view.addJavascriptInterface(new Bridge(), "StashAndroid");
        if (saved==null) collect(getIntent());
        try (InputStream in = getAssets().open("index.html")) {
            view.loadDataWithBaseURL("https://stash.localhost/", string(in, MAX_SIZE), "text/html", "UTF-8", null);
        } catch (IOException ex) {
            toast("Stash could not load. Try reinstalling the app.");
        }
    }
    @Override public void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        entering=true;
        explicitShare=isShare(intent);
        collect(intent);
        eval("window.stashReceive && window.stashReceive()");
        view.post(this::checkLinkOnOpen);
    }
    private boolean isShare(Intent intent) {
        return Intent.ACTION_SEND.equals(intent.getAction()) && (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY)==0;
    }
    private void collect(Intent intent) {
        if (!isShare(intent)) return;
        try {
            CharSequence text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
            if(text == null && intent.getClipData()!=null && intent.getClipData().getItemCount()>0)
                text=intent.getClipData().getItemAt(0).getText();
            String title = intent.getStringExtra(Intent.EXTRA_SUBJECT);
            if (title == null) title = intent.getStringExtra(Intent.EXTRA_TITLE);
            if (text == null || text.length()>64000) { toast("Share a link or a short message containing a link."); return; }
            shares.add(new JSONObject().put("text",text.toString()).put("title",title==null?"":title.substring(0,Math.min(title.length(),180))).toString());
        } catch(Exception ex) {toast("That share could not be read. Try copying the link.");}
    }
    private void eval(String code) {
        runOnUiThread(() -> {if(!isDestroyed() && !isFinishing()) view.evaluateJavascript(code, null);});
    }
    @Override public void onBackPressed() { handleBack(); }
    private void handleBack() {
        view.evaluateJavascript("Boolean(window.stashBack && window.stashBack())", value -> {
            if(!"true".equals(value)) moveTaskToBack(true);
        });
    }
    @Override protected void onDestroy(){
        requests.shutdownNow();
        view.removeJavascriptInterface("StashAndroid");
        ((ViewGroup)view.getParent()).removeView(view);
        view.destroy();
        super.onDestroy();
    }
    private void toast(String msg) {
        runOnUiThread(() -> Toast.makeText(this,msg,Toast.LENGTH_SHORT).show());
    }
    private static String string(InputStream in, int limit) throws IOException {
        if(in == null) throw new IOException();
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int size;
        while ((size=in.read(buf))!=-1) {
            if(bytes.size()+size>limit) throw new IOException("Too large");
            bytes.write(buf,0,size);
        }
        return bytes.toString("UTF-8");
    }
    private static boolean web(Uri u) {
        return ("http".equals(u.getScheme()) || "https".equals(u.getScheme())) && u.getHost()!=null && u.getUserInfo()==null;
    }
    private Intent browsable(Uri u) {
        return new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE);
    }
    private void chooseApp(Uri u) {
        Map<String,Intent> byPackage=new LinkedHashMap<>();
        PackageManager pm=getPackageManager();
        // Android can omit general browsers from its results for verified app links.
        for(Uri candidate : new Uri[]{u,Uri.parse(u.getScheme()+"://example.invalid/")}) {
            for(ResolveInfo info : pm.queryIntentActivities(browsable(candidate), PackageManager.MATCH_DEFAULT_ONLY | PackageManager.MATCH_ALL)) {
                ActivityInfo activity=info.activityInfo;
                if(activity==null || !activity.exported || byPackage.containsKey(activity.packageName)) continue;
                byPackage.put(activity.packageName,browsable(u).setClassName(activity.packageName,activity.name));
            }
        }
        if(byPackage.isEmpty()) {launch(u.toString(),false);return;}
        presentOptions(byPackage, "Open with");
    }
    private int dp(int value) {return Math.round(value*getResources().getDisplayMetrics().density);}
    private void presentOptions(Map<String,Intent> choices, String caption) {
        PackageManager pm=getPackageManager();
        boolean night=dark();
        int textColor=night?0xfff3f5fb:0xff181923;
        Dialog dialog=new Dialog(this,night?android.R.style.Theme_Material_Dialog_NoActionBar:android.R.style.Theme_Material_Light_Dialog_NoActionBar);
        LinearLayout list=new LinearLayout(this);
        list.setOrientation(LinearLayout.VERTICAL);
        list.setPadding(dp(12),dp(12),dp(12),dp(16));
        TextView heading=new TextView(this);
        heading.setText(caption);
        heading.setTextColor(textColor);
        heading.setTextSize(21);
        heading.setTypeface(null,android.graphics.Typeface.BOLD);
        heading.setPadding(dp(14),dp(8),dp(14),dp(10));
        list.addView(heading);
        for(Intent option : choices.values()){
            try {
                ActivityInfo info=pm.getActivityInfo(option.getComponent(),0);
                TextView row=new TextView(this);
                row.setText(info.applicationInfo.loadLabel(pm).toString().replaceAll("[\\r\\n]"," "));
                row.setMaxLines(2);
                row.setTextColor(textColor);
                row.setTextSize(17);
                row.setGravity(Gravity.CENTER_VERTICAL);
                row.setMinHeight(dp(61));
                row.setPadding(dp(14),dp(6),dp(14),dp(6));
                Drawable icon=info.applicationInfo.loadIcon(pm);
                icon.setBounds(0,0,dp(35),dp(35));
                row.setCompoundDrawables(icon,null,null,null);
                row.setCompoundDrawablePadding(dp(16));
                row.setOnClickListener(v -> {
                    dialog.dismiss();
                    try {startActivity(option);}
                    catch(RuntimeException ex){toast("Could not open this app. Choose another one.");}
                });
                list.addView(row,-1,-2);
            } catch(PackageManager.NameNotFoundException ignored){}
        }
        if(list.getChildCount()==1){toast("No app found. Try copying the URL.");return;}
        ScrollView scroll=new ScrollView(this);
        scroll.addView(list);
        dialog.setContentView(scroll);
        dialog.setCanceledOnTouchOutside(true);
        Window window=dialog.getWindow();
        GradientDrawable bg=new GradientDrawable();
        bg.setColor(night?0xff1a1d26:Color.WHITE);
        bg.setCornerRadius(dp(22));
        window.setBackgroundDrawable(bg);
        dialog.show();
        window.setLayout(Math.min(dp(440),getResources().getDisplayMetrics().widthPixels-dp(36)), -2);
    }
    // A package-specific browser intent prevents verified app links taking over this explicit action.
    private void browser(Uri u) {
        PackageManager pm = getPackageManager();
        Intent probe = browsable(Uri.parse(u.getScheme()+"://example.invalid/"));
        ResolveInfo standard = pm.resolveActivity(probe, PackageManager.MATCH_DEFAULT_ONLY);
        Map<String, Intent> choices=new LinkedHashMap<>();
        for (ResolveInfo entry: pm.queryIntentActivities(probe, PackageManager.MATCH_DEFAULT_ONLY | PackageManager.GET_RESOLVED_FILTER)) {
            if(entry.activityInfo==null || entry.filter==null || entry.filter.countDataAuthorities()!=0) continue;
            String pkg = entry.activityInfo.packageName;
            Intent option = browsable(u).setClassName(pkg,entry.activityInfo.name);
            if(standard!=null && standard.activityInfo!=null && standard.activityInfo.packageName.equals(pkg)) {
                startActivity(option);
                return;
            }
            choices.put(pkg,option);
        }
        if(choices.isEmpty()) {toast("No browser found. Copy the link or install a browser."); return;}
        presentOptions(choices,"Open in browser");
    }
    private void launch(String address, boolean forceBrowser) {
        Uri u=Uri.parse(address);
        if(!web(u)) return;
        try {
            if(forceBrowser) browser(u);
            else {
                try {startActivity(browsable(u));}
                catch(ActivityNotFoundException unavailable){ browser(u); }
            }
        } catch (RuntimeException e){toast("Could not open that link. Try copying the URL.");}
    }
    private synchronized String load() {
        try {return new String(library.readFully(), StandardCharsets.UTF_8);}
        catch(FileNotFoundException absent){return library.getBaseFile().exists()?"!":"";}
        catch(IOException e){return "!";}
    }
    private synchronized boolean save(String data) {
        byte[] bytes = data.getBytes(StandardCharsets.UTF_8);
        if(bytes.length>MAX_SIZE) return false;
        FileOutputStream out = null;
        try {
            out = library.startWrite();
            out.write(bytes);
            library.finishWrite(out);
            return true;
        } catch(IOException e) {
            if(out!=null) library.failWrite(out);
            return false;
        }
    }
    private final class Bridge {
        @JavascriptInterface public String themeChoice(){return selectedTheme();}
        @JavascriptInterface public boolean prefersDark(){return systemDark();}
        @JavascriptInterface public void selectTheme(String choice){
            if(!"dark".equals(choice)&&!"light".equals(choice)&&!"system".equals(choice))return;
            appearance.edit().putString("theme",choice).apply();
            runOnUiThread(MainActivity.this::applyTheme);
        }
        @JavascriptInterface public boolean autoEnabled(){return clipboard.enabled();}
        @JavascriptInterface public void setAutoEnabled(boolean enabled){clipboard.setEnabled(enabled);}
        @JavascriptInterface public String openLink(){return clipboard.read();}
        @JavascriptInterface public void handled(String stamp){clipboard.acknowledge(stamp);}
        @JavascriptInterface public void requestTile(){runOnUiThread(MainActivity.this::addTile);}
        @JavascriptInterface public String playlistStatus(){return PlaylistJob.status(MainActivity.this);}
        @JavascriptInterface public boolean syncPlaylist(String id){return PlaylistJob.sync(MainActivity.this,id,null);}
        @JavascriptInterface public void unlinkPlaylist(){PlaylistJob.unlink(MainActivity.this);}
        @JavascriptInterface public String incoming(){return Inbox.peek(MainActivity.this);}
        @JavascriptInterface public boolean ack(String ids){return Inbox.acknowledge(MainActivity.this,ids);}
        @JavascriptInterface public String read() {return load();}
        @JavascriptInterface public boolean write(String data) {return save(data);}
        @JavascriptInterface public String nextShare() {return shares.poll();}
        @JavascriptInterface public void open(String url,boolean browserOnly) {runOnUiThread(() -> launch(url,browserOnly));}
        @JavascriptInterface public void choose(String url) {
            Uri u=Uri.parse(url);
            if(web(u)) runOnUiThread(() -> {
                try {chooseApp(u);}
                catch(RuntimeException e){toast("No app found. Try copying the URL.");}
            });
        }
        @JavascriptInterface public void share(String url, String name) {
            if(web(Uri.parse(url))) runOnUiThread(() -> {
                Intent share=new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,url).putExtra(Intent.EXTRA_SUBJECT,name);
                startActivity(Intent.createChooser(share, "Share link"));
            });
        }
        @JavascriptInterface public void copy(String url) {
            runOnUiThread(() -> getSystemService(ClipboardManager.class).setPrimaryClip(OpenClipboard.copiedByStash(url)));
        }
        @JavascriptInterface public String paste() {
            try {
                ClipData c=getSystemService(ClipboardManager.class).getPrimaryClip();
                if(c!=null && c.getItemCount()>0){
                    ClipData.Item item=c.getItemAt(0);
                    if (item.getText()!=null) return item.getText().toString();
                    if (item.getUri()!=null && web(item.getUri())) return item.getUri().toString();
                }
            } catch (RuntimeException ignored) {}
            return "";
        }
        @JavascriptInterface public void video(String id) {
            if(!id.matches("[a-zA-Z0-9_-]{11}")) return;
            requests.execute(() -> {
                HttpURLConnection conn=null;
                JSONObject out=new JSONObject();
                try {
                    URL url=new URL("https://www.youtube.com/oembed?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3D"+id+"&format=json");
                    conn=(HttpURLConnection)url.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(4500);
                    conn.setReadTimeout(4500);
                    conn.setUseCaches(false);
                    if(conn.getResponseCode()==200) try(InputStream body=conn.getInputStream()){
                        JSONObject response=new JSONObject(string(body,64000));
                        out.put("title", response.optString("title",""));
                        out.put("author", response.optString("author_name",""));
                    }
                } catch(Exception ignored) {
                    // Saving always works offline. A later launch can retry.
                } finally {if(conn!=null) conn.disconnect();}
                eval("window.stashVideo('"+id+"',"+out.toString()+")");
            });
        }
        @JavascriptInterface public void backup(boolean exporting) {
            runOnUiThread(() -> {
                Intent pick=new Intent(exporting?Intent.ACTION_CREATE_DOCUMENT:Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType(exporting?"application/json":"*/*");
                if(exporting) pick.putExtra(Intent.EXTRA_TITLE,"Stash-backup.json");
                try {startActivityForResult(pick, exporting?EXPORT:IMPORT);}
                catch(ActivityNotFoundException e){toast("No file picker found.");}
            });
        }
    }
    @Override protected void onActivityResult(int request,int result,Intent data) {
        super.onActivityResult(request,result,data);
        if(request==EXPORT||request==IMPORT)entering=false;
        if(result!=RESULT_OK||data==null||data.getData()==null) return;
        Uri uri=data.getData();
        if(!"content".equals(uri.getScheme())) return;
        requests.execute(() -> {
            try {
                if(request==EXPORT) {
                    String snapshot=load();
                    if(snapshot.isEmpty()) snapshot="{\"version\":1,\"links\":[],\"folders\":[]}";
                    if("!".equals(snapshot)) throw new IOException();
                    try(OutputStream file=getContentResolver().openOutputStream(uri,"wt")){
                        file.write(snapshot.getBytes(StandardCharsets.UTF_8));
                    }
                    toast("Backup saved");
                } else if(request==IMPORT) {
                    try(InputStream file=getContentResolver().openInputStream(uri)) {
                        String dataString=string(file,MAX_SIZE);
                        eval("window.stashImport("+JSONObject.quote(dataString)+")");
                    }
                }
            } catch(Exception e){toast("Could not read or write this file. Try a different location.");}
        });
    }
}
