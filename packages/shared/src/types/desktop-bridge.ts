import type { AppError } from '../errors.js';
import type { Result } from '../result.js';
import type { PickCsvFilesRequest, PickedFile } from '../schemas/ipc.js';

/** IPC channel names shared by Electron main, preload and the renderer. */
export const IPC_CHANNELS = {
  pickCsvFiles: 'files:pick-csv',
  storageChanged: 'storage:changed',
} as const;
export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS];

/**
 * The API the Electron preload exposes on `window.mySlowFi` via contextBridge.
 * Every call resolves to a Result; nothing throws across the bridge.
 */
export interface DesktopBridge {
  readonly platform: 'electron';
  pickCsvFiles(request: PickCsvFilesRequest): Promise<Result<PickedFile[], AppError>>;
  /** Subscribe to changes in the watched data folder. Returns an unsubscribe function. */
  onStorageChanged(listener: () => void): () => void;
}
