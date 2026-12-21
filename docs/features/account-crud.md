# Accounts (CRUD)

**Status:** routes, schemas and UI page exist. Persistence is blocked on the Postgres ORM
decision, so the service returns `NOT_IMPLEMENTED` (501).

## Goal

Keep the list of financial accounts (checking, brokerage, 401k, cards, mortgage, ...) that
imports and balances attach to.

## Model (`accountSchema` in shared)

- `id` (uuid), `name`, `kind` (`asset` | `debt`), `category`, optional `institution`,
  `currency` (`USD` only), `createdAt`, `updatedAt`.
- `category` must match `kind`: asset categories are `cash, brokerage, retirement, hsa,
real_estate, vehicle, other_asset`; debt categories are `credit_card, mortgage, auto_loan,
student_loan, personal_loan, other_debt`. Enforced by the schema.
- `kind` and `category` can't change after creation (`updateAccountSchema` allows only
  `name` and `institution`), so history stays consistent.

## API

| Method | Path            | Body            | Success         |
| ------ | --------------- | --------------- | --------------- |
| GET    | `/accounts`     |                 | `Account[]`     |
| GET    | `/accounts/:id` |                 | `Account`       |
| POST   | `/accounts`     | `CreateAccount` | `Account` (201) |
| PATCH  | `/accounts/:id` | `UpdateAccount` | `Account`       |
| DELETE | `/accounts/:id` |                 | 204             |

Errors: `VALIDATION_FAILED` (400), `NOT_FOUND` (404), `CONFLICT` (409, e.g. a duplicate name
if we decide names are unique), `DEPENDENCY_UNAVAILABLE` (503).

## Postgres (once the ORM is chosen)

`accounts` table mirroring the schema. Balance snapshots reference `accounts.id`.

## Open questions

- **ORM: Prisma or TypeORM.** This blocks this feature, net worth and saved FI plans.
- Delete or archive? Deleting an account with imported rows in Mongo would orphan them.
  Archiving (`archivedAt`) is probably safer.
- Are names unique?
- Should `accountId` in imports be the Postgres uuid, or a stable human key (e.g. `visa-1234`)?
