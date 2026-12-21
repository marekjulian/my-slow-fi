import {
  appError,
  err,
  ok,
  type ImportBatch,
  type RawTransaction,
  type StartImport,
} from '@my-slow-fi/shared';
import { describe, expect, it } from 'vitest';
import type { ImportBatchesRepository } from '../../database/mongo/import-batches.repository.js';
import type { RawTransactionsRepository } from '../../database/mongo/raw-transactions.repository.js';
import type { StorageProvider } from '../../storage/storage-provider.interface.js';
import { IngestionService } from './ingestion.service.js';
import { createParserRegistry } from './parsers/index.js';

const CSV = 'Date,Description,Amount\n2026-03-01,Coffee,-4.50\n2026-03-01,Coffee,-4.50\nbad,x,1\n';

/** In-memory stand-ins for Mongo with the same append-only, dedupe-on-id behavior. */
const makeService = (files: Record<string, string>) => {
  const batches: ImportBatch[] = [];
  const rows = new Map<string, RawTransaction>();

  const storage: StorageProvider = {
    id: 'local-fs',
    listCsvFiles: async () => ok([]),
    readFile: async (path) =>
      path in files ? ok(Buffer.from(files[path]!)) : err(appError('NOT_FOUND', path)),
  };
  const batchRepo = {
    findByFileHash: async (hash: string) => ok(batches.find((b) => b.fileHash === hash) ?? null),
    insert: async (batch: ImportBatch) => {
      batches.push(batch);
      return ok(batch);
    },
    listRecent: async () => ok([...batches]),
  } as unknown as ImportBatchesRepository;
  const rowRepo = {
    insertIgnoringDuplicates: async (docs: RawTransaction[]) => {
      let insertedCount = 0;
      for (const d of docs) {
        if (rows.has(d.id)) continue;
        rows.set(d.id, d);
        insertedCount++;
      }
      return ok({ insertedCount, duplicateCount: docs.length - insertedCount });
    },
  } as unknown as RawTransactionsRepository;

  const service = new IngestionService(
    storage,
    batchRepo,
    rowRepo,
    createParserRegistry(),
    () => new Date('2026-03-10T00:00:00.000Z'),
  );
  return { service, batches, rows };
};

const request: StartImport = {
  path: 'visa/march.csv',
  parserId: 'generic-credit-card',
  accountId: 'acct-1',
};

describe('IngestionService.importFile', () => {
  it('stores parsed rows and a batch with counts', async () => {
    const { service, rows } = makeService({ 'visa/march.csv': CSV });
    const result = await service.importFile(request);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toMatchObject({
      fileName: 'march.csv',
      rowCount: 3,
      insertedCount: 2,
      duplicateCount: 0,
      rowErrors: [{ rowIndex: 2 }],
      importedAt: '2026-03-10T00:00:00.000Z',
    });
    expect(rows.size).toBe(2);
  });

  it('rejects re-importing the same file', async () => {
    const { service, batches } = makeService({ 'visa/march.csv': CSV });
    await service.importFile(request);
    const again = await service.importFile(request);
    expect(!again.ok && again.error.code).toBe('IMPORT_DUPLICATE');
    expect(batches).toHaveLength(1);
  });

  it('skips rows already imported from an overlapping file', async () => {
    const overlapping = `${CSV}2026-03-02,Lunch,-12.00\n`;
    const { service, rows } = makeService({
      'visa/march.csv': CSV,
      'visa/march-full.csv': overlapping,
    });
    await service.importFile(request);
    const second = await service.importFile({ ...request, path: 'visa/march-full.csv' });
    expect(second.ok && second.value).toMatchObject({ insertedCount: 1, duplicateCount: 2 });
    expect(rows.size).toBe(3);
  });

  it('passes storage and parser errors through', async () => {
    const { service } = makeService({ 'bad.csv': 'Memo\nx\n' });
    const missing = await service.importFile({ ...request, path: 'nope.csv' });
    expect(!missing.ok && missing.error.code).toBe('NOT_FOUND');
    const bad = await service.importFile({ ...request, path: 'bad.csv' });
    expect(!bad.ok && bad.error.code).toBe('CSV_PARSE_FAILED');
    const brokerage = await service.importFile({
      ...request,
      path: 'bad.csv',
      parserId: 'generic-brokerage',
    });
    expect(!brokerage.ok && brokerage.error.code).toBe('NOT_IMPLEMENTED');
  });
});
