import { err, ok, type Result } from '@my-slow-fi/shared';

// Money cells are parsed with parseMoneyToCents from @my-slow-fi/shared.

const pad = (n: number) => String(n).padStart(2, '0');

/** Parse `YYYY-MM-DD` or US `M/D/YYYY` into `YYYY-MM-DD`, rejecting impossible dates. */
export const parseDate = (cell: string): Result<string, string> => {
  const s = cell.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  const parts = iso
    ? { y: Number(iso[1]), m: Number(iso[2]), d: Number(iso[3]) }
    : us
      ? { y: Number(us[3]), m: Number(us[1]), d: Number(us[2]) }
      : null;
  if (!parts) return err(`Not a date: "${cell}"`);
  const date = new Date(Date.UTC(parts.y, parts.m - 1, parts.d));
  if (
    date.getUTCFullYear() !== parts.y ||
    date.getUTCMonth() !== parts.m - 1 ||
    date.getUTCDate() !== parts.d
  ) {
    return err(`Not a real date: "${cell}"`);
  }
  return ok(`${parts.y}-${pad(parts.m)}-${pad(parts.d)}`);
};
