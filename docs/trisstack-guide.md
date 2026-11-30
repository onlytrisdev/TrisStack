# TrisStack engineering guide

Use this guide to route a task, maintain Strict state across harnesses, recover after compaction, and close work with evidence. TrisStack is **Antigravity-first** and **model-agnostic**, shipping 59 skills, 32 playbooks (including `autonomous-run.md` and `opening-a-pr.md`), 3 specialist agents, and [harness adapters](harness/README.md) for Antigravity, Claude Code, Cursor, Codex, and generic clients. For setup and quickstart, see the [TrisStack README](../README.md).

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

## Process and docs

When a workflow step needs planning, decision logging, writing polish, recurrence prevention, retrospective mining, or installation checks, open the matching skill directly:

- [adaptive-workflow](../skills/adaptive-workflow/SKILL.md) — synthesize an auditable custom playbook when no single narrow playbook fits.
- [decision-audit-trail](../skills/decision-audit-trail/SKILL.md) — log pivots, reverts, and key decisions to a 6-column `decisions.tsv`.
- [prose-precision](../skills/prose-precision/SKILL.md) — strip filler and unsupported claims from replies and write-ups.
- [engineering-docs](../skills/engineering-docs/SKILL.md) — draft or review RFCs, ADRs, runbooks, API contracts, and migration docs.
- [mistake-proofing](../skills/mistake-proofing/SKILL.md) — encode recurring engineering defects structurally in types, lints, tests, or hooks.
- [session-retrospective](../skills/session-retrospective/SKILL.md) — mine a finished session transcript for durable skill or check improvements.
- [setup-trisstack](../skills/setup-trisstack/SKILL.md) — inspect installation health, SDKs, harness contracts, and workspace verification setup.

## Forcing lenses

Forcing lenses apply an extreme constraint to push first-principles redesign, consolidation, formal rigor, or falsifiable experimentation without changing the risk tier or relaxing any verification gate. **Agents are allowed to miss an extreme stretch target when real constraints block it; they are never allowed to redefine the target to claim a fake pass.**

| Natural prompt | Skill | Pair with / do not confuse with | Required receipt |
| --- | --- | --- | --- |
| *"make this 100x faster"* | [`100x-speedup`](../skills/100x-speedup/SKILL.md) | Pairs with [perf-issue](../skills/tris-mode/playbooks/perf-issue.md), [hillclimb](../skills/tris-mode/playbooks/hillclimb.md), and [benchmark-vetting](../skills/benchmark-vetting/SKILL.md) (owns timing validity). Use `perf-issue` alone for ordinary latency regressions. | Baseline `T0`, target `T0/N` + pre-registered CI rule, lower bound `L` + assumptions, evaluated mechanism(s) (or single viable option + eliminating bound), vetted manifest, separate comparative vs target verdict (`MET/MISSED/NOT EVALUATED`). |
| *"delete half the codebase without breaking anything"* | [`radical-simplification`](../skills/radical-simplification/SKILL.md) | Pairs with [refactoring](../skills/tris-mode/playbooks/refactoring.md), [impact-analysis](../skills/impact-analysis/SKILL.md), and [principle-prune-dead-paths-first](../skills/principle-prune-dead-paths-first/SKILL.md). Use `refactoring` alone for routine renames/cleanup. | Fixed SHA + pinned tool versions and config/exclusion hashes + net maintained production SLOC denominator, file reconciliation, eliminated duplication groups, pre/post parity table, retained justification + target verdict. |
| *"turn every bug we've ever fixed into a property test"* | [`bugs-to-properties`](../skills/bugs-to-properties/SKILL.md) | Pairs with [red-green-tdd](../skills/red-green-tdd/SKILL.md), [executable-property-checks](../skills/executable-property-checks/SKILL.md), and [mistake-proofing](../skills/mistake-proofing/SKILL.md). Single historical bugs qualify immediately. | Corpus range + inaccessible sources, separate `mapped / in_scope` and `control_verified / in_scope`, per-incident `fix -> property -> historical/surrogate/same-fix-backport/unverified -> witness/seed -> restored PASS`. |
| *"find all implicit invariants, formally prove them or find counterexamples"* | [`invariant-hunt`](../skills/invariant-hunt/SKILL.md) | Pairs with [formal-logic-and-invariants](../skills/formal-logic-and-invariants/SKILL.md), [executable-property-checks](../skills/executable-property-checks/SKILL.md), and [adversarial-review](../skills/adversarial-review/SKILL.md). Unlike `adversarial-review`, keeps `UNPROVEN` entries visible. | Bounded survey scope + unsurveyed surfaces, ledger classifying every item as `COUNTEREXAMPLE FOUND [model\|implementation]`, `PROVEN [scope]`, or `UNPROVEN` with exact gap. |
| *"be empirical"* / *"prove empirically"* | [`empirical-engineering`](../skills/empirical-engineering/SKILL.md) | Works even without code edits, competing prototypes, or prior failed fixes. Delegates timing protocol to [benchmark-vetting](../skills/benchmark-vetting/SKILL.md). | Pre-registered `claim (descriptive\|causal) -> competing_hypothesis -> discriminating_prediction -> sample/stopping plan -> baseline/control -> intervention -> all_raw_observations -> verdict (SUPPORTED IN SCOPE / REFUTED / INCONCLUSIVE / NOT RUN) + limits`. |

## Standard skill chains

To prevent agents from stopping after a single skill or forgetting downstream verification, follow these canonical chains whenever a task enters `/tris-mode` (keep Lite edits light—only invoke forcing lenses when risk, hot-path/scale goals, regressions, or explicit prompts warrant them):

1. **Build API / Service Feature:** [backend-service-feature](../skills/tris-mode/playbooks/backend-service-feature.md) → [backend-engineering](../skills/backend-engineering/SKILL.md) (+ stack leaf) + [formal-logic-and-invariants](../skills/formal-logic-and-invariants/SKILL.md) + [oop-and-domain-modeling](../skills/oop-and-domain-modeling/SKILL.md) + [clean-code-from-day-1](../skills/clean-code-from-day-1/SKILL.md) → [red-green-tdd](../skills/red-green-tdd/SKILL.md) → *(if hot-path/scale/latency target applies)* [`100x-speedup`](../skills/100x-speedup/SKILL.md) + [benchmark-vetting](../skills/benchmark-vetting/SKILL.md) → [`invariant-hunt`](../skills/invariant-hunt/SKILL.md) (hidden assumptions) + [adversarial-review](../skills/adversarial-review/SKILL.md) + [impact-analysis](../skills/impact-analysis/SKILL.md) + [`empirical-engineering`](../skills/empirical-engineering/SKILL.md) → [tris-comment-auditor](../agents/tris-comment-auditor.md) + [tris-verifier](../agents/tris-verifier.md).
2. **Bug Fix & Hardening:** [bug-fix](../skills/tris-mode/playbooks/bug-fix.md) → [`empirical-engineering`](../skills/empirical-engineering/SKILL.md) (discriminate root cause) + [red-green-tdd](../skills/red-green-tdd/SKILL.md) → minimal fix → [`bugs-to-properties`](../skills/bugs-to-properties/SKILL.md) (lock regression class + negative control) + [`invariant-hunt`](../skills/invariant-hunt/SKILL.md) (sibling assumptions) → [tris-comment-auditor](../agents/tris-comment-auditor.md) + [tris-verifier](../agents/tris-verifier.md) (Strict).
3. **Performance / Scale Optimization:** [perf-issue](../skills/tris-mode/playbooks/perf-issue.md) / [hillclimb](../skills/tris-mode/playbooks/hillclimb.md) → *(only when targeting a 10x–100x step-change, not ordinary regressions)* [`100x-speedup`](../skills/100x-speedup/SKILL.md) + [benchmark-vetting](../skills/benchmark-vetting/SKILL.md) → [`invariant-hunt`](../skills/invariant-hunt/SKILL.md) (cache/batching/concurrency invariants) → [`empirical-engineering`](../skills/empirical-engineering/SKILL.md) → [tris-comment-auditor](../agents/tris-comment-auditor.md) + [tris-verifier](../agents/tris-verifier.md).
4. **Refactor / Codebase Simplification:** [refactoring](../skills/tris-mode/playbooks/refactoring.md) / [legacy-decomposition-and-strangler](../skills/tris-mode/playbooks/legacy-decomposition-and-strangler.md) → [impact-analysis](../skills/impact-analysis/SKILL.md) + [red-green-tdd](../skills/red-green-tdd/SKILL.md) (characterization pins) → *(only when targeting high-ratio consolidation, not routine local cleanup)* [`radical-simplification`](../skills/radical-simplification/SKILL.md) → [`invariant-hunt`](../skills/invariant-hunt/SKILL.md) → [tris-comment-auditor](../agents/tris-comment-auditor.md) + [tris-verifier](../agents/tris-verifier.md).
5. **Investigation / Security Audit (Read-Only):** [investigation](../skills/tris-mode/playbooks/investigation.md) / [security-and-auth-audit](../skills/tris-mode/playbooks/security-and-auth-audit.md) → [code-and-decision-trace](../skills/code-and-decision-trace/SKILL.md) + [impact-analysis](../skills/impact-analysis/SKILL.md) → [`invariant-hunt`](../skills/invariant-hunt/SKILL.md) + [`empirical-engineering`](../skills/empirical-engineering/SKILL.md) *(zero writes when operator requests read-only)*.

**Cross-harness invocation, read-only precedence & compaction:** `/<slug>` follows Antigravity's slash convention; on other hosts use your adapter in [docs/harness/README.md](harness/README.md) (Claude Code `/trisstack:<slug>`, Cursor skill picker, Codex `$trisstack` pointer or `$<slug>` when individual skills are exposed per [codex.md](harness/codex.md), generic `Read <ROOT>/skills/<slug>/SKILL.md`). Under Strict mode with write permission, record the active forcing lens, predicate, and receipt pointer inside `tris-state.md` so it survives compaction cleanly; **when the operator requires read-only mode, zero-write precedence wins**—do not create or edit `tris-state.md`, return the ledger in the reply, and report Strict persistence separately as `BLOCKED`.

## Verify package contracts without claiming live dispatch

Run the built-in doctor from the repository or installed checkout root:

```bash
# Antigravity (checks live ~/.gemini/config/plugins/trisstack mirror too)
node scripts/trisstack_doctor.mjs --json

# Package-only or another harness (claude-code | cursor | codex | generic)
node scripts/trisstack_doctor.mjs --harness cursor --json
```

Local smoke checks exercise `SessionStart` and `PreInvocation` directly via Node.js and validate package manifests and links. They do not prove live Antigravity dispatch or live third-party host discovery. Unexpected hook errors emit a sanitized diagnostic on stderr and return `{}` on stdout. Do not treat historical receipts or static skill coverage as proof for a new revision.
