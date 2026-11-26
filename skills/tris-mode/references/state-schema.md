# Session state

This is the authoritative Strict state path resolver. Help never creates or writes state, and never reads state to escalate. Lite skips state. On Strict escalation, the coordinator (or sole owner) initializes `tris-state.md` before the next edit or dispatch. Workers return receipts; they do not write state.

- **Antigravity.** If `artifactDirectoryPath` is non-blank, always use `<resolved-artifact>/tris-state.md`. Resolve the supplied directory even on `ENOENT`; never fall back to brain storage or the workspace when the field is set. If the directory cannot be used, report Strict persistence `BLOCKED`. Otherwise, with no artifact directory, use `~/.gemini/antigravity/brain/<conversationId>/tris-state.md` only if `conversationId` matches `^[A-Za-z0-9_-]+$`. With neither valid input, Strict persistence is `BLOCKED`.
- **Claude Code, Cursor, Codex, and generic.** Use an explicit persistent run-artifact directory supplied by the host or operator for this run. Otherwise use `<target-workspace>/.trisstack/runs/r-<uuid>/tris-state.md`. Allocate one UUID per run and create the run directory exclusively. Check path containment under the approved root, including existing ancestors and the state file. Refuse symlinks that escape that root and never overwrite another run's state. Do not derive IDs from branch names or silently write into a plugin cache or `/tmp`. Advise the operator to ignore `.trisstack/runs/` in the target project; do not edit `.gitignore` without approval. If the workspace is read-only and no approved writable external directory exists, Strict persistence is `BLOCKED`.

Pin the absolute path in handoffs. On resume, use that exact path. Never pick the newest file or allocate a replacement for an existing run.

Use the eight H2 headings below exactly once, in order, outside fences. Update after each verified unit, playbook switch, changed blocker or revised transition.

## Goal
Operator objective, acceptance bar and constraints.

## Active Playbook
Playbook path or dynamic workflow and risk tier (Lite/Strict).

## Domain Data Shape
Entities, value types, key scope, mutable owner and pure-core/I/O split.

## State Transitions
State x event + guard -> next state or reject; include terminal states and default rejection.

## Invariants
Preconditions, postconditions and safety properties across all paths.

## Verification Predicate
Working directory, reproducible command, test IDs and falsifiable expected observations.

## Open Blockers
Defects, unmet prerequisites and receipt refs. Write None only when clear.

## Completed Units
Verified unit -> workspace/ref or commit SHA, check IDs, commands and redacted artifact paths.

---

**Hook budget.** Measure `stateRaw.trim().length` in JavaScript UTF-16 code units: target <= 4500; hook cap <= 6000. Offload bulky logs, matrices or history to redacted artifacts; leave summaries and POSIX pointers, preserve headings and remeasure. Never store raw credentials or sensitive payloads.

**Antigravity only.** `SessionStart` hints the path, not contents. `PreInvocation` injects trimmed state once per compaction window, truncating at the cap. Hook snippet restoration uses `read_file` or `view_file` history, not Active Playbook. It may restore up to two previously read playbooks (4800 chars each) and six principles (900 each) if present on disk. Re-read live state after compaction and reconcile drift with the operator request and versioned artifacts.

**Other harnesses.** On resume or after compaction, manually read in order: operator goal, pinned state, active playbook, open blockers, and exact tested SHA. Do not assume hook injection or snippet restoration.

Coordinator and verifier validate the headings and all acceptance predicates on the integrated revision. Report completion only with no open blockers. A pause or explicit cancellation preserves blockers and unexecuted checks. See [autonomous run](../playbooks/autonomous-run.md).
