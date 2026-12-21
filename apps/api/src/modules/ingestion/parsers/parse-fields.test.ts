import { describe, expect, it } from 'vitest';
import { parseDate } from './parse-fields.js';

describe('parseDate', () => {
  it.each([
    ['2026-03-05', '2026-03-05'],
    ['3/5/2026', '2026-03-05'],
    ['12/31/2025', '2025-12-31'],
  ])('%s -> %s', (cell, iso) => {
    expect(parseDate(cell)).toEqual({ ok: true, value: iso });
  });

  it.each(['2026-02-30', '13/01/2026', '2026/03/05', 'yesterday'])('rejects %s', (cell) => {
    expect(parseDate(cell).ok).toBe(false);
  });
});
