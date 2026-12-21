import { z } from 'zod';

/**
 * Every expected failure in the system has one of these codes.
 * Add a code here (and its HTTP status in apps/api/src/common/result-to-http.ts)
 * rather than inventing ad-hoc error shapes.
 */
export const ERROR_CODES = [
  'VALIDATION_FAILED',
  'NOT_FOUND',
  'CONFLICT',
  'IMPORT_DUPLICATE',
  'CSV_PARSE_FAILED',
  'UNKNOWN_PARSER',
  'INVALID_CALCULATION_INPUT',
  'STORAGE_UNAVAILABLE',
  'DEPENDENCY_UNAVAILABLE',
  'NOT_IMPLEMENTED',
  'CANCELLED',
  'INTERNAL',
] as const;

export const errorCodeSchema = z.enum(ERROR_CODES);
export type ErrorCode = z.infer<typeof errorCodeSchema>;

/**
 * Errors are plain objects (not Error subclasses) so they survive
 * JSON over HTTP and Electron IPC unchanged.
 */
export const appErrorSchema = z.object({
  code: errorCodeSchema,
  message: z.string(),
  details: z.unknown().optional(),
});
export type AppError = z.infer<typeof appErrorSchema>;

/** An AppError narrowed to specific codes, e.g. `AppErrorOf<'NOT_FOUND' | 'CONFLICT'>`. */
export type AppErrorOf<C extends ErrorCode> = AppError & { code: C };

export const appError = <C extends ErrorCode>(
  code: C,
  message: string,
  details?: unknown,
): AppErrorOf<C> => (details === undefined ? { code, message } : { code, message, details });

/** Build a VALIDATION_FAILED error from a Zod error, keeping the issues as details. */
export const validationError = (error: z.ZodError, message = 'Validation failed') =>
  appError(
    'VALIDATION_FAILED',
    message,
    error.issues.map((issue) => ({ path: issue.path.map(String), message: issue.message })),
  );
