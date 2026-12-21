import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import { appError, appErrorSchema, type AppError, type ErrorCode } from '@my-slow-fi/shared';
import type { Response } from 'express';

const codeForStatus = (status: number): ErrorCode => {
  if (status === HttpStatus.NOT_FOUND) return 'NOT_FOUND';
  if (status === HttpStatus.CONFLICT) return 'CONFLICT';
  if (status >= 400 && status < 500) return 'VALIDATION_FAILED';
  return 'INTERNAL';
};

/**
 * Makes every error response body an AppError, including Nest's own
 * exceptions (unknown route, bad JSON) and unexpected throws.
 */
@Catch()
export class AppErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(AppErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const parsed = appErrorSchema.safeParse(body);
      const error: AppError = parsed.success
        ? parsed.data
        : appError(codeForStatus(status), exception.message);
      response.status(status).json(error);
      return;
    }

    this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    response
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .json(appError('INTERNAL', 'Unexpected server error'));
  }
}
