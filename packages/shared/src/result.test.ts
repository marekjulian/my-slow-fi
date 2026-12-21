import { describe, expect, it } from 'vitest';
import { appError } from './errors.js';
import { err, mapResult, ok } from './result.js';

describe('Result', () => {
  it('builds ok and err values', () => {
    expect(ok(1)).toEqual({ ok: true, value: 1 });
    expect(err('x')).toEqual({ ok: false, error: 'x' });
  });

  it('mapResult maps ok and passes err through', () => {
    expect(mapResult(ok(2), (n) => n * 3)).toEqual(ok(6));
    const failure = err(appError('NOT_FOUND', 'missing'));
    expect(mapResult(failure, (n: number) => n * 3)).toBe(failure);
  });

  it('appError omits details when not given, so it serializes cleanly', () => {
    expect(appError('NOT_FOUND', 'missing')).toEqual({ code: 'NOT_FOUND', message: 'missing' });
    expect(JSON.parse(JSON.stringify(appError('CONFLICT', 'x', { id: 1 })))).toEqual({
      code: 'CONFLICT',
      message: 'x',
      details: { id: 1 },
    });
  });
});
