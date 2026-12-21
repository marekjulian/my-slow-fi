import type { AppErrorOf, Result, StorageFile } from '@my-slow-fi/shared';

export type StorageError = AppErrorOf<
  'NOT_FOUND' | 'VALIDATION_FAILED' | 'STORAGE_UNAVAILABLE' | 'NOT_IMPLEMENTED'
>;

/**
 * Where raw CSVs come from. Inject with `@Inject(STORAGE_PROVIDER)` and depend
 * on this interface only, never on a concrete provider.
 */
export interface StorageProvider {
  readonly id: 'local-fs' | 'google-drive';
  /** CSV files anywhere under the storage root. */
  listCsvFiles(): Promise<Result<StorageFile[], StorageError>>;
  /** Read a file by its path relative to the storage root. */
  readFile(path: string): Promise<Result<Buffer, StorageError>>;
}

export const STORAGE_PROVIDER = Symbol('STORAGE_PROVIDER');

/** Refuse to read files larger than this into memory. */
export const MAX_STORAGE_FILE_BYTES = 20 * 1024 * 1024;
