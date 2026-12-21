import { appError, err } from '@my-slow-fi/shared';
import { MongoServerError } from 'mongodb';

export const DUPLICATE_KEY = 11000;

export const isDuplicateKeyError = (e: unknown): boolean =>
  e instanceof MongoServerError && e.code === DUPLICATE_KEY;

/** Mongo being down or unreachable is an expected failure: report it as a Result. */
export const mongoUnavailable = (e: unknown) =>
  err(
    appError('DEPENDENCY_UNAVAILABLE', 'MongoDB request failed', {
      reason: e instanceof Error ? e.message : String(e),
    }),
  );
