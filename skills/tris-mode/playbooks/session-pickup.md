# Session Pickup Playbook

## Choose the pickup mode

1. **Single-checkpoint resume.** Use the protocol below for one branch, worktree, compaction, active run or pause checkpoint. Keep the original risk tier unless the scope changes.
2. **Cross-session recall.** Bound the lookup by repo, topic and time window. Cross-check old PRs, branches and reverts against live HEAD and worktree state. Separate current facts from historical or unverified claims. Do not resume an old run on the strength of a recap.
3. **User catch-up.** Read only. Report only what changed since the user's last message and every waiting decision, each with a recommendation, evidence and risk. Do not start jobs, rerun checks, edit or update state.

> **Compaction Notice**: If `... [truncated at 4800 chars; full file:` appears, read `Source:` from disk (not `cwd`-relative) for Zone 2 links, 6-stack matrix, and recovery table.

## Decision Tree & Non-Negotiables

- **A — Compaction (`checkpointCount > 0`)**: On Antigravity the first window anchor may inject state (`<= 6000`) + prior-read playbooks (`<= 2`, `<= 4800`) and principles (`<= 6`, `<= 900`); later turns fast-path. Re-read canonical files anyway.
- **B — Cold-Start / Branch Switch**: Resolve required state -> read-only Git audit -> `start` row -> `## Goal` -> baseline.
- **C — Interrupted execution**: Recover the next unit from the checkpoint. Reconcile the plan and worker handoff receipts only for a run with parallel workers (otherwise N/A; no polling).
- **D — Missing Prerequisite**: Required state path unresolved or unreadable, or required SDK missing: `BLOCKED`. Handoffs are evidence only.

## Single-checkpoint pickup protocol (1–6)

1. **Resolve Mode & State**: Read [tris-mode](../SKILL.md), [worker](../worker.md), [state-schema](../references/state-schema.md). Resolve the required state pointer there; use handoff receipts as evidence, not as replacement state. Lite alone does not require state. On confirmed `ENOENT` in Branch B, initialize required state with 8 headings via `wx`/`O_EXCL`; on read error -> `BLOCKED`. When state applies, verify `stateRaw.trim().length <= 6000` (`<= 4500` target) and 8 ordered headings outside fences. Reconcile `## Goal` vs prompt (only for irreversible ambiguity, use Antigravity `ask_question` or the host confirmation prompt).
2. **Audit Git & Log Start**: Run `is-inside-work-tree`, `HEAD` (`NO_BASELINE` if unborn), `status --porcelain=v1`, `branch -vv`, `stash list`, `worktree list --porcelain`, and test existence of `--git-path` sentinels (`MERGE_HEAD`, `REBASE_HEAD`, `rebase-merge`/`apply`, `CHERRY_PICK_HEAD`, `BISECT_LOG`, `sequencer`). **Pre-mutation**, if `decisions.tsv` applies, check header/trailing `\n` (`decision-audit-trail`) and append `start` (`0` or `#row 1..N` + `ts`, run/session ID, initial `HEAD`). Resolve ops without `reset --hard`/unapproved drops (save staged+unstaged+untracked dirt via stash/patch). For `pause-safely.md`, read kind+base first: verify WIP commit ancestry, or match base before `--reverse --check` vs `--check` on `pause-<slug>.patch`.
3. **Reconcile parallel workers (if any)**: On Antigravity Native Swarm, read `plan.json` and `read_board{since:0}` once; after `swarm_wait` consume only new `#seq` deltas. Otherwise use the host completion wait and direct handoff receipts. Before retiring any writer, require its quiesce acknowledgment, dirty status, durable external ref and `git merge-base --is-ancestor <handoff> <integrated>` (live unpreserved -> keep + `BLOCKED`; already vanished -> `UNVERIFIED`). On dispatch, use configured models and require resolved Line 1 (`<pluginRootPosix>`) + Line 2 (`Goal:`).
4. **Re-Verify Baseline**: Probe target SDKs; stop ONLY run-owned PIDs/ports and use fresh temp DBs or SQLite close/checkpoint (never delete unowned WAL/locks; uncertain -> `BLOCKED`). Re-run pinned checks (state predicate and latest completed units when applicable) without weakening tests; require every expected test ID/check green (`0` unapproved skips; `run > 0` insufficient), log per-check SHA/snapshot + `[REDACTED]` paths, and classify `PASS | FAIL | BLOCKED | UNVERIFIED` (`pre-existing` needs base-SHA repro).
5. **Re-Hydrate Context**: Re-read active playbook, `principle-*`, and domain skills (Zone 2) before editing `Domain Data Shape` / `Invariants`.
6. **Resume and verify**: Coordinator updates required state (target <= 4500; externalize logs), then resumes the next unit or follows [pause-safely](pause-safely.md). Close only when the state schema validates, all predicates pass on `final_sha`, `Open Blockers` is `None`, and required receipts from a fresh non-author verifier session and the auditor match that revision.

## Failure Modes & Output Contract

- **Pickup Report**: `prose-precision` summary: (1) `HEAD`, branch, worktree, state UTF-16 + 8 headings and `decisions.tsv` start row when applicable; (2) Drift; (3) Matrix (`Check | Toolchain | SHA/Snapshot | cwd | Command | Expected IDs & Counts | Exit | Verdict | Evidence`); (4) Next unit or `Open Blockers`.

---

## Companion Links (Zone 2 Reference)

- Playbooks: [pause-safely](./pause-safely.md), [autonomous-run](./autonomous-run.md)
- Skills: [decision-audit-trail](../../decision-audit-trail/SKILL.md), [red-green-tdd](../../red-green-tdd/SKILL.md), [adversarial-review](../../adversarial-review/SKILL.md), [adaptive-workflow](../../adaptive-workflow/SKILL.md), [backend-engineering](../../backend-engineering/SKILL.md), [formal-logic-and-invariants](../../formal-logic-and-invariants/SKILL.md), [clean-code-from-day-1](../../clean-code-from-day-1/SKILL.md), [oop-and-domain-modeling](../../oop-and-domain-modeling/SKILL.md), [prose-precision](../../prose-precision/SKILL.md)
- Principles: [principle-preserve-coordinator-context](../../principle-preserve-coordinator-context/SKILL.md), [principle-gate-incremental-units](../../principle-gate-incremental-units/SKILL.md), [principle-verify-executed-behavior](../../principle-verify-executed-behavior/SKILL.md), [principle-resolve-causal-origin](../../principle-resolve-causal-origin/SKILL.md), [principle-falsify-failed-assumptions](../../principle-falsify-failed-assumptions/SKILL.md)
- Agents: [tris-verifier](../../../agents/tris-verifier.md), [tris-comment-auditor](../../../agents/tris-comment-auditor.md)

## Multi-Stack Workspace & Toolchain Recovery Matrix

> Probe the target host. Mark absent required SDKs `BLOCKED` and unexecuted checks `NOT RUN`.

| Stack / Environment | Toolchain & Lockfile Checks | Stale Cache / Orphan Cleanup | Baseline Verification Command |
|---|---|---|---|
| **Python 3.14+** | `python --version`, `.venv` active path, `pyproject.toml`/`requirements*.txt`/`uv.lock` parity | Clear stale `.pytest_cache` after verifying run ownership; use isolated temp DBs or close/checkpoint SQLite (never delete unowned WAL) | `python -X utf8 -m pytest -q` (or `unittest`) |
| **TypeScript / Node.js v26+** | `node --version`, `package-lock.json`/`pnpm-lock.yaml` vs `node_modules` | Rebuild stale `dist/` before testing; stop ONLY confirmed run-owned listeners (`Get-NetTCPConnection` / `ss -ltnp`) | `tsc --noEmit` + `node --test` |
| **Go 1.22+** *(static spec when SDK absent)* | `go version`, `go.mod`/`go.sum` cleanliness (`git diff`), `GOWORK` check | Bypass cached test results (`-count=1`) on every pickup | `go test -count=1 ./...` |
| **PHP 8.3+** | `php --version`, `composer.lock` vs `vendor/autoload.php`, `composer validate --strict` | Clear run-owned `.phpunit.result.cache` and CLI/FPM OPcache artifacts | Explicit scoped files `php -l <file>` (count + failures) + `php -d zend.assertions=1 vendor/bin/phpunit` |
| **Java 17+** | `java --version` (`-version`), `mvn -v` or `./gradlew --version` / `.\gradlew.bat --version` | Clear run-owned `target/`/`build/` after package moves; run `--stop` ONLY against a verified run-exclusive `GRADLE_USER_HOME` (else leave untouched; `BLOCKED` if locked) | `mvn test` / `./gradlew test` |
| **C# .NET 8+** *(static spec when SDK absent)* | `dotnet --version`, `packages.lock.json` restore (`--locked-mode`) | Rebuild `obj/`/`bin/` cleanly (`--no-incremental`) post branch switch | `dotnet build --no-incremental` + `dotnet test` |
| **Windows `pwsh` vs POSIX** | `Get-Process` run-owned file locks, `core.autocrlf` vs LF (`\n`) protocol bytes, `@' ... '@` here-strings | Verify `+x` bits on POSIX hooks/scripts; release ONLY confirmed run-owned PIDs/ports | Cross-shell fixture parity (LF `0x0a` bytes + spaced-path quoting; `NOT RUN` if one shell absent) |

## Detailed Failure Modes & Recovery Table

| Failure Mode | Detection Signal | Required Recovery Action | Forbidden Shortcut |
|---|---|---|---|
| **Truncated, Missing, or Unreadable `tris-state.md`** | `stateRaw.trim().length > 6000` UTF-16, `... [truncated at 6000 chars`, missing headings, `ENOENT`, or read error | Re-read full file from disk; init via `wx`/`O_EXCL` only on confirmed `ENOENT` with valid path root; report `BLOCKED` on read error or absent canonical paths; offload bulky logs (`<= 4500`) | Overwriting unreadable files, inventing ad-hoc paths, or dropping headings |
| **Stale `PASS` in `Completed Units`** | Claimed unit fails on live `HEAD` or dirty worktree | Evict from `Completed Units`, record `FAIL`, test identical predicate on base SHA before labeling `pre-existing` | Trusting prior session notes without re-running |
| **Dirty Crash Worktree, Rebase, or Patch Conflict** | `git status --porcelain=v1` non-empty, existing sentinel (`MERGE_HEAD`/`REBASE_HEAD`/`rebase-merge`/`rebase-apply`/`sequencer`), or patch state conflict | Preserve staged+unstaged+untracked crash dirt via stash/patch; read checkpoint kind + base SHA first; verify WIP commit or `--reverse --check` vs `--check` on `pause-<slug>.patch` | Running `git reset --hard`, `git clean -fd`, creating bare `HEAD` branch only, or double-applying patches |
| **Orphaned Parallel Worker** | Missing/unmerged slice in the run plan or handoff receipts | Quiesce live writer; confirm durable external ref + `git merge-base --is-ancestor <handoff> <integrated>` before `kill` (live unpreserved -> keep + `BLOCKED`; already vanished -> `UNVERIFIED`) | Calling `kill` before durable ref + ancestry verification |
| **Stale completion evidence** | Prior summary or review receipts do not match the current integrated SHA | Re-run missing checks and obtain required verifier and auditor receipts on `final_sha` | Treating earlier completion as proof for the current revision |
| **Absent SDK or Uncertain Resource Ownership** | `<tool> --version` missing/non-zero, or lock/PID/WAL ownership unverified across worktrees | Mark absent required SDK `BLOCKED` / optional `NOT RUN`; leave unowned PIDs/ports/WAL untouched (`BLOCKED` if blocking) | Fabricating `go test`/`dotnet test` or deleting unowned WAL/PIDs |
