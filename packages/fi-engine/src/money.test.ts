import { describe, expect, it } from 'vitest';
import { applyBps, divRoundHalfEven, sumCents } from './money.js';

describe('divRoundHalfEven', () => {
  it.each([
    [5n, 2n, 2n], // 2.5 -> 2
    [7n, 2n, 4n], // 3.5 -> 4
    [-5n, 2n, -2n],
    [-7n, 2n, -4n],
    [10n, 3n, 3n], // 3.33 -> 3
    [20n, 3n, 7n], // 6.67 -> 7
    [0n, 7n, 0n],
  ])('%i / %i = %i', (n, d, expected) => {
    expect(divRoundHalfEven(n, d)).toBe(expected);
  });
});

describe('applyBps', () => {
  it('applies a rate and rounds to the nearest cent, ties to even', () => {
    expect(applyBps(100_00, 500)).toEqual({ ok: true, value: 5_00 });
    expect(applyBps(50, 100)).toEqual({ ok: true, value: 0 }); // 0.5 -> 0
    expect(applyBps(150, 100)).toEqual({ ok: true, value: 2 }); // 1.5 -> 2
    expect(applyBps(-150, 100)).toEqual({ ok: true, value: -2 });
  });

  it('handles products beyond 2^53 without precision loss', () => {
    expect(applyBps(9_000_000_000_000, 9_999)).toEqual({ ok: true, value: 8_999_100_000_000 });
  });

  it('rejects non-integer input', () => {
    expect(applyBps(1.5, 100).ok).toBe(false);
    expect(applyBps(100, 1.5).ok).toBe(false);
  });

  it('rejects results outside the safe range', () => {
    expect(applyBps(Number.MAX_SAFE_INTEGER, 20_000).ok).toBe(false);
    expect(applyBps(Number.MIN_SAFE_INTEGER, 20_000).ok).toBe(false);
  });
});

describe('sumCents', () => {
  it('sums integers', () => {
    expect(sumCents([1, 2, -3, 10])).toEqual({ ok: true, value: 10 });
    expect(sumCents([])).toEqual({ ok: true, value: 0 });
  });

  it('rejects non-integers and overflow', () => {
    expect(sumCents([0.1, 0.2]).ok).toBe(false);
    expect(sumCents([Number.MAX_SAFE_INTEGER, 1]).ok).toBe(false);
  });
});
