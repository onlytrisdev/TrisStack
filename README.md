# TrisStack

> **Antigravity-first, model-agnostic engineering workflows for coding agents.**  
> `59 skills` · `32 playbooks` · `3 specialist agents` · `0 dependencies` · `MIT`

Most coding agents either drown you in ceremony on tiny edits or rush straight past real bugs on risky ones. **TrisStack** splits the difference: stay fast on everyday fixes, switch to full rigor the moment you touch auth, data, concurrency, caching, or releases, and prove every change on the real running code before calling it done.

Built natively for **Antigravity** (with lifecycle hooks and compaction recovery), and packaged cleanly for **Claude Code**, **Cursor**, **Codex (CLI & App)**, **OpenCode**, **Windsurf**, and any agent that reads Markdown. Bring whatever model you already use — no model lock-in, no installer scripts.

```text
  Your task ──▶ /tris-mode
                    │
        ┌───────────┴───────────┐
        ▼                       ▼
   Lite (default)         Strict (high-risk)
   • Repro / pin          • Lock data shape & invariants
   • Smallest fix         • Track tris-state.md
   • Re-run real check    • Fresh non-author verifies exact SHA
```

---

## Quickstart

### Antigravity (Primary)

Clone straight into your Antigravity plugins folder (Windows, macOS, Linux):

```bash
git clone https://github.com/onlytrisdev/TrisStack.git ~/.gemini/config/plugins/trisstack
```

Then run [`/setup-trisstack`](./skills/setup-trisstack/SKILL.md) once inside Antigravity. To update later:

```bash
git -C ~/.gemini/config/plugins/trisstack pull --ff-only
```

Antigravity automatically loads `plugin.json`, `hooks.json`, `rules/AGENTS.md`, `agents/`, and `skills/` — nothing to edit in `config.json`.

### Using another harness?

Keep one full checkout of this repo on disk so workers can read playbooks, agent roles, and helper scripts, then follow your harness's one-page adapter under [`docs/harness/`](./docs/harness/README.md):

| Harness | Packaging | Setup & invocation | Guide |
| --- | --- | --- | --- |
| **Antigravity** | Native plugin + hooks | Clone to `~/.gemini/config/plugins/trisstack`, run `/tris-mode` | [antigravity.md](./docs/harness/antigravity.md) |
| **Claude Code** | `.claude-plugin/plugin.json` | Clone once, run `claude --plugin-dir <ROOT>`, invoke `/trisstack:tris-mode` | [claude-code.md](./docs/harness/claude-code.md) |
| **Cursor** | `.cursor-plugin/plugin.json` + `.mdc` | Clone to `~/.cursor/plugins/local/trisstack`, reload, pick `tris-mode` | [cursor.md](./docs/harness/cursor.md) |
| **Codex (CLI & App)** | Pointer skill + full checkout | Clone once, add `~/.agents/skills/trisstack/SKILL.md` pointer, run `$trisstack` | [codex.md](./docs/harness/codex.md) |
| **OpenCode / Windsurf / Generic** | Skills path or explicit prompt | Register `<ROOT>/skills` or prompt `Read <ROOT>/skills/tris-mode/SKILL.md` | [generic.md](./docs/harness/generic.md) |

---

## How it works in practice

Pick one of two entry points — `/tris-mode` to do the work, or `/tris-help` when you just want read-only advice without touching files:

```text
/tris-mode webhook retries within 200ms are double-charging orders. repro first, fix the root cause, and prove concurrent duplicates commit once.
```

```text
/tris-help which playbook should I use for a zero-downtime PostgreSQL column split?
```

### Risk tiers (chosen by blast radius, not diff size)

| | **Lite** (default) | **Strict** (auto-escalates on risk) |
| --- | --- | --- |
| **Triggers** | Local bugs, small refactors, routine edits | Auth/crypto, tenant isolation, DB/migrations, concurrency/retries, queues, caches, releases & audits |
| **Session state** | Not required | Tracks `tris-state.md` (auto-restored on Antigravity; portable run folder on other hosts) |
| **Verification** | Repro/pin → smallest fix → re-run same check | Fresh non-author session/subagent executes checks against the exact integrated commit SHA |
| **Models** | Your configured session model | Your configured session model (a different model for review is optional, never required) |

### Specialist roles

When a task needs deeper architecture or independent sign-off, TrisStack delegates to three read-only roles in [`agents/`](./agents/):

| Role | When it runs | What it delivers |
| --- | --- | --- |
| [`tris-architect`](./agents/tris-architect.md) | Cross-boundary features, schema/API changes | Side-by-side design options, ownership map, failure modes, and rollout plan before code is written |
| [`tris-verifier`](./agents/tris-verifier.md) | Strict completion & release gates | Independent execution in isolated scratch on the exact commit SHA with a `PASS / FAIL / BLOCKED / UNVERIFIED` verdict |
| [`tris-comment-auditor`](./agents/tris-comment-auditor.md) | Before review on changed code | Catches noisy narration comments, dead code, and hidden lint/type suppressions while keeping real docs & build directives |

---

## What's inside

TrisStack only pulls in what your current task needs — core skills stay compact (~6–9 KB) and language examples live in separate files for [Python](./skills/backend-engineering/references/python.md), [TypeScript / Node.js](./skills/backend-engineering/references/typescript-node.md), [PHP](./skills/backend-engineering/references/php.md), [Java / C#](./skills/backend-engineering/references/java-csharp.md), and [Go](./skills/backend-engineering/references/go.md) via the [stack matrix](./skills/backend-engineering/references/multi-stack-patterns.md).

<details>
<summary><strong>Browse all 32 playbooks</strong> — end-to-end recipes routed by <code>/tris-mode</code></summary>

| Playbook | Best for |
| --- | --- |
| [investigation](./skills/tris-mode/playbooks/investigation.md) | Read-only deep dive into how code works or checking tradeoffs before changing anything |
| [bug-fix](./skills/tris-mode/playbooks/bug-fix.md) | Reproducing a bug on the real surface, fixing the root cause, and proving it stays fixed |
| [backend-service-feature](./skills/tris-mode/playbooks/backend-service-feature.md) | Shipping an endpoint, worker, or webhook with clean boundaries, ACID writes, and idempotency |
| [architecture-design](./skills/tris-mode/playbooks/architecture-design.md) | Comparing competing shapes and locking contracts, failure modes, and rollout before coding |
| [refactoring](./skills/tris-mode/playbooks/refactoring.md) | Cleaning up tangled code with characterization tests and zero behavior drift |
| [perf-issue](./skills/tris-mode/playbooks/perf-issue.md) | Profiling a measured slowdown, finding the real bottleneck, and proving the speedup |
| [hillclimb](./skills/tris-mode/playbooks/hillclimb.md) | Iteratively pushing one metric (`p95`, QPS, memory, SQL) with before/after proof per commit |
| [runtime-forensics](./skills/tris-mode/playbooks/runtime-forensics.md) | Hunting live leaks, idle CPU spins, or flaky hangs with real instrumentation |
| [capture-analysis](./skills/tris-mode/playbooks/capture-analysis.md) | Reading an existing CPU profile, heap dump, or trace without touching live systems |
| [incident-response-and-recovery](./skills/tris-mode/playbooks/incident-response-and-recovery.md) | Containing live P0/P1 outages or SLO burn, rolling back safely, and preserving evidence |
| [concurrency-and-reliability](./skills/tris-mode/playbooks/concurrency-and-reliability.md) | Fixing races, lost updates, lock ordering, CAS conflicts, and retry storms |
| [data-migration-and-schema](./skills/tris-mode/playbooks/data-migration-and-schema.md) | Zero-downtime DB changes via expand → backfill → cutover → contract |
| [api-versioning-and-deprecation](./skills/tris-mode/playbooks/api-versioning-and-deprecation.md) | Evolving or retiring HTTP, RPC, or async contracts without breaking existing callers |
| [event-pipeline-and-dlq-replay](./skills/tris-mode/playbooks/event-pipeline-and-dlq-replay.md) | Debugging stuck consumers, poison pills, and replaying DLQs without duplicate effects |
| [legacy-decomposition-and-strangler](./skills/tris-mode/playbooks/legacy-decomposition-and-strangler.md) | Extracting seams from a monolith and cutting traffic over safely step by step |
| [load-testing-and-capacity-planning](./skills/tris-mode/playbooks/load-testing-and-capacity-planning.md) | Stress-testing isolated staging to measure real saturation limits and headroom |
| [security-and-auth-audit](./skills/tris-mode/playbooks/security-and-auth-audit.md) | Defensive audit of auth, permissions, tenant isolation, crypto, and untrusted inputs |
| [dependency-upgrade-and-cve-remediation](./skills/tris-mode/playbooks/dependency-upgrade-and-cve-remediation.md) | Patching CVEs or upgrading risky dependencies isolated from feature changes |
| [decision-experiment](./skills/tris-mode/playbooks/decision-experiment.md) | Running quick throwaway spikes when reading code cannot settle a technical choice |
| [screen-equivalence](./skills/tris-mode/playbooks/screen-equivalence.md) | Pixel-checked UI updates where rendered output must match a reference screenshot |
| [reachable-state-report](./skills/tris-mode/playbooks/reachable-state-report.md) | Rendering explored state graphs into Mermaid charts showing failing states and shortest paths |
| [property-check-refresh](./skills/tris-mode/playbooks/property-check-refresh.md) | Updating property checks after code changes and separating test drift from real bugs |
| [verification-map-audit](./skills/tris-mode/playbooks/verification-map-audit.md) | Keeping a project's `verify-<app>` skill aligned with actual app behavior |
| [agent-eval](./skills/tris-mode/playbooks/agent-eval.md) | Blinded A/B evaluation to verify whether a skill or prompt change actually helps |
| [multi-phase-plan](./skills/tris-mode/playbooks/multi-phase-plan.md) | Splitting large initiatives into ordered, independently verifiable milestones |
| [autonomous-run](./skills/tris-mode/playbooks/autonomous-run.md) | Running multi-step work end-to-end with checkpoints and independent verification |
| [opening-a-pr](./skills/tris-mode/playbooks/opening-a-pr.md) | Opening a ready single or stacked PR with clean commits, concise briefing body, and `patch-id` restack checks |
| [pull-request-follow-through](./skills/tris-mode/playbooks/pull-request-follow-through.md) | Driving an open PR (or stacked PR bottom-up) to green across conflicts, review threads, and CI |
| [shipping-and-release](./skills/tris-mode/playbooks/shipping-and-release.md) | Final release gate on an immutable SHA covering hygiene, verification, security, and rollback |
| [session-pickup](./skills/tris-mode/playbooks/session-pickup.md) | Resuming or taking over an in-flight branch, worktree, or paused checkpoint |
| [pause-safely](./skills/tris-mode/playbooks/pause-safely.md) | Checkpointing code, owned resources, and state so the next session resumes cleanly |
| [worktree-retirement](./skills/tris-mode/playbooks/worktree-retirement.md) | Auditing and safely pruning merged or abandoned git worktrees |

</details>

<details>
<summary><strong>Browse all 33 workflow &amp; domain skills</strong> — auto-routed or callable directly</summary>

| Skill | What it helps with |
| --- | --- |
| [`/tris-mode`](./skills/tris-mode/SKILL.md) | Main risk-tiered router for any engineering task |
| [`/tris-help`](./skills/tris-help/SKILL.md) | Read-only guide to picking the right skill, playbook, or tier |
| [`/setup-trisstack`](./skills/setup-trisstack/SKILL.md) | Inspect local installation, toolchains, and workspace verify harness |
| [`/backend-engineering`](./skills/backend-engineering/SKILL.md) | APIs, ACID transactions, migrations, idempotency, retries, and auth boundaries |
| [`/formal-logic-and-invariants`](./skills/formal-logic-and-invariants/SKILL.md) | Input partitions, truth tables, and complete legal/illegal state transitions |
| [`/clean-code-from-day-1`](./skills/clean-code-from-day-1/SKILL.md) | Flat code (`<= 3` nesting), typed failures, pure domain core vs thin I/O shell |
| [`/oop-and-domain-modeling`](./skills/oop-and-domain-modeling/SKILL.md) | Value objects, entities, aggregates, composition, and Ports & Adapters |
| [`/event-driven-and-messaging`](./skills/event-driven-and-messaging/SKILL.md) | Sagas, outbox/inbox consumers, ordered projections, and rebalance-safe offsets |
| [`/caching-and-state-consistency`](./skills/caching-and-state-consistency/SKILL.md) | Freshness bounds, tenant cache keys, stampede protection, and origin limits |
| [`/resilient-http-and-external-clients`](./skills/resilient-http-and-external-clients/SKILL.md) | Timeouts, connection pools, safe retries, and signed webhook verification |
| [`/integration-and-contract-testing`](./skills/integration-and-contract-testing/SKILL.md) | Real-engine tests for SQL, migrations, wire contracts, concurrency, and crash recovery |
| [`/application-security-and-crypto`](./skills/application-security-and-crypto/SKILL.md) | Password hashing, AEAD crypto, token rotation, uploads, and untrusted input boundaries |
| [`/sre-and-production-operations`](./skills/sre-and-production-operations/SKILL.md) | Boot/shutdown drains, SLO gates, bounded feature flags, and executable rollback drills |
| [`/system-architect`](./skills/system-architect/SKILL.md) | Compare competing designs and lock contracts before touching code across modules |
| [`/parallel-bakeoff`](./skills/parallel-bakeoff/SKILL.md) | Run isolated competing approaches against a blind rubric and keep the strongest synthesis |
| [`/adversarial-review`](./skills/adversarial-review/SKILL.md) | Try to break a diff or design; only findings proven by running code survive |
| [`/impact-analysis`](./skills/impact-analysis/SKILL.md) | Trace true blast radius beyond grep (SQL, queues, caches, reflection, config) |
| [`/red-green-tdd`](./skills/red-green-tdd/SKILL.md) | Prove defects fail first, keep refactors green, and test through real boundaries |
| [`/benchmark-vetting`](./skills/benchmark-vetting/SKILL.md) | Vet performance numbers before trusting or reporting a speedup |
| [`/code-and-decision-trace`](./skills/code-and-decision-trace/SKILL.md) | Trace how an operation runs and why it was built that way from source and git history |
| [`/app-verification-harness`](./skills/app-verification-harness/SKILL.md) | Generate a project-local `verify-<app>` skill that runs real user journeys end-to-end |
| [`/executable-property-checks`](./skills/executable-property-checks/SKILL.md) | Stress-test critical invariants across rare schedules or generated inputs |
| [`/adaptive-workflow`](./skills/adaptive-workflow/SKILL.md) | Assemble an auditable custom playbook when no single narrow playbook fits |
| [`/decision-audit-trail`](./skills/decision-audit-trail/SKILL.md) | Log key decisions and pivots to a 6-column `decisions.tsv` file on long runs |
| [`/mistake-proofing`](./skills/mistake-proofing/SKILL.md) | Turn repeated agent mistakes into structural checks (types, lints, tests, hooks) |
| [`/session-retrospective`](./skills/session-retrospective/SKILL.md) | Mine a finished session for durable skill or project-check improvements |
| [`/prose-precision`](./skills/prose-precision/SKILL.md) | Trim fluff and unsupported claims from engineering write-ups and replies |
| [`/engineering-docs`](./skills/engineering-docs/SKILL.md) | Draft or review RFCs, ADRs, runbooks, API contracts, and migration docs |
| [`/100x-speedup`](./skills/100x-speedup/SKILL.md) | Push 10x–100x work elimination with physical floor bounds and vetted benchmarks |
| [`/radical-simplification`](./skills/radical-simplification/SKILL.md) | Shrink maintained production SLOC by unifying duplicated contracts without losing behavior |
| [`/bugs-to-properties`](./skills/bugs-to-properties/SKILL.md) | Turn historical bug fixes into generalized property tests with historical/surrogate negative controls |
| [`/invariant-hunt`](./skills/invariant-hunt/SKILL.md) | Surface hidden assumptions and classify each as `PROVEN [scope]`, `COUNTEREXAMPLE FOUND`, or `UNPROVEN` |
| [`/empirical-engineering`](./skills/empirical-engineering/SKILL.md) | Pre-register falsifiable hypotheses, controls, and raw evidence for any claim (`be empirical` / `prove empirically`) |

</details>

<details>
<summary><strong>Browse all 26 engineering principles</strong> — loaded selectively per task</summary>

| Principle | One-line rule |
| --- | --- |
| [design-data-shape-first](./skills/principle-design-data-shape-first/SKILL.md) | Lock down types, schemas, and data structures before writing logic. |
| [state-invariants-before-implementation](./skills/principle-state-invariants-before-implementation/SKILL.md) | Write preconditions, postconditions, and legal/illegal transitions before coding state. |
| [make-invalid-states-unrepresentable](./skills/principle-make-invalid-states-unrepresentable/SKILL.md) | Encode valid states in types and aggregates instead of scattered conditionals. |
| [exhaust-every-truth-table-case](./skills/principle-exhaust-every-truth-table-case/SKILL.md) | Cover every combination of flags, enums, or nullable inputs explicitly. |
| [clean-structure-before-first-line](./skills/principle-clean-structure-before-first-line/SKILL.md) | Keep nesting `<= 3`, pure core separate from I/O, and errors typed from line one. |
| [bound-indirection-and-state](./skills/principle-bound-indirection-and-state/SKILL.md) | Drop pointless wrapper layers and keep mutable state tightly scoped. |
| [prune-dead-paths-first](./skills/principle-prune-dead-paths-first/SKILL.md) | Delete verified dead code and redundant internal checks before building on top. |
| [remodel-broken-assumptions](./skills/principle-remodel-broken-assumptions/SKILL.md) | Redesign around new foundational assumptions instead of bolting on workaround flags. |
| [encapsulate-invariants-in-domain-objects](./skills/principle-encapsulate-invariants-in-domain-objects/SKILL.md) | Enforce domain rules inside constructors and methods, not external callers. |
| [composition-over-inheritance](./skills/principle-composition-over-inheritance/SKILL.md) | Compose small injected collaborators instead of deep inheritance hierarchies. |
| [depend-on-abstractions](./skills/principle-depend-on-abstractions/SKILL.md) | Point domain logic at narrow ports rather than concrete DBs, HTTP clients, or clocks. |
| [enforce-static-type-contracts](./skills/principle-enforce-static-type-contracts/SKILL.md) | Narrow external payloads into strong domain types at the edge. |
| [validate-once-at-ingress](./skills/principle-validate-once-at-ingress/SKILL.md) | Parse untrusted input once at system boundaries; keep core logic framework-free. |
| [fail-closed-at-trust-boundaries](./skills/principle-fail-closed-at-trust-boundaries/SKILL.md) | Default-deny on any missing, malformed, ambiguous, or errored trust check. |
| [idempotent-state-convergence](./skills/principle-idempotent-state-convergence/SKILL.md) | Make handlers, jobs, and retries converge cleanly to one end state. |
| [design-for-partial-failure](./skills/principle-design-for-partial-failure/SKILL.md) | Plan for timeouts, mid-flight crashes, and partial writes explicitly. |
| [explicit-consistency-and-isolation](./skills/principle-explicit-consistency-and-isolation/SKILL.md) | Define exact DB isolation, locks, CAS versions, and cache staleness bounds. |
| [partition-mutable-ownership](./skills/principle-partition-mutable-ownership/SKILL.md) | Give concurrent writers disjoint ownership first; serialize only when unavoidable. |
| [expand-and-contract-data-evolution](./skills/principle-expand-and-contract-data-evolution/SKILL.md) | Evolve schemas, events, and APIs across rolling deploys without downtime. |
| [verify-executed-behavior](./skills/principle-verify-executed-behavior/SKILL.md) | Prove changes on the real executed artifact and persisted state — never from compilation alone. |
| [assert-observable-contracts](./skills/principle-assert-observable-contracts/SKILL.md) | Assert public observable behavior so refactors stay green and regressions fail. |
| [resolve-causal-origin](./skills/principle-resolve-causal-origin/SKILL.md) | Trace symptoms back to the first broken decision and fix it there. |
| [falsify-failed-assumptions](./skills/principle-falsify-failed-assumptions/SKILL.md) | If two fixes built on one assumption both fail, test that assumption directly. |
| [gate-incremental-units](./skills/principle-gate-incremental-units/SKILL.md) | Ship multi-step work in small green units, verifying each before the next. |
| [preserve-coordinator-context](./skills/principle-preserve-coordinator-context/SKILL.md) | Offload heavy reads and fan-out work to workers; keep the main thread compact. |
| [prevent-recurrence-structurally](./skills/principle-prevent-recurrence-structurally/SKILL.md) | After a mistake repeats, block it with a type, lint, test, or hook instead of more prose. |

</details>

<details>
<summary><strong>More prompt recipes</strong> — copy, tweak, run</summary>

```text
# Reproduce & fix a subtle SQL bug
/tris-mode pagination drops the 51st row whenever two records share the same created_at. repro first, fix cleanly, and test on real SQL.

# Ship a backend feature with Strict safety
/tris-mode add an idempotent POST /v1/refunds endpoint with tenant ownership checks and outbox publishing.

# Compare architecture before writing code
/system-architect compare an append-only ledger vs mutable balance table for wallet transfers.

# Refactor without behavior drift
/tris-mode split OrderService into a pure domain core and thin adapters while keeping every API response byte-identical.

# Hunt a real performance regression
/tris-mode /v1/search jumped from 80ms to 1.4s p95. isolate the bottleneck and prove the fix with paired benchmarks.

# Check blast radius before a risky change
/impact-analysis what breaks if we change invoice_id from integer to UUID?

# Adversarial PR review (only proven bugs count)
/adversarial-review review this PR and only report findings you can prove by running code.

# Generate an end-to-end app verification skill
/app-verification-harness create a verify skill for this repo covering login -> checkout from clean state.

# Chain backend/perf work with forcing lenses (see docs/trisstack-guide.md#standard-skill-chains)
/tris-mode make the streaming parser 100x faster (100x-speedup), find all implicit invariants (invariant-hunt), and prove every claim empirically (empirical-engineering).
```

</details>

---

## Tooling, hooks & local checks

### Zero-dependency Node.js CLIs (`scripts/`)

| Command | Purpose |
| --- | --- |
| `node scripts/trisstack_doctor.mjs --json` | Checks Node/Git/SDKs, manifests, Markdown links, hook subprocess smoke, and Antigravity mirror parity |
| `node scripts/trisstack_doctor.mjs --harness cursor --json` | Runs package checks for `claude-code`, `cursor`, `codex`, or `generic` without requiring `~/.gemini` |
| `node scripts/decision_log.mjs` | Initializes, appends, validates, and prints 6-column `decisions.tsv` audit ledgers |
| `node scripts/worktree_audit.mjs` | Read-only cross-OS git worktree keep/retire audit |
| `node scripts/statechart_render.mjs` | Converts explored JSON or DOT state graphs into Mermaid `stateDiagram-v2` |

### Antigravity hooks vs. other harnesses

On Antigravity, [`hooks.json`](./hooks.json) wires [`scripts/trisstack_hook.mjs`](./scripts/trisstack_hook.mjs) to `SessionStart` and `PreInvocation`. It reminds mode runs of pre-work, keeps `/tris-help` read-only, restores `tris-state.md` and recent context after compaction, and nudges away from polling loops.

On Claude Code, Cursor, Codex, and other harnesses, hooks are intentionally left unregistered so nothing collides with the host — you resume Strict work by reading your pinned `tris-state.md` directly per your [harness adapter](./docs/harness/README.md).

---

## Docs & License

- [Engineering Guide](./docs/trisstack-guide.md) · [Harness Adapters](./docs/harness/README.md) · [Changelog](./CHANGELOG.md) · [Contributing](./CONTRIBUTING.md) · [Security Policy](./SECURITY.md)
- Released under the [MIT License](./LICENSE).
