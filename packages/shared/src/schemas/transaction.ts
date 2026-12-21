import { z } from 'zod';
import { centsSchema, isoDateSchema, isoDateTimeSchema } from './money.js';

/**
 * One CSV row after a parser has normalized it, before it is stored.
 * Sign convention: money leaving the account is negative, money arriving is positive.
 */
export const parsedTransactionSchema = z.object({
  postedOn: isoDateSchema,
  description: z.string(),
  amountCents: centsSchema,
  /** The original CSV cells by header, kept for audit and re-parsing. */
  raw: z.record(z.string(), z.string()),
});
export type ParsedTransaction = z.infer<typeof parsedTransactionSchema>;

/** A document in the Mongo `raw_transactions` collection (append-only). */
export const rawTransactionSchema = parsedTransactionSchema.extend({
  id: z.string(),
  importBatchId: z.string(),
  accountId: z.string(),
  /** 0-based data row index in the source file. */
  rowIndex: z.number().int().nonnegative(),
  /** Dedupe key; see docs/features/csv-import.md. */
  rowHash: z.string(),
  importedAt: isoDateTimeSchema,
});
export type RawTransaction = z.infer<typeof rawTransactionSchema>;
