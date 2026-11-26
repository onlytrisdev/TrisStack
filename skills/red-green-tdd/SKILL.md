---
name: red-green-tdd
description: Prove defects red before fixing, keep characterization green across refactors, and verify backend contracts through real boundaries. Use for /red-green-tdd.
disable-model-invocation: true
---

# Red-green TDD

## Establish the baseline before production edits

Pin expected vs actual, input domain and invariant at the narrowest public endpoint/Port. Derive the oracle independently; do not spy on helpers. Inject clocks/IDs and use in-memory doubles for pure logic. Exercise real adapters for SQL binds, constraints, rollback and serialization.

| Change | Baseline gate |
|---|---|
| Defect or new clause | Exact target exits nonzero on the intended assertion, not setup, fixture, compile, syntax or import failure. Unexpected green: check revision, entrypoint, discovery and input. |
| Refactor | Characterize public output, typed errors and query count green on the unchanged baseline. If sensitivity is uncertain, inject a separate temporary fault; do not force baseline red. |
| Contract change | Record the delta and red that distinguishes old behavior, or explain why a pure relaxation was already green. |

## Change and rerun

1. Make the minimal fix with early returns, ≤3 nesting and typed errors. Rerun the same target and assertion (exit 0); never weaken it, skip it or substitute a sibling. Run the sibling suite separately and [sweep related paths](../impact-analysis/SKILL.md).
2. Replace sleeps with deterministic clocks/barriers. If isolation costs outweigh its value, document why and execute the closest real CLI, SQL, HTTP or log probe with identical input/predicate before and after. Avoid mock-coupled tests.
3. Probe SDKs natively. Use installed runners only; never auto-fetch, including via npx. Select exact targets with pytest/unittest, Node test name filter or installed Vitest, Go test (uncached, race-enabled, exact selector), local PHPUnit filter/PHP entrypoint, Maven/Gradle or dotnet FullyQualifiedName filter. Required NOT RUN means BLOCKED.

## Backend regression oracles

- **Auth/tenant:** Missing/forged/expired/disallowed alg 401, policy 403, outage pinned deny (e.g. 401/503), cross-tenant 403/404. Check zero protected data/foreign rows read or mutated, zero DB/outbox effects; authorized positive control rules out always-deny.
- **Idempotency:** Tenant/actor/route/key and matching hash = one effect. Altered hash 409/422 with immutable saved result and one total effect. Inject after durable effect commit before completion/ACK, reclaim and check exact completion state and one effect at destination.
- **CAS/locks:** ≥8 writers read identical version before barrier, one attempt each without retries. Exactly 1 win, N−1 conflicts and independent readback version+1 with winner payload. Verify ascending lock acquisition with reversed inputs at adapter and run bounded independent transactions; no deadlock alone is not proof of order.
- **Truth table:** Legal/illegal state/event, absent/null/empty, min/max and overflow, negative amounts, fatal UTF-8 and DST/UTC edges.
- **Legacy pin:** Exact outputs, typed errors, and query count green before/after [refactoring](../tris-mode/playbooks/refactoring.md).

## Verification Predicate

Deliver before and after receipts (exact command/cwd, target SHA or worktree/test fingerprint, expected and discovered ID, counts, exit and observed assertion), minimal fix and root cause, independent sibling-suite receipt and final snapshot digest. Match executed target IDs and assertions, zero required skips, actual runner statuses. Unexecuted prerequisites BLOCKED; no proof from compilation or sibling pass alone. Under [tris-mode](../tris-mode/SKILL.md) coordinator owns state; workers return [receipts](../tris-mode/worker.md). For missing optional playbook record NOT RUN and use local mode contract. Apply prose edits only to narrative; all receipt bytes remain unchanged.
