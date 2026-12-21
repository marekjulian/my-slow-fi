import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Kept for the future mobile targets. `cap add` has NOT been run:
 * there is no ios/ or android/ project yet, and none should be generated unless asked.
 */
const config: CapacitorConfig = {
  appId: 'dev.myslowfi.app',
  appName: 'my-slow-fi',
  webDir: 'dist',
};

export default config;
