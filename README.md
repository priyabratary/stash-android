# Stash for Android

Copy a link in Chrome, then open Stash. Your link appears in Music, Websites, AI or Effects. You can also share links straight from YouTube and other apps. Your library stays on your phone.

[**Download Stash 1.4 for Android**](https://raw.githubusercontent.com/priyabratary/stash-android/main/downloads/Stash-1.4.apk) · Android 8 or later · Signed APK

<p>
  <img src="docs/youtube.png" width="255" alt="Saved YouTube videos grouped by type, language and style">
  <img src="docs/music.png" width="255" alt="The Music filter with Bengali, Baul, Hindi and Folk categories in dark mode">
</p>

<details>
<summary>Verify the APK</summary>

The SHA-256 checksum for `Stash-1.4.apk` is

```text
d55f92bcba170851dc80333794fcb87effe892e94bebe199160710be156054a5
```

</details>

## New in 1.4

- **Pick the folder while you save.** After Share → Stash or the Quick Settings tile, a small card shows the suggested folder. Tap another folder to move the link, or touch anywhere else to close it. YouTube videos use the title and channel once they are found. Open Stash once after installing so the card knows your own folders and title setting.
- **Copy in one tap.** Every saved link has a copy button.
- **Categories for website links.** Open Websites to filter by Shopping, Design, Coding, Learning, News, Social or Videos. Use **⋯ → Website category** to correct one.
- **Fewer wrong folders.** Phrases such as "side effects", "order track" and "cover letter" no longer count as Effects or Music.

## New in 1.3

Install over an earlier version by tapping **Update**. Keep the installed app in place to preserve your library. No login or keyboard change is required.

### Save without opening the library

In Chrome or YouTube, choose **Share → Stash**. A small card confirms the folder and closes automatically so you can keep browsing or watching. Shared links are saved on the phone immediately, and join the library the next time you open it. Use **⋯ → Edit or move** for changes.

If you use **Copy** instead, tap the **Save to Stash** Quick Settings tile or open Stash while the link is still on your clipboard. [Android limits clipboard access](https://developer.android.com/about/versions/10/privacy/changes#clipboard-data), so keeping the app in the background cannot automatically capture each copy with your regular keyboard.

### Save videos from a YouTube playlist

1. Create a playlist called **Stash** in YouTube. Set it to unlisted or public, add a video, and sort by newest additions. Anyone with an unlisted link can view that playlist.
2. On the playlist page, choose **Share → Stash** once and tap **Link playlist**. Or copy the playlist link, open Stash with auto-save enabled and tap **Link playlist**. Manual setup is under the red **YouTube** button.
3. Use **Save** in YouTube. Check the confirmation and choose **Change → Stash** if YouTube picked another playlist. Stash checks for new videos periodically and when you open it. If a recent save has not appeared yet, try **YouTube → Playlist sync → Sync now**.

YouTube keeps [Liked videos private](https://support.google.com/youtube/answer/6083270?hl=en). A thumbs-up alone does not add a video to Stash. You can also use **Share → Stash** for a single video without linking any playlist.

### Browse by category

Tap **YouTube** to see saved videos from your existing library, direct shares, clipboard and playlist. Filter by **Music** or **Tutorials**, then choose a language or style. Matching labels include Bengali, Hindi, Baul, Rabindra Sangeet and Folk. A Bengali Baul song appears in both Bengali and Baul, with one saved copy.

The app looks for clues in titles and channel names on your device. It does not play, download or analyze audio. Ambiguous titles can be misclassified. A video without details appears as a generic video while Stash waits for a title. Use **⋯ → Video categories** to correct the type, language or style. **Edit or move** still controls the folder. Your corrections are included in backups.

## Copy links and choose your theme

**Copy and open.** Tap the address bar in Chrome and tap the Copy icon beside the page address. Open Stash. It saves the current link and shows its folder. Tap **Undo** to remove the new entry. Reopening Stash skips the same clipboard item, including after an undo or deletion. Copy the address again to save it again.

**Settings → Auto-save on open** is on by default. The main screen checks the current clipboard once when it comes into focus on a new visit. There is no clipboard history or background monitoring. The address must still be on the clipboard. Stash can also save web addresses copied in other apps. Android may show a clipboard access notification. Stash skips clips marked sensitive, mixed text, unsupported schemes and some common sign-in or recovery links. Other private URLs may still save, so turn off auto-save if you prefer to choose each link. Direct shares skip the automatic clipboard check.

**Settings → Auto** follows your phone’s light or dark theme, including changes while the app is open. Choose **Light** or **Dark** to keep one appearance. The theme and auto-save setting stay on this device, separate from your link backup.

## Other shortcuts

**Chrome on Android**

In Settings → Save from Chrome, tap Add Quick Settings tile. Place Save to Stash in the first row by editing Android Quick Settings. On older devices you can add it manually in that editor. Tap the Chrome address bar, copy the URL, swipe down and tap Save to Stash. A small card shows the folder and closes automatically. A second shortcut handles web addresses selected in the Android text menu wherever the source app supports PROCESS_TEXT. The tile reads the clipboard only while its own user-invoked activity has focus. The selection action reads only what the calling app supplied.

**YouTube playlist limits**

Stash checks a single playlist using a readable YouTube feed. Only regular playlist IDs starting with PL work. The feed usually shows the first 15 videos. Some unlisted or restricted playlists may have no accessible feed. Large batches between checks and delays in the feed can cause missed videos.

Stash checks the playlist on each new visit and requests a periodic network job every 30 minutes. Android may defer it. Sync now runs an immediate check. Unlink cancels future checks, clears the remembered video IDs and leaves existing links. Deleting a link in Stash never changes your YouTube playlist. A link deleted in Stash stays deleted while the same playlist remains connected. After unlinking and relinking, currently visible entries can import again.

The network-state and boot permissions let Android schedule the network job and keep it across restarts. The private inbox queues background imports until the library next opens, and acknowledges a batch only after saving. Backups cover saved links and folder choices. They exclude the subscription and its sync history. Reconnect your playlist separately after moving to another device.

## Using Stash

Open the signed Stash-1.4.apk on your Android phone and follow the installer prompts. The app targets Android 16, supports installation from Android 8 onward, and needs an up-to-date Android System WebView. This is a standalone build distributed outside Google Play.

- Use **Share → Stash** to save individual links. Change the folder on the card if needed. Sharing a playlist opens setup so you can choose whether to sync it.
- If auto-save is off or your copied text includes a message, **Paste link** can extract and save the address. **Add link** lets you enter a title or pick a folder before saving.
- Tap a link to open it using your Android preferences. Use **⋯ → Open with…** to pick an available handler, or **Open in browser** to go straight to a browser.
- Tap **+** beside Folders to make another folder. Saving from inside a folder places the new link there. Use **⋯ → Edit or move** to change the folder later or switch back to automatic sorting.
- Star often-used links or search by title, domain, URL, folder, or video channel. Deleting a link offers a short Undo action. Deleting a custom folder returns its links to automatic sorting.
- Back up the library from Settings before uninstalling or changing phones. Restore asks before replacing the current library. The backup is plain JSON and contains complete URLs. Keep it private.

## Sorting and storage

Stash uses domain, URL, title and channel rules. No account, paid API key or backend is needed. Automatic categories are Music, Websites, AI and Effects. Unrecognized sites go into Websites. Videos without enough information are visible in the YouTube view. Generic videos stay in Websites until Stash identifies a more specific folder. With YouTube titles enabled, the app sends the video ID to YouTube's oEmbed endpoint to fetch the title and channel. Metadata may refine an automatic folder after saving. Manual choices always win. Private, offline and unavailable videos may have only a generic label.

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
- PlaylistFeed.java and PlaylistJob.java implement the login-free importer. Inbox.java buffers background saves. QuickSave.java, ShareTarget.java, ShareLink.java, Selection.java and SaveTile.java handle Android sharing and shortcuts.
- src/library.mjs handles parsing, classification, duplicate detection and validation.
- src/video.mjs identifies video types, languages and styles. src/site.mjs labels website links.
- src/quick.mjs shares the sorting rules with the save card in QuickSave.java. QuickOptions.java keeps its folder names.
- src/ui.jsx and src/styles.css implement the interface.
- art.mjs generates the folder illustrations and launcher icons locally.
- build.mjs bundles assets. apk.sh compiles and signs the APK.
- tests/ covers library behavior and the mobile interface.


## Feed and share tests

    mkdir -p build/feedtest
    javac -d build/feedtest android/src/app/stash/links/{PlaylistFeed,ShareLink}.java tests/{FeedTest,ShareTest}.java
    java -ea -cp build/feedtest app.stash.links.FeedTest
    java -ea -cp build/feedtest app.stash.links.ShareTest
