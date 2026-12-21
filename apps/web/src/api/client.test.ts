import { healthReportSchema } from '@my-slow-fi/shared';
import { describe, expect, it } from 'vitest';
import { apiRequest } from './client';

const respond = (status: number, body?: unknown): typeof fetch =>
  (async () =>
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    })) as typeof fetch;

const healthy = { status: 'ok', checks: { postgres: { status: 'up' }, mongo: { status: 'up' } } };

describe('apiRequest', () => {
  it('returns parsed data on success', async () => {
    expect(await apiRequest('health', healthReportSchema, {}, respond(200, healthy))).toEqual({
      ok: true,
      value: healthy,
    });
  });

  it('passes an AppError body through', async () => {
    const error = { code: 'NOT_IMPLEMENTED', message: 'later' };
    expect(await apiRequest('accounts', healthReportSchema, {}, respond(501, error))).toEqual({
      ok: false,
      error,
    });
  });

  it('maps a non-AppError error body to INTERNAL', async () => {
    const result = await apiRequest('x', healthReportSchema, {}, respond(500, { oops: true }));
    expect(!result.ok && result.error.code).toBe('INTERNAL');
  });

  it('rejects an unexpected success shape', async () => {
    const result = await apiRequest(
      'health',
      healthReportSchema,
      {},
      respond(200, { status: 'weird' }),
    );
    expect(!result.ok && result.error.code).toBe('INTERNAL');
  });

  it('reports an unreachable API', async () => {
    const failing = (async () => {
      throw new TypeError('fetch failed');
    }) as typeof fetch;
    const result = await apiRequest('health', healthReportSchema, {}, failing);
    expect(!result.ok && result.error.code).toBe('DEPENDENCY_UNAVAILABLE');
  });
});
