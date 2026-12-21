import { describe, expect, it } from 'vitest';
import { fiNumber, sustainableAnnualWithdrawal } from './withdrawal.js';

describe('fiNumber', () => {
  it('is spending / withdrawal rate (25x at 4%)', () => {
    expect(fiNumber({ annualSpendingCents: 40_000_00, withdrawalRateBps: 400 })).toEqual({
      ok: true,
      value: 1_000_000_00,
    });
  });

  it('subtracts other income first (slow-FI part-time work)', () => {
    const result = fiNumber({
      annualSpendingCents: 40_000_00,
      annualOtherIncomeCents: 20_000_00,
      withdrawalRateBps: 400,
    });
    expect(result).toEqual({ ok: true, value: 500_000_00 });
  });

  it('is zero when other income covers all spending', () => {
    const result = fiNumber({
      annualSpendingCents: 10_00,
      annualOtherIncomeCents: 50_00,
      withdrawalRateBps: 400,
    });
    expect(result).toEqual({ ok: true, value: 0 });
  });

  it('rounds half-even to a cent', () => {
    // 1 cent / 3% = 33.33.. cents -> 33
    expect(fiNumber({ annualSpendingCents: 1, withdrawalRateBps: 300 })).toEqual({
      ok: true,
      value: 33,
    });
  });

  it.each([
    [{ annualSpendingCents: -1, withdrawalRateBps: 400 }],
    [{ annualSpendingCents: 1.5, withdrawalRateBps: 400 }],
    [{ annualSpendingCents: 100, annualOtherIncomeCents: -1, withdrawalRateBps: 400 }],
    [{ annualSpendingCents: 100, withdrawalRateBps: 0 }],
    [{ annualSpendingCents: 100, withdrawalRateBps: 2.5 }],
  ])('rejects invalid input %o', (input) => {
    const result = fiNumber(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('INVALID_CALCULATION_INPUT');
  });

  it('rejects a result past the safe integer range', () => {
    expect(
      fiNumber({ annualSpendingCents: Number.MAX_SAFE_INTEGER, withdrawalRateBps: 1 }).ok,
    ).toBe(false);
  });
});

describe('sustainableAnnualWithdrawal', () => {
  it('applies the rate to the portfolio', () => {
    expect(sustainableAnnualWithdrawal(1_000_000_00, 400)).toEqual({ ok: true, value: 40_000_00 });
  });

  it('rejects a negative portfolio or non-positive rate', () => {
    expect(sustainableAnnualWithdrawal(-1, 400).ok).toBe(false);
    expect(sustainableAnnualWithdrawal(100, 0).ok).toBe(false);
  });
});
