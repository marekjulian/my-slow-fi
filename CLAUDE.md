# my-slow-fi

A personal full-stack "vertical slice" app: it ingests account and credit-card
transactions, tracks assets and debt, and projects how they support a slow-FI
retirement plan (gradual path to financial independence, not early retirement).

## Targets

- **Now:** Electron desktop (`apps/desktop`) and web SPA (`apps/web`).
- **Later:** iOS/Android via Capacitor. The structure allows for it, but do NOT
  run `cap add`, generate `ios/` or `android/`, or write mobile-only code unless asked.

## Stack

- Node **26.x** (LTS) only (`.nvmrc`, `engines` + `engine-strict`). Use **fnm** to manage the
  Node version (`fnm use`; it reads `.nvmrc`). Exception: Electron bundles its own Node
  (Electron 45 → Node 24), so `apps/desktop` main/preload code must stick to Node 24 APIs;
  that package's `@types/node` is pinned to 24 to enforce it.
- TypeScript **6.x** for every package. Do not upgrade to TS 7 (native compiler);
  NestJS and other tooling are not ready for it. The version is pinned in the root `package.json`.
- Frontend: React + Ionic, built with Vite. One app serves both web and Electron.
- Desktop: Electron shell that loads the `apps/web` build.
- Backend: NestJS (`apps/api`).
- Package manager: pnpm workspaces (version pinned in `packageManager`). Dependency build
  scripts must be approved in `allowBuilds` in `pnpm-workspace.yaml`.
- Module system: ESM everywhere (`nodenext`), with `.js` extensions on relative imports.
  The one exception is the Electron preload (`preload.cts` → CommonJS).
- Workspace package names use the `@my-slow-fi/` scope (e.g. `@my-slow-fi/shared`).
- Validation: Zod.

## Platform modes (see `docs/architecture/platform-modes.md`)
- Only the desktop app ingests CSV data, and only when online. The web app never ingests.
- The API owns all derived data (roll-ups, snapshots); it recomputes after imports and web edits.
- Offline desktop is read-only, serving a PGlite snapshot pulled via `/sync/changes?since=`.
- Web can write only non-transaction data (account metadata, FI plan settings).

## Desktop vs Web (online vs offline)

The goal has been to create a desktop app along with a web companion. The Web companion will obviously be available online. The desktop version will need to function in online and offline modes as follows:

* offline: In offline mode, the application will function in a read only manner. A snapshot of data will be available for display.
* online: The application will be available in a full read / write mode. In particular, in desktop / online mode, transaction data via Google Drive will be uploadable.

With respect to financial transaction data, available via Google Drive, that data will only be ingestable via the DeskTop application when **online**.

## Core patterns

### Validation (Zod)

- Schemas live in `packages/shared` and are the single source of truth.
  Derive TypeScript types with `z.infer`. Don't hand-write a duplicate interface.
- Validate at every trust boundary: HTTP requests (a Zod validation pipe in the
  API), CSV rows during ingestion, Electron IPC payloads, and env config.
- Don't use class-validator or class-transformer.

### Error handling (Result)

- Use the `Result<T, E>` type from `@my-slow-fi/shared` (`src/result.ts`):
  a plain discriminated union, `{ ok: true, value }` | `{ ok: false, error }`,
  built with the `ok()` / `err()` helpers. Don't add neverthrow or similar libraries.
- Return a `Result` for expected failures (bad CSV row, account not found,
  duplicate import). Throw only for bugs and truly unexpected failures.
- Errors are plain serializable objects with a string `code` discriminant
  (e.g. `{ code: 'IMPORT_DUPLICATE', message, details? }`), not `Error` subclasses,
  so they survive HTTP and Electron IPC unchanged.
- Convert a `Result` to an HTTP response only at the controller boundary
  (map error `code` to status). Services never throw `HttpException`.
- Check `result.ok` before using `value`. Never ignore a returned `Result`.

## Repo layout

- `apps/web` – Ionic/React SPA (also the Electron renderer)
- `apps/desktop` – Electron main + preload
- `apps/api` – NestJS API
- `packages/shared` – DTOs, schemas, domain types and constants shared by all apps
- `packages/fi-engine` – pure projection/rollup calculations (no I/O)
- `docs/features/` – one spec per feature
- `devenv/` – local dev infrastructure; **all docker-compose files go here**
- `.claude/rules/` – path-scoped rules (`testing.md`, `money.md`)

Each app/package has its own CLAUDE.md with local conventions.

## Data architecture (polyglot persistence)

- **MongoDB** stores raw imported data only: transactions parsed from CSV into
  JSON (`raw_transactions`) and import metadata (`import_batches`). Treat it as
  append-only and as the source of truth for what was imported.
- **PostgreSQL** stores structured, relational data: accounts, balances/snapshots,
  rollups, FI plan settings and projections.
- Data flows one way, Mongo → Postgres, through the ingestion/rollup services.
  Never write rollups to Mongo or raw CSV rows to Postgres.
- Imports must be idempotent: re-importing the same file must not duplicate
  transactions (dedupe on file hash + per-row hash).

## Raw data source

- CSVs are dropped into a Google Drive folder. The API reads them through the
  `StorageProvider` interface (`apps/api/src/storage/`).
- Current provider: `local-fs`, which reads the folder synced locally by Google
  Drive for desktop (path in `LOCAL_DATA_DIR`).
- Future provider: Google Drive API, for when the API runs somewhere without the
  synced folder. Code must depend on the interface, never on a concrete provider.

## Decisions still open (ask before assuming)

- ORM for Postgres: TODO (Prisma or TypeORM). Until it's chosen, Postgres-backed features
  (accounts, net worth, saved FI plans) return `NOT_IMPLEMENTED`; the `pg` pool is used only
  by the health check.
- Redis/BullMQ: TODO (defer until imports are slow enough to need a queue)

Decided: Mongo uses the native `mongodb` driver (no Mongoose); schemas stay in Zod.

## Commands

- `fnm use` – switch to the repo's Node version
- `pnpm db:up` / `pnpm db:down` – start/stop Postgres and MongoDB (`devenv/docker-compose.yml`)
- `pnpm install` – install all workspaces
- `cp apps/api/.env.example apps/api/.env` – then set `LOCAL_DATA_DIR` to the Drive-synced folder
- `pnpm dev` – build packages, then run API (:3000), web (:5173) and Electron together
- `pnpm dev:web` – the same without Electron (browser at http://localhost:5173)
- `pnpm test` / `pnpm typecheck` / `pnpm build` – all workspaces (packages are built first)
- `pnpm lint` / `pnpm format` – ESLint / Prettier from the root
- `pnpm --filter @my-slow-fi/<name> <script>` – one workspace

## Working in this repo
- Read the relevant spec in `docs/architecture/` when anything impacts an architectural decision.
- Read the relevant spec in `docs/features/` before implementing or changing a feature.
- Put financial calculations in `packages/fi-engine` as pure, unit-tested functions.
  Don't compute them inside controllers or React components.
- Use integer cents (or a decimal library) for money. Never floating-point dollars.
