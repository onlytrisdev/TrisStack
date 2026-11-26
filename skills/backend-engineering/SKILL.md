---
name: backend-engineering
description: "Verify backend API contracts, ACID, migrations, distributed reliability, fail-closed security, and observability."
disable-model-invocation: true
---

# Backend engineering

[Stack matrix](./references/multi-stack-patterns.md): [Python](./references/python.md), [TypeScript/Node.js](./references/typescript-node.md), [PHP](./references/php.md), [Java/C#](./references/java-csharp.md), or [Go](./references/go.md). Parse into domain types; keep I/O in adapters.

## API and contracts

| Rule | Engineering Rationale | Violation Smell | Verification Criterion |
|---|---|---|---|
| BE-API-01: Within a major: optional additions with defaults; tolerate compatible unknowns. Version breaking HTTP/RPC/event changes; signal sunset/deprecation. | Independent deploys. | Rename, removal, changed meaning, narrowed input, or incompatible enum addition. | Old→new and new→old producer/consumer fixtures; test defaults, unknowns, routing, deprecation. |
| BE-API-02: Bind opaque, validated keyset cursors to tenant/filters and an immutable total order `(created_at, id)`. Declare snapshot vs live; offset only for bounded admin lists. | Offsets drift and scan. | Nonunique sort or treating a high-water mark alone as a snapshot. | Race inserts before/after cursor and unseen deletes. Snapshot: exact initial set. Live: ordered, unique, no missed continuously eligible rows ahead. Verify index range plan. |
| BE-API-03: Use RFC 9457 Problem Details for body-bearing HTTP errors, with application/problem+json, machine code, correlation ID, and optional field errors. Map to typed RPC/event errors; HEAD/304 stay bodyless. | Stable, safe parsing. | Error in 200, bespoke envelopes, raw SQL or stack frames. | Check schema/status/redaction and empty bodies on wire. |
| BE-API-04: Bound body, route deadline and quota; define Idempotency-Key on non-idempotent writes. | Bound resource use/replay. | Unbounded body or a burst producing 500s. | Assert 413, 429 with rate-limit fields and Retry-After, and key replay. |

## Data and migrations

| Rule | Engineering Rationale | Violation Smell | Verification Criterion |
|---|---|---|---|
| BE-DATA-01: Short local ACID transactions; no outbound I/O. By engine/anomaly: Read Committed for atomic writes, repeatable snapshot for stable reads, Serializable or locks/constraints for cross-row predicates. | Snapshots can allow write skew. | Default isolation for shared invariants; RPC under lock. | Race real sessions. Retry only confirmed transient aborts (e.g. PostgreSQL 40001/40P01), whole transaction, capped jitter. |
| BE-DATA-02: Low contention: tenant-scoped expected-version CAS (+1 on success); zero rows after scoped existence handling gives 409 (stale If-Match: 412); multiple rows is a bug. High contention: FOR UPDATE in ID order and verify full required set. SKIP LOCKED only for any-row claims. | Avoid lost updates and partial sets. | Unversioned overwrite or skip-locked required rows. | ≥8 same-version writers: one win, rest typed conflicts, version +1. Held required lock: no partial commit. |
| BE-DATA-03: Batch to avoid N+1; bound and project lists; budget aggregate work separately. Index equality filters before range/order keys. | Bound query cost. | Per-item queries, unbounded SELECT *, or mismatched index order. | Count queries at 1, batch boundary ±1 and max page; EXPLAIN at scale. |

**BE-DATA-04/05 — Expand-and-contract migrations and rollback.**  
**Rule:** Expand compatibly; dual-write atomically in the old range and backfill in restartable keyset chunks. Fence/drain legacy-only writers and catch CDC up to their commit watermark, or guarantee synchronous write-through. Require zero mismatches and continued write-through before switching all readers (jobs/DLQ too). Stage constraints with bounded locks; keep rollback non-destructive. Before new-only writes, fence legacy readers/rollback or keep atomic reverse-sync. Make dual schema accept new-only inserts (legacy nullability/default/trigger); recheck parity. Deploy and shift traffic before draining dual writers. Revoke all legacy deploy/rollback targets before dropping old structures.  
**Engineering Rationale:** Write gaps break parity. Legacy constraints block inserts; drained artifacts can still roll back.  
**Violation Smell:** One-shot rename/drop, unfenced CDC, premature drain.  
**Verification Criterion:** Inject late legacy writes behind cursor and after checkpoint; exercise rollback and re-drain. Run actual new-only artifact against legacy NOT NULL fixture before drain/drop. Verify continuous writes, legacy reads fenced or current, drop blocked by old rollback, and old launch rejected after drop.

## Distributed reliability

**BE-DIST-01 — Idempotency.**  
**Rule:** Unique receipt by verified tenant/actor/operation/key; store canonical hash, owner epoch, status, response. Reject hash mismatch (409/422) and in-flight duplicates (409 unless the contract waits for receipt resolution). Replay success and terminal failure verbatim. Commit local effect and receipt under the active epoch atomically. Reclaim by CAS; TTL finalized only. Separate retryable failure from unknown outcome. Persist intent and stable operation ID. Resend only with atomic sink dedup, or after fencing old sender at sink and proving non-commit. Otherwise hold unknown.  
**Rationale:** Expiry or lost ACK does not prove non-commit.  
**Smell:** Key-only namespace, split commits, TTL on unresolved records, or resending on timeout.  
**Verify:** Test mismatch, pre-commit reclaim, lost ACK (same outcome/epoch), stale epoch and TTL. Delay old sender across takeover; test committed, fenced non-commit and unknown. At most one effect.

| Rule | Engineering Rationale | Violation Smell | Verification Criterion |
|---|---|---|---|
| BE-DIST-02: Write domain change and outbox event together. Index pending rows. End claim transaction before publish; mark sent after durable ACK. Commit unique (consumer, event ID) inbox and effect before consumer ACK. | At-least-once delivery survives crashes. | Broker under lock, sent before ACK, or dedup separate from effect. | Fail outbox insert; crash before publish and after ACK; redelivery gives one durable effect. |
| BE-DIST-03: Bound deliveries; quarantine permanent or exhausted failures with reason, attempts, topic and correlation ID. ACK after durable DLQ write or verified native quarantine. | Prevent stalls and data loss. | Infinite requeue. | Bad message quarantines, healthy traffic proceeds, failed DLQ write leaves source unacknowledged. |
| BE-DIST-04: Bound queues, workers and connect/read/total deadlines. Shed 429/503 with Retry-After. Retry only safe transient failures: capped exponential jitter and budget (% of original attempts per window + finite burst). Breaker: closed, open, half-open single probe. | Prevents overload amplification. | Fixed/synchronized retries or unmetered low-traffic retries. | Fake clock: trip and probe; verify budget at load and zero new traffic; immediate shedding at saturation. |
| BE-DIST-05: Authoritative store advances lease epoch monotonically on takeover. Each protected write checks equality to current epoch atomically with mutation. | A paused expired holder can outlive a lease check. | Check then write, or requiring a larger token for every write. | Repeated current-epoch writes succeed; paused stale writer cannot commit after takeover. |

## Trust boundaries and operations

| Rule | Engineering Rationale | Violation Smell | Verification Criterion |
|---|---|---|---|
| BE-SEC-01/02: Fail-closed AuthN/AuthZ at each ingress; allowlist public routes. Verify signature, allowed algorithm, exp/nbf/iss/aud and revocation; authorize action/resource first. Derive tenant/actor from verified context; scope all data access, plus RLS where supported. | Deny unauthenticated or cross-tenant work. | Gateway-only auth, permissive catch, caller tenant, ID-only SQL. | Missing/invalid credentials: 401. Denied: 403; foreign ID: uniform 403/404. Outage denies. Zero protected calls/data/writes/events. |
| BE-SEC-03/04: Bind query values and allowlist identifiers. Fetch HTTPS only; normalize IPs, deny non-public destinations, pin validated IP with original TLS hostname; block/revalidate redirects. Inject secrets from protected config; redact logs/tags/errors. | Prevents injection, rebinding, and stored credential leakage. | Dynamic filter interpolation, second DNS lookup, raw request dumps. | Negative filter and resolver/dialer tests cover private, mapped and redirect targets; emission test finds zero seeded secrets/PII. |
| BE-OBS-01/02: Bound JSON logs (UTC timestamp, level, service/event, outcome/duration, safe tenant, trace/span/correlation IDs). Validate or mint IDs. Carry W3C traceparent and X-Correlation-ID across HTTP/RPC/outbox/workers; child/linked spans. RED (rate/errors/duration) and USE (utilization/saturation/errors); bounded route labels. | Trace causes and saturation without sink overload. | Reset trace at worker, reuse span, raw IDs in metric labels. | Capture all hops with shared trace/correlation and valid distinct span ancestry/links; check SLO buckets, pool saturation and series count. |
| BE-OBS-03: Liveness: only process health. Readiness: bounded critical dependency checks. Declare probe access. | Drain, do not restart. | One deep probe for both. | Disconnect DB: live stays 200 with zero outbound calls; ready gives 503 within budget. |
