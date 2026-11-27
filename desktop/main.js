const path = require('node:path');
const { app, BrowserWindow, shell } = require('electron');
const expressApp = require('../server/index');

let mainWindow;
let httpServer;

async function startEmbeddedServer() {
  return new Promise((resolve) => {
    const port = Number(process.env.PORT || 4000);
    httpServer = expressApp.listen(port, '0.0.0.0', () => {
      resolve(port);
    });
  });
}

async function createWindow() {
  const port = await startEmbeddedServer();

  mainWindow = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 960,
    minHeight: 640,
    title: 'AttenDesk — Seminar Registration & QR Check-In',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  await mainWindow.loadURL(`http://localhost:${port}`);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith(`http://localhost:${port}`)) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (httpServer) httpServer.close();
  if (process.platform !== 'darwin') app.quit();
});
