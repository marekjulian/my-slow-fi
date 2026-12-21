import { z } from 'zod';
import { accountCategorySchema, accountKindSchema } from './account.js';
import { centsSchema, isoDateSchema } from './money.js';

/** One account's balance on a date. Debt balances are positive amounts owed. */
export const balanceSnapshotSchema = z.object({
  accountId: z.string(),
  kind: accountKindSchema,
  category: accountCategorySchema,
  asOf: isoDateSchema,
  balanceCents: centsSchema,
});
export type BalanceSnapshot = z.infer<typeof balanceSnapshotSchema>;

export const netWorthSummarySchema = z.object({
  asOf: isoDateSchema,
  assetsCents: centsSchema,
  debtsCents: centsSchema,
  netWorthCents: centsSchema,
  byCategory: z.partialRecord(accountCategorySchema, centsSchema),
});
export type NetWorthSummary = z.infer<typeof netWorthSummarySchema>;

export const netWorthHistorySchema = z.array(netWorthSummarySchema);
export type NetWorthHistory = z.infer<typeof netWorthHistorySchema>;
