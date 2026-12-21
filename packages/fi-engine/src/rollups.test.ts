import type { BalanceSnapshot } from '@my-slow-fi/shared';
import { describe, expect, it } from 'vitest';
import { netWorthOverTime, summarizeNetWorth } from './rollups.js';

const snap = (
  s: Partial<BalanceSnapshot> & Pick<BalanceSnapshot, 'accountId'>,
): BalanceSnapshot => ({
  kind: 'asset',
  category: 'cash',
  asOf: '2026-01-01',
  balanceCents: 0,
  ...s,
});

describe('summarizeNetWorth', () => {
  it('sums assets, subtracts debts and groups by category', () => {
    const result = summarizeNetWorth('2026-01-01', [
      snap({ accountId: 'a', balanceCents: 10_000_00 }),
      snap({ accountId: 'b', category: 'brokerage', balanceCents: 50_000_00 }),
      snap({ accountId: 'c', balanceCents: 1_00 }),
      snap({ accountId: 'd', kind: 'debt', category: 'credit_card', balanceCents: 2_500_00 }),
    ]);
    expect(result).toEqual({
      ok: true,
      value: {
        asOf: '2026-01-01',
        assetsCents: 60_001_00,
        debtsCents: 2_500_00,
        netWorthCents: 57_501_00,
        byCategory: { cash: 10_001_00, brokerage: 50_000_00, credit_card: 2_500_00 },
      },
    });
  });

  it('is zero for no accounts', () => {
    expect(summarizeNetWorth('2026-01-01', [])).toEqual({
      ok: true,
      value: {
        asOf: '2026-01-01',
        assetsCents: 0,
        debtsCents: 0,
        netWorthCents: 0,
        byCategory: {},
      },
    });
  });

  it('rejects duplicate accounts and kind/category mismatches', () => {
    expect(
      summarizeNetWorth('2026-01-01', [snap({ accountId: 'a' }), snap({ accountId: 'a' })]).ok,
    ).toBe(false);
    expect(summarizeNetWorth('2026-01-01', [snap({ accountId: 'a', kind: 'debt' })]).ok).toBe(
      false,
    );
  });

  it('rejects overflow in each total', () => {
    const big = Number.MAX_SAFE_INTEGER;
    const assets = [
      snap({ accountId: 'a', balanceCents: big }),
      snap({ accountId: 'b', balanceCents: 1 }),
    ];
    expect(summarizeNetWorth('2026-01-01', assets).ok).toBe(false);

    const debts = [
      snap({ accountId: 'a', kind: 'debt', category: 'mortgage', balanceCents: big }),
      snap({ accountId: 'b', kind: 'debt', category: 'auto_loan', balanceCents: 1 }),
    ];
    expect(summarizeNetWorth('2026-01-01', debts).ok).toBe(false);

    const net = [
      snap({ accountId: 'a', balanceCents: -big }),
      snap({ accountId: 'b', kind: 'debt', category: 'mortgage', balanceCents: 1 }),
    ];
    expect(summarizeNetWorth('2026-01-01', net).ok).toBe(false);

    const category = [
      snap({ accountId: 'a', balanceCents: big }),
      snap({ accountId: 'b', balanceCents: 1 }),
      snap({ accountId: 'c', category: 'brokerage', balanceCents: -1 }),
    ];
    expect(summarizeNetWorth('2026-01-01', category).ok).toBe(false);
  });
});

describe('netWorthOverTime', () => {
  it('carries each account’s latest balance forward to later dates', () => {
    const result = netWorthOverTime([
      snap({ accountId: 'b', asOf: '2026-02-01', balanceCents: 300 }),
      snap({ accountId: 'a', asOf: '2026-01-01', balanceCents: 100 }),
      snap({ accountId: 'a', asOf: '2026-02-01', balanceCents: 150 }),
      snap({
        accountId: 'c',
        asOf: '2026-03-01',
        kind: 'debt',
        category: 'credit_card',
        balanceCents: 50,
      }),
    ]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.map((p) => [p.asOf, p.netWorthCents])).toEqual([
      ['2026-01-01', 100],
      ['2026-02-01', 450],
      ['2026-03-01', 400],
    ]);
  });

  it('propagates summary errors', () => {
    expect(netWorthOverTime([snap({ accountId: 'a', kind: 'debt' })]).ok).toBe(false);
  });
});
