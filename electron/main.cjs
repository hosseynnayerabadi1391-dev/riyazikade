const { app, BrowserWindow, shell, ipcMain } = require('electron');
const path = require('path');

const LOCAL_URL = /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?\//i;

async function localFetch(url, options) {
  if (typeof url !== 'string' || !LOCAL_URL.test(url)) throw new Error('only localhost endpoints are allowed');
  const res = await fetch(url, options);
  const text = await res.text();
  return { ok: res.ok, status: res.status, text };
}

ipcMain.handle('local-llm:chat', (_event, { url, key, payload }) =>
  localFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key || ''}` },
    body: JSON.stringify(payload ?? {}),
  })
);

ipcMain.handle('local-llm:models', (_event, { url, key }) =>
  localFetch(url, { method: 'GET', headers: { Authorization: `Bearer ${key || ''}` } })
);

function createWindow() {
  const win = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 920,
    minHeight: 620,
    backgroundColor: '#060a15',
    autoHideMenuBar: true,
    title: 'ریاضی‌کده | از صفر تا سمپاد',
    icon: path.join(__dirname, '..', 'dist', 'icon-512.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
