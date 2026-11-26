---
name: adaptive-workflow
description: Synthesize a bespoke, auditable, blast-radius-scaled workflow for novel, cross-cutting, or complex engineering tasks when no single narrow playbook fits. Use for /adaptive-workflow or multi-step exploratory implementation.
disable-model-invocation: true
---

# Adaptive Workflow

Synthesize an explicit, auditable workflow before touching production code whenever no narrow playbook fits, scaling rigor to blast radius and driving each unit with a falsifiable hypothesis loop.

---

## Core Dynamic Playbook Rules

- **Rule**: Before writing harness or production code on a novel or cross-cutting task, initialize and validate the resolved Strict checkpoint (`tris-state.md`) with a synthesized workflow and falsifiable done `predicate` (explicit check IDs + pass criteria), scale impact gates to blast radius and design bakeoffs to unsettled/one-way doors, lock domain shapes and invariants before coding, drive every unit through a measured `hypothesis` loop (keeping all code/test/constraint edits inside Phase C before locking the final revision), log decisions live via [decision-audit-trail](../decision-audit-trail/SKILL.md), and aggregate verdicts strictly as `VERIFIED | NOT VERIFIED | INCONCLUSIVE`.
- **Engineering Rationale**: Coding ad-hoc across unfamiliar multi-boundary systems causes rework, silent invariant violations, and unprovable completion claims; locking state before dispatch, requiring a fresh non-author verifier to check the exact clean integrated SHA, and keeping post-check edits out of Phase E prevents stale certifications and false completion markers.
- **Violation Smell**: Dispatching workers or writing code before initializing all 8 `tris-state.md` headings; leaving `<pluginRootPosix>` unresolved in Line 1 kickoff prompts; trusting `tris-verifier` by name without confirming non-authorship and the exact tested integrated commit SHA; editing tests/constraints after Phase E verification; or clearing `Open Blockers` when `INCONCLUSIVE` / `NOT VERIFIED` checks remain.
- **Verification Criterion**: `tris-state.md` passes 8-heading validation (`stateRaw.trim().length <= 6000` UTF-16 code units, target `<= 4500`) before Phase B harness/dispatch; every unit records its `hypothesis`, clean commit/snapshot SHA, check IDs, executed/skipped counts, exit codes, and observed outputs; Strict work and delegated slices record author and verifier IDs and executed checks on the exact clean integrated SHA; and Phase E re-verifies 100% of locked check IDs on the final revision before setting `Open Blockers: None`.

---

## Start & Session State Initialization

1. Read [tris-mode](../tris-mode/SKILL.md), [worker contract](../tris-mode/worker.md), and [session state schema](../tris-mode/references/state-schema.md).
2. Confirm no narrow playbook (`skills/tris-mode/playbooks/<name>.md`) fits directly; if one fits and is installed, follow it instead of inventing a bespoke workflow.
3. Resolve the Strict checkpoint and its run directory (`<run-dir>`) per the [state schema](../tris-mode/references/state-schema.md); if no valid destination resolves, report `BLOCKED`. Under coordinator single-writer ownership, initialize and validate all 8 required headings (`Goal`, `Active Playbook`, `Domain Data Shape`, `State Transitions`, `Invariants`, `Verification Predicate`, `Open Blockers`, `Completed Units`; measured via UTF-16 `stateRaw.trim().length <= 6000`, target `<= 4500`) **before** writing verification harnesses, editing code, or dispatching workers. Re-read live `tris-state.md` from disk after any compaction.

---

## 5-Phase Dynamic Protocol

### Phase A — Frame
1. Lock a **falsifiable** done `predicate` ([principle-verify-executed-behavior](../principle-verify-executed-behavior/SKILL.md)) with explicit **check IDs**, exact `cwd`, commands, expected outputs/counts, and failure conditions.
2. Quantify scope and surface missing runtimes, credentials, or schema dependencies early in `Open Blockers` (apply language-agnostic rigor across Python, TypeScript/Node.js, Go, PHP, Java, and C#, marking absent host toolchains `NOT RUN` / `BLOCKED`).
3. **Scale Rigor by Separating Impact vs. Design Gates**: Rigor means concrete gates and artifacts, not `"try harder"`.
   - *Blast radius* (caller reach, multi-tenant data, wire contracts, authZ) determines impact and regression gates ([impact-analysis](../impact-analysis/SKILL.md), [adversarial-review](../adversarial-review/SKILL.md), characterization pins); reversible local work uses lighter [red-green-tdd](../red-green-tdd/SKILL.md) gates.
   - *Unsettled architecture or irreversible one-way doors* (schema drops, wire breaks, irreversible backfills) additionally trigger design gates ([system-architect](../system-architect/SKILL.md), [parallel-bakeoff](../parallel-bakeoff/SKILL.md)).
4. Apply `tris-mode` §5 reversible autonomy: proceed autonomously on reversible technical work; present framing and tradeoffs upfront on multi-hour runs, and obtain affirmative operator confirmation ONLY for genuinely irreversible actions (`ask_question` on Antigravity or the host confirmation prompt). Report missing prerequisites directly as `BLOCKED`.

### Phase B — Design Workflow & Pre-Implementation R2 Gates
1. Break work into atomic, independently landable units ordered **riskiest-unknown-first** ([principle-design-data-shape-first](../principle-design-data-shape-first/SKILL.md), [principle-gate-incremental-units](../principle-gate-incremental-units/SKILL.md)).
2. **Pre-Implementation Domain & Logic Gate**: Before writing unit code for stateful or boundary-crossing backend work, lock `Domain Data Shape`, `State Transitions`, and `Invariants` in `tris-state.md` via [backend-engineering](../backend-engineering/SKILL.md), [formal-logic-and-invariants](../formal-logic-and-invariants/SKILL.md), [oop-and-domain-modeling](../oop-and-domain-modeling/SKILL.md), and [clean-code-from-day-1](../clean-code-from-day-1/SKILL.md).
3. **Verification Harness & Baseline First**: Build the test/probe harness and capture baseline measurements before feature implementation ([red-green-tdd](../red-green-tdd/SKILL.md), [benchmark-vetting](../benchmark-vetting/SKILL.md)).
4. **Skip Design Ceremony on Settled Shapes**: Do not run [system-architect](../system-architect/SKILL.md) or [parallel-bakeoff](../parallel-bakeoff/SKILL.md) bakeoffs over settled shapes ([principle-prune-dead-paths-first](../principle-prune-dead-paths-first/SKILL.md)).
5. **Parallel ownership and handoff**: Follow `tris-mode` §4 and the [harness adapters](../../docs/harness/README.md). Split only at clean seams with [disjoint write ownership](../principle-partition-mutable-ownership/SKILL.md) and private, OS-portable scratch under `<run-dir>`.
   - Use the configured model. When available, prefer higher reasoning for complex design and verification and lighter models for scouts. On Antigravity use the native swarm plan, board and completion wait; on other hosts use isolated workers or fresh sessions and a host completion wait or direct receipt, never polling.
   - Use disjoint paths or isolated branches for writers and read-only targets for verifiers. Before retiring a writer, confirm its commit SHA and durable, accessible ref. Return a receipt pointer, not raw scratch output.
   - Begin every worker prompt per `tris-mode` §4: **Line 1** with the **resolved** POSIX plugin path (`Read <resolved_plugin_root_posix>/skills/tris-mode/worker.md and <resolved_plugin_root_posix>/skills/tris-mode/SKILL.md before anything else.`, never leaving `<pluginRootPosix>` unresolved) and **Line 2** with `Goal: <operator objective>`.

### Phase C — Hypothesis Loop Per Unit (Including Structural Encoding)
1. **Build the lever for repetitive work**: Execute unit 1 manually and verify its invariants. Write the smallest repeatable script for the operation or its check. Rerun it on unit 1 (restore the baseline first for a mutating operation); scale out only if its results match the manual evidence. For each unit, state an explicit `hypothesis` before editing ("Change X moves predicate P from A to B because Y").
2. Apply the smallest change implementing that hypothesis, encoding recurring fixes structurally in types, constraints, or regression tests ([principle-prevent-recurrence-structurally](../principle-prevent-recurrence-structurally/SKILL.md), `mistake-proofing`, or `session-retrospective` when installed) **before** locking the final revision for Phase E.
3. Inspect the real executed artifact directly (exit code, executed/skipped test counts per check ID, payload, persisted rows, trace) — never accept a worker self-report. When something passes unexpectedly easily, suspect the observation method before trusting the system.
4. **Independent verification.** For Strict work and every delegated slice, use a fresh verifier session or subagent that did not author any in-scope implementation. Record author and verifier IDs, the exact integrated commit SHA, and executed evidence from a clean snapshot or checkout without local drift. A different model is optional. Withhold sign-off if independence, the tested SHA, or the required results cannot be confirmed.
5. Emit an honest per-unit verdict strictly as **`VERIFIED | NOT VERIFIED | INCONCLUSIVE`**: keep advancing changes, revert or rework `NOT VERIFIED` attempts, treat missing/skipped/unrun checks as `INCONCLUSIVE` (never `PASS`), and never hide negative outcomes.

### Phase D — Live Audit Trail
Log forks, hypothesis verdicts, pivots, and reverts live via [decision-audit-trail](../decision-audit-trail/SKILL.md) (never reconstructed post-hoc). Store in `<run-dir>/decisions.tsv` or `.audit/<task-slug>.tsv`; commit with the PR or deliverable bundle only when permanent repo auditability is warranted.

### Phase E — Whole-Change Verification & Handback
1. Freeze the final integrated commit/snapshot **before** Phase E runs; any code, test, or constraint edit invalidates prior verdicts and returns execution to Phase C.
2. Have the independent verifier rerun 100% of locked Phase A check IDs on the exact clean integrated revision (pairing [red-green-tdd](../red-green-tdd/SKILL.md), [impact-analysis](../impact-analysis/SKILL.md), and [adversarial-review](../adversarial-review/SKILL.md) per blast radius), recording per-ID executed/skipped counts and exit codes.
3. **Integrated Verdict Aggregation**: Any required check returning `NOT VERIFIED` -> **`NOT VERIFIED`**; zero failures with any missing/skipped/unrun required check -> **`INCONCLUSIVE`**; **`VERIFIED`** ONLY when 100% of locked check IDs pass on the final integrated revision.
4. Update `tris-state.md` (`Completed Units`, preserving real unresolved items in `Open Blockers`). **Only** after schema validation passes (all 8 ordered headings, `<= 6000` UTF-16 code units), 100% of required checks are `VERIFIED` on the final SHA, and `Open Blockers` is genuinely `None`, report completion. Otherwise continue with the next unit or record the blocker.
5. Return a concise handback summary (apply `prose-precision` if installed without altering commands, outputs, SHA, or paths): Phase A predicate & integrated verdict, final verified SHA, per-check-ID results, verified/reverted units, `tris-state.md` and decision trail paths, and open blockers/assumptions.
