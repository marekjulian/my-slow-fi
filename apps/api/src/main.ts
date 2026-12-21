import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { existsSync } from 'node:fs';
import { AppModule } from './app.module.js';
import { APP_CONFIG } from './config/config.module.js';
import type { AppConfig } from './config/env.schema.js';

// Load apps/api/.env if present. Real env vars win (loadEnvFile doesn't override them).
if (existsSync('.env')) process.loadEnvFile('.env');

const app = await NestFactory.create(AppModule);
const config = app.get<AppConfig>(APP_CONFIG);

app.enableCors({ origin: config.CORS_ORIGINS });
app.enableShutdownHooks();

await app.listen(config.PORT, config.HOST);
new Logger('Bootstrap').log(`API listening on http://${config.HOST}:${config.PORT}`);
