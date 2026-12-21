import { Global, Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import pg from 'pg';
import { APP_CONFIG } from '../../config/config.module.js';
import type { AppConfig } from '../../config/env.schema.js';

/**
 * Raw pg pool, used for the health check only.
 * Tables (accounts, snapshots, rollups, fi_plans) wait on the ORM decision
 * (Prisma or TypeORM, see CLAUDE.md). Don't add hand-written SQL repositories
 * here in the meantime.
 */
export const PG_POOL = Symbol('PG_POOL');

@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) =>
        new pg.Pool({
          connectionString: config.DATABASE_URL,
          max: 5,
          connectionTimeoutMillis: 3000,
        }),
    },
  ],
  exports: [PG_POOL],
})
export class PostgresModule implements OnApplicationShutdown {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
