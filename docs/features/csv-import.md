# CSV import

**Status:** implemented for the generic credit-card format; brokerage parser is a stub.

## Goal

Pull transaction CSVs from the Google Drive folder into MongoDB, exactly once, keeping the
original rows for audit and re-parsing.

## Flow

1. Files are dropped into the Drive folder. The API lists them through `StorageProvider`
   (`GET /imports/files`). Today that's `local-fs` on `LOCAL_DATA_DIR`. Dotfiles and `~$` temp files are skipped.
2. The user picks a file, a parser and an account and calls `POST /imports`
   `{ path, parserId, accountId }`.
3. `IngestionService.importFile`:
   1. reads the bytes and computes `fileHash = sha256(bytes)`
   2. if an `import_batches` doc with that `fileHash` exists → `IMPORT_DUPLICATE` (409)
   3. parses with the chosen `CsvParser`. A file-level problem → `CSV_PARSE_FAILED` (422);
      bad rows are collected in `rowErrors` and skipped
   4. computes a row hash per row (below) and inserts into `raw_transactions` with
      `_id = rowHash`, `ordered: false`. Duplicate-key failures are counted, not errors
   5. inserts the `import_batches` doc with counts (`rowCount`, `insertedCount`,
      `duplicateCount`, `rowErrors`)

Rows are written before the batch. If the process dies in between, a retry finds no batch
for the file and re-runs; the row hashes skip whatever was already stored.

## Idempotency and dedupe

- **File level:** unique index on `import_batches.fileHash`.
- **Row level:** `rowHash = sha256(accountId, postedOn, amountCents, normalizedDescription,
occurrence)`. The description is trimmed, whitespace is collapsed, and it's lowercased.
  `occurrence` is the 0-based count of identical keys earlier **in the same file**, so:
  - two identical $5 coffees on one day stay two rows
  - an overlapping export (e.g. a statement re-downloaded with more days) hashes its
    already-seen rows the same and only the new rows are inserted
- Known limitation: if a later export has _more_ identical same-day rows than an earlier one,
  the extra occurrences are imported (correct). If it has _fewer_, nothing is removed,
  because Mongo is append-only.

## Parsers

One `CsvParser` per institution format in `apps/api/src/modules/ingestion/parsers/`.

- `generic-credit-card`: a date column (`Transaction Date` / `Date` / `Posted Date` / `Post Date`),
  a description column (`Description` / `Merchant` / `Payee` / `Name`), and either a signed
  `Amount` (charges negative) or `Debit` + `Credit` columns (debit → negative). Dates are
  `YYYY-MM-DD` or US `M/D/YYYY`. Amounts are parsed to cents without floats; `(12.34)` is negative.
- `generic-brokerage`: returns `NOT_IMPLEMENTED`.

Sign convention for all parsers: money leaving the account is negative.

## Storage

- `raw_transactions`: `{ _id: rowHash, rowHash, importBatchId, accountId, rowIndex,
postedOn, description, amountCents, raw: {header: cell}, importedAt }`. Indexes on
  `{accountId, postedOn}` and `{importBatchId}`.
- `import_batches`: `{ _id: uuid, path, fileName, fileHash, parserId, accountId, rowCount,
insertedCount, duplicateCount, rowErrors, importedAt }`.
- Both are append-only.

## Open questions

- **Which institutions?** Each real export needs a parser. Some card issuers export charges
  as positive numbers, so a parser may need to flip signs.
- **Brokerage mapping:** do trades and positions go into `raw_transactions`, or a separate raw collection?
- **Account validation:** `accountId` is free text until accounts exist in Postgres. Then the
  import should reject unknown ids, and the UI should offer an account picker.
- **Auto-import:** should the folder watcher (desktop) or a poll trigger imports, or keep it manual?
- **Uploads:** the "Preview a local CSV" card reads files on the device only. Should picked
  files be uploadable, given that the Drive folder is meant to be the source of truth?
