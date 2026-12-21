import {
  appError,
  err,
  MAX_PICKED_FILE_BYTES,
  ok,
  type AppError,
  type PickedFile,
  type Result,
} from '@my-slow-fi/shared';
import type { FileSource } from './file-source.interface';

const pick = (multiple: boolean) =>
  new Promise<File[]>((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv,text/csv';
    input.multiple = multiple;
    input.addEventListener('change', () => resolve([...(input.files ?? [])]));
    input.addEventListener('cancel', () => resolve([]));
    input.click();
  });

/** Browser implementation: a hidden <input type="file">. */
export const webFileSource: FileSource = {
  platform: 'web',
  async pickCsvFiles(options): Promise<Result<PickedFile[], AppError>> {
    const files = await pick(options?.multiple ?? false);
    const tooBig = files.find((f) => f.size > MAX_PICKED_FILE_BYTES);
    if (tooBig) return err(appError('VALIDATION_FAILED', `${tooBig.name} is too large`));
    const picked = await Promise.all(
      files.map(async (f) => ({ name: f.name, sizeBytes: f.size, text: await f.text() })),
    );
    return ok(picked);
  },
};
