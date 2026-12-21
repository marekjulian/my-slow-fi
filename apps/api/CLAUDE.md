# @my-slow-fi/api (NestJS 12)

ESM NestJS app, compiled by `nest build` (tsc) with `experimentalDecorators` and
`emitDecoratorMetadata`. Listens on `127.0.0.1:3000` by default.

## Module pattern

`src/modules/<feature>/` holds `<feature>.module.ts`, `.controller.ts`, `.service.ts`, plus
helpers and tests. Register new modules in `src/app.module.ts`.

- **Controllers** are thin: validate input, call a service, convert its Result.
- **Services** return `Result<T, AppError>`. They never throw `HttpException` and never
  import from `@nestjs/common` except `Injectable`/`Inject`.
- **Financial math** lives in `@my-slow-fi/fi-engine`. Services call it; they don't reimplement it.

## Validation

- Validate every body/param/query with `new ZodValidationPipe(schema)` from
  `src/common/zod-validation.pipe.ts` using a schema from `@my-slow-fi/shared`.
  Type the parameter with the matching `z.infer` type.
- No class-validator / class-transformer / DTO classes.
- Env is validated by `src/config/env.schema.ts` at startup. Inject it with
  `@Inject(APP_CONFIG) config: AppConfig`; don't read `process.env` anywhere else.

## Result → HTTP (controllers only)

- `return unwrapOrThrowHttp(await this.service.x())`, from `src/common/result-to-http.ts`.
- Status codes come from the `STATUS_BY_CODE` table there. A new error code must be added
  to that table (TypeScript enforces it).
- `AppErrorFilter` makes every error response body an `AppError`, including Nest's own 404s and
  unexpected throws (500, `INTERNAL`).

## Data

- **Mongo** (`src/database/mongo/`): `raw_transactions` and `import_batches`, **append-only**.
  Repositories expose insert and find only, with no update or delete. Raw rows use the row hash as `_id`.
- **Postgres** (`src/database/postgres/`): accounts, snapshots, rollups, fi_plans.
  **ORM is TODO (Prisma or TypeORM): ask before choosing.** Until then the `pg` pool is used
  only by the health check, and services that need Postgres return `NOT_IMPLEMENTED`.
- Data flows one way, Mongo → Postgres. Never write rollups to Mongo or raw rows to Postgres.
- Driver failures (DB down) are expected failures: return `DEPENDENCY_UNAVAILABLE`, don't throw.

## Storage

- Inject `@Inject(STORAGE_PROVIDER) storage: StorageProvider`. Never import
  `LocalFsStorageProvider` or `GoogleDriveStorageProvider` outside `storage.module.ts`.
- `local-fs` reads `LOCAL_DATA_DIR` (the Google Drive for desktop synced folder). It
  refuses paths outside the root, symlink escapes, non-CSV files and files over 20 MB.

## Ingestion

See `docs/features/csv-import.md`. One parser per export format in
`src/modules/ingestion/parsers/`, implementing `CsvParser`. Register it in `parsers/index.ts`
and add its id to `PARSER_IDS` in shared.

## Testing notes

- Construct services directly with in-memory fakes; no Nest testing module is needed for unit tests.
- Inject time via the `CLOCK` token.

## Commands

- `pnpm --filter @my-slow-fi/api dev` runs `nest start --watch` (needs `.env`; copy `.env.example`)
- `... build | start | test | typecheck`
- Needs `packages/*` built first (`pnpm build:packages`); the root scripts handle it.
