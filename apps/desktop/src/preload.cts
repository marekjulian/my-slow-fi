// Preload runs sandboxed, so it must be CommonJS and may only require 'electron'.
// Keep it a thin bridge: no Node APIs, no validation (main does that), no app logic.
import electron = require('electron');
import type { DesktopBridge, IpcChannel } from '@my-slow-fi/shared';

const { contextBridge, ipcRenderer } = electron;

// Literals, because the sandbox can't load @my-slow-fi/shared at runtime.
// The IpcChannel type keeps them in step with IPC_CHANNELS.
const PICK_CSV_FILES: IpcChannel = 'files:pick-csv';
const STORAGE_CHANGED: IpcChannel = 'storage:changed';

const bridge: DesktopBridge = {
  platform: 'electron',
  pickCsvFiles: (request) => ipcRenderer.invoke(PICK_CSV_FILES, request),
  onStorageChanged: (listener) => {
    const handler = () => listener();
    ipcRenderer.on(STORAGE_CHANGED, handler);
    return () => ipcRenderer.removeListener(STORAGE_CHANGED, handler);
  },
};

contextBridge.exposeInMainWorld('mySlowFi', bridge);
