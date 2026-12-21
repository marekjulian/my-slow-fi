import {
  Global,
  Inject,
  Logger,
  Module,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { Db, MongoClient } from 'mongodb';
import { APP_CONFIG } from '../../config/config.module.js';
import type { AppConfig } from '../../config/env.schema.js';
import { COLLECTIONS, type ImportBatchDoc, type RawTransactionDoc } from './collections.js';
import { ImportBatchesRepository } from './import-batches.repository.js';
import { RawTransactionsRepository } from './raw-transactions.repository.js';
import { MONGO_CLIENT, MONGO_DB } from './mongo.tokens.js';

/**
 * MongoDB holds raw imported data only (append-only). The driver connects
 * lazily on first use, so the API still starts when Mongo is down and the
 * health check reports it.
 */
@Global()
@Module({
  providers: [
    {
      provide: MONGO_CLIENT,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) =>
        new MongoClient(config.MONGO_URL, { serverSelectionTimeoutMS: 3000 }),
    },
    {
      provide: MONGO_DB,
      inject: [MONGO_CLIENT, APP_CONFIG],
      useFactory: (client: MongoClient, config: AppConfig) => client.db(config.MONGO_DB_NAME),
    },
    ImportBatchesRepository,
    RawTransactionsRepository,
  ],
  exports: [MONGO_CLIENT, MONGO_DB, ImportBatchesRepository, RawTransactionsRepository],
})
export class MongoModule implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(MongoModule.name);

  constructor(
    @Inject(MONGO_CLIENT) private readonly client: MongoClient,
    @Inject(MONGO_DB) private readonly db: Db,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      // raw_transactions dedupes on _id (the row hash); batches dedupe on file hash.
      await this.db
        .collection<ImportBatchDoc>(COLLECTIONS.importBatches)
        .createIndex({ fileHash: 1 }, { unique: true });
      await this.db
        .collection<RawTransactionDoc>(COLLECTIONS.rawTransactions)
        .createIndex({ accountId: 1, postedOn: 1 });
      await this.db
        .collection<RawTransactionDoc>(COLLECTIONS.rawTransactions)
        .createIndex({ importBatchId: 1 });
    } catch (e) {
      this.logger.warn(
        `Could not ensure Mongo indexes (is Mongo running?): ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await this.client.close();
  }
}
