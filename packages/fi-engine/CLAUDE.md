# @my-slow-fi/fi-engine

Pure financial calculations: net-worth rollups, FI projection, withdrawal / FI number.

## Rules

- **Pure functions only.** No I/O, no `Date.now()`, no randomness, no logging. Inputs in, `Result` out.
- **Return `Result<T, CalcError>`** (`INVALID_CALCULATION_INPUT`) for bad input or overflow.
  Don't throw.
- **Validate inputs anyway.** The API validates with Zod, but these functions must be safe
  to call from anywhere.
- **Money is integer cents, rates are basis points.** Use the helpers in `src/money.ts`
  (`applyBps`, `sumCents`, `divRoundHalfEven`) for all arithmetic. Follow
  `.claude/rules/money.md` for rounding.
- **100% test coverage** is enforced by `vitest.config.ts`. Every branch, including error
  branches, needs a test.
- Depends only on `@my-slow-fi/shared` (for `Result`, errors and schema types).
- The model behind each function is documented in its doc comment and in
  `docs/features/fi-projection.md` / `net-worth-dashboard.md`. Change the spec when you
  change the model.

## Files

- `src/money.ts`: integer arithmetic and rounding
- `src/withdrawal.ts`: `fiNumber` (with slow-FI other income), `sustainableAnnualWithdrawal`
- `src/projection.ts`: `projectToFi`, a yearly projection to the FI number
- `src/rollups.ts`: `summarizeNetWorth`, `netWorthOverTime` (carry-forward balances)

## Commands

`pnpm --filter @my-slow-fi/fi-engine test` (with coverage) `| build | typecheck`
