import { Module } from '@nestjs/common';
import { APP_CONFIG } from '../config/config.module.js';
import type { AppConfig } from '../config/env.schema.js';
import { GoogleDriveStorageProvider } from './google-drive.provider.js';
import { LocalFsStorageProvider } from './local-fs.provider.js';
import { STORAGE_PROVIDER, type StorageProvider } from './storage-provider.interface.js';

@Module({
  providers: [
    {
      provide: STORAGE_PROVIDER,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig): StorageProvider => {
        switch (config.STORAGE_PROVIDER) {
          case 'local-fs':
            // env.schema guarantees LOCAL_DATA_DIR is set for local-fs.
            return new LocalFsStorageProvider(config.LOCAL_DATA_DIR!);
          case 'google-drive':
            return new GoogleDriveStorageProvider();
        }
      },
    },
  ],
  exports: [STORAGE_PROVIDER],
})
export class StorageModule {}
