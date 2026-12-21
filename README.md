# my-slow-fi

A personal finance app that imports bank and credit-card transactions, tracks assets and debt,
and projects when savings can support a **slow-FI** plan: a gradual move toward financial
independence, where part-time income covers some spending, instead of all-or-nothing early
retirement.

It's a full-stack TypeScript monorepo: one React app serves both the browser and an Electron
desktop shell, backed by a NestJS API, MongoDB for raw imports and PostgreSQL for structured
data.

> **Status:** work in progress. The scaffold, CSV ingestion and FI projection work end to end.
> Account management, net worth and the cloud/offline architecture are specified but not yet
> built. See [Status](#status).

## Contents

- [Highlights](#highlights)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Repository layout](#repository-layout)
- [Getting started](#getting-started)
- [Status](#status)
- [Design docs](#design-docs)

## Highlights

- **Errors as values.** Expected failures (bad CSV row, duplicate import, account not found)
  return a `Result<T, E>` (a plain discriminated union) instead of throwing. Errors are
  serializable objects with a string `code`, so they cross HTTP and Electron IPC unchanged
  and are mapped to HTTP status codes only in controllers.
- **One schema, everywhere.** Zod schemas in `packages/shared` are the single source of truth.
  Types are derived with `z.infer`, and the same schemas validate HTTP bodies, CSV rows,
  Electron IPC payloads and environment config.
- **Money is never a float.** All amounts are integer cents, with banker's rounding
  (round-half-even) where growth is computed.
- **Idempotent imports.** Re-importing a file never duplicates data: files are deduplicated by
  SHA-256 hash, and rows by a per-row hash used as the MongoDB `_id`.
- **Pure, fully tested calculations.** Projections and roll-ups live in `packages/fi-engine`
  as pure functions with no I/O, at 100% test coverage.
- **Provider interfaces at the edges.** CSVs are read through a `StorageProvider` interface
  (a local Google Drive–synced folder today, the Drive API later), and the renderer reaches
  files through a platform `FileSource` (web, Electron or mobile).
- **Hardened Electron.** The renderer loads from a custom `app://` protocol with no Node access.
  A narrow, validated preload bridge is the only channel to the main process.

## Architecture

```mermaid
flowchart LR
  subgraph Clients
    W["Web SPA<br/>React + Ionic"]
    D["Electron desktop<br/>(same React app)"]
  end
  CSV[("CSV files<br/>Google Drive folder")]
  API["NestJS API"]
  M[("MongoDB<br/>raw_transactions<br/>import_batches")]
  P[("PostgreSQL<br/>accounts, balances,<br/>roll-ups, FI plans")]
  FI["fi-engine<br/>pure calculations"]

  W -- HTTP --> API
  D -- HTTP --> API
  CSV -- StorageProvider --> API
  API -- append-only --> M
  M -- ingestion / roll-up --> P
  API --- FI
```

**Polyglot persistence.** MongoDB holds raw imported data only, as an append-only record of
exactly what was imported. PostgreSQL holds structured, relational data. Data flows one way,
Mongo → Postgres, through the ingestion and roll-up services.

**Target platform model** ([platform-modes.md](docs/architecture/platform-modes.md)). The
planned production design runs the API in the cloud (AWS, RDS Postgres) and gives the desktop
app an offline mode:

- Online, desktop and web both read and write through the cloud API. Only the desktop
  ingests CSVs.
- Offline, the desktop reads from an embedded [PGlite](https://pglite.dev/) database through
  the same service-layer code. PGlite is read-only for application code, enforced both by
  wiring (only read repositories exist offline) and by Postgres itself
  (`default_transaction_read_only`). The sync module is its only writer.
- Sync is incremental, keyed by a global `update_id` sequence maintained by triggers, with
  soft deletes so deletions replicate.
- Queries are plain parameterized SQL through tagged templates
  ([sql-template-tag](https://github.com/blakeembrey/sql-template-tag)), running unchanged
  against both Postgres and PGlite.

## Tech stack

| Area       | Choice                                                    |
| ---------- | --------------------------------------------------------- |
| Language   | TypeScript 6, ESM throughout                              |
| Runtime    | Node 26 (Electron 45 bundles Node 24)                     |
| Frontend   | React, Ionic, TanStack Query, Vite                        |
| Desktop    | Electron                                                  |
| Backend    | NestJS                                                    |
| Data       | MongoDB (native driver), PostgreSQL                       |
| Validation | Zod                                                       |
| Tooling    | pnpm workspaces, Vitest, ESLint, Prettier, Docker Compose |

Mobile (iOS/Android via Capacitor) is planned; the structure allows for it, but nothing
mobile-specific is built yet.

## Repository layout

```
apps/
  api/          NestJS API: ingestion, FI plan, health; storage providers
  web/          React + Ionic SPA, also the Electron renderer
  desktop/      Electron main process and preload bridge
packages/
  shared/       Zod schemas, derived types, Result type, error codes
  fi-engine/    Pure projection and roll-up calculations
docs/
  architecture/ Platform modes, sync and data-access design
  features/     One spec per feature
devenv/         Docker Compose for local Postgres and MongoDB
```

## Getting started

Prerequisites: [fnm](https://github.com/Schniz/fnm) (or another Node version manager),
pnpm, and Docker.

```bash
fnm use                                   # Node version from .nvmrc
pnpm install
pnpm db:up                                # start Postgres and MongoDB
cp apps/api/.env.example apps/api/.env    # then set LOCAL_DATA_DIR to a folder of CSVs

pnpm dev        # API (:3000), web (:5173) and Electron
pnpm dev:web    # the same without Electron; open http://localhost:5173
```

Other commands:

```bash
pnpm test         # all workspaces
pnpm typecheck
pnpm lint
pnpm build
pnpm db:down      # stop the databases
```

## Status

| Area                                       | State                                         |
| ------------------------------------------ | --------------------------------------------- |
| CSV import (generic credit-card format)    | Done: parsing, hashing, dedupe, Mongo writes  |
| FI projection (`POST /fi-plan/projection`) | Done, with its page                           |
| Local-folder storage provider              | Done                                          |
| Electron shell and preload bridge          | Done                                          |
| Accounts, net worth, saved FI plans        | Specified; endpoints return `NOT_IMPLEMENTED` |
| Brokerage CSV parser                       | Stub                                          |
| Google Drive API provider                  | Stub                                          |
| Cloud deployment, offline mode and sync    | Designed, not built                           |

## Design docs

- [Platform modes](docs/architecture/platform-modes.md): online/offline behaviour, sync and
  data access
- [CSV import](docs/features/csv-import.md)
- [FI projection](docs/features/fi-projection.md)
- [Account CRUD](docs/features/account-crud.md)
- [Net worth dashboard](docs/features/net-worth-dashboard.md)

The `CLAUDE.md` files and `.claude/rules/` hold the conventions used when developing with
Claude Code as a coding assistant.
