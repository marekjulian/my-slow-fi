import { z } from 'zod';

export const dependencyStatusSchema = z.object({
  status: z.enum(['up', 'down']),
  message: z.string().optional(),
});

export const healthReportSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  checks: z.object({
    postgres: dependencyStatusSchema,
    mongo: dependencyStatusSchema,
  }),
});
export type HealthReport = z.infer<typeof healthReportSchema>;
