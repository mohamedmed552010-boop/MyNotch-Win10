# MyNotch Win10

Electron + React + TypeScript + Tailwind desktop shell targeting **Windows 10 22H2 x64**. It uses Electron/Chromium and Win32-compatible startup/wallpaper mechanisms; it does not call Windows 11 taskbar APIs.

## Build requirements
- Windows 10 22H2 x64 (the app runtime)
- Node.js 20 LTS or 22 LTS (development/build machine)
- npm
- No .NET runtime is required by the packaged app.

## Run in development
```powershell
npm install
npm run dev
```

## Build the standalone installer
```powershell
npm run dist
```
Installer output: `release\MyNotch-Win10-Setup-0.1.0.exe`

To build an unpacked directory for testing:
```powershell
npm run dist:dir
```

## Current implementation status
Working in this starter:
- Always-on-top, transparent, top-center notch; hover/click expansion.
- Tray menu and Ctrl+Shift+Space toggle.
- Local settings persistence; notch width/color; start-with-Windows for current user (no admin).
- Wallpaper file picker and apply via Windows 10 user desktop registry setting.
- Text clipboard polling/history (20 items) and copy-back.
- Focus/Pomodoro timer.
- Primary-display screenshot capture.
- Clock/RAM widget and animated pixel cat overlay.

Not yet implemented (not represented as working):
- Spotify/YouTube playback metadata and controls: needs Spotify OAuth/Web API (Premium for remote playback) and/or a Windows System Media Transport Controls native bridge for arbitrary players.
- Synced lyrics: needs reliable track metadata plus an LRCLIB/provider integration.
- Per-process volume: needs a native Windows Core Audio `IAudioSessionManager2` COM bridge. The slider shown is only a UI preview.
- Discord DMs/online/unread/call status: Discord does not expose ordinary user-account DM access to third-party apps; do not use self-bots. A bot can only access permitted guild interactions, not personal DMs.
- Continuous video recording: screenshot capture is implemented; video recording requires a capture/encoding pipeline and explicit user consent.
- Windows-wide recent files and image clipboard history require shell/clipboard format integrations. The current list is for files opened through MyNotch only.
- Weather/calendar and automatic wallpaper palette extraction are not included in this initial build.

## Security notes
- Context isolation is enabled, Node integration is disabled, and renderer uses a narrow preload API.
- Do not add Discord user-token automation or scrape private account data.
- Store OAuth tokens in OS-protected storage before adding provider integrations.
- Startup registration is per-user using Electron's login item settings; no elevation is requested.

## Windows 10 compatibility
Electron 33 supports Windows 10. The app uses standard Win32/Electron APIs and does not depend on Windows 11 taskbar alignment, Snap Layout, or Windows App SDK-only APIs. Build on Windows for the most reliable NSIS installer.


## Automatic Windows installer build (GitHub Actions)

The workflow at `.github/workflows/build-windows.yml` builds the x64 NSIS installer on a GitHub-hosted Windows runner whenever code is pushed to `main`/`master`, or when started manually from the Actions tab. After a successful run, open the workflow run and download the `MyNotch-Win10-Setup-x64` artifact.

This workflow has not been run yet. The installer is not available until the source is pushed to a GitHub repository and the workflow completes successfully.
