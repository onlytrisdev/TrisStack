---
name: principle-explicit-consistency-and-isolation
description: "Apply when designing database transactions, concurrent state updates, read replicas, caches, or distributed leases where lost updates, write skew, deadlocks, or stale reads can violate invariants."
disable-model-invocation: true
---

# Explicit Consistency and Isolation

## Rule

Never rely on implicit default transaction or read semantics for invariant-critical state:

1. **Explicit Local Transactions**: Declare transaction boundaries and engine-matched isolation per invariant; make no outbound I/O except to the owning database.
2. **Version-Advancing CAS or Ordered Locks**: Use optimistic CAS advancing `version` atomically (`WHERE id = :id AND version = :v`), or pessimistic locks in canonical sorted order with `lock_timeout`.
3. **Authoritative Reads vs. Read-Your-Writes**: Separate read-your-writes LSN watermarks from authoritative primary reads (plus atomic statement/tx for revocations and gates).
4. **Scoped Epoch-Fenced Leases**: Advance the authoritative fence on takeover (`WHERE epoch < :new`) and check `active_epoch = :expected` atomically on writes.

## Engineering Rationale

Implicit defaults mask concurrency anomalies until production load triggers them:

- **Engine-Qualified Isolation & Guard Matrix**:
  - `READ COMMITTED` prevents dirty reads/writes; single statements do not automatically preserve multi-row invariants, whereas multi-statement flows CAN be safe when **every** writer follows the identical lock-first protocol (acquire shared parent/resource `FOR UPDATE` **first**, then re-evaluate the invariant in a subsequent statement) or uses `SERIALIZABLE`.
  - `REPEATABLE READ` varies by engine: PostgreSQL MVCC snapshot isolation prevents non-repeatable reads and phantoms **but still permits write skew** across disjoint rows—and waiting on an unchanged parent row `FOR UPDATE` under PostgreSQL `REPEATABLE READ` does **not** refresh the child snapshot! SQL Server `REPEATABLE READ` holds shared locks without snapshot isolation and still permits phantom inserts.
  - `SERIALIZABLE` (SSI / strict 2PL) prevents lost updates, write skew, and phantoms across disjoint rows when paired with full-transaction retry.
- **Version-Advancing CAS & Canonical Lock Order**: An optimistic CAS check (`WHERE id = :id AND version = :expected`) MUST atomically increment `version` alongside the mutation; leaving `version` unchanged lets stale callers succeed repeatedly. For high-contention pessimistic locking, lock multiple resources in strict canonical order `(resource_type, resource_id)` with bounded `lock_timeout` (`NOWAIT` / `SKIP LOCKED` for queues), confining unit-of-work orchestration and retry loops to the use-case shell.
- **Read-Your-Writes vs. Strong Reads & Retry Classification**: An LSN/GTID read-your-writes token proves a replica caught up to *your* write (`LSN=100`), NOT that it observed another actor's subsequent revocation (`LSN=101`). Route revocations and permission checks to fresh authoritative primary reads (and enforce mutation gates inside the mutating statement/transaction); if replica watermark wait times out, fall back to primary or fail closed (never serve stale). Retry `SERIALIZABLE`/deadlock conflicts (`SQLSTATE 40001`, `40P01`; MySQL vendor code `1213`; Prisma `P2034`) via bounded jittered loops using transactional outbox buffering so rolled-back attempts emit zero external side effects.
- **Protected Lease Scope & Epoch Separation**: Define the authoritative fence for the entire protected lease scope. Advance `active_epoch` on takeover with strict `<`, and validate `active_epoch = :expected` atomically on every protected write so valid repeat writes under the current holder succeed while stale holders are blocked even on untouched rows in the same scope.

## Violation Smell

- Read-modify-write sequences lacking a version-advancing CAS, atomic conditional `UPDATE`, ordered `FOR UPDATE`, or `SERIALIZABLE` guard.
- Using parent-row `FOR UPDATE` under PostgreSQL `REPEATABLE READ` (stale child snapshot), or equating SQL Server `REPEATABLE READ` with MVCC snapshot isolation.
- CAS `UPDATE` statements matching `version` without incrementing `version`, or acquiring multi-row locks in caller argument order.
- Calling external HTTP/RPC services inside `BEGIN ... COMMIT`, or retrying `40001`/`1213`/`P2034` transactions that emitted unbuffered external side effects.
- Treating a read-your-writes replica token as strong enough for revocations, returning stale replica data on watermark timeout, or using `WHERE fencing_token < :incoming` for repeat lease writes.

## Verification Criterion

1. **Transaction, Guard & Retry Audit**: Verify every mutating use case documents (a) transaction scope with zero outbound I/O to non-owning services, (b) exact protection mechanism per invariant (constraint, atomic conditional statement, version-advancing CAS, ordered `FOR UPDATE`, or `SERIALIZABLE`), (c) adapter-specific retry classification + outbox buffering, (d) authoritative-read vs LSN-watermark separation, and (e) scoped epoch takeover (`<`) vs active-epoch write (`=`) validation.
2. **Executable Concurrency, Isolation & Fencing Suite**:
   - *Version-Advancing CAS Race*: Run `N >= 8` concurrent sessions with the same `version=7`; assert `{1 winner, N-1 conflicts}`, final `version=8`, and reusing `version=7` mutates zero rows.
   - *Contention Progress & Canonical Lock Order*: Execute `>= 50` concurrent opposite-direction transfers (`A <-> B`) across independent sessions with barriers; record committed, aborted, timeout, and pre-retry deadlock counts, proving forward progress and exact conservation.
   - *Write-Skew & Parent-Lock Refresh*: Run concurrent two-session schedules with barriers at snapshot/lock checkpoints: prove the unprotected schedule reproduces write skew (including `REPEATABLE READ` parent-lock stale snapshot) while `READ COMMITTED` lock-first or `SERIALIZABLE` prevents it.
   - *Revocation Watermark, Retry & Scoped Fencing*: Test `caller@100 -> revoke@101 -> replica@100` (revocation enforced via authoritative read) and replica-timeout fallback (never returns stale if primary unavailable); inject retryable conflict (`40001`/`P2034`) vs non-retryable error checking attempt cap and outbox count; test two valid consecutive writes under `epoch=2` plus stale `epoch=1` write against an untouched row in the same lease scope (rejected).

### 5-Stack Mechanism Matrix

- **Python 3.14+**: `sqlite3` `BEGIN IMMEDIATE` / PostgreSQL `SERIALIZABLE` (`40001`/`40P01` bounded retry), SQLAlchemy `version_id_col` CAS + sorted `with_for_update()`, `active_epoch = :expected` conditional writes.
- **TypeScript / Node.js**: `prisma.$transaction(async (tx) => { ... }, { isolationLevel: 'Serializable' })` inside bounded outer retry on `P2034` (or `pg` on `40001`/`40P01`), `updateMany({ where: { id, version }, data: { ..., version: { increment: 1 } } })` asserting `count === 1`.
- **Go**: `sql.TxOptions{Isolation: sql.LevelSerializable}` / `pgx.TxOptions`, `RowsAffected() == 1` version-incrementing CAS, sorted keys before `FOR UPDATE`, `SET LOCAL lock_timeout`.
- **PHP 8.3+**: PDO/Doctrine `@Version` (`LockMode::OPTIMISTIC`) or `READ COMMITTED` sorted `PESSIMISTIC_WRITE`, explicit `BEGIN`/`COMMIT`/`ROLLBACK` with zero external HTTP I/O, `40001`/`1213` classification.
- **Java / C#**: `@Version` / `[ConcurrencyCheck]` CAS (`OptimisticLockingFailureException` / `DbUpdateConcurrencyException`), `@Transactional(isolation = Isolation.SERIALIZABLE)` / `IsolationLevel.Serializable` with bounded retry, scoped epoch fence checked atomically in SQL `UPDATE`.

### Companion Skills

Pair with `principle-partition-mutable-ownership`, `principle-design-for-partial-failure`, `principle-idempotent-state-convergence`, `formal-logic-and-invariants`, and `backend-engineering`.
