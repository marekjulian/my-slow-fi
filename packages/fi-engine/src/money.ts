import { ok, type Result } from '@my-slow-fi/shared';
import { invalidInput, type CalcError } from './errors.js';

/** 100% in basis points. */
export const BPS_PER_UNIT = 10_000;

/**
 * Integer division rounded to the nearest integer, ties to even (banker's rounding).
 * `denominator` must be positive.
 */
export const divRoundHalfEven = (numerator: bigint, denominator: bigint): bigint => {
  const negative = numerator < 0n;
  const n = negative ? -numerator : numerator;
  const quotient = n / denominator;
  const twiceRemainder = (n % denominator) * 2n;
  const roundUp =
    twiceRemainder > denominator || (twiceRemainder === denominator && quotient % 2n === 1n);
  const rounded = roundUp ? quotient + 1n : quotient;
  return negative ? -rounded : rounded;
};

/** Convert back to a JS number, failing if the result would lose precision. */
export const toSafeCents = (value: bigint): Result<number, CalcError> =>
  value > BigInt(Number.MAX_SAFE_INTEGER) || value < BigInt(Number.MIN_SAFE_INTEGER)
    ? invalidInput('Amount in cents is outside the safe integer range', { value: value.toString() })
    : ok(Number(value));

/** `cents × bps / 10_000`, rounded half-even to a whole cent. */
export const applyBps = (cents: number, bps: number): Result<number, CalcError> => {
  if (!Number.isSafeInteger(cents)) return invalidInput('cents must be a safe integer', { cents });
  if (!Number.isSafeInteger(bps)) return invalidInput('bps must be an integer', { bps });
  return toSafeCents(divRoundHalfEven(BigInt(cents) * BigInt(bps), BigInt(BPS_PER_UNIT)));
};

/** Sum integer cents, failing on overflow past the safe integer range. */
export const sumCents = (values: readonly number[]): Result<number, CalcError> => {
  let total = 0n;
  for (const value of values) {
    if (!Number.isSafeInteger(value))
      return invalidInput('cents must be a safe integer', { value });
    total += BigInt(value);
  }
  return toSafeCents(total);
};
