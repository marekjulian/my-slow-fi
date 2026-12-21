import { appError, err } from '@my-slow-fi/shared';
import type { FileSource } from './file-source.interface';

/**
 * Stub for the future Capacitor target. Do not add Capacitor plugins or
 * mobile-only code until mobile work is asked for.
 */
export const mobileFileSource: FileSource = {
  platform: 'mobile',
  pickCsvFiles: async () =>
    err(appError('NOT_IMPLEMENTED', 'Picking files is not implemented on mobile yet')),
};
