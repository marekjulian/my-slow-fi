import {
  appError,
  err,
  MAX_PICKED_FILE_BYTES,
  ok,
  pickCsvFilesRequestSchema,
  validationError,
  type AppError,
  type PickedFile,
  type Result,
} from '@my-slow-fi/shared';
import { dialog, type BrowserWindow } from 'electron';
import { readFile, stat } from 'node:fs/promises';
import { basename } from 'node:path';

/**
 * IPC handler body: validate the renderer's payload, show the native dialog,
 * read the chosen files. Always returns a Result; never throws across IPC.
 */
export const pickCsvFiles = async (
  window: BrowserWindow | null,
  payload: unknown,
): Promise<Result<PickedFile[], AppError>> => {
  const request = pickCsvFilesRequestSchema.safeParse(payload);
  if (!request.success) return err(validationError(request.error, 'Invalid pickCsvFiles request'));

  const options: Electron.OpenDialogOptions = {
    title: 'Choose CSV files',
    filters: [{ name: 'CSV', extensions: ['csv'] }],
    properties: request.data.multiple ? ['openFile', 'multiSelections'] : ['openFile'],
  };
  const choice = window
    ? await dialog.showOpenDialog(window, options)
    : await dialog.showOpenDialog(options);
  if (choice.canceled) return ok([]);

  const files: PickedFile[] = [];
  for (const path of choice.filePaths) {
    try {
      const info = await stat(path);
      if (info.size > MAX_PICKED_FILE_BYTES)
        return err(appError('VALIDATION_FAILED', `${basename(path)} is too large`));
      files.push({
        name: basename(path),
        sizeBytes: info.size,
        text: await readFile(path, 'utf8'),
      });
    } catch (e) {
      return err(
        appError('STORAGE_UNAVAILABLE', `Could not read ${basename(path)}`, {
          reason: e instanceof Error ? e.message : String(e),
        }),
      );
    }
  }
  return ok(files);
};
