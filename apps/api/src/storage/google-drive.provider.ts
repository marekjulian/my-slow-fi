import type { Result, StorageFile } from '@my-slow-fi/shared';
import { notImplemented } from '../common/not-implemented.js';
import type { StorageError, StorageProvider } from './storage-provider.interface.js';

/**
 * Future provider: reads the Drive folder through the Google Drive API, for when
 * the API runs somewhere without the desktop-synced folder.
 */
export class GoogleDriveStorageProvider implements StorageProvider {
  readonly id = 'google-drive' as const;

  async listCsvFiles(): Promise<Result<StorageFile[], StorageError>> {
    return notImplemented('The Google Drive storage provider');
  }

  async readFile(_path: string): Promise<Result<Buffer, StorageError>> {
    return notImplemented('The Google Drive storage provider');
  }
}
