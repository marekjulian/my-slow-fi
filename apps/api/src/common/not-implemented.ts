import { appError, err } from '@my-slow-fi/shared';

/** Placeholder for features blocked on an open decision (e.g. the Postgres ORM). */
export const notImplemented = (what: string) =>
  err(appError('NOT_IMPLEMENTED', `${what} is not implemented yet`));
