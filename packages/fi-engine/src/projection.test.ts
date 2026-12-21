import type { FiPlanSettings } from '@my-slow-fi/shared';
import { describe, expect, it } from 'vitest';
import { projectToFi } from './projection.js';

const base: FiPlanSettings = {
  startingBalanceCents: 100_000_00,
  annualContributionCents: 20_000_00,
  annualSpendingCents: 40_000_00,
  annualOtherIncomeCents: 0,
  expectedRealReturnBps: 500,
  withdrawalRateBps: 400,
  maxYears: 60,
};

describe('projectToFi', () => {
  it('compounds growth then adds the contribution each year', () => {
    const result = projectToFi(base);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.fiNumberCents).toBe(1_000_000_00);
    expect(result.value.points[0]).toEqual({
      year: 0,
      balanceCents: 100_000_00,
      contributionsCents: 0,
      growthCents: 0,
    });
    expect(result.value.points[1]).toEqual({
      year: 1,
      balanceCents: 125_000_00, // 100k + 5k growth + 20k contribution
      contributionsCents: 20_000_00,
      growthCents: 5_000_00,
    });
    expect(result.value.yearsToFi).toBe(22);
    expect(result.value.points.at(-1)?.year).toBe(22);
    expect(result.value.points.at(-1)!.balanceCents).toBeGreaterThanOrEqual(1_000_000_00);
    expect(result.value.points.at(-2)!.balanceCents).toBeLessThan(1_000_000_00);
  });

  it('reaches FI sooner with part-time income', () => {
    const full = projectToFi(base);
    const slow = projectToFi({ ...base, annualOtherIncomeCents: 20_000_00 });
    expect(full.ok && slow.ok).toBe(true);
    if (!full.ok || !slow.ok) return;
    expect(slow.value.yearsToFi!).toBeLessThan(full.value.yearsToFi!);
  });

  it('returns year 0 when already FI', () => {
    const result = projectToFi({ ...base, startingBalanceCents: 2_000_000_00 });
    expect(result).toEqual({
      ok: true,
      value: {
        fiNumberCents: 1_000_000_00,
        yearsToFi: 0,
        points: [{ year: 0, balanceCents: 2_000_000_00, contributionsCents: 0, growthCents: 0 }],
      },
    });
  });

  it('returns null yearsToFi when FI is not reached within maxYears', () => {
    const result = projectToFi({
      ...base,
      annualContributionCents: 0,
      expectedRealReturnBps: 0,
      maxYears: 5,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.yearsToFi).toBeNull();
    expect(result.value.points).toHaveLength(6);
  });

  it('never lets the balance go below zero', () => {
    const result = projectToFi({
      ...base,
      annualContributionCents: 0,
      expectedRealReturnBps: -5000,
      maxYears: 3,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.points.every((p) => p.balanceCents >= 0)).toBe(true);
  });

  it.each([
    [{ startingBalanceCents: -1 }],
    [{ startingBalanceCents: 0.5 }],
    [{ annualContributionCents: -1 }],
    [{ maxYears: 0 }],
    [{ withdrawalRateBps: 0 }],
    [{ expectedRealReturnBps: 1.5 }],
  ])('rejects invalid settings %o', (override) => {
    const result = projectToFi({ ...base, ...override });
    expect(result.ok).toBe(false);
  });

  it('fails instead of overflowing', () => {
    const result = projectToFi({
      ...base,
      startingBalanceCents: Number.MAX_SAFE_INTEGER - 10,
      annualSpendingCents: Number.MAX_SAFE_INTEGER,
      withdrawalRateBps: 10_000,
      annualContributionCents: 100,
      expectedRealReturnBps: 0,
    });
    expect(result.ok).toBe(false);
  });
});
