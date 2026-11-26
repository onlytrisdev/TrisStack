---
name: adversarial-review
description: Run independent adversarial review against code, diffs, or designs where only execution-proven findings survive. Use for /adversarial-review, adversarial review, stress testing, or blind-spot hunting.
disable-model-invocation: true
---

# Adversarial Review

Adversaries try to break a change, service boundary, or design. **A finding survives ONLY when an execution run (command, failing test, repro script, or runtime probe) proves it.** Report verified findings, mandatory checklist coverage, and dropped claims cleanly; adversaries NEVER modify target files.

---

## Core Adversarial Rules

- **Rule**: Every surviving finding MUST include an exact executed command, target revision/hash, and observed failure output proving it breaks the stated behavioral Intent; adversaries run against a read-only target snapshot with isolated disposable fixtures; and all 6 backend attack vectors MUST be accounted for in `Coverage`.
- **Engineering Rationale**: Speculative static review floods teams with false positives, mutating shared files corrupts verification, and reporting `"no verified findings"` without vector coverage hides skipped checks.
- **Violation Smell**: Reporting unproven guesses, treating an author's own review as independent, allowing probes to mutate shared repo state, or emitting zero findings with uninspected attack vectors.
- **Verification Criterion**: Report records completed reviewer IDs and non-author verification provenance, both initial and independent re-run provenance (`revision/hash`, `cwd`, `exit code`, `observed` vs `expected`), full `1..6` `Coverage` status, and per-adversary `Dropped` counts/reasons.

---

## Workflow

### 1. Frame
- **Scope**: User-named files/endpoints/modules, a design spec, or the complete workspace delta enumerated across all four buckets: committed (`git diff <merge_base>...HEAD` when `HEAD` and `<merge_base>` exist), staged (`git diff --cached`), unstaged (`git diff`), and untracked files. If `HEAD` or a requested merge base does not exist, target an explicit snapshot or halt with `BLOCKED: missing baseline` rather than treating the diff as empty.
- **Intent**: Restate the exact behavioral contract from the user request, commit context, and (when `tris-mode` is active) `tris-state.md` in the Strict state/run directory resolved per the [state schema](../tris-mode/references/state-schema.md) (do not invent a path). Current operator instructions always override stale checkpoint text; if Intent remains ambiguous, clarify via Antigravity `ask_question` or the host confirmation prompt before spawning adversaries.

### 2. Start a fresh review
- Use a fresh read-only reviewer session or subagent that did not author the implementation. Use the model configured by the operator or session. If a choice is available, prefer higher reasoning for complex review and lighter models for quick scouts. A different model is optional. When `tris-mode` is active, start Line 1 with `Read <pluginRootPosix>/skills/tris-mode/worker.md and <pluginRootPosix>/skills/tris-mode/SKILL.md before anything else.`
- Pin the exact clean integrated commit SHA, or the frozen snapshot digest for snapshot or design review. Assign all applicable vectors to one reviewer or split them among independent reviewers. Complete the review based on executed coverage, not the number of reviewers.
- **Read-Only Target & Scratch Isolation**: Before running any probe, confirm that runtime enforcement (a read-only mount, filesystem ACL, OS sandbox, or isolated read-only target copy) actively blocks writes to all target files for the adversary and its child processes — never rely on `workspace: "inherit"` or clean-tree checks alone (treat clean-tree checks strictly as supplementary). Direct all repro scripts, test caches, build outputs, and disposable DB/port fixtures into private `adversarial-review-<slug>/<adversary>/` scratch under the resolved run directory using Windows `pwsh`/POSIX-safe commands; if runtime write-blocking or side-effect isolation cannot be confirmed, mark the probe `BLOCKED` and do not run it.

#### Mandatory Backend Attack-Vector Checklist (`1..6`)
Account for every vector as `TESTED` (command + evidence), `N/A` (scope justification), or `BLOCKED` (missing prerequisite):
1. **AuthN / AuthZ & Tenant Isolation Bypass**: Missing fail-closed checks, IDOR (`tenant_a` reading/mutating `tenant_b` ID), forged/expired token acceptance, privilege escalation, exposed internal routes.
2. **Concurrency, Race / TOCTOU & Double-Spend**: Parallel barrier probes exposing check-then-act gaps, missing optimistic CAS / row locks, lost updates, or non-atomic quota/balance mutations.
3. **Idempotency Replay & Retry Amplification**: Duplicate webhook/command replay executing side effects twice, conflicting payload acceptance on reused keys, unbounded retry amplification without jitter/circuit-breaking.
4. **Partial Failure & Transaction Rollback Gaps**: Outbound HTTP/RPC inside an ACID transaction, DB commit without outbox event (or consumer duplicate effect after commit-before-ACK crash), silent exception catches, leaked connections/locks.
5. **Boundary, Null, Encoding & Timezone Traps**: Empty/null/`max-int`/overflow, negative amounts, non-UTF-8/path traversal, DST/UTC/clock skew, pagination cursor drift.
6. **Schema & Wire Backward-Compatibility**: Destructive column/enum drops, non-nullable additions without `expand-and-contract`, breaking JSON/event renames across `N-1` / `N+1` payloads.

Drop unexecuted speculation, style/naming nits, and hypothetical concerns requiring unrelated future changes.

### 3. Verify & Deduplicate
- Preserve adversary repro scripts and input fixtures untouched until independent verification finishes.
- A fresh verifier session or subagent that did not author the implementation or the initial findings reruns every reported command on the same pinned target using a **fresh fixture copy** (recording revision/snapshot hash, `cwd`, fixture setup, exit status, and observed assertion output separately for both initial adversary run and verifier re-run) before cleaning scratch.
- Keep **only** findings whose deterministic re-run breaks the stated Intent (flaky probes without deterministic synchronization move to `Dropped` as `unreproducible`).
- **Design-spec traceability**: For unimplemented design specs, a counterexample survives ONLY by quoting both the spec's invariant clause and the spec clauses permitting every transition step (assumed steps become clarification questions, or `NOT TESTED` if no runnable model exists).
- Merge findings sharing one root cause, credit all discovering adversaries, and skip [parallel-bakeoff](../parallel-bakeoff/SKILL.md) Phases C/D/E. Hand off fixes downstream to `red-green-tdd` (or native test runner if absent), [impact-analysis](../impact-analysis/SKILL.md), `formal-logic-and-invariants`, and `decision-audit-trail` (optional).

---

## Output Contract

If `prose-precision` is present, apply it ONLY to narrative summaries while preserving commands, redacted outputs, IDs, and evidence paths verbatim; if absent, emit directly:
1. **Verdict and provenance:** `COMPLETE | INCOMPLETE | BLOCKED`, author and reviewer session or worker IDs, and exact tested commit SHA or snapshot digest.
2. **Intent**: Concrete behavioral contract tested and source of expected behavior.
3. **Coverage (`1..6`)**: Status (`TESTED | N/A | BLOCKED`) and evidence/justification for all 6 attack vectors (any applicable vector untested -> `INCOMPLETE`).
4. **Findings** (or `"no verified findings"` when all applicable vectors are `TESTED` and clear): Title & Vector, Root Cause (`file:line` or spec clause), Initial Run (`adversary ID`, `cwd`, `command`, `exit code`, `observed`), Independent Re-Run (`verifier ID`, `fresh fixture`, `exit code`, `observed vs expected`), and Discovering Adversaries.
5. **Dropped**: Per-adversary count of dropped claims and exact reason (unexecuted, non-intent nit, duplicate root cause, unreproducible, or failed re-run).
