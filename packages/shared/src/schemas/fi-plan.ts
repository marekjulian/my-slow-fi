import { z } from 'zod';
import { basisPointsSchema, centsSchema, nonNegativeCentsSchema } from './money.js';

/**
 * Inputs for a slow-FI projection. All amounts are in today's dollars (cents),
 * and the return is a real (after-inflation) rate. See docs/features/fi-projection.md.
 */
export const fiPlanSettingsSchema = z.object({
  /** Invested balance today. */
  startingBalanceCents: nonNegativeCentsSchema,
  /** Added to investments each year until FI. */
  annualContributionCents: nonNegativeCentsSchema,
  /** Yearly spending in retirement. */
  annualSpendingCents: nonNegativeCentsSchema,
  /** Part-time or other income expected during slow-FI; lowers the FI number. */
  annualOtherIncomeCents: nonNegativeCentsSchema.default(0),
  /** Expected real return, e.g. 500 = 5%. */
  expectedRealReturnBps: basisPointsSchema.min(-5000).max(5000),
  /** Safe withdrawal rate, e.g. 400 = 4%. */
  withdrawalRateBps: basisPointsSchema.min(1).max(2000),
  /** Stop projecting after this many years. */
  maxYears: z.number().int().min(1).max(100).default(60),
});
export type FiPlanSettings = z.infer<typeof fiPlanSettingsSchema>;
export type FiPlanSettingsInput = z.input<typeof fiPlanSettingsSchema>;

export const projectionPointSchema = z.object({
  /** Years from today; 0 is the starting point. */
  year: z.number().int().nonnegative(),
  balanceCents: centsSchema,
  contributionsCents: centsSchema,
  growthCents: centsSchema,
});
export type ProjectionPoint = z.infer<typeof projectionPointSchema>;

export const fiProjectionSchema = z.object({
  fiNumberCents: centsSchema,
  /** First year the balance reaches the FI number, or null if not within maxYears. */
  yearsToFi: z.number().int().nonnegative().nullable(),
  points: z.array(projectionPointSchema),
});
export type FiProjection = z.infer<typeof fiProjectionSchema>;
