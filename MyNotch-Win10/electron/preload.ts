import { contextBridge, ipcRenderer } from "electron";
contextBridge.exposeInMainWorld("mynotch", {
  getSettings: () => ipcRenderer.invoke("settings:get"),
  setExpanded: (expanded: boolean, width: number) => ipcRenderer.invoke("window:expanded", expanded, width),
  setSettings: (s: unknown) => ipcRenderer.invoke("settings:set", s),
  readClipboard: () => ipcRenderer.invoke("clipboard:read"),
  writeClipboard: (v: string) => ipcRenderer.invoke("clipboard:write", v),
  pickWallpaper: () => ipcRenderer.invoke("files:pickWallpaper"),
  setWallpaper: (p: string) => ipcRenderer.invoke("wallpaper:set", p),
  openFile: (p: string) => ipcRenderer.invoke("files:open", p),
  getRecentFiles: () => ipcRenderer.invoke("files:recent"),
  addRecentFile: (p: string) => ipcRenderer.invoke("files:addRecent", p),
  captureScreen: () => ipcRenderer.invoke("screen:capture"),
  getMetrics: () => ipcRenderer.invoke("system:metrics"),
  onOpenSettings: (cb: () => void) => ipcRenderer.on("open-settings", cb)
});
