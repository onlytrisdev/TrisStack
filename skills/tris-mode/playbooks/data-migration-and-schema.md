# Data Migration and Schema Evolution

## Pre-Execution gate

Follow [tris-mode](../SKILL.md). Pin engine/version, schema and writer/reader inventory (including cron, reporting and DLQ), version × schema compatibility, source of truth, rollback window, DDL lock/statement limits and characterization outputs/checksum plus query ceiling. Route wire breaks to [API versioning](./api-versioning-and-deprecation.md).

## Ordered execution

1. **Expand.** Add nullable columns, metadata-only constant defaults where supported, or shadow tables. Prove `N-1` on expanded schema. PostgreSQL concurrent indexes run in autocommit with session timeouts; check `pg_index.indisvalid`. Uniqueness starts during the second scan and invalid unique indexes can still enforce; prove writer uniqueness first. MySQL use supported `ALGORITHM=INPLACE, LOCK=NONE` with bounded lock waits; do not accept silent blocking fallback. Separate DDL from large DML. A PostgreSQL `NOT VALID` check still applies to fresh writes: defer checks on the new column until all writers populate it, validate then set `NOT NULL`.
2. **Dual-write + repair.** `N` reads old, writes both atomically and accepts only values losslessly representable by `N-1` while rollback is open. Cross-store use outbox/CDC with idempotent versioned updates/deletes and target-committed, gap-free per-partition watermark. For read-after-write wait for the target version or transfer authority; an instant of zero lag proves nothing about later writes.
3. **Backfill and reconcile.** Throttled, short TX chunks ordered by key; select missing **or drifted** (`new_col IS NULL OR new_col IS DISTINCT FROM canonical_map(legacy_col)`). Null-safe CAS on observed legacy value/version (`IS NOT DISTINCT FROM`; MySQL `<=>`). Zero rows: re-read and distinguish repaired, deleted or retryable conflict; never advance cursor beyond retryable conflict. Corrupt legacy row rolls back whole chunk. Fence late legacy writes behind cursor via same-TX sync trigger or fence/drain `N-1` and wait for gap-free target CDC before parity.
4. **Cut over reads.** Require zero nulls and mismatches at fenced watermark. Switch all readers including handlers/jobs/DLQ; use typed fail-closed dual-read drift errors, no silent fallback. Hide schema names behind read-mode repository Ports. Keep reversible down migrations non-destructive. On rollback retain same-TX sync or roll forward `N`, re-fence `N-1` and sweep missing/drifted rows (`A/A → B/A → B/B`) before re-entry.
5. **Before the first `N+1` write:**
   - Close legacy rollback: fence/drain legacy-only writers, upgrade/fence legacy readers and disable `N-1` rollback. Either lock `N` on read-new (no legacy-read rollback) or keep lossless reverse sync until `N` drains.
   - In either branch, gate new values/enums until `N` drains unless it decodes and preserves them through unrelated updates. Relax legacy `NOT NULL` or supply a default/reverse sync. Disable the forward trigger unless it preserves explicit target values.
   - In either branch, fence/drain forward CDC through gap-free target commit before revoking authority/bumping epoch; route `N` writes through target-authorized paths. Alternative: shared per-key versions reject stale applies.
   - Without reverse sync, fence new legacy-authoritative repairs and drain/abort in-flight repairs. Disable legacy comparisons, lock full-table parity at the primary boundary, then admit `N+1`. Afterward check target constraints, not stale legacy parity. With reverse sync, require continuous parity.
6. **Hand off then contract.** Deploy `N+1` while `N` is live on expanded schema; shift traffic, fence `N` reactivation (deploy/rollback/cron/connections) before drain, drain and revoke rollback. Get explicit action/table/environment approval; maintain continuous fence through `DROP`, recheck it and constraints immediately before bounded DDL. Missing/stale/indeterminate proof or a reactivation attempt fails closed. `N-1` and `N` are forbidden on contracted schema. Smoke-test `N+1`, rerun pin and remove dual-write branches/flags. For wire evolution tolerate proven additive fields on consumers, validate commands strictly and preserve raw unknown enums or quarantine, never silent defaults.

## Failure modes & recovery

- **DDL contention or invalid index:** stop at timeout; confirm schema/table/definition and invalid catalog flag before removing that index (PG DROP INDEX CONCURRENTLY); retry additive phase. No destructive down before contract; after drop use approved forward recovery.
- **Late repair or CDC:** do not “repair” an authoritative target from obsolete legacy values. Stop handoff on gaps, stale source authority or zero-row CAS ambiguity; re-fence and retry from last verified key/watermark.
- **Overlapping rollback and new writes:** block admission when legacy compatibility or reverse sync is unproven. Do not drop on elapsed time alone.

## Verification Predicate

Prove on the target engine, not a component migration dry run:
- Pin outputs/errors/query budget before expand and after each phase. Require `null_count == mismatch_count == 0` at pre-`N+1` boundary (continuous if reverse synced); check target constraints and `N+1` smoke after contract.
- Show `N-1` on expand; concurrent `N`/`N+1` INSERT, UPDATE and first new enum (gated or decoded and preserved by `N`). Default `A` vs explicit `B` must persist/read exactly `B` under forward-trigger path. Pause repair between SELECT/UPDATE: handoff waits or rejects stale update, preserving `B`. Independently test zero-row CAS re-read, corruption rollback and rollback drift repair.
- CDC test gaps, late deletes and consumer pause after lag zero (`W+1` read must wait). Two-key no-reverse-sync race: `N` acknowledged write to `x` survives/read-after-write holds; paused stale apply for `y` cannot overwrite first target read of `B`. Show drain+epoch rejects rogue applies OR per-key version admits newest `x` and rejects stale `y`. Reverse-sync branch: same-key `A` vs `B` waits without ACK until drain, or stale `A` rejected after `B` commit; first read exactly `B`.
- Independently deny contract on nonzero nulls/drift (at applicable checkpoint), active/stale/missing fences, `N` rollback still enabled at zero replicas, reactivation during drain or between check and DDL, or missing approval; verify bounded locks and clean contracted path.

Report test ID/command/cwd/engine and version/integrated SHA/counts/exit plus rollback proof and risks. Unrun is UNVERIFIED (required runner missing BLOCKED). PASS requires applicable checks and integrated auditor/verifier gates.
