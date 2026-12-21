import type { ImportBatch, RawTransaction } from '@my-slow-fi/shared';

export const COLLECTIONS = {
  rawTransactions: 'raw_transactions',
  importBatches: 'import_batches',
} as const;

/** Stored shape: the shared schema with `id` moved to Mongo's `_id`. */
export type RawTransactionDoc = Omit<RawTransaction, 'id'> & { _id: string };
export type ImportBatchDoc = Omit<ImportBatch, 'id'> & { _id: string };
