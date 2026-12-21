import type { DesktopBridge } from '@my-slow-fi/shared';
import type { FileSource } from './file-source.interface';

/** Uses the native dialog via the preload bridge. The main process reads the file. */
export const createElectronFileSource = (bridge: DesktopBridge): FileSource => ({
  platform: 'electron',
  pickCsvFiles: (options) => bridge.pickCsvFiles({ multiple: options?.multiple ?? false }),
});
