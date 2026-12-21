import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AppErrorFilter } from './common/app-error.filter.js';
import { ConfigModule } from './config/config.module.js';
import { MongoModule } from './database/mongo/mongo.module.js';
import { PostgresModule } from './database/postgres/postgres.module.js';
import { AccountsModule } from './modules/accounts/accounts.module.js';
import { FiPlanModule } from './modules/fi-plan/fi-plan.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { IngestionModule } from './modules/ingestion/ingestion.module.js';
import { NetWorthModule } from './modules/net-worth/net-worth.module.js';

@Module({
  imports: [
    ConfigModule,
    PostgresModule,
    MongoModule,
    HealthModule,
    AccountsModule,
    IngestionModule,
    NetWorthModule,
    FiPlanModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: AppErrorFilter }],
})
export class AppModule {}
