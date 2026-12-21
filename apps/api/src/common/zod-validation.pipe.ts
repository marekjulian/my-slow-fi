import { HttpException, type PipeTransform } from '@nestjs/common';
import { validationError } from '@my-slow-fi/shared';
import type { z } from 'zod';
import { httpStatusFor } from './result-to-http.js';

/**
 * Validates and parses a request part with a shared Zod schema.
 * Usage: `@Body(new ZodValidationPipe(createAccountSchema)) body: CreateAccount`
 */
export class ZodValidationPipe<S extends z.ZodType> implements PipeTransform<unknown, z.output<S>> {
  constructor(private readonly schema: S) {}

  transform(value: unknown): z.output<S> {
    const parsed = this.schema.safeParse(value);
    if (parsed.success) return parsed.data;
    throw new HttpException(validationError(parsed.error), httpStatusFor('VALIDATION_FAILED'));
  }
}
