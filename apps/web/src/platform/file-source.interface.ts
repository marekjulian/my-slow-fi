import type { AppError, PickedFile, Result } from '@my-slow-fi/shared';

/**
 * How the UI gets a CSV from the user's device. Components depend on this
 * interface only; `getFileSource()` picks the implementation for the platform.
 */
export interface FileSource {
  readonly platform: 'web' | 'electron' | 'mobile';
  /** Resolves to an empty list if the user cancels. */
  pickCsvFiles(options?: { multiple?: boolean }): Promise<Result<PickedFile[], AppError>>;
}
