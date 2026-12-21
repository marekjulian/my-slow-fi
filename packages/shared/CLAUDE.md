# @my-slow-fi/shared

Schemas, types, errors and constants used by every app. The only runtime dependency is `zod`.

## Rules

- **Zod schemas are the source of truth.** Derive types with `z.infer` (or `z.input` for
  pre-default input). Never hand-write an interface that duplicates a schema.
  Interfaces are fine for things Zod can't describe (e.g. `DesktopBridge`, whose members are functions).
- **Result**: `src/result.ts`, with `ok()`, `err()` and `mapResult()`. Keep it a plain
  discriminated union. Don't add neverthrow or class wrappers.
- **Errors**: `src/errors.ts`. Every expected failure is `{ code, message, details? }` with a
  code from `ERROR_CODES`. To add a code, add it to `ERROR_CODES` and give it an HTTP status
  in `apps/api/src/common/result-to-http.ts` (the `Record<ErrorCode, …>` there makes this a
  compile error until you do). Narrow with `AppErrorOf<'A' | 'B'>`.
- **Money helpers**: `src/money.ts` parses and formats cents and basis points without floats.
  See `.claude/rules/money.md`.
- **No I/O, no Node or DOM APIs.** This package runs in the API, the browser, and the
  Electron main process.
- **Barrel exports**: export everything public from `src/index.ts` (schemas through
  `src/schemas/index.ts`). Consumers import only from `@my-slow-fi/shared`, never deep paths.
- ESM with `.js` extensions on relative imports (`nodenext`).

## Layout

- `src/schemas/`: account, transaction, import, net-worth, fi-plan, health, ipc, money primitives
- `src/types/`: domain enums (`ASSET_CATEGORIES`, `DEBT_CATEGORIES`), `DesktopBridge` and IPC channel names
- `src/constants/routes.ts`: API route paths shared by controllers and web hooks

## How consumers resolve it

`package.json` `exports` has a custom `@my-slow-fi/source` condition pointing at `src/`.
Vite (web) and the web tsconfig use it, so the web app needs no build step. Node consumers
(api, desktop, fi-engine) use `dist/`, so run `pnpm build:packages` (the root `dev`, `test`
and `typecheck` scripts do it first).

## Commands

`pnpm --filter @my-slow-fi/shared build | test | typecheck`
