import {
  ok,
  type FiPlanSettings,
  type FiProjection,
  type ProjectionPoint,
  type Result,
} from '@my-slow-fi/shared';
import { invalidInput, type CalcError } from './errors.js';
import { applyBps, sumCents } from './money.js';
import { fiNumber } from './withdrawal.js';

/**
 * Project the invested balance year by year until it reaches the FI number.
 *
 * Model (see docs/features/fi-projection.md):
 * - Annual steps, all values in today's dollars with a real return.
 * - Each year: growth = balance × return (rounded half-even to a cent),
 *   then the year's contribution is added at year end.
 * - Stops at the first year the balance reaches the FI number, or after maxYears.
 */
export const projectToFi = (settings: FiPlanSettings): Result<FiProjection, CalcError> => {
  const { startingBalanceCents, annualContributionCents, expectedRealReturnBps, maxYears } =
    settings;
  if (!Number.isSafeInteger(startingBalanceCents) || startingBalanceCents < 0)
    return invalidInput('startingBalanceCents must be a non-negative integer', settings);
  if (!Number.isSafeInteger(annualContributionCents) || annualContributionCents < 0)
    return invalidInput('annualContributionCents must be a non-negative integer', settings);
  if (!Number.isInteger(maxYears) || maxYears < 1)
    return invalidInput('maxYears must be a positive integer', settings);

  const target = fiNumber(settings);
  if (!target.ok) return target;

  let balance = startingBalanceCents;
  const points: ProjectionPoint[] = [
    { year: 0, balanceCents: balance, contributionsCents: 0, growthCents: 0 },
  ];
  if (balance >= target.value) return ok({ fiNumberCents: target.value, yearsToFi: 0, points });

  for (let year = 1; year <= maxYears; year++) {
    const growth = applyBps(balance, expectedRealReturnBps);
    if (!growth.ok) return growth;
    const next = sumCents([balance, growth.value, annualContributionCents]);
    if (!next.ok) return next;
    balance = Math.max(0, next.value);
    points.push({
      year,
      balanceCents: balance,
      contributionsCents: annualContributionCents,
      growthCents: growth.value,
    });
    if (balance >= target.value)
      return ok({ fiNumberCents: target.value, yearsToFi: year, points });
  }

  return ok({ fiNumberCents: target.value, yearsToFi: null, points });
};
