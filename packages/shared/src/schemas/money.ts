import { z } from 'zod';

/** Money is always integer cents. Never floating-point dollars. */
export const centsSchema = z
  .number()
  .int()
  .refine(Number.isSafeInteger, { message: 'Amount in cents is outside the safe integer range' });
export type Cents = z.infer<typeof centsSchema>;

export const nonNegativeCentsSchema = centsSchema.refine((v) => v >= 0, {
  message: 'Amount must not be negative',
});

/** Rates are integer basis points: 1% = 100 bps, 4% = 400 bps. */
export const basisPointsSchema = z.number().int();
export type BasisPoints = z.infer<typeof basisPointsSchema>;

/** Only USD for now. Widen this enum before supporting other currencies. */
export const currencySchema = z.enum(['USD']);
export type Currency = z.infer<typeof currencySchema>;

/** Calendar date without time, `YYYY-MM-DD`. */
export const isoDateSchema = z.iso.date();
export type IsoDate = z.infer<typeof isoDateSchema>;

export const isoDateTimeSchema = z.iso.datetime();
export type IsoDateTime = z.infer<typeof isoDateTimeSchema>;
