import { describe, expect, it } from 'vitest';
import {
  bpsToPercentString,
  centsToDecimalString,
  formatCents,
  parseMoneyToCents,
  parsePercentToBps,
} from './money.js';

describe('parseMoneyToCents', () => {
  it.each([
    ['12.34', 1234],
    ['-12.34', -1234],
    ['$1,234.5', 123450],
    ['(12.34)', -1234],
    ['+3', 300],
    [' 0.07 ', 7],
    ['-0.00', 0],
    ['0.1', 10],
  ])('%s -> %i', (input, cents) => {
    expect(parseMoneyToCents(input)).toEqual({ ok: true, value: cents });
  });

  it.each(['', 'abc', '1.234', '1.2.3', '--1'])('rejects %j', (input) => {
    expect(parseMoneyToCents(input).ok).toBe(false);
  });

  it('rejects amounts beyond the safe integer range', () => {
    expect(parseMoneyToCents('99999999999999999').ok).toBe(false);
  });
});

describe('parsePercentToBps', () => {
  it('turns percent into basis points', () => {
    expect(parsePercentToBps('4')).toEqual({ ok: true, value: 400 });
    expect(parsePercentToBps('3.25%')).toEqual({ ok: true, value: 325 });
  });
});

describe('formatting', () => {
  it('renders exact decimal strings', () => {
    expect(centsToDecimalString(123456)).toBe('1234.56');
    expect(centsToDecimalString(-5)).toBe('-0.05');
    expect(bpsToPercentString(450)).toBe('4.50');
  });

  it('formats USD', () => {
    expect(formatCents(123456)).toBe('$1,234.56');
    expect(formatCents(-5)).toBe('-$0.05');
    expect(formatCents(Number.MAX_SAFE_INTEGER)).toBe('$90,071,992,547,409.91');
  });
});
