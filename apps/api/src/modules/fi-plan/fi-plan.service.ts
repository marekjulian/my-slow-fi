import { Injectable } from '@nestjs/common';
import { projectToFi } from '@my-slow-fi/fi-engine';
import type { AppError, FiPlanSettings, FiProjection, Result } from '@my-slow-fi/shared';
import { notImplemented } from '../../common/not-implemented.js';

@Injectable()
export class FiPlanService {
  /** Saved plan settings live in Postgres: blocked on the ORM decision. */
  async getSettings(): Promise<Result<FiPlanSettings, AppError>> {
    return notImplemented('Saved FI plan settings');
  }

  /** Stateless projection: the math is in fi-engine, not here. */
  project(settings: FiPlanSettings): Result<FiProjection, AppError> {
    return projectToFi(settings);
  }
}
