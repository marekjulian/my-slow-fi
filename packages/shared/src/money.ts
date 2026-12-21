import { err, ok, type Result } from './result.js';

/**
 * Parse a decimal string with up to 2 fractional digits into an integer count
 * of hundredths, without going through floats. Accepts `1234.5`, `-1,234.56`,
 * `$12.00`, `(12.34)` (negative), `+3`.
 */
const parseHundredths = (input: string): Result<number, string> => {
  let s = input.trim().replace(/[$,\s]/g, '');
  let negative = false;
  if (s.startsWith('(') && s.endsWith(')')) {
    negative = true;
    s = s.slice(1, -1);
  }
  if (s.startsWith('-')) {
    negative = !negative;
    s = s.slice(1);
  } else if (s.startsWith('+')) {
    s = s.slice(1);
  }
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(s);
  if (!match) return err(`Not a number with up to 2 decimals: "${input}"`);
  const value = BigInt(match[1]!) * 100n + BigInt((match[2] ?? '').padEnd(2, '0'));
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) return err(`Too large: "${input}"`);
  const n = Number(value);
  return ok(negative && n !== 0 ? -n : n);
};

/** `"$1,234.56"` → `123456` cents. */
export const parseMoneyToCents = (input: string): Result<number, string> => parseHundredths(input);

/** `"4.5"` (percent) → `450` basis points. */
export const parsePercentToBps = (input: string): Result<number, string> =>
  parseHundredths(input.trim().replace(/%$/, ''));

const splitHundredths = (value: number) => {
  const abs = Math.abs(value);
  const whole = Math.trunc(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return { sign: value < 0 ? '-' : '', whole, frac };
};

/** Integer cents → exact decimal string, e.g. `-123456` → `"-1234.56"`. */
export const centsToDecimalString = (cents: number): string => {
  const { sign, whole, frac } = splitHundredths(cents);
  return `${sign}${whole}.${frac}`;
};

/** Basis points → percent string, e.g. `450` → `"4.50"`. */
export const bpsToPercentString = (bps: number): string => centsToDecimalString(bps);

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/**
 * Format cents for display. Intl formats the exact decimal string,
 * so no float conversion happens.
 */
export const formatCents = (cents: number): string =>
  usd.format(centsToDecimalString(cents) as `${number}`);
