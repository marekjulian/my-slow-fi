import { Inject, Injectable } from '@nestjs/common';
import type { HealthReport } from '@my-slow-fi/shared';
import { Db } from 'mongodb';
import pg from 'pg';
import { MONGO_DB } from '../../database/mongo/mongo.tokens.js';
import { PG_POOL } from '../../database/postgres/postgres.module.js';

type Check = HealthReport['checks']['postgres'];

const check = async (probe: () => Promise<unknown>): Promise<Check> => {
  try {
    await probe();
    return { status: 'up' };
  } catch (e) {
    return { status: 'down', message: e instanceof Error ? e.message : String(e) };
  }
};

@Injectable()
export class HealthService {
  constructor(
    @Inject(PG_POOL) private readonly pool: pg.Pool,
    @Inject(MONGO_DB) private readonly mongo: Db,
  ) {}

  async report(): Promise<HealthReport> {
    const [postgres, mongo] = await Promise.all([
      check(() => this.pool.query('SELECT 1')),
      check(() => this.mongo.command({ ping: 1 })),
    ]);
    const allUp = postgres.status === 'up' && mongo.status === 'up';
    return { status: allUp ? 'ok' : 'degraded', checks: { postgres, mongo } };
  }
}
