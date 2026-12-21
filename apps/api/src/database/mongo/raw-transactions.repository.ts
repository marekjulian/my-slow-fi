import { Inject, Injectable } from '@nestjs/common';
import { ok, type AppErrorOf, type RawTransaction, type Result } from '@my-slow-fi/shared';
import { Db, MongoBulkWriteError } from 'mongodb';
import { COLLECTIONS, type RawTransactionDoc } from './collections.js';
import { DUPLICATE_KEY, mongoUnavailable } from './mongo-errors.js';
import { MONGO_DB } from './mongo.tokens.js';

export interface InsertOutcome {
  insertedCount: number;
  duplicateCount: number;
}

/**
 * `raw_transactions` is append-only. `_id` is the row hash, so inserting a row
 * that was already imported fails on the primary key and is counted as a duplicate.
 */
@Injectable()
export class RawTransactionsRepository {
  constructor(@Inject(MONGO_DB) private readonly db: Db) {}

  async insertIgnoringDuplicates(
    rows: readonly RawTransaction[],
  ): Promise<Result<InsertOutcome, AppErrorOf<'DEPENDENCY_UNAVAILABLE'>>> {
    if (rows.length === 0) return ok({ insertedCount: 0, duplicateCount: 0 });
    const docs: RawTransactionDoc[] = rows.map(({ id, ...rest }) => ({ _id: id, ...rest }));
    try {
      const result = await this.db
        .collection<RawTransactionDoc>(COLLECTIONS.rawTransactions)
        .insertMany(docs, { ordered: false });
      return ok({ insertedCount: result.insertedCount, duplicateCount: 0 });
    } catch (e) {
      if (e instanceof MongoBulkWriteError) {
        const writeErrors = Array.isArray(e.writeErrors) ? e.writeErrors : [e.writeErrors];
        if (writeErrors.every((w) => w.code === DUPLICATE_KEY)) {
          return ok({ insertedCount: e.insertedCount, duplicateCount: writeErrors.length });
        }
      }
      return mongoUnavailable(e);
    }
  }
}
