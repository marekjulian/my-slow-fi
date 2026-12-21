import { appError, appErrorSchema, err, ok, type AppError, type Result } from '@my-slow-fi/shared';
import type { z } from 'zod';

export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/**
 * Call the API and validate the response with a shared schema.
 * Never throws: network failures, error responses and unexpected shapes all
 * come back as an AppError in a Result.
 */
export const apiRequest = async <S extends z.ZodType>(
  path: string,
  schema: S,
  init: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown; signal?: AbortSignal } = {},
  fetchImpl: typeof fetch = fetch,
): Promise<Result<z.output<S>, AppError>> => {
  let response: Response;
  try {
    response = await fetchImpl(`${API_URL}/${path}`, {
      method: init.method ?? 'GET',
      headers: init.body === undefined ? undefined : { 'content-type': 'application/json' },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: init.signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError')
      return err(appError('CANCELLED', 'Request cancelled'));
    return err(appError('DEPENDENCY_UNAVAILABLE', `Cannot reach the API at ${API_URL}`));
  }

  const json: unknown =
    response.status === 204 ? undefined : await response.json().catch(() => undefined);

  if (!response.ok) {
    const parsed = appErrorSchema.safeParse(json);
    return err(
      parsed.success
        ? parsed.data
        : appError('INTERNAL', `Unexpected ${response.status} response from the API`),
    );
  }

  const parsed = schema.safeParse(json);
  return parsed.success
    ? ok(parsed.data)
    : err(
        appError('INTERNAL', 'The API returned an unexpected response shape', parsed.error.issues),
      );
};
