# TrisStack engineering guide

Use this guide to route a task, maintain Strict state across harnesses, recover after compaction, and close work with evidence. TrisStack is **Antigravity-first** and **model-agnostic**, shipping 54 skills, 32 playbooks (including `autonomous-run.md` and `opening-a-pr.md`), 3 specialist agents, and [harness adapters](harness/README.md) for Antigravity, Claude Code, Cursor, Codex, and generic clients. For setup and quickstart, see the [TrisStack README](../README.md).

## Choose Lite or Strict before editing

1. Read the [mode skill](../skills/tris-mode/SKILL.md), the [worker contract](../skills/tris-mode/worker.md), and the playbook that matches the task. Outside Antigravity, read only your host's page in [docs/harness/README.md](harness/README.md) once per session. Use `/tris-help` (or your harness equivalent) if you need routing advice without starting execution.
2. Use **Lite** by default for changes without Strict risks. Reproduce the issue or pin the current behavior, then rerun the same observable check after the smallest fix. Lite does not require a state file or independent review.
3. Use **Strict** for auth, crypto, tenant isolation, persistence or migrations, concurrency or retries, events or caches, or release and audit work. Initialize state before editing or dispatching. Have a fresh independent verifier run the required checks on the exact clean integrated commit SHA. If risk increases during Lite work, escalate before the next edit or dispatch.

### Read the stack leaf for your change

The four core `SKILL.md` files are about 6–9.4 KB each. Start with the relevant portable rules, then load the playbook and reference material needed for the change. The [backend skill](../skills/backend-engineering/SKILL.md) covers contracts, data, reliability, and trust boundaries; the [stack matrix](../skills/backend-engineering/references/multi-stack-patterns.md) routes to examples under `skills/backend-engineering/references/`: [Python](../skills/backend-engineering/references/python.md), [TypeScript/Node.js](../skills/backend-engineering/references/typescript-node.md), [PHP](../skills/backend-engineering/references/php.md), [Java/C#](../skills/backend-engineering/references/java-csharp.md), or [Go](../skills/backend-engineering/references/go.md). Read more than one leaf only when the change crosses stacks.

Use [formal logic](../skills/formal-logic-and-invariants/SKILL.md) for input partitions and state transitions, [clean code](../skills/clean-code-from-day-1/SKILL.md) to keep domain logic separate from I/O, and [domain modeling](../skills/oop-and-domain-modeling/SKILL.md) to make ownership and invariants explicit.

## Maintain Strict state

The coordinator or sole owner resolves and writes `tris-state.md` using the single authoritative resolver in the [state schema](../skills/tris-mode/references/state-schema.md): Antigravity uses `<artifactDirectoryPath>/tris-state.md` (or `~/.gemini/antigravity/brain/<conversationId>/tris-state.md` when only a valid conversation ID exists), while other harnesses use an operator-supplied persistent run directory or `<target-workspace>/.trisstack/runs/r-<uuid>/tris-state.md`. Without a valid writable location, report persistence as `BLOCKED`. Workers report receipts and blockers; they do not edit the state file.

Use the eight H2 headings **Goal**, **Active Playbook**, **Domain Data Shape**, **State Transitions**, **Invariants**, **Verification Predicate**, **Open Blockers**, and **Completed Units** exactly once, in order. Update the file when you verify a unit, change the playbook or a transition, or find or resolve a blocker. Write `None` under **Open Blockers** only when the work is clear.

## Recover context after compaction

### Antigravity hook recovery

Lead with `/tris-mode` to start mode work. `SessionStart` reminds you to read the mode skill and worker contract if the request starts with that command or live state exists. Leading `/tris-help` leaves `SessionStart` silent and gets only read-only guidance from `PreInvocation`, even if the session already has state. Mentioning either command in prose does not activate it.

`PreInvocation` scans the last 2 MiB of the transcript and checks one preceding byte to keep a complete first record or discard a partial one (refusing symlinks on transcript and state reads). Within that scanned window, it uses recorded runtime anchors to avoid repeating them in the same compaction window (in a long Lite session without `tris-state.md` whose earlier trigger/anchor scrolls past 2 MiB, leading `/tris-mode` re-anchors cleanly). The anchor includes up to 6,000 UTF-16 code units from live `tris-state.md`. After compaction, it also includes excerpts from up to two playbooks and six principles read before that compaction and not reread since. The hook never writes state. Read the live file when the snapshot is stale or truncated.

### Manual resume on other harnesses

Non-Antigravity harnesses do not run `hooks.json`. After compaction or when resuming a session, manually read in order: (1) current operator goal, (2) the pinned `tris-state.md` path, (3) the active playbook, (4) open blockers, and (5) the exact tested commit SHA. Never synthesize fake transcripts or hook anchors.

## Coordinate parallel work

Use any model configured by the operator or session. If the runtime offers a choice, use higher reasoning for complex architecture and verification and lighter models for quick scouting or boilerplate. For Strict work and parallel slices, use a fresh session or subagent that did not author any of the implementation in scope. A different model is optional and never a prerequisite.

1. Start every worker prompt with the following lines. Substitute the resolved POSIX plugin root readable by the worker and the task objective:

   ```text
   Read <pluginRootPosix>/skills/tris-mode/worker.md and <pluginRootPosix>/skills/tris-mode/SKILL.md before anything else.
   Goal: <objective>
   ```

2. Give writers disjoint files (in separate worktrees or isolated workspaces) and require a ref and commit SHA at handoff. Record author and verifier session or worker IDs, the exact tested SHA, and executed results. The base revision does not count.
3. **Antigravity native board:** reference board posts by `#seq`, use `[done]` only for verified work and `[blocked]` with the unmet predicate, and wait for Reactive Wakeup instead of polling (`PreInvocation` warns after two consecutive polling turns involving `read_board` or list/status calls to `manage_subagents` or `manage_task`; a non-polling turn resets the count).
4. **Other harnesses:** return structured completion receipts directly via the host's subagent result or chat reply per [docs/harness/README.md](harness/README.md). Missing boards or hooks never block Lite work or justify inventing evidence.

Close work with receipts from the exact integrated revision. Report unrun checks and outstanding blockers instead of claiming completion.

## Verify package contracts without claiming live dispatch

Run the built-in doctor from the repository or installed checkout root:

```bash
# Antigravity (checks live ~/.gemini/config/plugins/trisstack mirror too)
node scripts/trisstack_doctor.mjs --json

# Package-only or another harness (claude-code | cursor | codex | generic)
node scripts/trisstack_doctor.mjs --harness cursor --json
```

Local smoke checks exercise `SessionStart` and `PreInvocation` directly via Node.js and validate package manifests and links. They do not prove live Antigravity dispatch or live third-party host discovery. Unexpected hook errors emit a sanitized diagnostic on stderr and return `{}` on stdout. Do not treat historical receipts or static skill coverage as proof for a new revision.
