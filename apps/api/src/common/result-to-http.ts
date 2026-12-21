import { HttpException, HttpStatus } from '@nestjs/common';
import type { AppError, ErrorCode, Result } from '@my-slow-fi/shared';

/** Every error code maps to exactly one HTTP status. Add new codes here. */
const STATUS_BY_CODE: Record<ErrorCode, HttpStatus> = {
  VALIDATION_FAILED: HttpStatus.BAD_REQUEST,
  NOT_FOUND: HttpStatus.NOT_FOUND,
  CONFLICT: HttpStatus.CONFLICT,
  IMPORT_DUPLICATE: HttpStatus.CONFLICT,
  CSV_PARSE_FAILED: HttpStatus.UNPROCESSABLE_ENTITY,
  UNKNOWN_PARSER: HttpStatus.BAD_REQUEST,
  INVALID_CALCULATION_INPUT: HttpStatus.UNPROCESSABLE_ENTITY,
  STORAGE_UNAVAILABLE: HttpStatus.SERVICE_UNAVAILABLE,
  DEPENDENCY_UNAVAILABLE: HttpStatus.SERVICE_UNAVAILABLE,
  NOT_IMPLEMENTED: HttpStatus.NOT_IMPLEMENTED,
  CANCELLED: HttpStatus.BAD_REQUEST,
  INTERNAL: HttpStatus.INTERNAL_SERVER_ERROR,
};

export const httpStatusFor = (code: ErrorCode): HttpStatus => STATUS_BY_CODE[code];

/**
 * Controller boundary only: return the value, or throw an HttpException whose
 * body is the AppError itself. Services return Results and never call this.
 */
export const unwrapOrThrowHttp = <T>(result: Result<T, AppError>): T => {
  if (result.ok) return result.value;
  throw new HttpException(result.error, httpStatusFor(result.error.code));
};
