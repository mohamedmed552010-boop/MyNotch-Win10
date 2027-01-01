# MyNotch Win10 — Aya desktop experience

Electron + React + TypeScript + Tailwind + Framer Motion desktop overlay for Windows 10 x64. This extends the existing Electron/Vite project across the four requested phases.

## Requirements
- Windows 10 22H2 x64
- Node.js 20 LTS or 22 LTS
- npm
- Internet access during the first dependency installation
- No .NET runtime or administrator permission is required by the packaged app

## Run in development
Open PowerShell in this folder:
```powershell
npm install
npm run dev
```
The overlay starts on the primary display. Right-click a desktop widget to remove it. Press **Alt+Space** for the app launcher. Use the tray icon to open the app or exit.

## Build the Windows installer
Double-click `build.bat`, or run:
```powershell
npm install
npm run build
npx electron-builder --win nsis --x64
```
The installer is generated at `release\MyNotch-Setup-0.2.0.exe`. The batch file copies it to `dist\MyNotch-Setup.exe`.

Build on Windows for the most reliable NSIS packaging. GitHub Actions also builds the x64 installer on a Windows runner when run manually or when the feature branch is pushed.

## Implemented
- Full-display transparent, always-on-top Electron overlay; click-through outside interactive surfaces.
- Notch with idle waveform, hover/click expansion, startup hello animation, and spring motion.
- Real local system clock, six offline 4K scalable mountain wallpapers, and macOS-style dock.
- Draggable glass widgets: weather design card, four world clocks, IHSG quote card, and small app shortcuts. Right-click removes a widget for the current session.
- Alt+Space app launcher with search and Apps/Modules/Widgets tabs.
- Control Center with toggles, sliders, music card, and appearance palette.
- Floating lyrics demo with a four-second line advance.
- Aya Files browser: choose a real folder, browse, preview images, and drag files onto sidebar folders to move them.
- Settings for feature visibility, startup, notch/dock sizing, transparency, blur, and wallpaper.
- Local audio file playback and Spotify Web API access-token support for search, current playback, play/pause, and next-track requests.

## Spotify connection
Spotify Web API needs a short-lived access token with scopes such as `user-read-playback-state`, `user-read-currently-playing`, and `user-modify-playback-state`. Paste it into Settings. The token stays in renderer memory and is not saved to disk. Remote playback generally requires Spotify Premium and an active playback device. Without a token, local audio playback remains available.

## Windows taskbar
The app hides the Windows taskbar while the overlay runs and requests restoration on normal application exit. If the process is force-killed or Windows crashes, the taskbar may not be restored; restart Explorer or sign out/in to recover it. No elevation is requested.

## Limitations
- Weather and IHSG values are presentation/demo data, not live feeds.
- Brightness, Wi-Fi, Bluetooth, Quiet, and several Control Center tiles are interface toggles only; they do not change Windows device settings.
- Lyrics are demo lines and advance every four seconds; they are not fetched from a licensed provider.
- Wallpaper artwork is vector-based 4K SVG landscape artwork, not raster anime screenshots.
- Dock web-service shortcuts open their web destinations; local Windows apps use Windows launch commands.
- Widget positions and deleted-widget state are session-only in this integrated build.

## Security
Electron context isolation is enabled, Node integration is disabled, and the renderer uses a narrow preload API. The Spotify token is never persisted. File operations use absolute paths selected through the app's folder picker.
