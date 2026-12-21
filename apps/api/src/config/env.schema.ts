import { err, ok, validationError, type AppErrorOf, type Result } from '@my-slow-fi/shared';
import { z } from 'zod';

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    /** Only 127.0.0.1 by default: this API serves personal financial data. */
    HOST: z.string().default('127.0.0.1'),
    DATABASE_URL: z.string().startsWith('postgres'),
    MONGO_URL: z.string().startsWith('mongodb'),
    MONGO_DB_NAME: z.string().min(1).default('slowfi'),
    STORAGE_PROVIDER: z.enum(['local-fs', 'google-drive']).default('local-fs'),
    LOCAL_DATA_DIR: z.string().min(1).optional(),
    CORS_ORIGINS: z
      .string()
      .default('http://localhost:5173,app://bundle')
      .transform((v) =>
        v
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      ),
  })
  .refine((env) => env.STORAGE_PROVIDER !== 'local-fs' || env.LOCAL_DATA_DIR !== undefined, {
    message: 'LOCAL_DATA_DIR is required when STORAGE_PROVIDER is local-fs',
    path: ['LOCAL_DATA_DIR'],
  });

export type AppConfig = z.infer<typeof envSchema>;

export const parseEnv = (
  env: Record<string, string | undefined>,
): Result<AppConfig, AppErrorOf<'VALIDATION_FAILED'>> => {
  const parsed = envSchema.safeParse(env);
  return parsed.success
    ? ok(parsed.data)
    : err(validationError(parsed.error, 'Invalid environment'));
};
