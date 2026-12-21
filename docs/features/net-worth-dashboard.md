# Net worth dashboard

**Status:** rollup math is implemented and tested in fi-engine. The API endpoints return
`NOT_IMPLEMENTED` until Postgres persistence exists. The dashboard page shows that notice
plus live service health.

## Goal

Show current net worth (assets − debts), the split by category, and the trend over time.

## Calculation (`packages/fi-engine/src/rollups.ts`)

- Input: balance snapshots `{ accountId, kind, category, asOf, balanceCents }`. **Debt
  balances are positive amounts owed.**
- `summarizeNetWorth(asOf, snapshots)`: one snapshot per account. Returns `assetsCents`,
  `debtsCents`, `netWorthCents = assets − debts` and `byCategory` sums. Rejects duplicate
  accounts, kind/category mismatches and overflow.
- `netWorthOverTime(snapshots)`: one summary per date that has a snapshot. On each date,
  every account contributes its **latest balance on or before that date** (carry-forward).

## Data flow

1. Balances come from somewhere (open question below) into Postgres `balance_snapshots`.
2. `NetWorthService` loads the snapshots, calls the fi-engine rollups, and stores results in
   Postgres `net_worth_rollups`. Nothing is written to Mongo.
3. `GET /net-worth` returns the latest `NetWorthSummary`; `GET /net-worth/history` returns
   `NetWorthHistory`.

## Open questions

- **Where do balances come from?** Options: (a) running sum of imported transactions from
  an opening balance, (b) balance columns in some exports, (c) manual entry per account, at
  least for real estate and vehicles. Probably a mix.
- When does the rollup run: on read, after each import, or on a schedule?
- Chart granularity: monthly is likely enough.
- Should retirement accounts be shown pre-tax or with an estimated tax haircut?
