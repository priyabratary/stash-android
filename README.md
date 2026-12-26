# Stash for Android

Copy a link in Chrome, then open Stash. Your link appears in Music, Websites, AI or Effects. You can also share links straight from YouTube and other apps. Your library stays on your phone.

[**Download Stash 1.2 for Android**](https://raw.githubusercontent.com/priyabratary/stash-android/main/downloads/Stash-1.2.apk) · Android 8 or later · Signed APK

<p>
  <img src="docs/light.png" width="255" alt="Stash in light mode showing four folders and links from YouTube Music, ChatGPT and LottieFiles">
  <img src="docs/dark.png" width="255" alt="The same library in dark mode">
</p>

<details>
<summary>Verify the APK</summary>

The SHA-256 checksum for `Stash-1.2.apk` is

```text
0d3954bb5daa5c4014cdcd4b7e0487444246b8c26dc2b37c43d1a71b82cbc618
```

</details>

## New in 1.2

Install over 1.0 or 1.1 by tapping **Update**. Keep the installed app in place to preserve your library. Stash needs no login, Google authorization or change to your keyboard.

**Copy and open.** Tap the address bar in Chrome and tap the Copy icon beside the page address. Open Stash. It saves the current link and shows its folder. Tap **Undo** to remove the new entry. Reopening Stash skips the same clipboard item, including after an undo or deletion. Copy the address again to save it again.

**Settings → Auto-save on open** is on by default. The main screen checks the current clipboard once when it comes into focus on a new visit. There is no clipboard history or background monitoring. The address must still be on the clipboard. Stash can also save web addresses copied in other apps. Android may show a clipboard access notification. Stash skips clips marked sensitive, mixed text, unsupported schemes and some common sign-in or recovery links. Other private URLs may still save, so turn off auto-save if you prefer to choose each link. Direct shares skip the automatic clipboard check.

**Settings → Auto** follows your phone’s light or dark theme, including changes while the app is open. Choose **Light** or **Dark** to keep one appearance. The theme and auto-save setting stay on this device, separate from your link backup.

## Other shortcuts

**Chrome on Android**

In Settings → Save from Chrome, tap Add Quick Settings tile. Place Save to Stash in the first row by editing Android Quick Settings. On older devices you can add it manually in that editor. Tap the Chrome address bar, copy the URL, swipe down and tap Save to Stash. A small confirmation closes automatically. A second shortcut handles web addresses selected in the Android text menu wherever the source app supports PROCESS_TEXT. The tile reads the clipboard only while its own user-invoked activity has focus. The selection action reads only what the calling app supplied.

**YouTube**

The red button opens a panel with a Liked videos shortcut and a separate opt-in playlist importer. Likes are private. The shortcut opens them in YouTube under the account already used there. It does not import them. For automatic imports, use a dedicated public or unlisted playlist with a readable feed. Anyone with the link can view an unlisted playlist. Copy its playlist URL into Stash once and then use Save in YouTube. Stash fetches the playlist Atom feed from www.youtube.com over HTTPS. Only regular playlist IDs beginning with PL are supported. The feed usually shows just the first 15 entries. Choose Date added (newest) so additions appear first. Some unlisted or restricted playlists may not provide a feed. A private playlist cannot sync. Large batches between checks or delays in the feed can cause missed videos. Share individual videos directly for guaranteed manual capture.

Stash checks the playlist on reopening after two minutes and requests a periodic network job every 30 minutes. Android may defer it. Sync now runs an immediate check. Unlink cancels future checks, clears the remembered video IDs and leaves existing links. Deleting a link in Stash never changes your YouTube playlist. A link deleted in Stash stays deleted while the same playlist remains connected. After unlinking and relinking, currently visible entries can import again.

The network-state and boot permissions let Android schedule the network job and keep it across restarts. The private inbox queues background imports until the library next opens, and acknowledges a batch only after saving. Backups cover saved links and folder choices. They exclude the subscription and its sync history. Reconnect your playlist separately after moving to another device.

## Using Stash

Open the signed Stash-1.2.apk on your Android phone and follow the installer prompts. The app targets Android 16, supports installation from Android 8 onward, and needs an up-to-date Android System WebView. This is a standalone build distributed outside Google Play.

- Use **Share → Stash** from YouTube, your browser, or another app sharing text. The first web address in the message is saved immediately. Tap **Edit** on the confirmation to change the automatic folder.
- If auto-save is off or your copied text includes a message, **Paste link** can extract and save the address. **Add link** lets you enter a title or pick a folder before saving.
- Tap a link to open it using your Android preferences. Use **⋯ → Open with…** to pick an available handler, or **Open in browser** to go straight to a browser.
- Tap **+** beside Folders to make another folder. Saving from inside a folder places the new link there. Use **⋯ → Edit or move** to change the folder later or switch back to automatic sorting.
- Star often-used links or search by title, domain, URL, folder, or video channel. Deleting a link offers a short Undo action. Deleting a custom folder returns its links to automatic sorting.
- Back up the library from Settings before uninstalling or changing phones. Restore asks before replacing the current library. The backup is plain JSON and contains complete URLs. Keep it private.

## Sorting and storage

Stash uses domain, URL, title and channel rules. No account, paid API key or backend is needed. Automatic categories are Music, Websites, AI and Effects. Unrecognized sites go into Websites. Unlabeled YouTube videos and playlists default to Music. With YouTube titles enabled, the app sends the video ID to YouTube's oEmbed endpoint to fetch the title and channel. Metadata may refine an automatic folder after saving. Manual choices always win. Private, offline and unavailable videos may have only a generic label.

The Android library is one app-private atomic file, limited to 16 MiB. There is no cloud sync. Links open outside Stash through Android system intents. The interface has no remote page navigation. Android's internet permission is used for optional YouTube metadata and user-selected playlist feeds. Font and software notices are in the APK under assets/NOTICE.txt.

## Building the source

Use Node.js 22 or 24, npm, Bash, OpenSSL, zip, JDK 17, Android SDK Platform 36 and Build Tools 36.0.0. Set JAVA_HOME and ANDROID_HOME to the JDK and SDK directories. The scripts were tested on macOS with Apple silicon.

    npm ci
    npm test
    npm run android

The signed result is build/Stash.apk. The standalone interface at build/assets/index.html is useful for development and uses separate browser storage. Android integrations, including the share target and metadata fetch, run inside the APK.

The build generates a local signing key and password in signing/ if none exist. Keep those files private. The release signing key is private. A self-signed build cannot replace the published APK in place. Use the same local key for future builds of your own. Export any links you want to keep before uninstalling a previous build.

Run npm run test:ui for interface checks and npm run screenshots for layout previews. Both use a temporary Chromium profile. Set CHROME_PATH if Chrome is installed outside the standard macOS path.

## Code map

- android/src/app/stash/links/MainActivity.java handles Android integrations and device storage.
- OpenClipboard.java checks the clipboard on foreground visits and remembers the last processed item.
- PlaylistFeed.java and PlaylistJob.java implement the login-free importer. Inbox.java buffers background saves. QuickSave.java, Selection.java and SaveTile.java handle the new Android shortcuts.
- src/library.mjs handles parsing, classification, duplicate detection and validation.
- src/ui.jsx and src/styles.css implement the interface.
- art.mjs generates the folder illustrations and launcher icons locally.
- build.mjs bundles assets. apk.sh compiles and signs the APK.
- tests/ covers library behavior and the mobile interface.


## Feed parser tests

    mkdir -p build/feedtest
    javac -d build/feedtest android/src/app/stash/links/PlaylistFeed.java tests/FeedTest.java
    java -ea -cp build/feedtest app.stash.links.FeedTest
