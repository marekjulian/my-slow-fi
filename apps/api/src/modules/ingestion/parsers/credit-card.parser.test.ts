import { describe, expect, it } from 'vitest';
import { GenericCreditCardParser } from './credit-card.parser.js';

const parser = new GenericCreditCardParser();

describe('GenericCreditCardParser', () => {
  it('parses a signed Amount column', () => {
    const csv =
      '\uFEFFTransaction Date,Description,Amount\n03/01/2026,Coffee,-4.50\n03/02/2026,Refund,10.00\n';
    const result = parser.parse(csv);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.rowErrors).toEqual([]);
    expect(result.value.rows).toEqual([
      {
        rowIndex: 0,
        transaction: {
          postedOn: '2026-03-01',
          description: 'Coffee',
          amountCents: -450,
          raw: { 'Transaction Date': '03/01/2026', Description: 'Coffee', Amount: '-4.50' },
        },
      },
      {
        rowIndex: 1,
        transaction: expect.objectContaining({ postedOn: '2026-03-02', amountCents: 1000 }),
      },
    ]);
  });

  it('parses Debit/Credit columns with debits negative', () => {
    const csv =
      'Date,Description,Debit,Credit\n2026-03-01,Groceries,25.10,\n2026-03-02,Payment,,100\n';
    const result = parser.parse(csv);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.rows.map((r) => r.transaction.amountCents)).toEqual([-2510, 10000]);
  });

  it('reports bad rows without failing the file', () => {
    const csv =
      'Date,Description,Debit,Credit\n2026-02-30,Bad date,1,\nnope,x,1,\n2026-03-01,Both,1,1\n2026-03-01,Bad,abc,\n2026-03-01,Ok,1,\n';
    const result = parser.parse(csv);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.rows.map((r) => r.rowIndex)).toEqual([4]);
    expect(result.value.rowErrors.map((e) => e.rowIndex)).toEqual([0, 1, 2, 3]);
  });

  it('reports a bad amount in a signed Amount column', () => {
    const result = parser.parse('Date,Description,Amount\n2026-03-01,x,abc\n');
    expect(result.ok && result.value.rowErrors).toEqual([
      { rowIndex: 0, message: 'Not a number with up to 2 decimals: "abc"' },
    ]);
  });

  it('fails the file when required columns are missing', () => {
    const result = parser.parse('Date,Memo\n2026-03-01,x\n');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('CSV_PARSE_FAILED');
  });

  it('fails the file on malformed CSV', () => {
    const result = parser.parse('Date,Description,Amount\n2026-03-01,"unterminated,1\n');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('CSV_PARSE_FAILED');
  });
});
