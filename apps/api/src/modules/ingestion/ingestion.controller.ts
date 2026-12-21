import { Body, Controller, Get, Post } from '@nestjs/common';
import {
  API_ROUTES,
  startImportSchema,
  type ImportBatch,
  type StartImport,
  type StorageFile,
} from '@my-slow-fi/shared';
import { unwrapOrThrowHttp } from '../../common/result-to-http.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { IngestionService } from './ingestion.service.js';

@Controller()
export class IngestionController {
  constructor(private readonly ingestion: IngestionService) {}

  /** CSV files available in the data folder. */
  @Get(API_ROUTES.importFiles)
  async listFiles(): Promise<StorageFile[]> {
    return unwrapOrThrowHttp(await this.ingestion.listFiles());
  }

  /** Recent import batches, newest first. */
  @Get(API_ROUTES.imports)
  async listBatches(): Promise<ImportBatch[]> {
    return unwrapOrThrowHttp(await this.ingestion.listBatches());
  }

  @Post(API_ROUTES.imports)
  async importFile(
    @Body(new ZodValidationPipe(startImportSchema)) body: StartImport,
  ): Promise<ImportBatch> {
    return unwrapOrThrowHttp(await this.ingestion.importFile(body));
  }
}
