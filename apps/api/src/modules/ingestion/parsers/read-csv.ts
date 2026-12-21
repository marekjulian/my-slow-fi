import { appError, err, ok, type AppErrorOf, type Result } from '@my-slow-fi/shared';
import { parse } from 'csv-parse/sync';

export interface CsvTable {
  headers: string[];
  records: Record<string, string>[];
}

/** Parse CSV text with a header row into records keyed by trimmed header. */
export const readCsv = (text: string): Result<CsvTable, AppErrorOf<'CSV_PARSE_FAILED'>> => {
  try {
    let headers: string[] = [];
    const records = parse(text, {
      bom: true,
      trim: true,
      skip_empty_lines: true,
      columns: (header: string[]) => {
        headers = header.map((h) => h.trim());
        return headers;
      },
    }) as Record<string, string>[];
    return ok({ headers, records });
  } catch (e) {
    return err(
      appError('CSV_PARSE_FAILED', 'The file is not valid CSV', {
        reason: e instanceof Error ? e.message : String(e),
      }),
    );
  }
};

/** Find the first header matching any candidate, ignoring case. */
export const findHeader = (headers: readonly string[], candidates: readonly string[]) =>
  headers.find((h) => candidates.includes(h.toLowerCase()));
