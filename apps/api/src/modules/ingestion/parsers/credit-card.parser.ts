import {
  appError,
  err,
  ok,
  parseMoneyToCents,
  parsedTransactionSchema,
  type Result,
  type RowError,
} from '@my-slow-fi/shared';
import type { CsvParser, ParsedFile, ParsedRow, ParseError } from './csv-parser.interface.js';
import { parseDate } from './parse-fields.js';
import { findHeader, readCsv } from './read-csv.js';

const DATE_HEADERS = ['transaction date', 'date', 'posted date', 'post date'];
const DESCRIPTION_HEADERS = ['description', 'merchant', 'payee', 'name'];
const AMOUNT_HEADERS = ['amount'];
const DEBIT_HEADERS = ['debit'];
const CREDIT_HEADERS = ['credit'];

/**
 * A generic credit-card export: a date column, a description column, and either
 * one signed Amount column (charges negative) or separate Debit/Credit columns.
 * Institution-specific parsers should be added beside this one as real exports arrive.
 */
export class GenericCreditCardParser implements CsvParser {
  readonly id = 'generic-credit-card' as const;
  readonly description = 'Generic credit card CSV (Date, Description, Amount or Debit/Credit)';

  parse(text: string): Result<ParsedFile, ParseError> {
    const table = readCsv(text);
    if (!table.ok) return table;
    const { headers, records } = table.value;

    const dateCol = findHeader(headers, DATE_HEADERS);
    const descCol = findHeader(headers, DESCRIPTION_HEADERS);
    const amountCol = findHeader(headers, AMOUNT_HEADERS);
    const debitCol = findHeader(headers, DEBIT_HEADERS);
    const creditCol = findHeader(headers, CREDIT_HEADERS);
    if (!dateCol || !descCol || (!amountCol && !(debitCol && creditCol))) {
      return err(
        appError('CSV_PARSE_FAILED', 'Missing required columns', {
          found: headers,
          required: 'a date, a description, and Amount or Debit + Credit',
        }),
      );
    }

    const rows: ParsedRow[] = [];
    const rowErrors: RowError[] = [];
    records.forEach((record, rowIndex) => {
      const fail = (message: string) => rowErrors.push({ rowIndex, message });

      const postedOn = parseDate(record[dateCol] ?? '');
      if (!postedOn.ok) return fail(postedOn.error);

      let amountCents: number;
      if (amountCol) {
        const amount = parseMoneyToCents(record[amountCol] ?? '');
        if (!amount.ok) return fail(amount.error);
        amountCents = amount.value;
      } else {
        const debitCell = record[debitCol!]?.trim() ?? '';
        const creditCell = record[creditCol!]?.trim() ?? '';
        if ((debitCell === '') === (creditCell === ''))
          return fail('Expected exactly one of Debit or Credit');
        const amount = parseMoneyToCents(debitCell || creditCell);
        if (!amount.ok) return fail(amount.error);
        amountCents = debitCell ? -Math.abs(amount.value) : Math.abs(amount.value);
      }

      const transaction = parsedTransactionSchema.safeParse({
        postedOn: postedOn.value,
        description: record[descCol] ?? '',
        amountCents,
        raw: record,
      });
      if (!transaction.success) return fail(transaction.error.issues[0]?.message ?? 'Invalid row');
      rows.push({ rowIndex, transaction: transaction.data });
    });

    return ok({ rows, rowErrors });
  }
}
