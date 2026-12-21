---
paths:
  - 'packages/fi-engine/**'
  - 'packages/shared/src/money.ts'
  - 'packages/shared/src/schemas/**'
  - 'apps/api/src/modules/**'
---

# Money and rates

- **Amounts are integer cents** in a JS `number`, validated with `centsSchema`
  (safe integer). Never store or compute floating-point dollars. Field names end in `Cents`.
- **Rates are integer basis points**: 1% = 100 bps, 4% = 400 bps. Field names end in `Bps`.
- **Multiply and divide in BigInt**, then convert back with a safe-range check
  (`applyBps`, `divRoundHalfEven` and `toSafeCents` in `packages/fi-engine/src/money.ts`).
  `cents × bps` can pass 2^53 even when both inputs are safe.
- **Rounding: half-even (banker's) to a whole cent, at each step.** In projections, round
  each year's growth before adding it to the balance, so every displayed row adds up exactly.
- **Sums** go through `sumCents`, which fails on overflow instead of losing precision.
- **Signs**: in transactions, money leaving an account is negative and money arriving is
  positive. In balance snapshots, debt balances are positive amounts owed and rollups
  subtract them.
- **Parse text with `parseMoneyToCents` / `parsePercentToBps`** from `@my-slow-fi/shared`.
  Never `parseFloat(x) * 100`.
- **Display with `formatCents`**, which formats an exact decimal string. Don't divide by 100 to format.
- Projections are in **today's dollars with real (after-inflation) returns**. Don't mix
  nominal and real values in one calculation.
- Currency is USD only (`currencySchema`). Widen the enum before handling another currency.
