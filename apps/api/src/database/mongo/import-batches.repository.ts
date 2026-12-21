import { Inject, Injectable } from '@nestjs/common';
import {
  appError,
  err,
  ok,
  type AppErrorOf,
  type ImportBatch,
  type Result,
} from '@my-slow-fi/shared';
import { Db } from 'mongodb';
import { COLLECTIONS, type ImportBatchDoc } from './collections.js';
import { isDuplicateKeyError, mongoUnavailable } from './mongo-errors.js';
import { MONGO_DB } from './mongo.tokens.js';

type RepoError = AppErrorOf<'DEPENDENCY_UNAVAILABLE'>;

const toBatch = ({ _id, ...rest }: ImportBatchDoc): ImportBatch => ({ id: _id, ...rest });

/** `import_batches` is append-only: insert and read, never update or delete. */
@Injectable()
export class ImportBatchesRepository {
  constructor(@Inject(MONGO_DB) private readonly db: Db) {}

  private get collection() {
    return this.db.collection<ImportBatchDoc>(COLLECTIONS.importBatches);
  }

  async findByFileHash(fileHash: string): Promise<Result<ImportBatch | null, RepoError>> {
    try {
      const doc = await this.collection.findOne({ fileHash });
      return ok(doc ? toBatch(doc) : null);
    } catch (e) {
      return mongoUnavailable(e);
    }
  }

  async insert(
    batch: ImportBatch,
  ): Promise<Result<ImportBatch, RepoError | AppErrorOf<'IMPORT_DUPLICATE'>>> {
    const { id, ...rest } = batch;
    try {
      await this.collection.insertOne({ _id: id, ...rest });
      return ok(batch);
    } catch (e) {
      if (isDuplicateKeyError(e)) {
        return err(
          appError('IMPORT_DUPLICATE', 'This file has already been imported', {
            fileHash: batch.fileHash,
          }),
        );
      }
      return mongoUnavailable(e);
    }
  }

  async listRecent(limit = 50): Promise<Result<ImportBatch[], RepoError>> {
    try {
      const docs = await this.collection.find().sort({ importedAt: -1 }).limit(limit).toArray();
      return ok(docs.map(toBatch));
    } catch (e) {
      return mongoUnavailable(e);
    }
  }
}
