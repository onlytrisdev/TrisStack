---
name: integration-and-contract-testing
description: "Build deterministic integration harnesses for SQL, migrations, wire contracts, adapter parity, concurrency and crash recovery."
disable-model-invocation: true
---
# Integration and contract testing

## ICT-DB-01 · Exercise the engine that enforces the contract

**Rule.** Run actual SQL on the target engine. A dialect-explicit SQLite harness proves SQLite,
not PostgreSQL/MySQL behavior. On **every** SQLite connection set PRAGMA foreign_keys = ON
outside a transaction and assert readback == 1. Document isolation and engine differences:
SQLite WAL serializes writers; PostgreSQL MVCC can abort with 40001. CHECK alone can admit NULL.

**Verification Criterion.** From valid baseline violate one constraint at a time: NOT NULL,
UNIQUE, CHECK (e.g. -1) and FOREIGN KEY. Assert driver's constraint/error code and zero persisted
changes. Pin query, predicate, statistics and expected index/access path in EXPLAIN. Drop index:
plan gate must fail. ORM mock call counts prove neither constraints nor plans.

## ICT-DB-02 · Separate namespace isolation from transactional isolation

**Rule.** Give each parallel worker a distinct DB, schema or temp WAL file with bounded busy_timeout.
Run >=2 workers using identical business keys; prove zero cross-talk and detect namespace collision.

| Probe | Schedule and observable result |
|---|---|
| Single-connection CRUD / immediate checks | Outer rollback is fine for cleanup **only here**. |
| Lock contention | Pin independent connA/connB, name isolation. A holds uncommitted write; B hits bounded lock wait/error with expected engine code. Roll back/reset B. |
| Visibility | In SQLite WAL an open reader retains old snapshot after A commits; new read TX sees new version. PostgreSQL READ COMMITTED refreshes per statement. |
| Stale CAS | After real COMMIT to v2, expected v1 update affects zero rows. Not proof of a lock wait. |
| Deferred constraint | DEFERRABLE INITIALLY DEFERRED: DML succeeds, COMMIT fails. Roll back; independent reader sees zero changes. |
| Migration | Run committed DDL/backfill; no outer test rollback. |

**Rationale.** A single rollback-wrapped connection hides commit-time failures and contention.
**Violation Smell.** Two cursors share a session; sequential CAS results are labeled concurrency.

## ICT-DB-03 · Prove data parity before destructive cutover

1. Seed committed legacy/edge rows (NULLs and boundary strings) **before** expand. Capture independent
   expected keys/values; update that oracle for scheduled writes, never derive it from the target.
2. Expand, backfill. Exercise N-1 INSERT **and UPDATE of already-backfilled rows**; N reads must
   see both. Fence/drain old writers or synchronously mirror both operations before switching reads.
3. Gate **pre-Cutover and pre-Contract** on bidirectional key-set difference plus null-safe equality
   (IS NOT DISTINCT FROM or equivalent). Zero mismatches required. Delete a row or introduce a NULL
   mismatch in negative controls: gate fails. INNER JOIN and raw <> alone both give false passes.
4. N writes -> roll back app to N-1 and read. On expanded schema run N+1 reads/writes using new
   columns only. After parity and compatibility gates, contract/DROP; smoke N+1 again.

**Verification Criterion.** Record seed count, both mismatch counts, rollback readback and post-DROP
result. Clean installs alone are not migration evidence.

## ICT-CTR-01 · Check both directions on the wire

**Rule.** Exercise actual serializers/deserializers for HTTP/OpenAPI, RPC and async events in the
v(N) <-> v(N+1) matrix. Let O = old, N = new; preserve a green baseline for isolated negative gates.

| Cell | Producer -> consumer | Verify |
|---|---|---|
| C1 | O -> O | Canonical old payload and decoded domain result. |
| C2 | O -> N | Missing additive fields resolve to documented defaults. |
| C3 | N -> O | Old reader ignores compatible additive fields. |
| C4 | N -> N | Serialize **non-default** new values; compare full decoded object to source. |

- B1 required field without default; B2 narrowed enum with old variant; B3 dropped/renamed active
  field; B4 incompatible widening/narrowing. Each fails independently: HTTP status + field path,
  event decode rejection or nonzero schema diff with path. New major exempt only with old traffic
  isolated. Do not demand HTTP codes from non-HTTP transports.
- Body-bearing HTTP 4xx/5xx: application/problem+json, RFC 9457 type/title/status/detail/instance
  plus code/correlation_id. Assert field types, body.status equals wire status, matching correlation
  ID, zero secret leaks. HEAD and 304: **zero wire body bytes**, not an empty JSON object.

## ICT-CTR-02 · Make a fake earn substitutability

**Rule.** Parameterize one suite over every real and fake port implementation:
create; same-key/same-payload replay (identical result, one effect); same-key/different-payload
conflict; stale CAS; missing entity; post-rejection readback unchanged.
Compare typed domain values/errors, not implementation calls. Separately verify HTTP adapter
maps domain CAS conflict to 409 and failed If-Match to 412.

## ICT-FLT-01 · Force the schedule; do not guess timing

**Rule.** N >= 8 independent workers/sessions read the same expected version. Count all ready
**before** releasing start barrier. Timeout/abort gate on worker failure, bounded join, rethrow.
Synchronous single-thread callbacks are not concurrent database sessions.
Inject monotonic + UTC clocks **and** controllable timer/scheduler into TTL, lease and retry paths.

**Verification Criterion.** Static scan: 0 arbitrary sleep() / timer-based synchronization.
Capture N ready snapshots, one CAS winner, N-1 conflicts, final version initial+1. To claim
contention, additionally observe lock wait/error. At deadline-1ms no retry, at deadline exactly
one retry; UTC jumps must not alter elapsed-time deadlines.

## ICT-FLT-02 · Put faults on opposite sides of the boundary

| Inject here | Required observation |
|---|---|
| Connect vs post-connect read stall | Distinct phase verdicts, not a generic mocked timeout. |
| Truncated framed/chunked body | DecodeError/IncompleteRead; never accept partial success. |
| 429 + Retry-After | Fake scheduler fires only after required delay. |
| Crash before commit | Independent pre-retry read = 0; identical key replay -> 1 effect. |
| Lost ACK after commit | Client sees error, independent pre-retry read = 1; same key replay -> still 1. |

**Verification Criterion.** Use actual loopback/stream and transactional fault points. Compare
logical replay responses, not just final counts: both crash cases finish at 1 for different reasons.

## ICT-FLT-03 · Dispose fixtures in lifecycle order

Bind loopback on port 0; discover assigned port. Use per-test deterministic factories, no shared
mutable globals. Log PRNG seed for replay. Register one start-guarded cleanup: release fault gates,
shutdown from a non-loop thread only if started, bounded join, close listener. Verify zero lingering
threads/sockets on early startup and mid-request failure. Close all DB connections/WAL handles
before removing temp files (especially on Windows).

## Evidence contract

For each rule report ID, required or N/A + reason, PASS/FAIL/NOT RUN/N/A, exact command, cwd,
exit code, SDK/engine, executed test count, target/fixture SHA, observed vs expected and artifact. Required NOT RUN blocks overall
PASS; static review or a different dialect is not runtime evidence. Include both pre/post-retry
counts and both migration parity gates, not just the suite exit code.

Harness traps: pin two Go sql.Conn handles, not a shared sql.DB pool. Node synchronous SQLite
needs separate worker threads. PHP PDO must throw on errors; Java use two JDBC connections with
autocommit disabled. For .NET use real Kestrel sockets for transport faults, not an in-process
handler; Python can inspect HEAD/304 framing on a raw loopback socket.
