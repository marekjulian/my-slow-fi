import { appError, err, IPC_CHANNELS } from '@my-slow-fi/shared';
import { app, BrowserWindow, ipcMain, net, protocol, shell } from 'electron';
import { dirname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { pickCsvFiles } from './ipc/pick-csv-files.js';
import { FolderWatcher } from './services/folder-watcher.js';

const here = dirname(fileURLToPath(import.meta.url));

/** Set by `pnpm dev`: load the Vite dev server instead of the built files. */
const DEV_SERVER_URL = process.env.MY_SLOW_FI_DEV_SERVER_URL;
const API_URL = process.env.MY_SLOW_FI_API_URL ?? 'http://localhost:3000';
/** Optional: the Drive-synced folder to watch for new CSVs. */
const WATCH_DIR = process.env.MY_SLOW_FI_WATCH_DIR;

const WEB_DIST = app.isPackaged
  ? join(process.resourcesPath, 'web')
  : join(here, '..', '..', 'web', 'dist');
const APP_ORIGIN = 'app://bundle';

// The built renderer is served from app://bundle/ rather than file://, so it
// has a real origin (for CORS and CSP) and can't read arbitrary local files.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'", // Ionic sets inline styles
  "img-src 'self' data:",
  "font-src 'self' data:",
  `connect-src 'self' ${API_URL}`,
].join('; ');

const serveBundle = () =>
  protocol.handle('app', async (request) => {
    const url = new URL(request.url);
    const relative = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
    const filePath = normalize(join(WEB_DIST, relative));
    if (url.host !== 'bundle' || !filePath.startsWith(WEB_DIST + sep)) {
      return new Response('Not found', { status: 404 });
    }
    const response = await net.fetch(pathToFileURL(filePath).toString());
    const headers = new Headers(response.headers);
    headers.set('Content-Security-Policy', CSP);
    return new Response(response.body, { status: response.status, headers });
  });

const allowedOrigin = () => (DEV_SERVER_URL ? new URL(DEV_SERVER_URL).origin : APP_ORIGIN);

const createWindow = () => {
  const window = new BrowserWindow({
    width: 1200,
    height: 800,
    title: 'my-slow-fi',
    webPreferences: {
      preload: join(here, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });

  // Keep the window on our own origin; open other links in the default browser.
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (new URL(url).origin !== allowedOrigin()) event.preventDefault();
  });

  void window.loadURL(DEV_SERVER_URL ?? `${APP_ORIGIN}/index.html`);
  return window;
};

const registerIpc = () => {
  ipcMain.handle(IPC_CHANNELS.pickCsvFiles, (event, payload: unknown) => {
    // Only answer our own renderer.
    const origin = event.senderFrame ? new URL(event.senderFrame.url).origin : null;
    if (origin !== allowedOrigin()) return err(appError('VALIDATION_FAILED', 'Unknown IPC sender'));
    return pickCsvFiles(BrowserWindow.fromWebContents(event.sender), payload);
  });
};

void app.whenReady().then(() => {
  serveBundle();
  registerIpc();
  createWindow();

  if (WATCH_DIR) {
    const watcher = new FolderWatcher(WATCH_DIR, () =>
      BrowserWindow.getAllWindows().forEach((w) => w.webContents.send(IPC_CHANNELS.storageChanged)),
    );
    watcher.start();
    app.on('before-quit', () => watcher.stop());
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
