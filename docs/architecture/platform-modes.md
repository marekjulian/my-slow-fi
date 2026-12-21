# Platform Modes

## Contents

- [Rules (MUST / MUST NOT)](#rules-must--must-not)
- [Platform Targets](#platform-targets)
- [Online vs Offline Modes and Relational Writes vs Reads](#online-vs-offline-modes-and-relational-writes-vs-reads)
- [Operating Modes](#operating-modes)
  - [Desktop Online](#desktop-online)
  - [Desktop Offline](#desktop-offline)
  - [Web SPA Online](#web-spa-online)
- [Relational Data Synchronization for Desktop in Offline Mode](#relational-data-synchronization)
- [Relational Data Queries for Online and Offline Modes](#queries-online-offline)
- [Data Management via Google Drive and Desktop Online Mode](#data-management-via-google-drive-and-desktop-online-mode)

## Rules (MUST / MUST NOT)

- Only the **desktop** app ingests CSV data, and only when **online**. The **web SPA** MUST NOT ingest.
- All writes go through the **cloud API** and happen only **online**.
- The **cloud API** owns all derived data (roll-ups, balances, net worth). It MUST recompute derived data after imports and after web edits. Clients MUST NOT compute and upload derived data.
- **Offline**, the desktop reads only from PGlite. App and service code MUST NOT write to PGlite; only the sync module may.
- Every synchronized table has an `update_id` set from one global sequence by a trigger.
- Rows are never hard-deleted. Soft deletes use `deleted_at` only.

## Platform Targets

- **Now:** Electron desktop (`apps/desktop`) and web SPA (`apps/web`).
- **Later:** iOS/Android via Capacitor. The structure allows for it, but initially there is no implementation.

With respect to **Electron desktop** vs **web SPA**:

  * **Electron desktop:** works when internet is available (online) and when it is not (offline). Functionality is limited in **offline** mode. In **online** mode, the application communicates with the cloud API (AWS). In **offline** mode, it operates via an embedded desktop API that shares code with the cloud API.
  * **Web SPA:** works only when internet is available (online).

There are three operating modes, each with its own functionality:
  * desktop online,
  * desktop offline,
  * web SPA online.

## Online vs Offline Modes and Relational Writes vs Reads

For relational data, an AWS RDS Postgres instance is used in the cloud. All writes
(inserts, updates and soft deletes) go through the **cloud API** and are allowed only
in **online** mode, from either the **desktop** or the **web SPA**. In **online** mode,
both platforms access data exclusively through the cloud API.

In **offline** mode, the **desktop** uses a local PGlite database through an **embedded
desktop API** that reuses the same **service layer** code as the cloud API. Access to
PGlite is split into two roles:

  * **Application access (read-only):** the embedded API and its service layer run only
    `select` queries against PGlite. They must never insert, update or delete, even when
    the same service code performs writes in the cloud.
  * **Synchronization (the only writer):** the sync module is the only code allowed to
    write to PGlite. It applies snapshots and incremental changes pulled from the cloud.
    See [Relational Data Synchronization for Desktop in Offline Mode](#relational-data-synchronization).

Offline, the read-only rule is enforced in two layers:

- **Wiring:** services are split into read and write repositories. The offline
  composition only constructs read repositories, so write code paths don't exist there.
- **Database:** after schema setup, the PGlite session sets
  `default_transaction_read_only = on`, so Postgres itself rejects any write
  (error `25006`). The sync module begins each transaction with
  `set transaction read write` as its first statement.

TODO: not yet decided. How the embedded desktop API is hosted (for example, NestJS
running inside Electron vs. framework-free service packages called over IPC). Do not
implement until decided.

## Operating Modes

<a id="desktop-online"></a>
### Desktop Online

All relational data, such as roll-ups of balances per brokerage or bank account and debt via credit card accounts, is available. All writes are made through the cloud API, which updates the AWS RDS Postgres instance.

One feature is **ONLY** available in this mode: importing financial data from institutions as CSV files. The files are placed in a **local** Google Drive folder while the application is online. The desktop application detects each new file, parses it, and sends the result to the cloud API in **one ingestion call** containing the parsed records and the file's checksum. The cloud API then:
  * stores the raw records in MongoDB as parsed JSON,
  * normalizes them into transactions in the Postgres tables, skipping duplicates by checksum and transaction fingerprint,
  * recomputes all derived data (roll-ups, balances, net worth) in Postgres.

The desktop never computes or uploads derived data.

TODO: not yet decided. Whether the original CSV file is also uploaded and stored, so
files can be re-parsed later. Do not implement until decided.

### Desktop Offline

Offline, the desktop shows **derived** data such as **net worth** and **balances** per **brokerage** or **bank** account, including values such as **shares owned**. This is served from a local PGlite database. See [Relational Data Synchronization for Desktop in Offline Mode](#relational-data-synchronization) for how it is kept up to date.

### Web SPA Online

The **web SPA** communicates exclusively with the **cloud API**, which uses the AWS RDS Postgres instance. The web SPA never ingests transactions; transactions arrive only through desktop ingestion (see [Desktop Online](#desktop-online)). The web SPA may write only data that is independent of transaction ingestion: account metadata and FI plan settings.

<a id="relational-data-synchronization"></a>
## Relational Data Synchronization for Desktop in Offline Mode

A monotonically increasing `update_id` is used to synchronize tables from AWS RDS to the local PGlite database. Each synchronized table has an `update_id` column, set from one global sequence by a trigger on insert and update (including soft deletes).

On startup, the **desktop** synchronizes PGlite from the cloud. A full synchronization
occurs only when the local database is empty or its schema version doesn't match;
otherwise synchronization is incremental from the last synchronized `update_id`.

The initial implementation is single-user. If a multi-user environment is considered in the future, synchronization must be limited to data relevant to a single user.

While the **desktop** application is **online**, an incremental synchronization runs periodically and after each **API** call that writes (POST, PUT or DELETE). It pulls all rows with an `update_id` greater than the last synchronized `update_id`.

TODO: list the synchronized tables. Known: MongoDB data is never synchronized;
auth/session tables are excluded.

Rows are never hard-deleted. Soft deletes use a `deleted_at` timestamp only, with three rules:
  * filter active rows with `deleted_at is null`,
  * use partial unique indexes (`where deleted_at is null`),
  * soft deletes bump `update_id`, so deletions synchronize.

<a id="queries-online-offline"></a>
## Relational Data Queries for Online and Offline Modes

No ORM is used. Queries are written through a tagged-template SQL helper, with these requirements:

  * Only valid Postgres queries are required; there is no need to target other databases (such as MySQL).
  * Queries, including writes, are written as native SQL, as the Postgres client would execute them. A library such as [Zapatos](https://jawj.github.io/zapatos/) is not desirable.
  * Queries are parameterized, but positional parameters such as `$1`, `$2`, etc. are replaced by **symbolic** values (template-literal variables).
  * The helper supports transactions for writes.
  * The helper executes queries against Postgres in the cloud and PGlite locally.

The helper is built on [sql-template-tag](https://github.com/blakeembrey/sql-template-tag). This package uses TypeScript/JavaScript [tagged templates](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Template_literals#tagged_templates) to place each variable in the correct position of a Postgres parameterized query.

The following is a sketch of the module, which lives in `packages/db`. The shared interface:

```ts
// packages/db/src/common.ts
import type { Sql } from 'sql-template-tag';
import type { Result, AppError } from '@my-slow-fi/shared';

export interface Queryable {
  query(q: Sql): Promise<{ rows: unknown[] }>;
}

export interface TxRunner {
  transaction<T, E>(fn: (tx: Queryable) => Promise<Result<T, E>>):
    Promise<Result<T, E | AppError>>;
}

export interface Db extends Queryable, TxRunner {} // cloud only: pgDb
```

The PGlite adapters:

```ts
// packages/db/src/pglite.ts
import type { PGlite } from '@electric-sql/pglite';
import { err } from '@my-slow-fi/shared';
import type { Queryable, TxRunner } from './common';

class Rollback<R> { constructor(readonly result: R) {} }

/** Open the local database: set up the schema first, then switch to read-only. */
export async function openLocalDb(db: PGlite): Promise<void> {
  // schema creation, or wipe-and-recreate on a version mismatch, happens here
  await db.exec('set default_transaction_read_only = on');
}

/** Application access: query only. Every statement runs read-only. */
export const pgliteReader = (db: PGlite): Queryable => ({
  query: (q) => db.query(q.text, q.values),
});

/** Sync module only: every transaction is explicitly read write. */
export const pgliteSyncWriter = (db: PGlite): TxRunner => ({
  async transaction(fn) {
    try {
      return await db.transaction(async (tx) => {
        await tx.query('set transaction read write'); // first statement, always
        const r = await fn({ query: (q) => tx.query(q.text, q.values) });
        if (!r.ok) throw new Rollback(r);
        return r;
      });
    } catch (e) {
      if (e instanceof Rollback) return e.result;
      return err({ code: 'DB_TX_FAILED', cause: e });
    }
  },
});
```

The Postgres adapter:

```ts
// packages/db/src/postgres.ts
import type { Pool } from 'pg';
import { err } from '@my-slow-fi/shared';
import type { Db } from './common';

export const pgDb = (pool: Pool): Db => ({
  query: (q) => pool.query(q.text, q.values),
  async transaction(fn) {
    const client = await pool.connect();
    try {
      await client.query('begin');
      const r = await fn({ query: (q) => client.query(q.text, q.values) });
      await client.query(r.ok ? 'commit' : 'rollback');
      return r;
    } catch (cause) {
      await client.query('rollback').catch(() => {});
      return err({ code: 'DB_TX_FAILED', cause });
    } finally {
      client.release();
    }
  },
});
```

The offline service layer receives `pgliteReader`. Only `apps/desktop/src/services/sync/**`
may import `pgliteSyncWriter` (enforced with ESLint `no-restricted-imports`).

## Data Management via Google Drive and Desktop Online Mode

TODO: not yet decided. Do not implement.
