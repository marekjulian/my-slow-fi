import { Controller, Get } from '@nestjs/common';
import { API_ROUTES, type NetWorthHistory, type NetWorthSummary } from '@my-slow-fi/shared';
import { unwrapOrThrowHttp } from '../../common/result-to-http.js';
import { NetWorthService } from './net-worth.service.js';

@Controller(API_ROUTES.netWorth)
export class NetWorthController {
  constructor(private readonly netWorth: NetWorthService) {}

  @Get()
  async current(): Promise<NetWorthSummary> {
    return unwrapOrThrowHttp(await this.netWorth.current());
  }

  @Get('history')
  async history(): Promise<NetWorthHistory> {
    return unwrapOrThrowHttp(await this.netWorth.history());
  }
}
