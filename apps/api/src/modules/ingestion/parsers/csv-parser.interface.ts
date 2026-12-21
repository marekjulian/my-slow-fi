import type { AppErrorOf, ParsedTransaction, ParserId, Result, RowError } from '@my-slow-fi/shared';

export interface ParsedRow {
  /** 0-based data row index (the header is not counted). */
  rowIndex: number;
  transaction: ParsedTransaction;
}

export interface ParsedFile {
  rows: ParsedRow[];
  /** Rows that could not be parsed. They are reported, not imported. */
  rowErrors: RowError[];
}

export type ParseError = AppErrorOf<'CSV_PARSE_FAILED' | 'NOT_IMPLEMENTED'>;

/**
 * One parser per institution export format. A whole-file problem (bad CSV,
 * missing columns) is an error; a bad row goes in `rowErrors`.
 */
export interface CsvParser {
  readonly id: ParserId;
  readonly description: string;
  parse(text: string): Result<ParsedFile, ParseError>;
}
