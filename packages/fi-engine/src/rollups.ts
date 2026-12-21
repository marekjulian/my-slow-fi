import {
  isAssetCategory,
  ok,
  type AccountCategory,
  type BalanceSnapshot,
  type NetWorthHistory,
  type NetWorthSummary,
  type Result,
} from '@my-slow-fi/shared';
import { invalidInput, type CalcError } from './errors.js';
import { sumCents } from './money.js';

/**
 * Net worth on `asOf` from one balance per account.
 * Debt balances are positive amounts owed and are subtracted.
 */
export const summarizeNetWorth = (
  asOf: string,
  snapshots: readonly BalanceSnapshot[],
): Result<NetWorthSummary, CalcError> => {
  const assets: number[] = [];
  const debts: number[] = [];
  const perCategory = new Map<AccountCategory, number[]>();
  const seen = new Set<string>();

  for (const s of snapshots) {
    if (seen.has(s.accountId))
      return invalidInput('More than one balance for the same account', { accountId: s.accountId });
    seen.add(s.accountId);
    if ((s.kind === 'asset') !== isAssetCategory(s.category))
      return invalidInput('Category does not match account kind', s);
    (s.kind === 'asset' ? assets : debts).push(s.balanceCents);
    perCategory.set(s.category, [...(perCategory.get(s.category) ?? []), s.balanceCents]);
  }

  const assetsCents = sumCents(assets);
  if (!assetsCents.ok) return assetsCents;
  const debtsCents = sumCents(debts);
  if (!debtsCents.ok) return debtsCents;
  const netWorthCents = sumCents([assetsCents.value, -debtsCents.value]);
  if (!netWorthCents.ok) return netWorthCents;

  const byCategory: NetWorthSummary['byCategory'] = {};
  for (const [category, values] of perCategory) {
    const total = sumCents(values);
    if (!total.ok) return total;
    byCategory[category] = total.value;
  }

  return ok({
    asOf,
    assetsCents: assetsCents.value,
    debtsCents: debtsCents.value,
    netWorthCents: netWorthCents.value,
    byCategory,
  });
};

/**
 * Net worth for every date that has at least one snapshot. On each date,
 * each account contributes its most recent balance on or before that date
 * (balances carry forward until a newer snapshot appears).
 */
export const netWorthOverTime = (
  snapshots: readonly BalanceSnapshot[],
): Result<NetWorthHistory, CalcError> => {
  const sorted = [...snapshots].sort((a, b) => a.asOf.localeCompare(b.asOf));
  const latest = new Map<string, BalanceSnapshot>();
  const history: NetWorthSummary[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const s = sorted[i]!;
    latest.set(s.accountId, s);
    const isLastOfDate = sorted[i + 1]?.asOf !== s.asOf;
    if (!isLastOfDate) continue;
    const summary = summarizeNetWorth(s.asOf, [...latest.values()]);
    if (!summary.ok) return summary;
    history.push(summary.value);
  }

  return ok(history);
};
