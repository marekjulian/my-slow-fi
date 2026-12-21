import type { Result } from '@my-slow-fi/shared';
import { invalidInput, type CalcError } from './errors.js';
import { applyBps, BPS_PER_UNIT, divRoundHalfEven, toSafeCents } from './money.js';

export interface FiNumberInput {
  annualSpendingCents: number;
  /** Part-time or other income during slow-FI. Reduces what the portfolio must cover. */
  annualOtherIncomeCents?: number;
  withdrawalRateBps: number;
}

/**
 * The portfolio needed so that withdrawing `withdrawalRateBps` per year covers
 * spending not met by other income: `(spending − otherIncome) / rate`.
 */
export const fiNumber = (input: FiNumberInput): Result<number, CalcError> => {
  const { annualSpendingCents, annualOtherIncomeCents = 0, withdrawalRateBps } = input;
  if (!Number.isSafeInteger(annualSpendingCents) || annualSpendingCents < 0)
    return invalidInput('annualSpendingCents must be a non-negative integer', input);
  if (!Number.isSafeInteger(annualOtherIncomeCents) || annualOtherIncomeCents < 0)
    return invalidInput('annualOtherIncomeCents must be a non-negative integer', input);
  if (!Number.isSafeInteger(withdrawalRateBps) || withdrawalRateBps <= 0)
    return invalidInput('withdrawalRateBps must be a positive integer', input);

  const uncovered = Math.max(0, annualSpendingCents - annualOtherIncomeCents);
  return toSafeCents(
    divRoundHalfEven(BigInt(uncovered) * BigInt(BPS_PER_UNIT), BigInt(withdrawalRateBps)),
  );
};

/** What a portfolio can sustainably pay out per year at `withdrawalRateBps`. */
export const sustainableAnnualWithdrawal = (
  portfolioCents: number,
  withdrawalRateBps: number,
): Result<number, CalcError> => {
  if (portfolioCents < 0)
    return invalidInput('portfolioCents must not be negative', { portfolioCents });
  if (withdrawalRateBps <= 0)
    return invalidInput('withdrawalRateBps must be positive', { withdrawalRateBps });
  return applyBps(portfolioCents, withdrawalRateBps);
};
