import { Controller, Get } from '@nestjs/common';
import { API_ROUTES, type HealthReport } from '@my-slow-fi/shared';
import { HealthService } from './health.service.js';

@Controller(API_ROUTES.health)
export class HealthController {
  constructor(private readonly health: HealthService) {}

  /** Always 200; `status: 'degraded'` and per-check details say what is down. */
  @Get()
  report(): Promise<HealthReport> {
    return this.health.report();
  }
}
