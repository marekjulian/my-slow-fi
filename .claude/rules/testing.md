---
paths:
  - '**/*.spec.ts'
  - '**/*.test.ts'
  - '**/*.test.tsx'
---

# Testing

- Vitest everywhere. Import `describe`/`it`/`expect` from `vitest` explicitly (no globals).
- Tests sit next to the code: `foo.ts` → `foo.test.ts`. They are excluded from builds
  by each package's `tsconfig.build.json`.
- Assert on whole `Result` values where practical: `expect(r).toEqual({ ok: true, value: ... })`.
  For failures, assert the error `code`, not the message text.
- Test every error branch of a function that returns a `Result`, not just the happy path.
- `packages/fi-engine` must stay at 100% coverage; `pnpm --filter @my-slow-fi/fi-engine test`
  fails below that threshold.
- Money in tests is integer cents written with separators: `40_000_00` is $40,000.00.
- No real network or databases in unit tests. Fake repositories and the `StorageProvider`
  in memory (see `apps/api/src/modules/ingestion/ingestion.service.test.ts`). Temporary
  folders under `os.tmpdir()` are fine for filesystem tests.
- Inject time (the `CLOCK` token in the API) rather than mocking `Date`.
- Run a package's tests: `pnpm --filter <package> test`. Run all: `pnpm test` from the root.
