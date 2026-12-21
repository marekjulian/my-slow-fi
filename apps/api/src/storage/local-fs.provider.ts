import { appError, err, ok, type Result, type StorageFile } from '@my-slow-fi/shared';
import { readdir, readFile, realpath, stat } from 'node:fs/promises';
import { basename, isAbsolute, join, relative, sep } from 'node:path';
import {
  MAX_STORAGE_FILE_BYTES,
  type StorageError,
  type StorageProvider,
} from './storage-provider.interface.js';

const isCsv = (name: string) => name.toLowerCase().endsWith('.csv');
/** Skip dotfiles and Google Drive / Office temp files. */
const isHidden = (name: string) => name.startsWith('.') || name.startsWith('~$');

const errnoCode = (e: unknown) =>
  typeof e === 'object' && e !== null && 'code' in e ? String(e.code) : undefined;

/**
 * Reads CSVs from a local folder: in practice the folder that Google Drive
 * for desktop keeps in sync (LOCAL_DATA_DIR).
 */
export class LocalFsStorageProvider implements StorageProvider {
  readonly id = 'local-fs' as const;

  constructor(private readonly rootDir: string) {}

  private unavailable(e: unknown): Result<never, StorageError> {
    return err(
      appError('STORAGE_UNAVAILABLE', `Cannot read the data folder ${this.rootDir}`, {
        reason: e instanceof Error ? e.message : String(e),
      }),
    );
  }

  async listCsvFiles(): Promise<Result<StorageFile[], StorageError>> {
    try {
      const root = await realpath(this.rootDir);
      const entries = await readdir(root, { recursive: true, withFileTypes: true });
      const files: StorageFile[] = [];
      for (const entry of entries) {
        if (!entry.isFile() || !isCsv(entry.name) || isHidden(entry.name)) continue;
        const absolute = join(entry.parentPath, entry.name);
        const rel = relative(root, absolute);
        if (rel.split(sep).some(isHidden)) continue;
        const info = await stat(absolute);
        files.push({
          path: rel.split(sep).join('/'),
          name: entry.name,
          sizeBytes: info.size,
          modifiedAt: info.mtime.toISOString(),
        });
      }
      files.sort((a, b) => a.path.localeCompare(b.path));
      return ok(files);
    } catch (e) {
      return this.unavailable(e);
    }
  }

  async readFile(path: string): Promise<Result<Buffer, StorageError>> {
    let root: string;
    try {
      root = await realpath(this.rootDir);
    } catch (e) {
      return this.unavailable(e);
    }

    const outside = () =>
      err(appError('VALIDATION_FAILED', 'Path is outside the data folder', { path }));
    if (isAbsolute(path)) return outside();

    let absolute: string;
    try {
      // realpath resolves `..` and symlinks, so the containment check below is reliable.
      absolute = await realpath(join(root, path));
    } catch (e) {
      if (errnoCode(e) === 'ENOENT')
        return err(appError('NOT_FOUND', `No file at ${path}`, { path }));
      return this.unavailable(e);
    }
    const rel = relative(root, absolute);
    if (rel === '' || rel.startsWith('..') || isAbsolute(rel)) return outside();
    if (!isCsv(basename(absolute)))
      return err(appError('VALIDATION_FAILED', 'Only .csv files can be read', { path }));

    try {
      const info = await stat(absolute);
      if (!info.isFile()) return err(appError('NOT_FOUND', `No file at ${path}`, { path }));
      if (info.size > MAX_STORAGE_FILE_BYTES)
        return err(
          appError('VALIDATION_FAILED', 'File is too large to import', {
            path,
            sizeBytes: info.size,
          }),
        );
      return ok(await readFile(absolute));
    } catch (e) {
      return this.unavailable(e);
    }
  }
}
