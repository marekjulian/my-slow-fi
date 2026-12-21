import { appError, err, type AppErrorOf, type Err } from '@my-slow-fi/shared';

export type CalcError = AppErrorOf<'INVALID_CALCULATION_INPUT'>;

export const invalidInput = (message: string, details?: unknown): Err<CalcError> =>
  err(appError('INVALID_CALCULATION_INPUT', message, details));
