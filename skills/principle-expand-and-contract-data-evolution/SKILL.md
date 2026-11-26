---
name: principle-expand-and-contract-data-evolution
description: "Apply when altering database schemas, persisted data formats, event payloads, or live API contracts across rolling deployments without downtime or data loss."
disable-model-invocation: true
---

# Expand and Contract Data Evolution

## Rule

Never mutate live schemas, persisted formats, or API/event contracts destructively in place. Split breaking evolutions into four sequential deploys:

1. **Expand (Additive Only)**: Add nullable/metadata-default columns, session-bounded online indexes, or optional fields before code references them.
2. **Dual-Write & Fenced Backfill**: Write both shapes atomically (rollback-compatible) while reading legacy; run ordered keyset backfills, then fence legacy-only writers before final parity check.
3. **Switch Reads Reversibly**: Cut readers to the new shape (roll forward + re-drain before Contract if rolled back).
4. **Contract Safely**: Inventory/fence all legacy readers, dual-write `N` nodes, jobs, and DLQs; deploy new-only `N+1` code, THEN drop legacy.

## Engineering Rationale

During rolling deployments and rollbacks, versions `N-1` and `N` share the same database and queues. In-place `RENAME COLUMN`, immediate `DROP`, or full-table locks break live `N-1` nodes, corrupt queued events, and destroy rollback safety.

- **Preventing Backfill Drift & Semantic Rollback Loss**: A backfill parity check is valid only at a point in time: if an `N-1` writer updates a legacy column behind the backfill cursor, newly switched `N` readers observe stale values. Permit an active legacy-only writer during cutover ONLY via synchronous same-transaction translation (e.g., DB trigger) making both shapes visible atomically on commit; for asynchronous CDC or batch backfills, **fence all legacy-only writers**, wait for in-flight writes to complete, and drain through the final committed watermark BEFORE final reconciliation and Phase 3 read cutover. Keep dual-writes restricted to domain values representable by `N-1` while rollback remains open; if a rollback occurs, roll forward and re-drain before entering Contract.
- **Dual-Write Transaction Boundaries & Contract Deployment Order**: Dual-write is atomic only within one local DB transaction; across separate stores or DB + broker, persist publication intent in the local transaction (outbox) and gate cutover on a reconciled delivery watermark. In Phase 4 Contract, "zero telemetry hits" is insufficient (dormant cron jobs, DLQ redrives, or dual-writing `N` replicas would crash on `DROP`): positively inventory and fence legacy writers/rollback targets, drain/translate queues, deploy code `N+1` that touches zero legacy fields, and ONLY THEN drop legacy columns/tables.
- **Non-Blocking Constraints, Engine DDL & Concurrent Indexes**: `CHECK (...) NOT VALID` skips scanning *existing* rows but **validates all new writes immediately**—never add a `CHECK` requiring `new_col` while `N-1` writers omit it. Gate constraint creation on all active writers satisfying it, and follow engine-specific rules (e.g., PostgreSQL validating `CHECK` then applying `SET NOT NULL` in a separate bounded step). Because PostgreSQL `CREATE INDEX CONCURRENTLY` cannot run inside a transaction block (where `SET LOCAL` applies), run concurrent index builds outside transactions on a dedicated session with session-level `lock_timeout` and `statement_timeout`, verify index validity (`indisvalid`) before advancing, and enforce explicit lock-wait budgets.
- **Ordered Keyset Backfills & Unknown-Enum Policy**: Always paginate backfills by an immutable unique key (`WHERE id > :last_id ORDER BY id LIMIT :batch_size`), committing batch + cursor atomically (or advancing cursor strictly after batch commit) with source-version/row-lock guards against stale overwrites. Separate repository dual-write/mapper adapters from domain entities so Phase 4 deletes only adapter glue. On APIs/events, ignore additive unknown fields while defining explicit per-field unknown-enum policies (preserve vs. quarantine/reject before side effects—never silently coerce to a default).

## Violation Smell

- Combining `ALTER TABLE RENAME/DROP COLUMN` with app changes, dropping columns while dual-write `N` nodes or dormant jobs remain, or treating missing telemetry as zero legacy traffic.
- Cutting reads over while un-fenced `N-1` writers can still mutate legacy columns behind the backfill cursor, or skipping re-drain after a reader rollback.
- Adding `CHECK (...) NOT VALID` constraints that reject active `N-1` writes, or running `SET LOCAL lock_timeout` with `CREATE INDEX CONCURRENTLY` inside/outside transactions incorrectly.
- Keyset backfills missing `ORDER BY id`, advancing checkpoints before batch commits, or dual-writing semantic states unrepresentable in `N-1` during an open rollback window.
- Deserializers throwing on unknown additive fields or silently mapping unknown enum variants into valid domain transitions.

## Verification Criterion

1. **Phased Gate & Dependency Inventory Audit**: Confirm single-phase PR scope, positive inventory/fencing of `N-1`/dual-write `N`/cron/DLQ/rollback artifacts before `DROP`, transaction/outbox boundaries for dual-writes, and per-field unknown-enum policies.
2. **Rolling Migration, Drift, Crash & Post-Drop Suite**:
   - Execute `Expand -> N-1 smoke -> N dual-write + ordered keyset backfill -> backfill then N-1 update then N read` (asserting latest value `B` after fence/drain or synchronous trigger, plus a cutover-boundary assertion that any subsequent legacy-only `N-1` update is either rejected by the fence OR immediately visible to an `N` read without waiting for async catch-up) and inject process crash at batch-commit/cursor boundary (asserting complete key/value parity independently of cursor).
   - Verify `N write -> N-1 read` semantic parity during rollback, then roll forward and re-drain before Contract; deploy `N+1` (new-only), execute `DROP`, and run post-`DROP` write/smoke verification.
   - Exercise `old producer -> new consumer`, `new producer -> old consumer`, and DLQ replay fixtures verifying unknown-field tolerance and unknown-enum preserve/quarantine behavior.
3. **Engine-Specific Lock-Budget & DDL Check**: Confirm `NOT VALID` constraints pass `N-1` inserts before validation, concurrent index builds use session-scoped timeouts outside transactions and reach valid state, and conflicting-lock tests abort cleanly within the declared lock-wait budget on the target DB engine.

### 5-Stack Mechanism Matrix

- **Python 3.14+**: Alembic/Django separate revisions (`autocommit` / dedicated session timeouts for `CREATE INDEX CONCURRENTLY`, never `SET LOCAL` inside tx); keyset `WHERE id > :last_id ORDER BY id LIMIT 1000`; boundary decoders tolerating additive keys and handling unknown enums explicitly.
- **TypeScript / Node.js**: Prisma/Knex additive migrations before rollout; single-tx dual-write repository adapter; versioned event envelopes (`schemaVersion`) with explicit unknown-enum quarantine.
- **Go**: `goose`/`golang-migrate` phased DDL with session `lock_timeout` on concurrent indexes, explicit column lists (never `SELECT *`), struct decoders tolerating additive fields cleanly.
- **PHP 8.3+**: Doctrine/Laravel phased migrations separating additive DDL from ordered chunked keyset backfills and deferred post-`N+1` drops; typed DTO mappers encapsulating Phases 2–3.
- **Java / C#**: Flyway/Liquibase/EF Core phased SQL with session `lock_timeout` and online DDL; Jackson `@JsonIgnoreProperties(ignoreUnknown = true)` / `System.Text.Json` additive tolerance paired with explicit unknown-enum handling.

### Companion Skills

Pair with `principle-idempotent-state-convergence`, `principle-design-for-partial-failure`, `principle-explicit-consistency-and-isolation`, and `backend-engineering`.
