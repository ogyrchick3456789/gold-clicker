const { app, BrowserWindow, Menu, ipcMain, dialog } = require("electron");
const path = require("path");
const { autoUpdater } = require("electron-updater");

let mainWindow;

function sendUpdateStatus(type, extra = {}) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("gold-clicker:update-status", { type, ...extra });
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440, height: 940, minWidth: 900, minHeight: 650,
    backgroundColor: "#0b1020", autoHideMenuBar: true,
    title: "Gold Clicker 3.0",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true, nodeIntegration: false, sandbox: true
    }
  });
  mainWindow.loadFile(path.join(__dirname, "game", "index.html"));
  mainWindow.on("closed", () => { mainWindow = null; });
}

autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;
autoUpdater.on("checking-for-update", () => sendUpdateStatus("checking"));
autoUpdater.on("update-available", info => sendUpdateStatus("available", { version: info.version }));
autoUpdater.on("update-not-available", () => {
  sendUpdateStatus("not-available");
  sendUpdateStatus("idle");
});
autoUpdater.on("download-progress", progress => sendUpdateStatus("progress", { percent: progress.percent }));
autoUpdater.on("update-downloaded", async info => {
  sendUpdateStatus("downloaded", { version: info.version });
  const result = await dialog.showMessageBox(mainWindow, {
    type: "info", buttons: ["Перезапустить и установить", "Позже"],
    defaultId: 0, cancelId: 1,
    title: "Gold Clicker 3.0 — обновление готово",
    message: `Версия ${info.version} скачана.`,
    detail: "Перезапустить игру и установить обновление?"
  });
  if (result.response === 0) autoUpdater.quitAndInstall();
  else sendUpdateStatus("idle");
});
autoUpdater.on("error", error => {
  sendUpdateStatus("error", { message: "Ошибка обновления: " + (error && error.message ? error.message : "неизвестная ошибка") });
  sendUpdateStatus("idle");
});

ipcMain.handle("gold-clicker:check-updates", async () => {
  try {
    await autoUpdater.checkForUpdates();
  } catch (error) {
    sendUpdateStatus("error", { message: "Не удалось проверить обновления: " + error.message });
    sendUpdateStatus("idle");
  }
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
