import { Module } from '@nestjs/common';
import { CLOCK, systemClock } from '../../common/clock.js';
import { StorageModule } from '../../storage/storage.module.js';
import { IngestionController } from './ingestion.controller.js';
import { IngestionService } from './ingestion.service.js';
import { CSV_PARSERS, createParserRegistry } from './parsers/index.js';

@Module({
  imports: [StorageModule],
  controllers: [IngestionController],
  providers: [
    { provide: CSV_PARSERS, useFactory: createParserRegistry },
    { provide: CLOCK, useValue: systemClock },
    IngestionService,
  ],
})
export class IngestionModule {}
