import { Injectable } from '@nestjs/common';
import type { AppError, NetWorthHistory, NetWorthSummary, Result } from '@my-slow-fi/shared';
import { notImplemented } from '../../common/not-implemented.js';

/**
 * Planned flow (docs/features/net-worth-dashboard.md): read balance snapshots
 * from Postgres, compute with fi-engine `summarizeNetWorth` / `netWorthOverTime`,
 * and store rollups in Postgres. Blocked on the ORM decision.
 */
@Injectable()
export class NetWorthService {
  async current(): Promise<Result<NetWorthSummary, AppError>> {
    return notImplemented('The net worth summary');
  }

  async history(): Promise<Result<NetWorthHistory, AppError>> {
    return notImplemented('Net worth history');
  }
}
