# vivo Office Kit — English patch for Mac and Windows

Turns the China edition of **vivo Office Kit** (`pcsuite`) into English on **Mac** and **Windows**: the main app, its menus,
and the phone mirroring and PC mode windows.

**Using Windows?** Everything for Windows is in the [`windows`](windows/) folder. See the [Windows README](windows/README.md). The rest of this page is about the Mac version.

> [!IMPORTANT]
> - **This project was made entirely by Claude, an AI model made by Anthropic** — the analysis, the
>   translations, the installer and this README. No human has reviewed the code or the translations line by line.
> - **It has been tested with versions 7.0.5, 7.0.6, and 7.2.1 for Apple silicon, China edition**
>   (`pcsuite_setup_v7.0.x-arm64-cn`). **It is not confirmed to work on any other or future release.** On other
>   versions the installer falls back to an untested basic mode (see below), and an app update will put the app
>   back into Chinese until you run the installer again.
> - It is unofficial and not affiliated with or endorsed by vivo. Use it at your own risk.

> **New in 1.10.16:** iCloud Photos now shows a **Loading iCloud Photos** screen while its local service and library are starting, instead of briefly showing the sign-in form. The login card only appears after the service reports that you are actually signed out. This builds on v1.10.15's Google Photos-style iCloud panel (dark top bar, search, square grid, dark viewer), the sidebar/home card entry, the removed floating iCloud button, the sidebar-button fix, the Google Photos dark-mode and compact-sidebar work, the updater host compatibility fix from 1.10.1, and all features from 1.10.0: the full English translation for vivo Office Kit 7.2.1, calendar fixes, the Remote PC helper, and phone alarms.

> **Windows:** the Windows patch also includes the 7.2.1 translation and English Remote PC helper (test build, matched file-for-file against the public Windows 7.2.1.0 build). See the [Windows README](windows/README.md) and the [Windows releases](https://github.com/JacksonJones2003/vivo-office-kit-english/releases?q=windows&expanded=true).

## Install on Mac

You need the China edition of vivo Office Kit already installed from vivo's own installer.

**Easiest:** open the Terminal app, paste this line and press Return:

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/JacksonJones2003/vivo-office-kit-english/main/quick-install.sh)"
```

A window appears. Click **Install English**, let it quit vivo Office Kit, enter your Mac password if asked.
It then offers to **keep English after vivo updates** (see below). Finally click **Open vivo Office Kit**.

**Or download the zip:** get the zip from the [latest release](https://github.com/JacksonJones2003/vivo-office-kit-english/releases/latest),
unzip it, then right-click **Install English Patch.command** and choose **Open**. (macOS blocks a plain
double-click on files downloaded from the internet; if it still refuses, allow it under
System Settings > Privacy & Security > Open Anyway.)

### If macOS says the change was blocked

macOS protects installed apps from being modified. Open **System Settings > Privacy & Security > App Management**,
switch on **Terminal**, and run the installer again. The installer offers to open that page for you.

## Staying English after vivo updates

vivo Office Kit updates itself, and each update puts the app back into Chinese. If you answer **Yes, Keep English**
when the installer asks, it sets up a small background helper:

- A macOS launch agent watches vivo Office Kit's files. When an update replaces them, it waits for the update to
  finish, reapplies the patch, and offers to restart vivo Office Kit.
- The work is done by a tiny helper app, **vivo English Watcher**, kept in
  `~/Library/Application Support/vivo-office-kit-english-watcher/`. macOS only lets approved apps modify other
  apps, so allow it once under **System Settings > Privacy & Security > App Management** when asked.
- **New translations arrive as a popup.** When you open vivo Office Kit (at most once an hour), about twice a day,
  and right after vivo updates the app, the helper checks
  this repository's `latest.json` for a newer release of the patch. If there is one, it asks whether to install it.
  Only if you click **Install** does it download the release zip from this repository's Releases page, check it
  against the SHA-256 checksum in `latest.json`, switch to it, and re-patch the app. **Not Now** silences that
  version for three days.
- **Reinstalling vivo Office Kit from scratch is covered too.** The helper lives outside the app, so it survives a
  reinstall, and it also watches the Applications folder, so it notices a freshly installed copy. vivo's installer
  makes the app read-only for your account; in that case the helper shows a popup asking to apply the English patch
  and macOS asks for your password.
- **That popup comes back every time you open vivo Office Kit** while it is not in English. **Not Now** (or a popup
  you missed) only skips that time. Tick **Don't remind me again** to stop the popups; running the installer again
  turns them back on. To notice the app being opened, a tiny background loop checks every 10 seconds whether vivo
  Office Kit is running (one process lookup; it does nothing else).
- If vivo ships a version that no published translation covers yet, the helper applies basic mode straight away and
  offers the full translation once a matching release is published here.
- A log is kept in `~/Library/Logs/vivo-office-kit-english.log`.

To turn it off, run the installer and choose **Restore Chinese**, or run
`watcher/setup-watcher.sh remove` from this folder. Both remove the helper and its launch monitor.

## Phone audio on Mac (Wi-Fi, no mirroring)

> [!NOTE]
> New in 1.9.0 and **not yet tested on a real Mac**. The same feature has been tested on Windows. Please report how it works.

The patch adds a small **speaker button** to your phone's card in vivo Office Kit, next to **Transfer history** and **Handoff connectivity**. It plays your phone's sound through your Mac over Wi-Fi, as lossless FLAC, without mirroring the screen. It uses [scrcpy](https://github.com/Genymobile/scrcpy) by Genymobile (see Credits).

How to use it:
- **Turn it on:** click the speaker button. A spinner shows while it connects, then the button turns green.
- **Settings:** click the green button again to open a panel. It has **Also play on the phone** and **Turn off phone audio**. Use your Mac's own volume to change loudness, because macOS has no per-app volume control.
- **Turn it off:** choose **Turn off phone audio**, or quit vivo Office Kit.

Notes:
- **Bluetooth isn't available on Mac.** macOS can't receive a phone's sound over Bluetooth, so the Mac version always uses Wi-Fi.
- **One-time download:** the first time you use it, the patch downloads the official scrcpy release for your Mac (Apple silicon or Intel, about 13 MB) from scrcpy's GitHub page. It checks the download against its published checksum before using it, and keeps it in `~/Library/Application Support/vivo-office-kit-english-watcher/scrcpy`.
- **Debugging access:** your phone must allow debugging from this Mac over the network.
  - If the phone is plugged in by USB, the patch sets this up automatically.
  - If the phone asks to **Allow debugging** from this computer, tap **Allow**, then **Always allow**.
  - If it says the phone isn't accepting connections, plug the phone into the Mac with a USB cable once and try again.
- **Requirements:** the phone and Mac must be on the same network, and the phone needs Android 11 or newer.
- **Apps can opt out:** some apps block their audio from being captured, and their sound won't come through.
- **Separate from vivo:** Wi-Fi audio runs its own copy of Android's `adb` on its own port, so it doesn't interfere with vivo Office Kit.

## Phone alarms on your Mac

While vivo Office Kit is open, the patch can show a normal macOS notification when an alarm in your phone's built-in Clock app fires. It reads your phone's next alarm over ADB, so there is nothing to set up on the phone and no phone-side app is needed.

- The notification appears at the phone's alarm time, with the normal macOS notification sound.
- If you cancel, delete, or snooze the alarm on the phone, the Mac notification is cancelled too. If it was already shown, it is removed on the next check (about every 10 seconds).
- It is read-only: the patch never changes, dismisses, or creates alarms on the phone.
- **Requirements:** the phone must be connected to the Mac by ADB (wireless debugging). The patch looks for a device on ports 5038 and 5037 and uses `adb` from Homebrew or the Android SDK, or the copy bundled with vivo Office Kit. If ADB is not available, the alarm feature simply does nothing.

**Not included in this release:** mirroring the phone's timer into the Mac Clock app. macOS only allows Apple-signed processes (Shortcuts, Clock, Siri) to create real Clock timers, so a third-party patch cannot do it. The earlier in-app timer button was removed.

## iCloud Photos

The patch adds an **iCloud Photos** item to the **main left sidebar** (under Google Photos) and an **iCloud Photos home card**, plus an **iCloud Photos** item in the **File Manager** sidebar (under **Images**) and an item in the menu bar. Clicking the sidebar item or home card opens the in-app iCloud Photos panel in the content area **beside the OfficeKit sidebar** (like Google Photos), so you can switch sections without closing it. On the File Manager page the item opens the panel in the File Manager's **main pane**, with the File Manager sidebar still visible. No separate window. The old floating iCloud Photos button that sat next to the update button in the bottom-right corner has been removed. Sign in with your Apple ID and the normal two-factor code, browse your iCloud library, select photos, and download them.

- It uses the open-source [pyicloud](https://github.com/timlaing/pyicloud) library through a small service on `127.0.0.1`. The installer puts the service in `~/Library/Application Support/vivo-office-kit-icloud-photos/`; it runs only while vivo Office Kit is open.
- Sign in with your Apple ID password and the six-digit code shown on your trusted devices. The password is not stored; iCloud session cookies are kept in that support folder.
- The grid lists the newest photos first, with older ones below.
- **View a photo full-size:** click the photo itself (not its checkmark) in the grid. The viewer fills the app window; use **‹ ›** or the arrow keys to move, **Esc** or **Close** to return, and **Select**/**Download** for the current photo. The checkmark on a thumbnail selects it without opening it.
- Select photos with their checkmarks and click **Download selected**. Files go to `~/Pictures/iCloud Photos`. Live photos download the still image; videos download the video.
- **Getting them onto your phone:** use **File Manager** to copy downloaded photos to the phone's `Pictures`/`DCIM` folder (the old Albums UI is replaced by Google Photos in this release).
- The panel has a Google Photos-style dark top bar with search, a square edge-to-edge photo grid, hover selection, and a dark full-screen viewer. It follows the app's light/dark theme.
- On a fresh launch it shows a loading screen ("Loading iCloud Photos") until the local iCloud service and library are ready; the sign-in form only appears if you are actually signed out.
- The iCloud Photos sidebar entry and home card also follow the app's dark/light theme; the sidebar label hides in compact mode like the native items.
- The viewer uses the largest available JPEG; full-size HEIC originals are converted with macOS `sips`.
- This uses iCloud's private web API through pyicloud, not an Apple-supported API. It can break when Apple changes iCloud; the panel shows the error instead of failing silently.
- **Requirements:** Python 3 (the Xcode Command Line Tools provide it) and network access for the one-time pyicloud install. If setup fails, the button shows an error and the rest of the app is unaffected.

## Google Photos instead of Albums (Mac)

This release replaces vivo's built-in **Albums** interface on Mac with **Google Photos**:

- The native **Albums** sidebar item, home card and `#/album` pages are hidden/redirected to Home. A **Google Photos** sidebar entry and a Google Photos card on Home take their place.
- Clicking either immediately shows a Google Photos-styled loading screen in OfficeKit (animated pinwheel, shimmering library skeleton, “Opening Google Photos”, progress bar).
- A real installed **Google Chrome** (or Edge/Chromium/Brave, falling back to your default browser) runs headless with a dedicated persistent profile under Electron's userData folder (`google-photos-browser`), so sign-in survives restarts and your everyday browser profile is not touched.
- Its real [Google Photos page](https://photos.google.com/login) is drawn inside OfficeKit's content area at 2x/Retina resolution. Mouse clicks, wheel scrolling and typing are forwarded to the Chrome page. The browser process has no visible window.
- Chrome uses a normal desktop Chrome user agent while headless, so Google's sign-in page is not rejected as an embedded browser; sign-in is done in the same in-app view. The patch never sees or receives your Google password.
- Chrome keeps its own profile, so sign-in survives restarts. Some browser-native pieces (for example native file pickers, OS passkey/security dialogs, or links that Chrome opens in a new window) may still behave outside the in-app view. Google controls sign-in availability and may change its site.
- The Google Photos home card, loading screen, in-view top bar, and Google Photos itself follow OfficeKit's light/dark appearance. The embedded Chrome page receives the same `prefers-color-scheme` setting as the app.
- The view and loading screen stay aligned when the sidebar is expanded or collapsed. In compact mode the Google Photos sidebar item becomes the same 32px icon-only row as the native items; its label returns when the sidebar expands.
- Only the visible Albums UI is replaced. vivo's dormant phone-album/backup code is left in place.
- This is not an official Google Photos API integration; Google controls sign-in availability and may change its site. Google Photos and the Google Photos logo are trademarks of Google LLC. This project is unofficial and is not affiliated with or endorsed by Google.

## Checking for patch updates from inside the app

The main window of the patched app has a small **English patch vX · Check for updates** button in the bottom-right
corner. Clicking it checks GitHub straight away and shows the result on the button:

- **up to date** – nothing to do;
- **update available** – with automatic re-patching on, the helper's install popup appears right away; otherwise the
  download page opens.

Click **–** to shrink it to a small **EN** badge in the same corner (it stays minimized the next time you open the
app); click the badge to expand it again.

**Settings › Version info** also has an **English patch** section: the installed patch version and mode, which vivo
versions have a full translation, a **Check for patch updates** button and a link to this GitHub page.

## Should I install vivo's update?

When vivo Office Kit shows its own **update available** window, the patch adds a line under the version number:

- **✓ English translation ready for 7.0.x** – a full translation for that version has been published. With automatic
  re-patching on, English comes back by itself after the update.
- **⚠ No English translation for 7.0.x yet** – updating now will turn parts of the app back to Chinese until a
  translation is published. You can wait, or update and get a popup once it is available.

To know this, the patched app downloads this repository's small `latest.json` file from GitHub when it starts and
every 6 hours. Nothing about you or your devices is sent; it is a plain download of that file.

## Publishing a translation for a new vivo version (maintainers)

1. Build edit lists for the new version and append them to `patch/edits.dat`; bump `$PATCH_VERSION` in `patcher.pl`.
2. Commit, tag and create a GitHub release whose asset is the zipped repository folder.
3. Update `latest.json` with the new version, the asset's download URL, its SHA-256 and the supported vivo versions,
   then push. Installed helpers will offer it within about 12 hours, or straight away after a vivo update.
   Keep the Mac download URL on the legacy `vivo-office-kit-english-mac` repository path for now: helpers older
   than 1.10.1 only accept that host, while current helpers accept both. This gives old installs a way to download
   the release that contains the fixed helper.

## Undo

Run the installer again and click **Restore Chinese**. This also turns off automatic re-patching, and puts back vivo's original file, which the
patch keeps inside the app as `app.asar.zh-backup`. Reinstalling vivo's own package also undoes everything.

## Which versions it works on

The installer looks at each file inside your copy of the app and picks a mode by itself:

| Your copy | Mode | What you get |
| --- | --- | --- |
| 7.0.5, 7.0.6, or 7.2.1 (the files match the ones the patch was built from) | **Full** | Everything listed under "What it does". 7.0.5 and 7.2.1 were tested in use; 7.0.6 has so far only been checked on a copy of the app. |
| Any other version where the language lock can still be found | **Basic** | vivo's own built-in English is switched on, plus the sign-in and mirroring fixes where their code is found. Chinese text written directly in the code is left alone, so some screens stay Chinese. **Untested.** |
| A version where the lock cannot be found | None | The installer says so and changes nothing. |

The Intel builds have not been tested; if their files are identical to the Apple silicon ones they get
full mode, otherwise basic mode. The installer tells you which mode it will use before you confirm.

After vivo Office Kit updates itself, just run the installer again.

## What it does

The patch changes `Contents/Resources/app.asar` (the app's JavaScript and text) and adds a small
`Contents/Resources/en.lproj` folder. It does not touch
vivo's programs, background services or system extensions, and it needs nothing beyond what ships with macOS.

- Unlocks vivo's own built-in English translation, which the China edition forces off even on an English Mac.
- Adds English for about 200 strings vivo never translated.
- Replaces several thousand Chinese strings written directly in the code (recorder, AI features, calendar,
  backup, connection guides, menus). Full mode only.
- Points the iCloud calendar preset at Apple's global CalDAV service (`caldav.icloud.com`) instead of the
  China-only `caldav.icloud.com.cn`, so iCloud accounts from the US and other regions can sign in. A
  China-region Apple ID can still be used by typing `https://caldav.icloud.com.cn` in the server address box.
- Adds **iCloud Photos** entries to the main sidebar, Home card, File Manager and menu bar, plus the
  in-app iCloud Photos panel (Apple ID + 2FA, photo grid, download), with downloads saved to
  `Pictures/iCloud Photos` for copying to the phone.
- Mirrors the phone's Clock alarm as a normal macOS notification, and cancels it when the phone alarm is
  cancelled or snoozed. This is read-only and needs the phone connected by ADB.
- Tells macOS the app supports English (the China edition only declares Chinese), so macOS's own windows
  inside the app, such as the file picker for importing files, and the app's name in the menu bar are English.
  If the app already has an English folder, it is left alone.
- Makes the vivo account sign-in window English by asking vivo's sign-in page for English, and shows a
  built-in English slide next to it instead of the Chinese slideshow sent by vivo's servers.
- Makes the incoming-call window English (on Mac), the same way as mirroring but with a window of about 4 seconds.
- Makes the phone mirroring and PC mode windows English. Those helper programs only load English when a
  shared setting (`isExport`) is on as they start, so the app turns it on for about 12 seconds each time it
  opens one of them and then turns it off again.

This repository contains **no vivo code**. `patch/edits.dat` is a list of positions and replacement text that
is applied to your own installed copy; in full mode every file is checked against a SHA-256 checksum before and
after. In both modes the rebuilt archive is read back and verified before it replaces the original.

## Known limits

- Tested lightly, on one Mac, by one person. The main window and the mirroring window were seen in English;
  most screens have not been clicked through. If something breaks, restore and open an issue.
- Left in Chinese on purpose: names of Chinese third-party apps, AI prompt templates sent to vivo's servers,
  some one-character sentence fragments, words the app compares against data from the phone (for example the
  album names 相机 and 视频), and anything the phone or vivo's servers send in Chinese. The month calendar now
  hides its lunar date annotations instead of translating them; it shows Gregorian dates and English solar
  terms and festivals.
- Some sentences assembled from fragments read stiffly.
- For about 12 seconds after a mirroring or PC mode window opens, the app reports itself as the international
  edition. Pairing a new device in that moment might fail once; retry.
- Changing `app.asar` breaks the app bundle's code-signature seal (vivo's programs keep their own valid
  signatures). macOS may ask about this.
- Basic mode has never been run on a real copy of another version. It was only exercised by forcing it on 7.0.5,
  where it produced valid code.
- Works only with a phone the China edition already works with. It does not make the app work with phones it
  did not support before.
- Phone alarm notifications need a live ADB connection to the phone. The phone timer is not mirrored into the
  Mac Clock app; macOS does not allow third-party apps to create Clock timers.

## Files

| File | Purpose |
| --- | --- |
| `quick-install.sh` | Downloads this repository and starts the installer. |
| `Install English Patch.command` | Double-clickable launcher for the installer. |
| `install.sh` | The installer dialogs (install, reinstall, restore). |
| `patcher.pl` | Does the work: `perl patcher.pl status`, `install` or `restore`. |
| `patch/edits.dat` | The exact edit lists for 7.0.5, 7.0.6, and 7.2.1 (full mode). |
| `watcher/setup-watcher.sh` | Turns automatic re-patching on or off. |
| `watcher/reapply.sh` | What the background helper runs after a vivo update, including the update check. |
| `latest.json` | The newest release of this patch and the vivo versions it fully supports. Read by the helper (updates) and by the patched app (the line under vivo's update window). |
| `patch/main_prefix.js` | Startup script injected into the app for the mirroring/sign-in language fixes, iCloud Photos sidebar/home card/panel, the in-window Google Photos view, and the update check. |
| `icloud-photos/service.py` | Local iCloud service (pyicloud): sign-in, 2FA, photo list, thumbnails, downloads. |
| `icloud-photos/ui.html` | The iCloud Photos panel shown inside the app. |
| `icloud-photos/setup.sh` | Installs the service and its Python environment. |
| `patch/en.lproj/InfoPlist.strings` | English app name, so macOS shows its own windows in English. |
| `patch/locale_extra.tsv` | English for the strings vivo never translated (used in basic mode). |

## License

MIT for the scripts and translations in this repository. vivo Office Kit itself belongs to vivo.

## Credits

- **[scrcpy](https://github.com/Genymobile/scrcpy)** by Genymobile (Romain Vimont and contributors) powers Wi-Fi phone audio on Mac and Windows. It's licensed under the Apache License 2.0. It isn't bundled: it's downloaded from its official release on first use. See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
