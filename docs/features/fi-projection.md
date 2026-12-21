# FI projection (slow FI)

**Status:** the stateless projection is implemented end to end:
`POST /fi-plan/projection` → fi-engine `projectToFi` → FI plan page. Saved plan settings
(`GET /fi-plan`) return `NOT_IMPLEMENTED` until Postgres persistence exists.

## Goal

Answer "when can I step back from full-time work?" for a **slow-FI** plan: a gradual move
toward financial independence, where part-time or other income can cover some spending, not
an all-or-nothing early retirement.

## Assumptions

- **Today's dollars, real returns.** All amounts are inflation-adjusted, and the return is the
  expected _real_ return. This avoids modelling inflation separately and keeps the FI number
  stable over time.
- **Annual steps.** For each year: `growth = round_half_even(balance × realReturn)`, then
  `balance = balance + growth + annualContribution` (contribution at year end). The balance
  is floored at 0.
- **FI number** = `(annualSpending − annualOtherIncome) / withdrawalRate`, with the
  uncovered spending floored at 0. Other income is the slow-FI lever: $20k of part-time
  income at a 4% withdrawal rate cuts the target by $500k.
- **FI year** = the first year the balance ≥ FI number (0 if already there). If it isn't
  reached within `maxYears` (default 60, max 100), the result is `yearsToFi: null`.
- The projection stops at the FI year; it doesn't model the drawdown phase yet.

## Inputs (`fiPlanSettingsSchema`)

| Field                     | Unit  | Notes                                   |
| ------------------------- | ----- | --------------------------------------- |
| `startingBalanceCents`    | cents | invested assets today                   |
| `annualContributionCents` | cents | added each year until FI                |
| `annualSpendingCents`     | cents | spending in retirement, today's dollars |
| `annualOtherIncomeCents`  | cents | part-time / rental / pension, default 0 |
| `expectedRealReturnBps`   | bps   | −5000 to 5000                           |
| `withdrawalRateBps`       | bps   | 1 to 2000 (e.g. 400 = 4%)               |
| `maxYears`                | years | 1 to 100, default 60                    |

Output: `{ fiNumberCents, yearsToFi | null, points: [{ year, balanceCents, contributionsCents, growthCents }] }`.

## Worked example (from the tests)

$100k invested, $20k/yr added, $40k spending, 5% real return, 4% withdrawal rate →
FI number $1,000,000, reached in **22 years**. Year 1: $100k + $5k growth + $20k = $125k.

## Open questions / next steps

- **Phased slow-FI:** contributions that step down and part-time income that starts at a
  given year (e.g. "go to 3 days/week in year 8"). This is the key slow-FI feature: model it
  as a list of dated phases.
- **Start from real data:** seed `startingBalanceCents` from the current net-worth rollup
  (invested categories only: brokerage, retirement, hsa?).
- **Sequence risk:** a fixed return is optimistic. Consider historical or Monte Carlo
  ranges later (still pure, seeded, in fi-engine).
- **Drawdown phase:** project after FI with withdrawals, to check the portfolio lasts.
- **Taxes:** pre-tax vs post-tax accounts affect the real spending capacity.
- Saved plans: one plan, or several named scenarios to compare?
