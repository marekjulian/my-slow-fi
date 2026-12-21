import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LocalFsStorageProvider } from './local-fs.provider.js';

let root: string;
let outside: string;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'slowfi-fs-'));
  outside = await mkdtemp(join(tmpdir(), 'slowfi-outside-'));
  await mkdir(join(root, 'visa'));
  await mkdir(join(root, '.hidden'));
  await writeFile(join(root, 'visa', 'march.csv'), 'a,b\n1,2\n');
  await writeFile(join(root, 'notes.txt'), 'x');
  await writeFile(join(root, '.hidden', 'secret.csv'), 'x');
  await writeFile(join(root, '~$lock.csv'), 'x');
  await writeFile(join(outside, 'other.csv'), 'x');
  await symlink(join(outside, 'other.csv'), join(root, 'link.csv'));
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
  await rm(outside, { recursive: true, force: true });
});

describe('LocalFsStorageProvider', () => {
  it('lists visible CSVs recursively with / paths', async () => {
    const result = await new LocalFsStorageProvider(root).listCsvFiles();
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.map((f) => f.path)).toEqual(['visa/march.csv']);
    expect(result.value[0]).toMatchObject({ name: 'march.csv', sizeBytes: 8 });
  });

  it('reads a file by relative path', async () => {
    const result = await new LocalFsStorageProvider(root).readFile('visa/march.csv');
    expect(result.ok && result.value.toString()).toBe('a,b\n1,2\n');
  });

  it.each(['../x.csv', '/etc/passwd', 'link.csv'])(
    'refuses to leave the root: %s',
    async (path) => {
      const result = await new LocalFsStorageProvider(root).readFile(path);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(['VALIDATION_FAILED', 'NOT_FOUND']).toContain(result.error.code);
    },
  );

  it('refuses non-CSV files', async () => {
    const result = await new LocalFsStorageProvider(root).readFile('notes.txt');
    expect(!result.ok && result.error.code).toBe('VALIDATION_FAILED');
  });

  it('returns NOT_FOUND for a missing file', async () => {
    const result = await new LocalFsStorageProvider(root).readFile('visa/april.csv');
    expect(!result.ok && result.error.code).toBe('NOT_FOUND');
  });

  it('returns STORAGE_UNAVAILABLE when the root is missing', async () => {
    const provider = new LocalFsStorageProvider(join(root, 'does-not-exist'));
    const listed = await provider.listCsvFiles();
    expect(!listed.ok && listed.error.code).toBe('STORAGE_UNAVAILABLE');
    const read = await provider.readFile('a.csv');
    expect(!read.ok && read.error.code).toBe('STORAGE_UNAVAILABLE');
  });
});
