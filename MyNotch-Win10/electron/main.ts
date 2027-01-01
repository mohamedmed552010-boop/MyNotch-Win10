import { app, BrowserWindow, ipcMain, screen, clipboard, desktopCapturer, shell, dialog, Tray, Menu, nativeImage, globalShortcut } from "electron";
import path from "node:path";
import fs from "node:fs";
import { execFile } from "node:child_process";

const isDev = !app.isPackaged;
let notch: BrowserWindow | null = null;
let tray: Tray | null = null;
const recent: string[] = [];
const settingsPath = () => path.join(app.getPath("userData"), "settings.json");
const defaultSettings = { notchPosition: "top-center", notchWidth: 360, notchColor: "#111318", startWithWindows: false, widgets: { music: true, lyrics: true, volume: true, clipboard: true, recent: true, focus: true, recording: true, discord: false, calls: true } };
function readSettings() {
  try { return { ...defaultSettings, ...JSON.parse(fs.readFileSync(settingsPath(), "utf8")) }; }
  catch { return defaultSettings; }
}
function writeSettings(value: unknown) { fs.mkdirSync(app.getPath("userData"), { recursive: true }); fs.writeFileSync(settingsPath(), JSON.stringify(value, null, 2)); }
function createNotch() {
  const display = screen.getPrimaryDisplay();
  const width = Math.max(280, Math.min(520, Number(readSettings().notchWidth) || 360));
  notch = new BrowserWindow({
    width, height: 82, x: Math.round(display.workArea.x + (display.workArea.width - width) / 2), y: display.bounds.y + 5,
    frame: false, transparent: true, resizable: false, movable: false, minimizable: false, maximizable: false,
    alwaysOnTop: true, skipTaskbar: true, show: false, hasShadow: false,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  notch.setAlwaysOnTop(true, "screen-saver");
  if (isDev) notch.loadURL("http://127.0.0.1:5173"); else notch.loadFile(path.join(__dirname, "../dist/index.html"));
  notch.once("ready-to-show", () => { if (!process.argv.includes("--hidden")) notch?.show(); });
  notch.on("closed", () => { notch = null; });
}
function setStartup(enabled: boolean) {
  app.setLoginItemSettings({ openAtLogin: enabled, path: process.execPath, args: ["--hidden"] });
  const s = readSettings(); s.startWithWindows = enabled; writeSettings(s);
}
app.whenReady().then(() => {
  if (process.platform !== "win32") dialog.showErrorBox("Windows required", "MyNotch Win10 is designed for Windows 10 22H2 x64.");
  createNotch();
  tray = new Tray(nativeImage.createFromDataURL("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l6sAAAAASUVORK5CYII="));
  tray.setToolTip("MyNotch Win10");
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "Show / hide notch", click: () => notch?.isVisible() ? notch.hide() : notch?.show() },
    { label: "Settings", click: () => notch?.webContents.send("open-settings") },
    { type: "separator" }, { label: "Exit", click: () => app.quit() }
  ]));
  globalShortcut.register("CommandOrControl+Shift+Space", () => notch?.isVisible() ? notch.hide() : notch?.show());
});
app.on("window-all-closed", () => {
  // Keep the process alive so the tray icon can reopen the notch.
});
app.on("before-quit", () => globalShortcut.unregisterAll());

ipcMain.handle("settings:get", () => readSettings());
ipcMain.handle("settings:set", (_e, s) => {
  writeSettings(s);
  if (s.startWithWindows !== undefined) setStartup(Boolean(s.startWithWindows));
  if (notch && s.notchWidth) {
    const display = screen.getPrimaryDisplay();
    const width = Math.max(300, Math.min(680, Number(s.notchWidth)));
    const x = s.notchPosition === "top-left" ? display.workArea.x + 12 : s.notchPosition === "top-right" ? display.workArea.x + display.workArea.width - width - 12 : display.workArea.x + Math.round((display.workArea.width - width) / 2);
    notch.setBounds({ x, y: display.bounds.y + 5, width, height: notch.getBounds().height });
  }
  return true;
});
ipcMain.handle("window:expanded", (_e, expanded: boolean, width: number) => {
  if (!notch) return false;
  const display = screen.getPrimaryDisplay();
  const w = Math.max(300, Math.min(680, Number(width) || 360));
  const s = readSettings();
  const x = s.notchPosition === "top-left" ? display.workArea.x + 12 : s.notchPosition === "top-right" ? display.workArea.x + display.workArea.width - w - 12 : display.workArea.x + Math.round((display.workArea.width - w) / 2);
  notch.setBounds({ x, y: display.bounds.y + 5, width: w, height: expanded ? 560 : 62 });
  return true;
});
ipcMain.handle("clipboard:read", () => {
  const text = clipboard.readText();
  return text ? { type: "text", value: text, at: Date.now() } : null;
});
ipcMain.handle("clipboard:write", (_e, value: string) => { clipboard.writeText(value); return true; });
ipcMain.handle("files:pickWallpaper", async () => {
  const result = await dialog.showOpenDialog({ properties: ["openFile"], filters: [{ name: "Images", extensions: ["png", "jpg", "jpeg", "webp", "bmp"] }] });
  return result.canceled ? null : result.filePaths[0];
});
ipcMain.handle("files:open", async (_e, filePath: string) => { if (fs.existsSync(filePath)) await shell.openPath(filePath); });
ipcMain.handle("files:recent", () => recent.slice(0, 10));
ipcMain.handle("files:addRecent", (_e, filePath: string) => { if (fs.existsSync(filePath)) { const next = [filePath, ...recent.filter(x => x !== filePath)].slice(0, 10); recent.splice(0, recent.length, ...next); } return recent; });
ipcMain.handle("wallpaper:set", async (_e, filePath: string) => {
  if (!fs.existsSync(filePath)) throw new Error("Wallpaper file not found");
  const script = `$p='${filePath.replace(/'/g, "''")}'; Set-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop' -Name Wallpaper -Value $p; rundll32.exe user32.dll,UpdatePerUserSystemParameters`;
  await new Promise<void>((resolve, reject) => execFile("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], (err) => err ? reject(err) : resolve()));
  return true;
});
ipcMain.handle("screen:capture", async () => {
  const sources = await desktopCapturer.getSources({ types: ["screen"], thumbnailSize: { width: 1920, height: 1080 } });
  if (!sources[0]) throw new Error("No screen available");
  const out = path.join(app.getPath("videos"), `MyNotch-${new Date().toISOString().replace(/[:.]/g, "-")}.png`);
  fs.writeFileSync(out, sources[0].thumbnail.toPNG());
  return out;
});
ipcMain.handle("system:metrics", () => ({ memory: Math.round((1 - require("node:os").freemem() / require("node:os").totalmem()) * 100), cpu: 0 }));
