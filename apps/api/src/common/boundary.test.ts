import { HttpException } from '@nestjs/common';
import { appError, createAccountSchema, err, ok } from '@my-slow-fi/shared';
import { describe, expect, it } from 'vitest';
import { unwrapOrThrowHttp } from './result-to-http.js';
import { ZodValidationPipe } from './zod-validation.pipe.js';

const thrown = (fn: () => unknown): HttpException => {
  try {
    fn();
  } catch (e) {
    if (e instanceof HttpException) return e;
    throw e;
  }
  throw new Error('expected an HttpException');
};

describe('unwrapOrThrowHttp', () => {
  it('returns the value of an ok result', () => {
    expect(unwrapOrThrowHttp(ok(42))).toBe(42);
  });

  it('throws an HttpException whose body is the AppError', () => {
    const error = appError('IMPORT_DUPLICATE', 'already imported', { batchId: 'b1' });
    const e = thrown(() => unwrapOrThrowHttp(err(error)));
    expect(e.getStatus()).toBe(409);
    expect(e.getResponse()).toEqual(error);
  });
});

describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(createAccountSchema);

  it('returns parsed data with defaults applied', () => {
    expect(pipe.transform({ name: 'Checking', kind: 'asset', category: 'cash' })).toEqual({
      name: 'Checking',
      kind: 'asset',
      category: 'cash',
      currency: 'USD',
    });
  });

  it('throws 400 with a VALIDATION_FAILED body', () => {
    const e = thrown(() => pipe.transform({ name: '' }));
    expect(e.getStatus()).toBe(400);
    expect(e.getResponse()).toMatchObject({ code: 'VALIDATION_FAILED' });
  });
});
