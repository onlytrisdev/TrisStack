---
name: principle-design-for-partial-failure
description: "Apply when designing network calls, async messaging, queues, caches, or multi-step backend workflows where dependencies timeout, crash mid-flight, or degrade partially."
disable-model-invocation: true
---

# Design for Partial Failure

## Rule

Treat every network and process boundary as ternary (`success`, `failure`, or `unknown/timeout`):

1. **Bound Every Call**: Set explicit connect/request timeouts, propagate caller deadlines, and cancel timed-out exchanges.
2. **Separate Certainty from Retryability**: Track `known_applied`, `known_not_applied`, and `unknown`; retry transient faults with bounded jittered backoff only when downstream idempotency holds.
3. **Isolate & Shed Load**: Separate downstreams with bulkheads, generation-fenced circuit breakers (`Closed <-> Open <-> Half-Open`), and load shedding.
4. **Eliminate Dual-Write Split-Brain**: Commit domain mutations and outbox/inbox rows in one transaction; persist DLQ before ACK.
5. **Split Fail-Closed vs. Degradation**: Fail closed with zero protected mutations on trust/quota checks; degrade gracefully on optional enrichments.

## Engineering Rationale

Over any network boundary, calls return **success**, **failure**, or **unknown/timeout**. When a downstream commits and the response drops, up to `N * max_attempts` total attempts concentrated into bursts by synchronized retries overload recovering upstreams, while blind retries without downstream deduplication double-apply state.

- **Outcome Certainty vs. Retryability Taxonomy**: Separate `outcome_certainty` (`known_applied`, `known_not_applied`, `unknown`) from `retryability`. Retry transient faults (`429`, `502`, `503`, `504`, socket timeouts, transient serialization conflicts) only when remaining caller deadline allows (`delay = random(0, min(cap, base * 2^attempt))`) AND either the call is read-safe or the downstream enforces durable payload-bound idempotency (`principle-idempotent-state-convergence`). On `unknown` without downstream deduplication guarantees, hold as `unknown` and reconcile—never claim rollback or fail blindly. Never retry deterministic `400`/`401`/`403`/`404`/`409`/`422` errors.
- **Circuit Breaker Generation & Bulkhead Isolation**: Transition `Closed -> Open` on thresholded failures, `Open -> Half-Open` after cooldown, `Half-Open -> Closed` ONLY on verified probe success, and `Half-Open -> Open` immediately on probe failure or timeout (restarting cooldown). Restrict `Half-Open` to single-flight or generation-stamped probes so stale responses cannot close a reopened breaker. Enforce per-dependency worker/connection bulkheads and ingress load shedding so saturating one downstream never starves healthy paths.
- **Transactional Outbox, Atomic Inbox & Sagas**: Persist domain state and `outbox` events inside the same local ACID transaction; on the consumer, commit the `inbox` deduplication row (`UNIQUE(event_id)`) and local domain mutation **in one transaction**, acknowledging the broker ONLY after commit. For external side effects, pass a deterministic operation ID for downstream deduplication or reconcile on retry—never claim uncoordinated external exactly-once. For multi-service sagas, persist explicit state plus stable per-step/compensation IDs so crash recovery resumes and compensates idempotently.
- **Fail-Closed Trust vs. Graceful Degradation & DLQ**: Authentication, authorization, tenant boundaries, signatures, quotas, and ledger checks MUST fail closed per contract (`401`/`403`/`503` or worker abort) with **zero** protected mutations or outbox events committed; non-authoritative enrichments degrade gracefully with degraded-mode telemetry. Quarantine poison messages to a durable DLQ (never ACK before DLQ persistence succeeds) preserving original `event_id` for idempotent redrive.

## Violation Smell

- Outbound HTTP/RPC/DB clients without bounded connect/request timeouts, deadline propagation, or underlying exchange cancellation on timeout.
- Retrying `unknown`/timeout mutations without downstream payload-bound idempotency, retrying deterministic `4xx` errors, or sleeping past the caller deadline without jitter.
- Shared global connection/worker pools without bulkheads, or `Half-Open` circuit breakers allowing concurrent/stale probes to flip state back to `Closed`.
- Committing `inbox` markers separately from local domain mutations, ACKing before commit or before DLQ persistence, or uncoordinated `tx.commit()` + `broker.publish()` dual-writes.
- Multi-service sagas lacking stable step/compensation IDs, or trust/quota handlers mutating protected state before returning `403`/`503`.

## Verification Criterion

1. **Adapter, Saga & Boundary Audit**: Verify bounded timeouts + exchange cleanup, separated `outcome_certainty` vs `retryability`, atomic `outbox`/`inbox` transactions, stable saga step/compensation IDs, and zero protected mutations on fail-closed rejections.
2. **Deterministic Fault-Injection Suite**:
   - *Timeout & Exchange Cancellation*: Inject a blackhole socket; assert caller aborts within `deadline + tolerance` and cancels/releases sockets cleanly.
   - *Commit-Then-Dropped-Response*: Commit downstream/ledger mutation and drop the response; assert `unknown` handling reconciles or retries with same operation ID to exactly `1` applied mutation.
   - *Deterministic Jitter, Breaker & Bulkhead*: With controlled clock and seeded/mocked RNG, verify exact bounded jitter delays vs cap, `Open` zero-call isolation, single-flight `Half-Open -> Open` on probe fail/timeout and `Half-Open -> Closed` on probe success, and saturation of dependency A rejecting excess within deadline while dependency B meets SLA.
   - *Inbox/Outbox, DLQ & Saga Crash Boundaries*: Inject crashes (a) post-local-commit before relay, (b) on the consumer both pre-commit (asserting rollback) and **post-commit before broker ACK**, followed by normal broker redelivery of the same `event_id` (asserting exactly `1` inbox row and `1` committed mutation, even if an `ON CONFLICT DO NOTHING` inbox check precedes mutation logic), (c) during DLQ quarantine (must not ACK on DLQ write failure; redrive x2 -> 1 mutation), and (d) after remote saga step/compensation before local state save (restart reuses the same step/compensation ID, skips duplicate remote side effects, and reaches the expected saga state).
   - *Fail-Closed Zero-Mutation & Degradation*: Fail policy/quota dependency (assert contract rejection + `0` mutations/outbox rows); fail optional enrichment (assert primary contract success + degraded telemetry).

### 5-Stack Mechanism Matrix

- **Python 3.14+**: `asyncio.timeout` / `httpx.Timeout(default_s, connect=connect_s, read=read_s)` + total deadline, deterministic RNG jittered retry, SQLite/PostgreSQL transactional `outbox` + atomic `inbox` + domain mutation, `asyncio.Semaphore` bulkheads.
- **TypeScript / Node.js**: `AbortSignal.timeout` / linked `AbortController` exchange cancellation, bounded jittered `Promise` retry, single-transaction domain + `outbox`/`inbox` writes, bounded pools + queue caps.
- **Go**: `context.WithTimeout` / `context.WithDeadline` wired to `http.Request`, bounded `http.Transport` pools, jittered `select { case <-timer.C: case <-ctx.Done(): }`, SQL `tx` outbox + atomic `inbox` mutation.
- **PHP 8.3+**: Driver-verified `PDO::ATTR_TIMEOUT` and HTTP client `timeout` + `connect_timeout`, bounded jittered retry, Doctrine/PDO single-transaction `outbox`/`inbox` + mutation, fail-closed `Throwable` trust boundaries.
- **Java / C#**: `HttpClient` connect/request timeouts + exchange cancellation (`CompletableFuture.orTimeout` paired with request cancellation / linked `CancellationTokenSource`), Resilience4j/Polly jittered retry + single-flight circuit breaker + bulkhead, Spring/EF Core single-tx `outbox`/`inbox`.

### Companion Skills

Pair with `principle-idempotent-state-convergence`, `principle-explicit-consistency-and-isolation`, `principle-fail-closed-at-trust-boundaries`, `backend-engineering`, and `formal-logic-and-invariants`.
