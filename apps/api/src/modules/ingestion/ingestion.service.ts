import { Inject, Injectable } from '@nestjs/common';
import {
  appError,
  err,
  type AppError,
  type ImportBatch,
  type RawTransaction,
  type Result,
  type StartImport,
  type StorageFile,
} from '@my-slow-fi/shared';
import { randomUUID } from 'node:crypto';
import { basename } from 'node:path';
import { CLOCK, type Clock } from '../../common/clock.js';
import { ImportBatchesRepository } from '../../database/mongo/import-batches.repository.js';
import { RawTransactionsRepository } from '../../database/mongo/raw-transactions.repository.js';
import {
  STORAGE_PROVIDER,
  type StorageProvider,
} from '../../storage/storage-provider.interface.js';
import { rowHashes, sha256 } from './hashing.js';
import { CSV_PARSERS, type ParserRegistry } from './parsers/index.js';

/**
 * Reads CSVs from storage and appends them to Mongo. Idempotent: a file whose
 * hash was already imported is rejected, and rows already stored are skipped.
 * The Mongo → Postgres step (balances, rollups) is a separate service.
 */
@Injectable()
export class IngestionService {
  constructor(
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
    private readonly batches: ImportBatchesRepository,
    private readonly transactions: RawTransactionsRepository,
    @Inject(CSV_PARSERS) private readonly parsers: ParserRegistry,
    @Inject(CLOCK) private readonly now: Clock,
  ) {}

  listFiles(): Promise<Result<StorageFile[], AppError>> {
    return this.storage.listCsvFiles();
  }

  listBatches(): Promise<Result<ImportBatch[], AppError>> {
    return this.batches.listRecent();
  }

  async importFile(request: StartImport): Promise<Result<ImportBatch, AppError>> {
    // TODO: once accounts live in Postgres, check request.accountId exists.
    const parser = this.parsers.get(request.parserId);
    if (!parser) return err(appError('UNKNOWN_PARSER', `No parser ${request.parserId}`));

    const bytes = await this.storage.readFile(request.path);
    if (!bytes.ok) return bytes;

    const fileHash = sha256(bytes.value);
    const existing = await this.batches.findByFileHash(fileHash);
    if (!existing.ok) return existing;
    if (existing.value) {
      return err(
        appError('IMPORT_DUPLICATE', 'This file has already been imported', {
          batchId: existing.value.id,
          importedAt: existing.value.importedAt,
        }),
      );
    }

    const parsed = parser.parse(bytes.value.toString('utf8'));
    if (!parsed.ok) return parsed;

    const batchId = randomUUID();
    const importedAt = this.now().toISOString();
    const hashes = rowHashes(
      request.accountId,
      parsed.value.rows.map((r) => r.transaction),
    );
    const rows: RawTransaction[] = parsed.value.rows.map((row, i) => ({
      ...row.transaction,
      id: hashes[i]!,
      rowHash: hashes[i]!,
      rowIndex: row.rowIndex,
      importBatchId: batchId,
      accountId: request.accountId,
      importedAt,
    }));

    // Rows first, batch last: if we crash in between, a retry finds no batch
    // for this file hash, re-inserts, and the row hashes skip what is stored.
    const inserted = await this.transactions.insertIgnoringDuplicates(rows);
    if (!inserted.ok) return inserted;

    return this.batches.insert({
      id: batchId,
      path: request.path,
      fileName: basename(request.path),
      fileHash,
      parserId: request.parserId,
      accountId: request.accountId,
      rowCount: parsed.value.rows.length + parsed.value.rowErrors.length,
      insertedCount: inserted.value.insertedCount,
      duplicateCount: inserted.value.duplicateCount,
      rowErrors: parsed.value.rowErrors,
      importedAt,
    });
  }
}
