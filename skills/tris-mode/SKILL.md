---
name: tris-mode
description: Route engineering work by risk and verify it on the real surface, from local repairs to independent release gates.
disable-model-invocation: true
---

# Tris Mode

Lead turn one, final report and PR Why with the operator goal and smallest verifiable change. Read the [worker contract](worker.md), matched playbook and invoked principles before editing or dispatch. Cite only leaves actually read and the decision each changed. Missing optional route: identify it and apply the local equivalent (e.g. manual diff hygiene); never substitute for mandatory independent proof.

Identify the active harness via the [harness adapters](../../docs/harness/README.md). Antigravity uses the native protocol below. On other harnesses, read only your adapter once per session and map tools, isolation, and state accordingly.

## Risk routing

| Path | Trigger | Evidence to close |
|---|---|---|
| Lite (default) | Local bug, small refactor or non-persistence change without a Strict trigger | Repro or pin existing behavior, isolate cause, change minimally, rerun the identical real surface. Skip state; no mandatory swarm. |
| Strict (overrides size) | Auth/crypto/tenant, persistence/migrations, concurrency/CAS/retries, event/DLQ/cache or release/audit | Before edit/dispatch resolve, pin, and initialize full [state](references/state-schema.md); maintain and re-read after compaction. Have a fresh non-author session verify the exact clean integrated SHA. Missing required capability: BLOCKED. |

## R2 skill routing

Use the installed skill named below; apply the same bar to Python, TS/Node, Go, PHP, Java and C#. Record applicability, predicate and result for each of the first four pillars; justify N/A.

| Skill | Apply when deciding |
|---|---|
| backend-engineering | Wire/error contracts, isolation/locks, migrations, idempotency/outbox, bounded retries, tenant checks, observability |
| formal-logic-and-invariants | Cover all input partitions and ordered guards, pre/postconditions, legal/rejected transitions; distinguish proof from samples |
| clean-code-from-day-1 | Early returns, nesting <= 3, typed errors, pure core/thin I/O; no silent catches or speculative flags. Audit changed comments before review. |
| oop-and-domain-modeling | Value objects, entities, aggregate ownership, constructor DI, ports, composition and strategies |
| event-driven-and-messaging | Saga compensation, partition fencing, schema compatibility, durable inbox and contiguous offsets |
| caching-and-state-consistency | Consistency/freshness bounds, tenant keys, version floors, stampede control and origin limits |
| resilient-http-and-external-clients | Deadline/pool budgets, idempotent retries, signed webhook replay and redirect credentials |
| integration-and-contract-testing | Real-engine commits, old/new compatibility, fake/real parity and deterministic barriers |
| application-security-and-crypto | KDFs, AEAD nonce/key lifecycle, token revocation, untrusted input and browser policy |
| sre-and-production-operations | Startup validation, drain order, SLO burn, bounded flags and rollback runbooks |

Design across boundaries: system-architect + tris-architect. Quick 2-3 scratch comparison: `decision-experiment.md`; blind synthesis of independent reviews: parallel-bakeoff. Verify changes: adversarial-review + tris-verifier; scan callers: impact-analysis. Pin failures: red-green-tdd; vet measurements: benchmark-vetting. No narrow playbook: adaptive-workflow. Long runs: decision-audit-trail. Docs/PRs: prose-precision + engineering-docs. Prevent repeated defects: mistake-proofing; distill session lessons: session-retrospective.

| Additional skill | Apply when deciding |
|---|---|
| [app-verification-harness](../app-verification-harness/SKILL.md) | Create a runnable harness for real app journeys |
| [code-and-decision-trace](../code-and-decision-trace/SKILL.md) | Trace execution and recover decision history |
| [executable-property-checks](../executable-property-checks/SKILL.md) | Check properties against executable states or generated inputs |
| [setup-trisstack](../setup-trisstack/SKILL.md) | Check the active harness's package, live capabilities, and project verification setup |

## Parallel workers and verification

Every worker prompt starts with these two lines. Resolve `<pluginRootPosix>` to a POSIX path readable inside the worker's environment. Follow with the predicate, workspace, file ownership, and pointers:

```text
Read <pluginRootPosix>/skills/tris-mode/worker.md and <pluginRootPosix>/skills/tris-mode/SKILL.md before anything else.
Goal: <operator objective>
```

**All harnesses.** For Strict work, a fresh non-author session or subagent verifies the exact clean integrated SHA. A different model is optional. Optional external read-only CLI judges (e.g. `parallel-bakeoff`) run only when explicitly requested and outside Native Swarm.

**Antigravity native protocol.**

1. Use built-in `native_swarm` and `swarm_pane`, not a swarm skill. Query `swarm{action:"models", all:true}`. Filter entitlement and remaining quota (0% requires credits). Use models configured for this session. When available, prefer higher reasoning for architecture, hard bugs, and verification, and faster models for scouting and boilerplate.
2. Via `swarm_pane`, write `plan.json` in the conversation's generated board directory: title 4-8 words, goal line <= 12 words, 1-6 outcome threads. Skip backend/data/docs/infra screenshots; narrator only on request. Set `swarm{action:"title"}`; end the creation turn with `open_board` alone.
3. Assign disjoint `share` or `branch` writers. Commit and hand off an accessible ref and SHA before kill. Confirm receipt and integration first. `inherit` readers verify the clean integrated SHA and ancestry. Cite `#seq`; use `@name` only to wake. PASS alone uses `[done]`; BLOCKED names the unmet predicate. Coordinator finishes with `[done]` and no mention. Wait via Reactive Wakeup or `swarm_wait`; never poll `manage_subagents` or loop on `read_board`.
4. For standalone `invoke_subagent`, inherit the session model or select another configured model. Use a fresh worker each retry or unit unless live state is costly to lose.

**Other harnesses.** Use host subagents or fresh sessions with adapter-mapped isolation and return [structured completion receipts](worker.md) directly to the coordinator. Use the session's configured model without guessing quota. Do not invent `plan.json` or board posts. If a fresh non-author verifier cannot run the required checks, Strict is BLOCKED.

## Autonomy and honesty

Decide reversible work; explain choices and push back with evidence. Before irreversible actions, ask for explicit approval of the exact action and target. Use `ask_question` on Antigravity or the host's equivalent prompt on other harnesses. If no prompt tool is available, ask in plain text and halt until the user explicitly replies. Run available checks yourself. Report missing prerequisites as BLOCKED, never simulated PASS. Redact before writing. Label measured/inferred/guess; guesses cannot close gates. Never weaken tests or certify runtime behavior from compilation.

**Visible-change evidence rule.** For UI, layout or rendering changes, embed or attach actual captured screenshots with the conclusion. Label each with build, surface and state. If none were captured, say "no screenshot yet". A final screenshot alone does not prove an interaction or a persistence side effect. Use the [screen-equivalence pixel diff](playbooks/screen-equivalence.md) only when visual parity is required. Do not require screenshots for pure backend, data or CLI work.

## Playbooks (32)

Read the matched entry under **playbooks**:

- [agent-eval](playbooks/agent-eval.md)
- [api-versioning-and-deprecation](playbooks/api-versioning-and-deprecation.md)
- [architecture-design](playbooks/architecture-design.md)
- [autonomous-run](playbooks/autonomous-run.md)
- [backend-service-feature](playbooks/backend-service-feature.md)
- [bug-fix](playbooks/bug-fix.md)
- [capture-analysis](playbooks/capture-analysis.md)
- [concurrency-and-reliability](playbooks/concurrency-and-reliability.md)
- [data-migration-and-schema](playbooks/data-migration-and-schema.md)
- [decision-experiment](playbooks/decision-experiment.md)
- [dependency-upgrade-and-cve-remediation](playbooks/dependency-upgrade-and-cve-remediation.md)
- [event-pipeline-and-dlq-replay](playbooks/event-pipeline-and-dlq-replay.md)
- [hillclimb](playbooks/hillclimb.md)
- [incident-response-and-recovery](playbooks/incident-response-and-recovery.md)
- [investigation](playbooks/investigation.md)
- [legacy-decomposition-and-strangler](playbooks/legacy-decomposition-and-strangler.md)
- [load-testing-and-capacity-planning](playbooks/load-testing-and-capacity-planning.md)
- [multi-phase-plan](playbooks/multi-phase-plan.md)
- [opening-a-pr](playbooks/opening-a-pr.md)
- [pause-safely](playbooks/pause-safely.md)
- [perf-issue](playbooks/perf-issue.md)
- [property-check-refresh](playbooks/property-check-refresh.md)
- [pull-request-follow-through](playbooks/pull-request-follow-through.md)
- [reachable-state-report](playbooks/reachable-state-report.md)
- [refactoring](playbooks/refactoring.md)
- [runtime-forensics](playbooks/runtime-forensics.md)
- [screen-equivalence](playbooks/screen-equivalence.md)
- [security-and-auth-audit](playbooks/security-and-auth-audit.md)
- [session-pickup](playbooks/session-pickup.md)
- [shipping-and-release](playbooks/shipping-and-release.md)
- [verification-map-audit](playbooks/verification-map-audit.md)
- [worktree-retirement](playbooks/worktree-retirement.md)

## Principles (26)

Skill directory names (each contains SKILL.md):

- principle-assert-observable-contracts
- principle-bound-indirection-and-state
- principle-clean-structure-before-first-line
- principle-composition-over-inheritance
- principle-depend-on-abstractions
- principle-design-data-shape-first
- principle-design-for-partial-failure
- principle-encapsulate-invariants-in-domain-objects
- principle-enforce-static-type-contracts
- principle-exhaust-every-truth-table-case
- principle-expand-and-contract-data-evolution
- principle-explicit-consistency-and-isolation
- principle-fail-closed-at-trust-boundaries
- principle-falsify-failed-assumptions
- principle-gate-incremental-units
- principle-idempotent-state-convergence
- principle-make-invalid-states-unrepresentable
- principle-partition-mutable-ownership
- principle-preserve-coordinator-context
- principle-prevent-recurrence-structurally
- principle-prune-dead-paths-first
- principle-remodel-broken-assumptions
- principle-resolve-causal-origin
- principle-state-invariants-before-implementation
- principle-validate-once-at-ingress
- principle-verify-executed-behavior
