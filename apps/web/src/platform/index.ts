import type { DesktopBridge } from '@my-slow-fi/shared';
import { createElectronFileSource } from './electron-file-source';
import type { FileSource } from './file-source.interface';
import { webFileSource } from './web-file-source';

declare global {
  interface Window {
    /** Present only inside Electron, exposed by apps/desktop/src/preload.cts. */
    readonly mySlowFi?: DesktopBridge;
  }
}

export type { FileSource } from './file-source.interface';

export const desktopBridge = (): DesktopBridge | undefined => window.mySlowFi;

// Mobile (Capacitor) detection goes here when that target is started; see mobile-file-source.ts.
export const getFileSource = (): FileSource => {
  const bridge = desktopBridge();
  return bridge ? createElectronFileSource(bridge) : webFileSource;
};
