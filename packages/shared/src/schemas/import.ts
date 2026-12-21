import { z } from 'zod';
import { isoDateTimeSchema } from './money.js';

/** A CSV file found by the API's StorageProvider (e.g. the synced Drive folder). */
export const storageFileSchema = z.object({
  /** Path relative to the storage root, with `/` separators. */
  path: z.string().min(1),
  name: z.string().min(1),
  sizeBytes: z.number().int().nonnegative(),
  modifiedAt: isoDateTimeSchema,
});
export type StorageFile = z.infer<typeof storageFileSchema>;

export const PARSER_IDS = ['generic-credit-card', 'generic-brokerage'] as const;
export const parserIdSchema = z.enum(PARSER_IDS);
export type ParserId = z.infer<typeof parserIdSchema>;

export const startImportSchema = z.object({
  path: z.string().min(1),
  parserId: parserIdSchema,
  /** Postgres account id the rows belong to. */
  accountId: z.string().min(1),
});
export type StartImport = z.infer<typeof startImportSchema>;

export const rowErrorSchema = z.object({
  rowIndex: z.number().int().nonnegative(),
  message: z.string(),
});
export type RowError = z.infer<typeof rowErrorSchema>;

/** A document in the Mongo `import_batches` collection (append-only). */
export const importBatchSchema = z.object({
  id: z.string(),
  path: z.string(),
  fileName: z.string(),
  /** sha256 of the file bytes. */
  fileHash: z.string(),
  parserId: parserIdSchema,
  accountId: z.string(),
  rowCount: z.number().int().nonnegative(),
  insertedCount: z.number().int().nonnegative(),
  duplicateCount: z.number().int().nonnegative(),
  rowErrors: z.array(rowErrorSchema),
  importedAt: isoDateTimeSchema,
});
export type ImportBatch = z.infer<typeof importBatchSchema>;
