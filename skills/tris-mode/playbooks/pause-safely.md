# Pause Safely

Checkpoint code, owned resources, and `tris-state.md` on pause/handoff.

## Trigger & Routing

- **Use When**: Explicit pause, stop-for-now, handoff checkpoint request, unresolved blocker, or required irreversible-action approval.
- **Anti-Trigger**: Do not pause merely because a unit finished during `"keep going"`, `"don't stop"`, `"continue"`, unattended runs. Resume: `session-pickup.md`; done: `shipping-and-release.md`.
- A pause is not cancellation. Preserve open blockers and failed or unrun checks in either case; report cancellation only if the operator explicitly requests it.

## Invariants

- Read [tris-mode](../SKILL.md), [worker](../worker.md), [state-schema](../references/state-schema.md), [decision-audit-trail](../../decision-audit-trail/SKILL.md), `prose-precision`.
- **Destination Gate**: Resolve the Strict state pointer (`statePath`) per [state schema](../references/state-schema.md); set `artifactRoot = dirname(statePath)`; check writability pre-mutation (`BLOCKED` if absent/unwritable; never `/tmp/`).
- **State Budget** (`principle-partition-mutable-ownership`, `principle-preserve-coordinator-context`): Single-writer atomic swap + read-back (`tris-state.md`): 8 unique ordered `##` headings outside fences, `stateRaw.trim().length <= 6000` UTF-16 (`<= 4500` target).
- **No Destructive Ops**: Never `git checkout -- <path>`, `git reset --hard`, unapproved `git push`, PR open/merge, DB drop. Revert only baseline-proven owned edits (else `partial_edit` in `Open Blockers`). Touch only owned resources.

## Ordered Steps (1-6)

1. **Check intent and paths**: Record the reason for pausing or the explicit cancellation. If an irreversible action is pending, record the exact action and target and checkpoint without performing it. Require affirmative operator confirmation before executing it (`ask_question` on Antigravity or the host confirmation prompt). Verify `statePath` and `artifactRoot` are writable before mutation; mint a unique `<slug>`.
2. **Stop Dispatch & Quiesce Children**: Halt dispatches; cancel non-writer timers/polls. Before retirement on any host, require a handoff receipt from every writer: quiesce acknowledgment, dirty status, final SHA and durable external ref. Verify the ref (`merge-base --is-ancestor` if integrated). For Antigravity `native_swarm`/`invoke_subagent` writers use the native handoff; otherwise collect direct receipts. Keep unacknowledged or unpreserved writers alive (`BLOCKED`).
3. **Checkpoint Code & Verify Recovery**: Pre-selection, check owned paths/contents; if mixed-owned or secret-unsafe, leave `HEAD`/index/source untouched + `BLOCKED` (path only; no blob/copy). Redact `[REDACTED]`. Select `checkpoint_kind`:
   - `no_owned_delta`: Record `base_sha` (`HEAD` | `NO_BASELINE`) + `git status --porcelain=v1`; skip empty commits/patches.
   - `wip_commit`: Check index vs tree on owned paths; if distinct staged+unstaged edits or `NO_BASELINE`, use `patch_bundle`. Else at repo root run `git --literal-pathspecs` (`add` untracked + `commit --only -- <repo_rel_owned...>`, `wip: pause <slug> at <unit>` + failed/unrun), never pre-staged unowned; verify tree hashes.
   - `patch_bundle`: `base_sha` (`HEAD` | `NO_BASELINE`). At repo root run `git --literal-pathspecs diff [--cached] --binary -- <repo_rel_owned...>` (separate args), reject uninventoried pre-write, `wx`/`O_EXCL`-create `<artifactRoot>/pause-<slug>.patch` + `<artifactRoot>/pause-<slug>-bundle/` (deletions, untracked, manifest; never clobber). Per diff (`--cached`, unstaged), run `git apply --check` on nonempty against its preimage (empty ok iff that component delta is 0) + bundle-only scratch restore (`base_sha`/empty) matching index+tree paths/hashes (else `BLOCKED`).
4. **Teardown Owned & Verify**: Rollback/close owned DB tx/pools/WALs, stop owned PIDs/ports, delete manifest scratch only, keep unknown (`Open Blockers` if blocking), check postconditions.
5. **Finalize State & Read Back**: `wx`/`O_EXCL`-create `<artifactRoot>/pause-resume-<slug>.md` (+ `decision-audit-trail` `#row` if active); ONLY post-Steps 3-4 + resume, backup prior `tris-state.md` (`ENOENT` if absent), verify temp + swap + re-read (next: `session-pickup.md`, `VERIFIED` vs `UNVERIFIED`/`NOT RUN`, `principle-verify-executed-behavior`). On failed re-read, restore+verify prior/`ENOENT` (`BLOCKED`); if restore fails, `BLOCKED` + backup path.
6. **Emit Pause Reply**: Report `PAUSED | CANCELLED_AND_CHECKPOINTED | BLOCKED`, `checkpoint_kind`, `base_sha`, SHA/bundle proof, `git status`, handoff receipt paths (including child refs/quiesce), teardown, `statePath` `.length` + 8 headings, `Open Blockers`, `session-pickup.md` cmd. `PAUSED`/`CANCELLED_AND_CHECKPOINTED` only after checkpoint, teardown and read-back succeed; otherwise report `BLOCKED`.

> **Compaction Notice**: If `... [truncated at 4800 chars; full file:` appears, read `<pluginRootPosix>/skills/tris-mode/playbooks/pause-safely.md` for Zone 2.

---

## Zone 2: 6-Stack Owned Teardown & Failure Recovery

*(Probe runtime availability dynamically via `<tool> --version` or mark `NOT PROBED`; select teardown strictly from the session's active resource inventory. Authoring host provides `Python`, `Node.js`, `PHP`, `Java`; `Go` and `.NET SDK` are absent on authoring host — never fabricate unrun teardown or test passes.)*

| Stack / Mode | Owned-Resource Identity Gate | Verified Teardown & Postcondition |
|---|---|---|
| **Python 3.14+ / PHP 8.3+** | Recorded DB connection/PID, session temp WAL/cache path, venv/PHP server PID | Rollback/close `sqlite3`/SQLAlchemy/PDO tx; close SQLite before checkpointing session-owned WAL; stop confirmed session PIDs; confirm port closed |
| **TypeScript / Node.js v26+** | Recorded `node --watch` / server PID + cwd/cmdline | Recheck PID identity, stop process, confirm listener absent; record `dist/` vs source SHA skew |
| **Go 1.22+** *(spec when SDK absent)* | Recorded test-server context / session PID | Cancel server contexts, stop confirmed session PIDs, note `go.mod`/`go.sum` state |
| **Java 17+ / C# .NET 8+** *(SDK absent -> probe)* | Manifest-listed scratch `.class`/`bin`/`obj` paths; run-exclusive `GRADLE_USER_HOME` | Remove only manifest-listed scratch outputs (never shared build dirs); `--stop` only run-exclusive Gradle home; verify build/dir state |
| **Failure Recovery** | Mixed dirt / unborn Git / unacked child / state `>6000` / failed teardown | Preserve mixed bytes (`Open Blockers`); `NO_BASELINE` + manifest; keep unacked writer (`BLOCKED`); offload bulk logs; report `BLOCKED` on failed check |
