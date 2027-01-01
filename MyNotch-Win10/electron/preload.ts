import { contextBridge, ipcRenderer } from "electron";
contextBridge.exposeInMainWorld("mynotch", {
  getSettings: () => ipcRenderer.invoke("settings:get"),
  setSettings: (s: unknown) => ipcRenderer.invoke("settings:set", s),
  setInteractive: (v: boolean) => ipcRenderer.invoke("window:interactive", v),
  show: () => ipcRenderer.invoke("window:show"),
  readClipboard: () => ipcRenderer.invoke("clipboard:read"),
  writeClipboard: (v: string) => ipcRenderer.invoke("clipboard:write", v),
  pickFolder: () => ipcRenderer.invoke("files:pickFolder"),
  pickAudio: () => ipcRenderer.invoke("files:pickAudio"),
  listFiles: (p: string) => ipcRenderer.invoke("files:list", p),
  moveFile: (source: string, folder: string) => ipcRenderer.invoke("files:move", source, folder),
  openFile: (p: string) => ipcRenderer.invoke("files:open", p),
  getRecentFiles: () => ipcRenderer.invoke("files:recent"),
  getFolders: () => ipcRenderer.invoke("system:folders"),
  openApp: (id: string) => ipcRenderer.invoke("apps:open", id),
  spotifyRequest: (token: string, method: string, endpoint: string, body?: unknown) => ipcRenderer.invoke("spotify:request", token, method, endpoint, body),
  on: (channel: string, callback: () => void) => {
    const allowed = ["launcher:toggle","notch:toggle","settings:open"];
    if (allowed.includes(channel)) ipcRenderer.on(channel, callback);
  }
});
