# vivo Office Kit for Windows — English patch (test build)

Turns the China edition of vivo Office Kit (pcsuite) for Windows into English: the main app, its menus, and the phone mirroring and PC mode windows.

This is the Windows version of the patch in [vivo-office-kit-english](https://github.com/JacksonJones2003/vivo-office-kit-english). It uses the same translations as the Mac version, carried over to the Windows build of the app.

> **New in 1.15.2:** the 7.2.1 translation now matches the public **Windows 7.2.1.0** build. Ten files in 1.15.0 had lists built from a different 7.2.1 variant; that forced Basic mode and left large parts of the app Chinese. The startup-script refresh was also fixed so Full mode gets the current Google Photos/iCloud/update features instead of the older 7.2.1 copy. The patch now records which files each supported version should translate and will not report **Full** unless every one of those files matches. See [Verifying a build](#verifying-a-build).

> [!IMPORTANT]
> - **This is a test build.** It has been checked against copies of vivo Office Kit 7.0.5 and 7.0.6 for Windows (China edition): the patched app archive is read by vivo's own Electron, and every script in it compiles. 7.0.6 has been used as the installed app. The 7.2.1 lists have been matched file-for-file against the public Windows 7.2.1.0 build and applied to a real Windows install; all 14,190 translations are placed and every patched script compiles. The screens have not been clicked through here. The 7.2.1 patch also switches the separate Remote PC helper to its built-in English and English guide media.
> - The 7.0.5 and 7.0.6 patch also backports the calendar fixes from the 7.2.1 patch: the home, week and month calendars show Gregorian dates with English solar terms and holidays instead of the generated Chinese lunar annotations, the year view uses English weekday names, and the calendar tabs and Today tooltip are in English.
> - The older Windows builds also replace the remaining mixed Chinese/English home-card messages. Empty cards now read “No notes”, “No albums”, “No recordings”, “No events” and “No to-dos”; their sync prompts are complete English sentences too.
> - On Windows, the visible **Albums** feature is replaced by **Google Photos**: its sidebar item, home card and routes are hidden, and a Google Photos card/entry opens the real Google Photos sign-in page in a real Chrome/Edge window **docked inside OfficeKit beside its sidebar**. You can sign in with your Google Account and see your library inside the app. The Google Photos home card and loading screen follow OfficeKit's dark/light theme; in compact sidebar mode the Google Photos label hides like the native items, and the docked view follows sidebar width changes. If docking is unavailable, the browser window opens standalone instead. This uses an installed browser, not an official Google API integration. The app's dormant phone-album sync code is left in place.
> - On Windows, an **iCloud Photos** entry and Home card open a Google Photos-style iCloud panel in the OfficeKit window. It is backed by a bundled local iCloud service (Apple ID + two-factor code, library grid, search, viewer, downloads); no separate Python install is required. If the local service cannot start, it falls back to Apple's iCloud Photos website in a docked real browser. The iCloud card/loading follow dark mode and the compact label hides like native items.
> - This project was made entirely by **Claude**, an AI model made by Anthropic: the analysis, the translations, the installer and this README. No human has reviewed the code or the translations line by line.
> - It is unofficial and not affiliated with or endorsed by vivo. Use it at your own risk.

## Install

You need the China edition of vivo Office Kit already installed from vivo's own installer.

1. Download the zip from the [latest Windows release](https://github.com/JacksonJones2003/vivo-office-kit-english/releases?q=windows&expanded=true) and unzip it.
2. Double-click **Install English Patch.cmd**. If Windows shows "Windows protected your PC", click **More info** › **Run anyway**.
3. Click **Yes** when Windows asks for administrator permission. vivo Office Kit is installed in Program Files, which only administrators may change.
4. Click **Install English**, and let it quit vivo Office Kit if it is running.
5. It then offers to keep English after vivo updates (see below). Finally, click **Open vivo Office Kit**.

**One-line install:** open PowerShell, paste this line, and press Enter:

```powershell
irm https://raw.githubusercontent.com/JacksonJones2003/vivo-office-kit-english/main/windows/quick-install.ps1 | iex
```

## Staying English after vivo updates

vivo Office Kit updates itself, and each update puts the app back into Chinese. If you answer **Yes, Keep English** when the installer asks, it sets up a small background helper:

- A scheduled task, **vivo English Watcher**, starts the helper when you sign in to Windows. It runs with your account's highest privileges, so it can update vivo Office Kit in Program Files without asking each time. Windows asks for this permission once, during installation.
- Every 10 seconds the helper checks a few things. Each check is one file or process lookup.
  - **vivo replaced the app's files:** it waits for the update to finish and reapplies the patch.
  - **vivo Office Kit was just opened:** if the app isn't in English and the helper can't fix it on its own, it shows a popup. Tick **Don't remind me again** to stop these popups. Running the installer again turns them back on.
  - **The patched app sent a request**, for example from the **Check for updates** button.
- **vivo's updater restarts the app while it is updating.** Windows doesn't allow changing an app's files while it is running, so the helper asks to restart vivo Office Kit in English. If you choose **Later**, it reapplies the patch the next time vivo Office Kit is closed.
- **New translations arrive as a popup.** The helper checks `windows/latest.json` in this repository for a newer release of the patch at these times:
  - when you open vivo Office Kit (at most once an hour);
  - about twice a day;
  - right after vivo updates the app.

  If there is a newer release, it asks whether to install it. Only if you click **Install** does it download the release zip from this repository's Releases page, check it against the SHA-256 checksum in `latest.json`, switch to it, and re-patch the app. **Not Now** silences that version for three days.
- **Reinstalling vivo Office Kit from scratch is covered too.** The helper lives outside the app, in `%LOCALAPPDATA%\vivo-office-kit-english-watcher`, so it survives a reinstall.
- A log is kept in `%LOCALAPPDATA%\vivo-office-kit-english-watcher\vivo-office-kit-english.log`.

To turn it off, run the installer and choose **Restore Chinese**, or run `watcher\setup-watcher.ps1 remove`.

## Google Photos instead of Albums (Windows)

The Windows patch hides vivo's built-in **Albums** interface and replaces it with **Google Photos**:

- The **Albums** item is removed from the left sidebar and Home card grid. Direct `#/album` routes are sent back to Home, so the old Albums screen is not reachable.
- A **Google Photos** entry appears in the sidebar, and a Google Photos card replaces the Albums card on Home. Clicking either opens the real [Google Photos sign-in page](https://photos.google.com/login) in an installed Chrome or Edge `--app` window and docks that real browser window inside OfficeKit’s content area, to the right of OfficeKit’s sidebar. After signing in it displays your Google Photos library inside the app.
- Clicking immediately shows a Google Photos-styled loading screen in the content area (animated pinwheel, shimmering library skeleton and “Opening Google Photos”). It stays until the docked window is ready, so there is clear feedback even before Chrome has created its window. If docking falls back to a standalone browser window, the loading screen is replaced by a short “opened outside OfficeKit” notice.
- Sign in with your Google Account in that window. The patch launches installed Chrome (or Edge, or your default browser as a fallback) in `--app` mode with a dedicated profile under `%APPDATA%\pcsuite\google-photos-browser`, so sign-in survives closing the window and restarting vivo Office Kit. It does not use or expose your everyday Chrome/Edge profile.
- This is not an official Google Photos API integration, and Google controls sign-in availability. A real installed browser is used because Google rejects sign-in inside Electron's embedded browser as “not secure.” The patch never sees or receives your Google password.
- The Google Photos home card and loading screen follow OfficeKit's light/dark theme. In compact sidebar mode the Google Photos entry becomes the same 32px icon-only row as native items; its label returns when the sidebar expands.
- **Experimental docking:** a small helper uses Windows window APIs to remove the browser’s title bar and reparent it inside OfficeKit, sizing the real browser so its page fills the content area edge-to-edge without Chrome’s white gutter showing. It resizes with the OfficeKit window and follows sidebar width changes. Chrome starts off-screen and is only revealed after it is docked, so it does not flash as a separate window during startup. Clicking another OfficeKit sidebar item closes the docked browser; cookies stay saved in the dedicated profile. If docking cannot attach, the helper restores the browser on-screen as a normal standalone window (and falls back to your default browser if no window was created), so sign-in still works. This is unofficial and could break with future Chrome, Windows, or OfficeKit updates.
- Only the visible Albums UI is removed. vivo's phone-album and backup code is left dormant in the app so shared backup routines are not broken.

## iCloud Photos (Windows)

The Windows patch adds an **iCloud Photos** entry to the left sidebar and a Google Photos-style **home card**:

- Clicking either opens a custom iCloud Photos panel in the content area beside the OfficeKit sidebar. The panel has a dark top bar with search, a square photo grid, hover selection, a dark viewer, and downloads.
- It is backed by a bundled local iCloud service (`english-patch-icloud-service.exe`) built with [pyicloud](https://github.com/timlaing/pyicloud). Sign in with your Apple ID and the normal six-digit code. The service stores its session under `%APPDATA%\pcsuite\icloud-photos` and downloads go to `Pictures\iCloud Photos`. It runs only while Office Kit is open and listens on `127.0.0.1`.
- The Windows service executable is self-contained: it includes Python and the required libraries, so you do not need to install Python. Your Apple password goes only to Apple; it is not stored by the patch.
- The iCloud card, loading screen and panel follow OfficeKit's light/dark theme. In compact sidebar mode the iCloud entry becomes the same 32px icon-only row as native items; the label returns when the sidebar expands. The panel follows sidebar width changes and clicking another sidebar item closes it.
- If the local service cannot start (for example, a missing or blocked executable), the patch falls back to [iCloud Photos web](https://www.icloud.com/photos/) in a real Chrome/Edge window docked beside the sidebar. The dedicated `icloud-photos-browser` profile keeps that fallback signed in.
- This is not an official Apple API integration and is not affiliated with or endorsed by Apple. Apple controls iCloud availability and may change its internal API.

iCloud Photos is a trademark of Apple Inc.

Google Photos and the Google Photos logo are trademarks of Google LLC. This project is unofficial and is not affiliated with or endorsed by Google.

## Phone audio on PC (no mirroring)

The patch adds a small **speaker button** to your phone's card in vivo Office Kit, next to **Transfer history** and **Handoff connectivity**. It plays your phone's sound through this PC, like a speaker, without mirroring the screen. It can connect two ways:

- **Bluetooth** works as soon as your phone is paired with this PC. Bluetooth audio is always compressed.
- **Wi-Fi (lossless)** sends the sound over your home network as lossless FLAC, so it can sound better than Bluetooth. It uses [scrcpy](https://github.com/Genymobile/scrcpy) by Genymobile (see Credits).

How to use it:
- **Turn it on:** click the speaker button. It connects in a few seconds and turns green.
- **Volume and settings:** click the green button again to open a panel. It has:
  - a **volume slider** for your phone's sound on the PC only, not other apps;
  - **Sound via: Bluetooth | Wi-Fi (lossless)**;
  - for Wi-Fi, **Also play on the phone**.

  Changing a setting reconnects. All of them are remembered.
- **Turn it off:** choose **Turn off phone audio** in that panel. Quitting vivo Office Kit also turns it off. Your phone goes back to its own speaker.

Notes for **Bluetooth**:
- Your phone must be paired with this PC in Windows Bluetooth settings (Windows 10 2004 or newer).
- If your earbuds are connected to the phone, they take priority, so disconnect them first.
- The phone's own volume buttons don't change the PC volume, because Windows ignores the volume commands phones send. Use the slider. (Android's developer option **Disable absolute volume** makes the phone buttons work, but it changes how volume works for every Bluetooth device, including cars and earbuds.)

Notes for **Wi-Fi**:
- **One-time download:** the first time you choose Wi-Fi, the patch downloads the official scrcpy release (about 11 MB) from scrcpy's GitHub page. It checks the download against its published checksum before using it.
- **Debugging access:** your phone must allow debugging from this PC over the network. If the phone is plugged in by USB, the patch sets this up automatically. If the phone asks to **Allow debugging** from this computer, tap **Allow**, then **Always allow**. If Wi-Fi audio says the phone isn't accepting connections, plug the phone into the PC with a USB cable once and try again.
- **Requirements:** the phone and PC must be on the same network, and the phone needs Android 11 or newer.
- **Apps can opt out:** some apps block their audio from being captured, and their sound won't come through.
- **Separate from vivo:** Wi-Fi audio runs its own copy of Android's `adb` on its own port, so it doesn't interfere with vivo Office Kit.

For both:
- Sound goes to Windows' current output device. If you hear nothing, pick your speakers or headset in the taskbar's sound menu.
- Phone calls stay on the phone. This is media audio only.
- Don't use it at the same time as vivo's phone mirroring, which also sends phone sound to the PC.

How it works: the patch installs a small PowerShell helper next to vivo's files (`resources\english-patch-bt-audio.ps1`) that vivo Office Kit starts when you click the button.
- **Bluetooth** uses Windows' built-in Bluetooth audio receiver (`AudioPlaybackConnection`).
- **Wi-Fi** runs scrcpy in audio-only mode (`--no-window --audio-codec=flac`).
- **Volume:** in both modes, the helper sets the volume of the phone's audio stream through Windows' per-app volume controls.

## Checking for patch updates from inside the app

The patched app's main window has a small **English patch vX · Check for updates** button in the bottom-right corner. Click **–** to shrink it to a small **EN** badge. **Settings › Version info** has an **English patch** section. These work as in the Mac version.

When vivo Office Kit shows its own update window, the patch adds a line saying whether a full English translation exists for that version. To know this, the patched app downloads the small `windows/latest.json` file from GitHub when it starts and every 6 hours. Nothing about you or your devices is sent.

## Undo

Run the installer again and click **Restore Chinese**. This also turns off automatic re-patching and puts back vivo's original file, which the patch keeps as `app.asar.zh-backup` in `resources`. Reinstalling vivo's own package also undoes everything.

**If another English patch was installed before:** the installer notices that `app.asar` was already changed by another tool, and uses vivo's untouched copy (`app.asar.original`) instead. The other tool's version is kept as `app.asar.pre-english-patch`.

## Which versions it works on

| Your copy | Mode | What you get |
|---|---|---|
| 7.0.5, 7.0.6, or the public Windows 7.2.1.0 for China edition | Full | All of the above. For 7.0.5/7.0.6, 66 translated files (most identical to Mac). For 7.2.1, 73 translated files. The 7.2.1 patch also makes the Remote PC helper English. |
| A different build with the same version number, or any other version where the language lock is found | Basic | vivo's own built-in English is switched on. Chinese text written directly in the code is left alone, so some screens stay Chinese. The installer and helper list the files without a full translation. |
| A version where the lock cannot be found | None | The installer says so and changes nothing. |

Full mode requires the files in your copy to match those of a supported build exactly. Two vivo installers can carry the same version number with different files. If that happens, the patch falls back to Basic instead of claiming a full translation; it now lists the files that could not be fully translated and does not list the build as Full.

## Verifying a build

`verify-full.ps1` is a read-only check for a real installation. It invokes the same version-target and checksum comparison as the installer:

```powershell
powershell -ExecutionPolicy Bypass -File .\verify-full.ps1
```

Add `-App "C:\Program Files (x86)\pcsuite"` to check another install. It exits 0 only when the full-translation data covers every target file of that exact build; otherwise it exits 1 and lists the files with no full translation. Use it before adding a version to `full_versions` in `latest.json`, or when checking whether a new vivo release is supported.

## For maintainers: how the Windows translation was made

- `patch\edits.dat` holds the Mac edit lists, plus Windows lists for the 18 files whose Windows build differs for 7.0.5/7.0.6 (and 24 for 7.2.1). Each list is keyed by the original file's SHA-256, so the right one is chosen automatically.
- `patch\targets.tsv` lists the files each fully supported version is expected to translate. A build is reported as Full only when every listed file uses a complete checksum-matched list; version strings alone are not trusted. Add a version's paths here only after `verify-full.ps1` passes on a real install of that build.
- `patch\calendar_extra.tsv` is applied after those checksum-verified edits. It carries the improvements that were never backported to the older 7.0.x lists: English solar terms and observances, hidden Chinese lunar-day labels, English calendar tabs, weekday names and year view, plus complete English home-card empty-state and sync messages (replacing the old Chinese sentence templates that produced hybrids such as “无Notes”). Each entry is an exact old-text match and is skipped when that text is absent.
- `patch\main_prefix.js` also injects the Google Photos replacement into the main window: it hides the native Albums sidebar/home card, swaps in a Google Photos card and sidebar entry, redirects native Albums routes to Home, shows the loading overlay/toast, and asks the main process (through the `__VOK_GOOGLE_PHOTOS__` console sentinel) to launch installed Chrome/Edge in `--app` mode with the dedicated `google-photos-browser` profile and the Google Photos sign-in URL. It adds the iCloud Photos sidebar item and home card backed by a local iCloud service (`english-patch-icloud-service.exe`) and the same Google Photos-style panel; if that service is unavailable, it falls back to iCloud Photos web using the `icloud-photos-browser` profile and the docked browser. The patcher copies `patch\google-photos-dock.ps1` to the app’s resources as `english-patch-google-photos-dock.ps1` and copies `patch\english-patch-icloud-service.exe`; the dock helper uses Win32 `SetParent`/`SetWindowPos` to clip the browser title bar and margins and dock the real Chrome/Edge window beside OfficeKit’s sidebar, polling the parent client size and a sidebar-inset file for resizes. If it fails, the browser is restored as a standalone window and the loading overlay is swapped for a notice.
- **How the Windows lists were built:** each Mac edit was located in the Windows file by its surrounding text, using vivo's Mac build of the same version as the reference. Windows writes `\r\n` where the Mac build writes `\n` in a few template strings.
- **Checks:** For 7.0.5/7.0.6, all 3,567 edits were placed. For 7.2.1, all 14,190 edits were placed. No Chinese text remains on Windows that the patched Mac build does not also keep. Patch 1.15.2 replaces the 10 mismatched 7.2.1.0 lists (the 1.15.0 lists were built from a different 7.2.1 variant), adds the target-file guard described above, and fixes refreshing the injected startup script when the existing prefix has no newline before `module.exports`. Run `verify-full.ps1` on a real install before publishing any new full version.
- **Remote PC helper:** `patcher.ps1` also patches `vivoControl\resources\app.asar` (the separate Remote PC helper): it switches the helper's built-in language to English, uses the English permission-guide media, and keeps a backup for restore.
- **To publish:**
  1. For each new full version, run `verify-full.ps1` on a real install of that exact build and add its target files to `patch\targets.tsv`. A version missing from that file can never be reported as Full.
  2. Bump `PATCH_VERSION` in `patcher.ps1`.
  3. Zip the `windows` folder and attach it to a GitHub release tagged `windows-vX.Y.Z`. Untick **Set as the latest release**, because installed Mac apps link to the latest release. The `latest.json` inside that zip is intentionally the previous release's manifest; update the repository copy afterwards.
  4. Put the asset's URL and SHA-256 into `windows/latest.json`, then push.
- **Experimental, off by default:** `patcher.ps1 install -Bridge` removes vivo's PC-side check that stops Infinite collaboration from running alongside desktop mode. `-NoBridge` turns it off again. It doesn't make typing work in desktop mode, because the phone sends Infinite collaboration keystrokes to its own screen.
- **Mac and Windows never take each other's updates.** Mac helpers read the root `latest.json` and accept downloads from either `…/vivo-office-kit-english-mac/releases/download/` or the current `…/vivo-office-kit-english/releases/download/` host. Windows helpers read `windows/latest.json` and only accept `…/releases/download/windows-v…`.

## Credits

- **[scrcpy](https://github.com/Genymobile/scrcpy)** by Genymobile (Romain Vimont and contributors) powers Wi-Fi phone audio. It's licensed under the Apache License 2.0. It isn't bundled: it's downloaded from its official release on first use. See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
- **Translations** come from the Mac version of this patch.
