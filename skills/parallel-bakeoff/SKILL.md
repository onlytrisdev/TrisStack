---
name: parallel-bakeoff
description: Run isolated competing candidates against a private rubric, cross-judge frozen outputs, and verify a coherent synthesis. Use for /parallel-bakeoff or contested non-trivial designs.
disable-model-invocation: true
---

# Parallel bakeoff

## A. Frame and preflight

Use the model configured by the operator or session. When the runtime offers a choice, use higher reasoning for architecture and verification and lighter models for quick scouts or boilerplate. The judge must be a fresh read-only session or subagent that did not author any candidate. A different model is optional. Use an external read-only judge only with operator approval and outside Antigravity Native Swarm.

| Lock before spawn | Required evidence |
|---|---|
| Task | Baseline revision/snapshot, exact deliverable, executable done predicate, stall/timeout limit. |
| Private rubric | SHA-256 and UTC timestamp; 3–6 criteria, scale, hard disqualifiers, aggregation, deterministic tie order and numeric epsilon (default 0). For backends consider invariants, concurrency/idempotency/TX, Ports, blast radius and reader load. Never share rubric details or path with writers or the board. |
| Seats | Reserve the independent judge first. Require at least two distinct candidates from isolated writers using different approaches or approach prompts; the models may be the same or different. Record candidate and judge session or worker IDs. |
| Coordination | Use the tris-mode kickoff, single-writer state and private snapshots in the run directory per the [state schema](../tris-mode/references/state-schema.md). Use Antigravity board/wait or the host completion wait and private handoff receipts. Pin receipts; backend/docs need no screenshots or narrator by default. |

## B. Fan out and freeze

1. Give every writer the same baseline, task, constraints and context; vary the approach brief, not the acceptance criteria. Isolate code in separate branches/worktrees or design outputs in separate private scratch files or subagents. Deny access to peer outputs and handoffs on every harness. Never paste candidates into a shared chat before blind grading. Require rationale and rejected alternatives privately; publish only candidate ID on completion.
2. On stall/quota loss discard partial work. Replace from pinned baseline in a clean tree; never switch models in a dirty seat. After a loss or replacement, and again before judging, confirm there are at least two accepted candidates and the judge did not author any of them. Replace cleanly or report BLOCKED.
3. Freeze each output as a read-only patch/snapshot with private provenance. Copy before killing seats; teardown can delete workspaces. Stop/freeze all writers before releasing rubric or judge prompts.

## C. Cross-judge

Pass all anonymized frozen snapshots and rubric together to a read-only reserved judge. Require scores per criterion, snapshot citations, disqualifiers and one recommended base. Single-spec critique is not comparative judging.

## D. Pick

Read every snapshot end to end; score independently using locked aggregation, resolve disagreements by probing the disputed invariants. Tie-break only between qualified totals within locked epsilon. Zero qualified → BLOCKED and reframe, even if everybody converged. Incompatible core assumptions → tighten framing and rerun, do not average.

## E. Graft

Hand-port ≤2 concrete improvements per losing candidate, preserving winning ownership and overall shape. Reject incompatible additions. Qualified consensus can skip grafts, never final verification.

## F. Verification Predicate

Have a fresh session or subagent that did not author the candidates or synthesis run **the exact Phase A done predicate** on the clean integrated commit SHA (or pinned digest for a snapshot-only deliverable), including applicable [impact](../impact-analysis/SKILL.md), TDD and [adversarial](../adversarial-review/SKILL.md) checks; do not credit candidate runs or planned tests. Freeze evidence (cwd, command, exit and observed assertions). Any edit invalidates prior gate; failure reopens E or A. Land/extract final outputs before disposing seats.

Report baseline/rubric SHA and timestamp, hard gates/tie rule, criterion scores and citations, independent reconciliation and judge and final verifier IDs, dropouts/provenance, selected and rejected grafts, final hash and done-predicate receipts. Apply prose review and decision trail when available; otherwise use a private synthesis record with the same fields. Tris-mode state carries only a compact synthesis pointer; workers do not edit it.
