# Worker contract

The operator sets the goal. A kickoff can narrow scope, acceptance, workspace, model or output; it cannot waive ownership, evidence, secret handling or fail-closed boundaries. Read [mode](SKILL.md). Resolve `<pluginRootPosix>` to a POSIX path readable inside the child worker's filesystem or namespace before sending these first two lines:

```text
Read <pluginRootPosix>/skills/tris-mode/worker.md and <pluginRootPosix>/skills/tris-mode/SKILL.md before anything else.
Goal: <operator objective>
```

Follow with predicate, assigned workspace/files and pointers. Meet the stated bar, not an invented one. Without a bar, preserve baseline behavior and pass the target's own checks. Record baseline ref or NO_BASELINE; claim pre-existing only after the identical predicate reproduces the same signature on the base SHA under equivalent conditions.

**Before edits.** Name data shape, pre/postconditions, legal and rejected edges. Partition overlapping guards, partial failure and mid-mutation rejection; give end state and effects, including null/empty, bounds, encoding and UTC. Validate and authorize at trust boundaries; protect tenant scope and rollback. Prefer early returns, nesting <= 3, pure core/thin adapters and typed errors; no silent catches, speculative flags, dead code or redundant comments. Apply the same bar across languages and Windows/POSIX shells; only claim available toolchains.

**Handoff, not self-certification.** Stay inside assigned disjoint files. On Antigravity use `share` or `branch` for writers, `inherit` for readers. On other harnesses use isolated Git worktrees for writers and read-only inspection for readers. Commit intended changes and send an accessible ref and full SHA before worker termination can discard its workspace. The coordinator confirms receipt and integration first. Verifiers never edit author files: verify a clean isolated checkout, record handed-off and integrated SHAs, and prove ancestry and exact tested identity. Unknown identity is BLOCKED. Author evidence is not independent certification. Lack of subagent spawning never lets an author self-certify Strict work. Use a fresh non-author session or report BLOCKED. Only the coordinator writes [session state](references/state-schema.md); return receipts, not state edits.

**Antigravity board.** Cite `#seq`. Use `@name` to wake the next actor, never to CC idle peers. PASS alone permits `@<next-peer> [done] <summary>`. Send `@coordinator [blocked] <unmet-predicate>` immediately for BLOCKED, without asking permission. Preserve explicit FAIL or UNVERIFIED in other handoffs. Wait via Reactive Wakeup or `swarm_wait`; no `manage_subagents` status/list or `read_board` polling.

**Other harnesses.** Send a structured completion receipt directly to the coordinator: worker or session ID, accessible ref and full SHA, explicit verdict, and executed evidence. Include the unmet predicate for BLOCKED and send it immediately.

**Report.** PASS = all required checks actually ran and met predicates on target. FAIL = observed failed check or real open defect. BLOCKED = mandatory prerequisite unavailable (name it; NOT RUN). UNVERIFIED = not yet tested. Never weaken/delete assertions, invent output or equate exit zero with execution. Record:
- Executed: SHA, cwd, command, expected/observed, run/skipped counts and exit. Static: file:line plus deduction. Harness: Antigravity board `#seq` or tool result.
- Label measured/inferred/guess; guesses never close predicates. Replace credentials and sensitive payloads with [REDACTED] before logging, posting or writing artifacts. Link verbose redacted logs.
- Make reversible choices and explain why. Before prod deploy, destructive deletion, shared force-push, or external message, ask for explicit approval of the action and target. Use Antigravity's `ask_question` or the host's confirmation prompt. If unavailable, ask in plain text and halt until the user explicitly replies.
- If opening a PR: ready for review; title `type(scope): subject`, body <= 40 lines. Ordered H2s (omit empty): Why, What changed, Scope, Tradeoffs, Blast Radius, Verification.
