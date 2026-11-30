---
name: 100x-speedup
description: Apply an order-of-magnitude (10x-100x) performance forcing lens when explicitly asked to "make this 100x faster" or chase a step-change speedup via work elimination and physical lower-bound modeling. Not for ordinary latency regressions (use perf-issue) or incremental metric loops (use hillclimb).
disable-model-invocation: true
---

# 100x Speedup

Use an extreme speedup target (`10x-100x`) as **design pressure to eliminate entire classes of work**, never as pressure to distort the measurement. The agent is allowed to miss `100x` when a stated physical floor blocks it; the agent is **never** allowed to redefine the task to claim `100x`.

Follow [tris-mode](../tris-mode/SKILL.md), [worker contract](../tris-mode/worker.md), and [benchmark-vetting](../benchmark-vetting/SKILL.md) (which owns timing validity and Q1–Q7 gates). Pair with [perf-issue](../tris-mode/playbooks/perf-issue.md) or [hillclimb](../tris-mode/playbooks/hillclimb.md) for execution and profiling; do not duplicate their profiling checklists.

## 1. Lock the Contract, Target Rule, and Floor Before Touching Code

1. **Pin the exact job to complete:** input distribution, output contract (ordering, durability, auth/validation, error semantics), measurement surface (end-to-end request vs isolated hot path—never conflate the two), and completion boundary.
2. **Pre-register the target decision rule:** record baseline `T0`, target `T0 / N` (e.g., `200 ms` at `100x` requires `<= 2.0 ms`), and the exact statistical criterion using the same paired [benchmark-vetting](../benchmark-vetting/SKILL.md) manifest. **`FASTER` never implies `MET`:** if the uncertainty interval crosses the target threshold (e.g., `101x` point estimate with `93x–109x` CI) or any Q1–Q7 gate fails, the target verdict **must** be `NOT EVALUATED`—never claim `MET` from a point estimate alone.
3. **Model the lower bound (`L`) and its assumptions:**
   - Separate mandatory work (`L > 0`: required network RTTs, disk fsyncs, crypto KDFs, process startup, mandatory serialization bytes) from eliminable work (quadratic scans, redundant I/O, per-item queries, repeated parsing, excess allocations, lock contention).
   - Compute ceiling `T0 / L` **and name the architectural assumption keeping `L` fixed** (e.g., a network RTT bounds designs that *must* call the origin, not designs permitted to serve validated fresh cache).
   - Never call an observed post-fix latency a "physical floor" without an independent lower-bound derivation; distinguish measured residual time from an independently derived bound.

## 2. Force Architectural Redesign Before Micro-Optimization

1. **Eliminate whole classes of work first:** algorithmic complexity (`O(N^2) -> O(N)`), native/C-core primitives over interpreter byte loops, batching/set ops over per-row loops, precomputation/indexing, removing redundant I/O or locks, removing serialization hops, or bounded positive-only caching.
2. **Compare structurally distinct mechanisms when viable:** evaluate at least two distinct families whenever multiple options remain viable; if an analytical lower bound already eliminates competing families, record the single viable mechanism plus the eliminating bound rather than inventing a dummy second option.
3. **Preserve domain and operational invariants:** apply [backend-engineering](../backend-engineering/SKILL.md), [formal-logic-and-invariants](../formal-logic-and-invariants/SKILL.md), and [caching-and-state-consistency](../caching-and-state-consistency/SKILL.md) (bounded cache size, explicit TTL/invalidation, tenant-scoped keys, and no negative caching that blocks retry recovery unless explicitly contracted).

## 3. Anti-Cheat Veto Gates (Any Violation = Invalid Speedup)

Reject any candidate change that achieves speed by:
- **Changing the workload or contract:** shrinking inputs, skipping auth/validation/durability/fsync, returning stale/partial/unordered results, or dropping error handling.
- **Moving work outside the timer:** deferring mandatory work to async callbacks, background queues, or lazy teardown without accounting for completion and bounded backpressure.
- **Unbounded resource shifts:** growing memory/disk without caps or shifting cost to build/startup without accounting for it under stated budgets.
- **Apple-to-orange timing:** dividing a cold miss (`T0`) by a warm in-memory hit (`T1`) and labeling it an end-to-end speedup (report cold and warm separately with explicit hit-rate scope).
- **Unvetted claims:** every reported speedup must pass [benchmark-vetting](../benchmark-vetting/SKILL.md) (Q1–Q7, paired `AB`/`BA` runs, zero unexpected errors, separate unmeasured profiling).

## 4. Required Receipt

Keep the **comparative verdict** separate from the **stretch target verdict**:
1. **Contract & Surface:** exact revision SHA, workload/inputs, completion boundary, end-to-end vs isolated hot-path scope.
2. **Baseline, Target & Decision Rule:** measured `T0`, target `T0 / N`, and pre-registered CI/threshold rule.
3. **Lower Bound & Assumptions:** derived `L` (or `INFERRED` bound with assumptions), implied ceiling `T0 / L`, and assumptions holding `L` fixed.
4. **Mechanisms Evaluated:** distinct structural options considered (or single viable option + eliminating bound) and chosen redesign.
5. **Shifted Costs & Invariant Checks:** memory/CPU/startup/cache caps plus test/property/verifier results proving behavior parity.
6. **Vetted Measurement & Dual Verdict:** single [benchmark-vetting](../benchmark-vetting/SKILL.md) manifest, comparative verdict (`FASTER | SLOWER | NO MEASURABLE DIFFERENCE | INCONCLUSIVE`), and target verdict (`MET | MISSED | NOT EVALUATED`).

## 5. Workflow Chaining

- **Upstream triggers:** invoked directly or chained from [perf-issue](../tris-mode/playbooks/perf-issue.md), [hillclimb](../tris-mode/playbooks/hillclimb.md), or hot-path steps in [backend-service-feature](../tris-mode/playbooks/backend-service-feature.md).
- **Mandatory downstream chain:** validate numbers with [benchmark-vetting](../benchmark-vetting/SKILL.md) -> check new caching/batching/concurrency assumptions via [invariant-hunt](../invariant-hunt/SKILL.md) -> prove non-timing claims with [empirical-engineering](../empirical-engineering/SKILL.md) -> close Strict runs with [tris-comment-auditor](../../agents/tris-comment-auditor.md) and [tris-verifier](../../agents/tris-verifier.md).

## Worked Example

- **Valid honest miss:** `Hot path: streaming payload scan (593 KB, 38 chunks). T0 = 528.96 ms; 100x target <= 5.29 ms (requires 95% CI upper bound <= 5.29 ms). Replaced O(N^2) byte loop with O(N) native strcspn() cursor -> T1 = 7.16 ms (95% CI 7.01-7.32 ms). Comparative verdict: FASTER (73.9x, Q1-Q7 PASS, 15/15 suites PASS). Target verdict: MISSED 100x (residual 7.16 ms dominated by measured chunk-loop + JSON decode overhead in single-process PHP 8.3).`
- **Invalid (vetoed):** Reporting `MET 100x` from a `101x` median whose paired CI is `93x-109x`, or dividing cold SQLite writes by a warm in-memory hit.
