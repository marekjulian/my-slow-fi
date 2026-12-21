import type { ParsedTransaction } from '@my-slow-fi/shared';
import { createHash } from 'node:crypto';

export const sha256 = (data: string | Uint8Array): string =>
  createHash('sha256').update(data).digest('hex');

const normalizeDescription = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * Dedupe keys for rows, in input order. See docs/features/csv-import.md.
 *
 * The key covers account, date, amount and normalized description, plus the
 * occurrence number of that key within the file. So two identical $5 coffees on
 * one day stay two rows, while the same rows in an overlapping export
 * (e.g. a later statement download) hash the same and are skipped.
 */
export const rowHashes = (
  accountId: string,
  transactions: readonly ParsedTransaction[],
): string[] => {
  const seen = new Map<string, number>();
  return transactions.map((t) => {
    const key = [accountId, t.postedOn, t.amountCents, normalizeDescription(t.description)].join(
      '\u001f',
    );
    const occurrence = seen.get(key) ?? 0;
    seen.set(key, occurrence + 1);
    return sha256(`${key}\u001f${occurrence}`);
  });
};
