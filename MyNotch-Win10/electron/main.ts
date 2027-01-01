import { app, BrowserWindow, ipcMain, screen, clipboard, shell, dialog, Tray, Menu, nativeImage, globalShortcut } from "electron";
import path from "node:path";
import fs from "node:fs";
import { execFile, execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const isDev = !app.isPackaged;
let win: BrowserWindow | null = null;
let tray: Tray | null = null;
let taskbarHidden = false;
const recent: string[] = [];
const defaults = {
  notch: true, dock: true, widgets: true, lyrics: true, autoStart: false,
  notchWidth: 220, dockScale: 100, transparency: 0, blur: 30,
  wallpaper: "mountain-01.svg", spotifyClientToken: ""
};
const settingsFile = () => path.join(app.getPath("userData"), "settings.json");
function settings() {
  try { return { ...defaults, ...JSON.parse(fs.readFileSync(settingsFile(), "utf8")) }; }
  catch { return { ...defaults }; }
}
function saveSettings(next: Record<string, unknown>) {
  const safe = { ...settings(), ...next };
  delete (safe as any).spotifyClientToken;
  fs.mkdirSync(app.getPath("userData"), { recursive: true });
  fs.writeFileSync(settingsFile(), JSON.stringify(safe, null, 2));
  return safe;
}
function runPowerShell(script: string) {
  return new Promise<void>((resolve, reject) => execFile("powershell.exe", ["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", script], { windowsHide: true }, error => error ? reject(error) : resolve()));
}
async function hideTaskbar() {
  if (process.platform !== "win32" || taskbarHidden) return;
  const script = "Add-Type -Name W -Namespace Native -MemberDefinition '[System.Runtime.InteropServices.DllImport(\"user32.dll\")] public static extern IntPtr FindWindow(string c,string n); [System.Runtime.InteropServices.DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr h,int n);'; $h=[Native.W]::FindWindow('Shell_TrayWnd',$null); if($h -ne [IntPtr]::Zero){[Native.W]::ShowWindow($h,0)|Out-Null}";
  try { await runPowerShell(script); taskbarHidden = true; } catch { /* taskbar hiding is optional; app remains usable */ }
}
function restoreTaskbarNow() {
  if (process.platform !== "win32" || !taskbarHidden) return;
  const script = "Add-Type -Name W -Namespace Native -MemberDefinition '[System.Runtime.InteropServices.DllImport(\"user32.dll\")] public static extern IntPtr FindWindow(string c,string n); [System.Runtime.InteropServices.DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr h,int n);'; $h=[Native.W]::FindWindow('Shell_TrayWnd',$null); if($h -ne [IntPtr]::Zero){[Native.W]::ShowWindow($h,5)|Out-Null}";
  try { execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", script], { windowsHide: true, stdio: "ignore" }); }
  catch { /* best-effort restore */ }
  finally { taskbarHidden = false; }
}
function createWindow() {
  const display = screen.getPrimaryDisplay();
  win = new BrowserWindow({
    x: display.bounds.x, y: display.bounds.y, width: display.bounds.width, height: display.bounds.height,
    frame: false, transparent: true, backgroundColor: "#00000000", resizable: false,
    movable: false, minimizable: false, maximizable: false, fullscreen: false,
    alwaysOnTop: true, skipTaskbar: true, show: false, hasShadow: false, focusable: true,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.setAlwaysOnTop(true, "screen-saver");
  win.setIgnoreMouseEvents(true, { forward: true });
  if (isDev) win.loadURL("http://127.0.0.1:5173"); else win.loadFile(path.join(__dirname, "../dist/index.html"));
  win.once("ready-to-show", () => { if (!process.argv.includes("--hidden")) win?.showInactive(); void hideTaskbar(); });
  win.on("closed", () => { win = null; });
}
function registerShortcuts() {
  globalShortcut.register("Alt+Space", () => { win?.show(); win?.focus(); win?.webContents.send("launcher:toggle"); });
  globalShortcut.register("CommandOrControl+Shift+Space", () => { win?.showInactive(); win?.webContents.send("notch:toggle"); });
}
app.whenReady().then(() => {
  createWindow();
  tray = new Tray(nativeImage.createFromDataURL("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l6sAAAAASUVORK5CYII="));
  tray.setToolTip("MyNotch Win10");
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "Show MyNotch", click: () => win?.showInactive() },
    { label: "Settings", click: () => win?.webContents.send("settings:open") },
    { type: "separator" }, { label: "Exit", click: () => app.quit() }
  ]));
  registerShortcuts();
});
app.on("activate", () => win?.showInactive());
app.on("before-quit", () => { globalShortcut.unregisterAll(); restoreTaskbarNow(); });
app.on("window-all-closed", () => { /* tray keeps the app alive */ });

ipcMain.handle("settings:get", () => settings());
ipcMain.handle("settings:set", (_e, value) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid settings");
  const next = saveSettings(value);
  if (typeof (value as any).autoStart === "boolean") app.setLoginItemSettings({ openAtLogin: Boolean((value as any).autoStart), path: process.execPath, args: ["--hidden"] });
  return next;
});
ipcMain.handle("window:interactive", (_e, interactive: boolean) => {
  win?.setIgnoreMouseEvents(!interactive, { forward: true });
  return true;
});
ipcMain.handle("window:show", () => { win?.showInactive(); return true; });
ipcMain.handle("clipboard:read", () => clipboard.readText());
ipcMain.handle("clipboard:write", (_e, value: string) => { clipboard.writeText(String(value ?? "")); return true; });
ipcMain.handle("files:pickFolder", async () => {
  const r = await dialog.showOpenDialog({ properties: ["openDirectory"] });
  return r.canceled ? null : r.filePaths[0];
});
ipcMain.handle("files:pickAudio", async () => {
  const r = await dialog.showOpenDialog({ properties: ["openFile"], filters: [{ name: "Audio", extensions: ["mp3","wav","m4a","ogg","flac"] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  const p = r.filePaths[0]; recent.unshift(p);
  return { path: p, url: pathToFileURL(p).href, name: path.basename(p) };
});
ipcMain.handle("files:list", (_e, folder: string) => {
  if (typeof folder !== "string" || !path.isAbsolute(folder) || !fs.existsSync(folder)) throw new Error("Folder not found");
  return fs.readdirSync(folder, { withFileTypes: true }).map(entry => {
    const full = path.join(folder, entry.name);
    try { const st = fs.statSync(full); return { name: entry.name, path: full, isDirectory: entry.isDirectory(), size: st.size, modified: st.mtimeMs, url: entry.isDirectory() ? "" : pathToFileURL(full).href }; } catch { return null; }
  }).filter(Boolean).sort((a: any,b: any) => Number(b.modified)-Number(a.modified));
});
ipcMain.handle("files:move", (_e, source: string, destinationFolder: string) => {
  if (![source,destinationFolder].every(p => typeof p === "string" && path.isAbsolute(p)) || !fs.existsSync(source) || !fs.existsSync(destinationFolder)) throw new Error("Invalid move request");
  const target = path.join(destinationFolder, path.basename(source));
  if (fs.existsSync(target)) throw new Error("A file with that name already exists");
  try { fs.renameSync(source, target); } catch (error: any) { if (error?.code !== "EXDEV") throw error; fs.cpSync(source, target, { recursive: true, errorOnExist: true }); fs.rmSync(source, { recursive: true, force: true }); } return target;
});
ipcMain.handle("files:open", async (_e, filePath: string) => {
  if (typeof filePath !== "string" || !path.isAbsolute(filePath) || !fs.existsSync(filePath)) throw new Error("File not found");
  recent.unshift(filePath); await shell.openPath(filePath); return true;
});
ipcMain.handle("files:recent", () => recent.slice(0, 12));
ipcMain.handle("apps:open", async (_e, id: string) => {
  const urls: Record<string,string> = {
    chrome: "https://www.google.com/chrome/", whatsapp: "https://web.whatsapp.com/", spotify: "https://open.spotify.com/",
    chatgpt: "https://chatgpt.com/", telegram: "https://web.telegram.org/", photoshop: "https://www.adobe.com/products/photoshop.html",
    zoom: "https://zoom.us/", notion: "https://www.notion.so/", teams: "https://teams.microsoft.com/"
  };
  const commands: Record<string,string> = { files: "explorer.exe", settings: "ms-settings:", taskmgr: "taskmgr.exe", notes: "notepad.exe" };
  if (urls[id]) { await shell.openExternal(urls[id]); return true; }
  if (commands[id]) { if (commands[id].endsWith(":")) await shell.openExternal(commands[id]); else { const target = path.join(process.env.WINDIR || "C:\\Windows", "System32", commands[id]); const error = await shell.openPath(target); if (error) throw new Error(error); } return true; }
  throw new Error("Unsupported application");
});
ipcMain.handle("spotify:request", async (_e, token: string, method: string, endpoint: string, body?: unknown) => {
  if (typeof token !== "string" || !token.trim() || !/^\/(me|search|playlists|tracks|albums|artists)(\/|\?|$)/.test(endpoint)) throw new Error("Invalid Spotify request");
  if (!["GET","POST","PUT","DELETE"].includes(method)) throw new Error("Invalid method");
  const response = await fetch("https://api.spotify.com/v1" + endpoint, { method, headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  if (response.status === 204) return { ok: true };
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error?.message || "Spotify API request failed");
  return data;
});
ipcMain.handle("system:folders", () => {
  const home = app.getPath("home");
  const names = ["Desktop","Downloads","Documents","Pictures","Music","Videos","Home","OneDrive","This PC"];\n  return names.map(name => { const p = name === "Home" || name === "This PC" ? home : path.join(home, name); return { name, path: p }; });
});
