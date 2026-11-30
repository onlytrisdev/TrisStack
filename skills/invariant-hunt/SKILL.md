---
name: invariant-hunt
description: Reverse-engineer undocumented implicit invariants in existing code and classify each as PROVEN (within stated scope), COUNTEREXAMPLE FOUND, or UNPROVEN when explicitly asked to "find all implicit invariants, formally prove them or find counterexamples". Not for authoring specs upfront (use formal-logic-and-invariants) or testing one already-known property (use executable-property-checks).
disable-model-invocation: true
---

# Invariant Hunt

Surface the **unstated assumptions** that code silently relies on—places where a consumer assumes a property that no producer, type, or boundary explicitly enforces—and force every candidate into an honest epistemic verdict. **Never equate "what the code currently happens to do" with "what the code guarantees."**

Follow [tris-mode](../tris-mode/SKILL.md) and [worker contract](../tris-mode/worker.md). Use [formal-logic-and-invariants](../formal-logic-and-invariants/SKILL.md) for truth tables and transitions, [executable-property-checks](../executable-property-checks/SKILL.md) for model/property runners, and [adversarial-review](../adversarial-review/SKILL.md) when executing live exploit/stress probes. Unlike `adversarial-review` (which drops unreproduced hypotheses), `invariant-hunt` **must retain `UNPROVEN` entries explicitly** so blind spots stay visible.

## 1. Bound the Survey Surface

1. **Declare exact scope:** modules, entrypoints, state transitions, persistence/cache layers, and concurrency boundaries inspected—and list **unsurveyed surfaces** explicitly. Never claim to have found "all invariants in the entire system."
2. **Hunt high-yield implicit assumption sites:**
   - Consumer trusting a sentinel, ordering, non-nullity, scalar type, or encoding (`UTF-8`, UTC) that the producer or wire parser never validates.
   - Cache TTL/negative-cache entries interacting with retries, revocation, or tenant switching.
   - Partial failures, non-atomic multi-step writes, constructor/factory bypasses (`default(T)`, deserialization, reflection), and stale reads across async hops.
   - Implicit monotonicity, uniqueness, or boundedness assumptions (counters, offsets, ticket tables, loop termination).
3. **Record every candidate before testing:** `INV-ID`, exact `file:line` where code relies on the assumption, producer/boundary sites, contract source (or `UNDOCUMENTED`), and the falsifying scenario that would break it.

## 2. Classify Every Candidate Into Exactly One Verdict (Witness Precedence)

1. **`COUNTEREXAMPLE FOUND [model | implementation]`** *(highest precedence whenever a valid reproducible violation is found—including via sampling, fuzzing, or property testing!)*
   - Provide the **minimal reproducible input or schedule witness**, expected contract vs observed behavior, and the exact first violating step (`file:line` or state transition).
   - **Model vs implementation rule:** a counterexample in an abstract model is `COUNTEREXAMPLE FOUND [model]`, **not** a confirmed production bug until checked against the real contract and reproduced on the actual implementation (`COUNTEREXAMPLE FOUND [implementation]`).
2. **`PROVEN [scope]`**
   - Allowed **only** with an explicit predicate, semantics, assumptions, bounds, proof method/tool (type-system/algebraic proof, exhaustive finite-state model check, SMT/solver proof, or checkable deductive argument over all reachable paths), closed obligations, and explicit mapping from the model/proof to the real implementation.
   - Exhaustive checking of a bounded model proves the invariant **only within that bounded model and stated assumptions**—state that scope in brackets (e.g., `PROVEN [model: <=3 concurrent workers, reliable clock]`).
3. **`UNPROVEN`**
   - Required whenever no valid counterexample was found AND the contract is ambiguous/missing, the model-to-code mapping has gaps, a solver returns `unknown`/times out, or only finite sampling passed with zero failures.
   - **Strict anti-inflation rule:** `10` or `100,000` **passing** random samples NEVER upgrade `UNPROVEN` to `PROVEN`. Report them as `UNPROVEN (sampled N cases, 0 failures; remaining gap: <gap>)`.

## 3. Read-Only Precedence vs Repair Mode

- **Operator read-only constraints ALWAYS win ("zero writes", not merely "zero source edits"):** in a read-only audit, return the ledger, witnesses, and remediation proposals directly in the reply—do **not** create or edit source files, do **not** create or update `tris-state.md`, and do **not** run file-writing probes unless explicitly authorized. If Strict state persistence cannot be satisfied under read-only constraints, mark that persistence gate separately as `BLOCKED` without blocking the read-only audit itself.
- **When fixes are explicitly in scope:** prefer making the invalid state unrepresentable (types, constructors, DB constraints, fail-closed parsers) or fixing the causal origin over downstream symptom guards. Preserve every discovered witness as a permanent regression/property test and re-run it on the final clean SHA.

## 4. Required Receipt

1. **Survey Scope & Unsurveyed Surfaces:** revision SHA, inspected modules/entrypoints, and surfaces not inspected.
2. **Invariant Ledger:** `INV-ID | rely_site (file:line) | assumption | contract_status | verdict (COUNTEREXAMPLE FOUND [model|impl] / PROVEN [scope] / UNPROVEN) | evidence_or_gap`.
3. **Reproducible Counterexamples:** runnable command, minimal input/trace, expected vs actual, and post-fix status (if edits were authorized).
4. **Proof Obligations:** for every `PROVEN` row, exact assumptions, bounds, and implementation mapping.

## 5. Workflow Chaining

- **Upstream triggers:** invoked directly or chained from [backend-service-feature](../tris-mode/playbooks/backend-service-feature.md), [100x-speedup](../100x-speedup/SKILL.md), [radical-simplification](../radical-simplification/SKILL.md), [bug-fix](../tris-mode/playbooks/bug-fix.md), [investigation](../tris-mode/playbooks/investigation.md), or [security-and-auth-audit](../tris-mode/playbooks/security-and-auth-audit.md).
- **Downstream chain (respecting read-only mode):** in **zero-write read-only audits**, stop at the ledger, minimal witness, and proposed regression/fix plan (do **not** invoke write-capable runners or create `tris-state.md`). Only when **writes are explicitly authorized**, hand confirmed implementation counterexamples once to [bugs-to-properties](../bugs-to-properties/SKILL.md) -> validate causal claims via [empirical-engineering](../empirical-engineering/SKILL.md) -> verify fixes with [tris-comment-auditor](../../agents/tris-comment-auditor.md) and [tris-verifier](../../agents/tris-verifier.md).
