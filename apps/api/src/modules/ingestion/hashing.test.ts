import type { ParsedTransaction } from '@my-slow-fi/shared';
import { describe, expect, it } from 'vitest';
import { rowHashes } from './hashing.js';

const tx = (
  description: string,
  amountCents = -500,
  postedOn = '2026-03-01',
): ParsedTransaction => ({
  postedOn,
  description,
  amountCents,
  raw: {},
});

describe('rowHashes', () => {
  it('keeps identical rows in one file distinct', () => {
    const [a, b] = rowHashes('acct', [tx('Coffee'), tx('Coffee')]);
    expect(a).not.toBe(b);
  });

  it('matches the same rows in an overlapping export', () => {
    const march = rowHashes('acct', [tx('Coffee'), tx('Coffee'), tx('Rent', -100_000)]);
    const marchAndApril = rowHashes('acct', [
      tx('Coffee'),
      tx('Coffee'),
      tx('Rent', -100_000),
      tx('Coffee', -500, '2026-04-01'),
    ]);
    expect(marchAndApril.slice(0, 3)).toEqual(march);
  });

  it('ignores case and whitespace in descriptions', () => {
    expect(rowHashes('acct', [tx('  COFFEE   shop ')])).toEqual(
      rowHashes('acct', [tx('coffee shop')]),
    );
  });

  it('differs by account, date and amount', () => {
    const [base] = rowHashes('acct', [tx('Coffee')]);
    expect(rowHashes('other', [tx('Coffee')])[0]).not.toBe(base);
    expect(rowHashes('acct', [tx('Coffee', -501)])[0]).not.toBe(base);
    expect(rowHashes('acct', [tx('Coffee', -500, '2026-03-02')])[0]).not.toBe(base);
  });
});
