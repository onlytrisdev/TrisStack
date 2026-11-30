---
name: bugs-to-properties
description: Mine historical bugs, regressions, and fixes into generalized property-based tests with per-incident historical or surrogate negative controls when explicitly asked to "turn every bug we've ever fixed into a property test". Not for single live bug fixes (use red-green-tdd) or checking one pre-known property (use executable-property-checks).
disable-model-invocation: true
---

# Bugs to Properties

Turn past failures into **universal, executable regression laws** that guard entire failure classes—not brittle one-off point assertions and not unvalidated suites that would still pass if the original bug returned.

Follow [tris-mode](../tris-mode/SKILL.md) and [worker contract](../tris-mode/worker.md). Reuse assertion rigor from [red-green-tdd](../red-green-tdd/SKILL.md), negative-control discipline from [executable-property-checks](../executable-property-checks/SKILL.md), and structural escalation from [mistake-proofing](../mistake-proofing/SKILL.md). Unlike `mistake-proofing`, a **single historical bug** qualifies immediately without waiting for recurrence.

## 1. Lock the Historical Denominator ("Every Bug" Must Be Bounded)

1. **Declare the exact search corpus:** commit range/refs (`<base>..<head>`), issue/PR logs, revert commits, hotfix tags, incident notes, and **explicitly list any inaccessible sources** (e.g., private tracker unavailable, shallow clone).
2. **Avoid naive `grep fix` completeness claims:** inspect reverts, security patches, test-addition commits, and regression PRs—not only commit messages containing `fix`.
3. **Assign every discovered incident an ID and disposition:** deduplicate cherry-picks/backports only with explicit git provenance (`cherry-picked-from` / identical patch-id), keeping the mapping (`INC-01 -> fix SHA -> cluster`). Account for **100% of in-scope incidents** as mapped to a property, kept as an example regression (with stated reason why generalization is ungrounded), or excluded as non-bug.

## 2. Generalize From Incident to Universal Property

1. **Cluster incidents by violated law:** group bugs that broke the same underlying invariant (e.g., parser truncation, SSRF/redirect host check, negative-cache poisoning, idempotent replay, timezone/DST boundary).
2. **State each property formally:** `for all input/schedule in Domain D: if Precondition P holds, then Observation O must satisfy Postcondition Q`.
3. **Use an independent oracle:** derive expected behavior from the public contract, algebraic laws (round-trip, idempotence, monotonicity, conservation, permutation invariance), or a simple reference model—**never** assert `actual == implementation(input)`.
4. **Prove generator reachability:** verify the generator actually hits precondition `P` and exercises diverse cases beyond the original reproducer (report non-vacuous case counts and seed replayability). If only one concrete point is justified by the contract, keep a focused example regression and record the generalization gap honestly.

## 3. Mandatory Per-Incident Negative Control (Never Share Credit Across a Cluster)

Execute every negative control in isolated disposable scratch using the **identical property, oracle, runner, seed/config, and assertion**:
1. **Clean fixed revision (`HEAD`)** -> must **PASS**.
2. **Per-incident buggy target:** **one cluster witness NEVER certifies sibling incidents in the same cluster.** To mark an incident `control_verified`, you must prove THAT specific incident fails the property via one of:
   - **`historical` (preferred):** check out the exact buggy parent commit or revert that specific fix commit onto `HEAD` -> must **FAIL on the intended property assertion** with a concrete witness.
   - **`surrogate` (fallback only when historical replay is blocked):** inject a minimal surgical mutant reproducing that incident's **exact failure mechanism** -> must **FAIL on the intended assertion**. Label it `surrogate` and record why historical replay was blocked.
   - **`same-fix-backport`:** explicit git proof (identical `git patch-id` or cherry-pick reference) that the incident is the exact same patch as an already `control_verified` incident.
   - Any incident without one of the three above **must** stay `unverified` (even if its cluster's property already caught another sibling incident!).
3. **Restored fixed revision** -> must **PASS** again.

## 4. Anti-Cheat Veto Gates

A property test does **not** count as verified if:
- The negative control fails due to syntax/compile errors, missing imports, environment errors, timeouts, or an unrelated assertion.
- The generator produces zero valid inputs satisfying `P` (vacuous pass).
- The test hardcodes only the single historical input while claiming general property coverage.
- One sibling witness is reused to claim `control_verified` for unverified incidents in the same cluster, or high sample counts (e.g., `8,000+` cases) are cited to excuse missing negative controls.

## 5. Required Receipt

1. **Corpus & Separate Coverage Ratios:** exact commit/tracker range, inaccessible sources, **`mapped / total_in_scope`** AND separately **`control_verified / total_in_scope`**, plus counts of `historical`, `surrogate`, `same-fix-backport`, example-only regressions, and `unverified` gaps.
2. **Per-Incident Traceability Ledger:** `incident_id -> fix_sha -> property_id -> control_type (historical|surrogate|same-fix-backport|unverified) -> failing_witness_and_seed -> restored_pass_result`.
3. **Execution Provenance:** exact commands, cwd, seed, runner counts (executed/passed/failed/skipped), and verification receipt on the final clean revision.

## 6. Workflow Chaining

- **Upstream triggers:** invoked directly or chained after [bug-fix](../tris-mode/playbooks/bug-fix.md), [incident-response-and-recovery](../tris-mode/playbooks/incident-response-and-recovery.md), or [invariant-hunt](../invariant-hunt/SKILL.md) (turning discovered counterexamples into permanent laws).
- **Mandatory downstream chain:** escalate recurring classes structurally via [mistake-proofing](../mistake-proofing/SKILL.md) -> refresh checks after code changes via [property-check-refresh](../tris-mode/playbooks/property-check-refresh.md) -> verify Strict changes with [tris-comment-auditor](../../agents/tris-comment-auditor.md) and [tris-verifier](../../agents/tris-verifier.md).

## Worked Example

- **Valid:** `Cluster C1 (INC-03 commit a1b2c3d, INC-07 commit d4e5f6a). Mapped: 2/2. Control verified: 1/2 (INC-03 historical revert failed Prop M4 at seed=42 with witness [NXDOMAIN -> 93.184.216.34]; INC-07 revert stayed green -> kept unverified and flagged for dedicated property M4b).`
- **Invalid (vetoed):** Reporting `2/2 verified` using only INC-03's witness, or citing 5,000 passing random cases with no negative control.
