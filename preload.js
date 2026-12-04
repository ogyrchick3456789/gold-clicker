const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("goldClickerUpdates", {
  check: () => ipcRenderer.invoke("gold-clicker:check-updates"),
  onStatus: (callback) => {
    if (typeof callback !== "function") return;
    ipcRenderer.on("gold-clicker:update-status", (_event, data) => callback(data));
  }
});
