---
name: tris-mode
description: Execute risk-tiered engineering work and real-surface verification via playbooks and skill chains. Not for read-only routing advice without execution (use tris-help).
disable-model-invocation: true
---

# Tris Mode

Read this file to EOF. Lead turn one, final report, and PR `Why` with the goal and smallest verifiable change. **Pre-work read gate:** before any edit, benchmark, or dispatch, read [worker](worker.md), the matched playbook, and **every R2/workflow skill whose trigger applies** (plus the matching stack leaf via [multi-stack-patterns](../backend-engineering/references/multi-stack-patterns.md) for backend work). Cite only files read and the decision each changed. If an optional route is absent, note it and apply the local equivalent; never substitute for mandatory independent proof.

Identify the active harness via [harness adapters](../../docs/harness/README.md). Antigravity uses the native protocol below; other harnesses read only their own adapter once per session to map tools, isolation, and state.

## Risk routing

| Path | Trigger | Evidence to close |
|---|---|---|
| **Lite** (default) | Local bug, small refactor, or non-persistence edit with no Strict trigger | Repro or pin behavior, isolate cause, change minimally, rerun identical real surface. Skip state; no swarm required. |
| **Strict** (overrides size) | Auth/crypto/tenant, persistence/migrations, concurrency/CAS/retries, event/DLQ/cache, or release/audit | Before edit/dispatch resolve, pin, and initialize [state](references/state-schema.md); maintain and re-read after compaction. Fresh non-author verifies exact clean integrated SHA. Missing required capability: BLOCKED. |

## R2 & workflow skill routing

Open and read every linked skill matching your task (same bar for Python, TS/Node, Go, PHP, Java, C#). Record applicability, predicate, and result for the first four pillars; justify N/A.

| Skill | Read and apply when deciding |
|---|---|
| [backend-engineering](../backend-engineering/SKILL.md) | Wire/error contracts, ACID/locks, migrations, idempotency/outbox, retries, tenant checks, observability |
| [formal-logic-and-invariants](../formal-logic-and-invariants/SKILL.md) | Input partitions, ordered guards, pre/postconditions, legal/rejected transitions; proof vs samples |
| [clean-code-from-day-1](../clean-code-from-day-1/SKILL.md) | Early returns, nesting <= 3, typed errors, pure core/thin I/O; no silent catches/dead code; diff hygiene |
| [oop-and-domain-modeling](../oop-and-domain-modeling/SKILL.md) | Value objects, entities, aggregate ownership, constructor DI, ports, composition/strategies |
| [event-driven-and-messaging](../event-driven-and-messaging/SKILL.md) | Sagas, partition fencing, schema compatibility, durable inbox, contiguous offsets |
| [caching-and-state-consistency](../caching-and-state-consistency/SKILL.md) | Freshness bounds, tenant keys, version floors, stampede control, origin limits |
| [resilient-http-and-external-clients](../resilient-http-and-external-clients/SKILL.md) | Deadline/pool budgets, idempotent retries, signed webhook replay, redirect credentials |
| [integration-and-contract-testing](../integration-and-contract-testing/SKILL.md) | Real-engine commits, old/new compatibility, fake/real parity, deterministic barriers |
| [application-security-and-crypto](../application-security-and-crypto/SKILL.md) | KDFs, AEAD nonce/key lifecycle, token revocation, untrusted input, browser policy |
| [sre-and-production-operations](../sre-and-production-operations/SKILL.md) | Boot/drain order, SLO burn, bounded flags, executable rollback drills |

**Workflow & verification skills (open when triggered):**
- Design: [system-architect](../system-architect/SKILL.md) + [tris-architect](../../agents/tris-architect.md); spike: [decision-experiment](playbooks/decision-experiment.md); bakeoff: [parallel-bakeoff](../parallel-bakeoff/SKILL.md).
- Verify: [adversarial-review](../adversarial-review/SKILL.md) + [tris-verifier](../../agents/tris-verifier.md); comments: [tris-comment-auditor](../../agents/tris-comment-auditor.md); callers: [impact-analysis](../impact-analysis/SKILL.md); TDD: [red-green-tdd](../red-green-tdd/SKILL.md); perf: [benchmark-vetting](../benchmark-vetting/SKILL.md).
- Deep checks: [app-verification-harness](../app-verification-harness/SKILL.md) (app journeys), [code-and-decision-trace](../code-and-decision-trace/SKILL.md) (execution/history), [executable-property-checks](../executable-property-checks/SKILL.md) (rare schedules/inputs).
- Process/docs: [workflow routes](../../docs/trisstack-guide.md#process-and-docs) (adaptive, logs, docs, recurrence, retro, setup).
- Forcing lenses & chains: [forcing lenses](../../docs/trisstack-guide.md#forcing-lenses) & [skill chains](../../docs/trisstack-guide.md#standard-skill-chains) (10x–100x speed, deletion, bugs->properties, invariants, empirical).

## Parallel workers and verification

Start every worker prompt with these two lines (resolve `<pluginRootPosix>` for the worker's environment), then predicate, workspace, file ownership, and pointers:

```text
Read <pluginRootPosix>/skills/tris-mode/worker.md and <pluginRootPosix>/skills/tris-mode/SKILL.md before anything else.
Goal: <operator objective>
```

- **All harnesses:** Strict requires a fresh non-author session/subagent verifying exact clean integrated SHA (different model optional). External CLI judges (`parallel-bakeoff`) run only when requested, outside Native Swarm.
- **Antigravity native:** Use built-in `native_swarm` + `swarm_pane` (not a swarm skill). Query `swarm{action:"models", all:true}`, filter quota (`0%` needs credits); higher reasoning for architecture/hard bugs/verification, lighter for scouting/boilerplate. Via `swarm_pane` write `plan.json` (title 4–8 words, goal <= 12 words, 1–6 outcome threads; skip backend/data/docs/infra screenshots; narrator on request), set `swarm{action:"title"}`, end turn with `open_board` alone. Writers use disjoint `share`/`branch`, commit + hand off ref/SHA before kill; confirm receipt/integration first. `inherit` readers verify clean integrated SHA + ancestry. Cite `#seq`; `@name` wakes only; PASS alone uses `[done]`; BLOCKED names unmet predicate; coordinator ends with `[done]`, no mention. Wait via Reactive Wakeup or `swarm_wait`; never poll `manage_subagents`/`read_board`. Standalone `invoke_subagent`: inherit or configured model; fresh worker per retry/unit unless live state is costly.
- **Other harnesses:** Use host subagents/fresh sessions with adapter isolation; return [structured receipts](worker.md). Use configured model without guessing quota; never invent `plan.json` or board posts. Missing independent verifier blocks Strict.

## Autonomy, honesty & UI evidence

Decide reversible work; explain choices and push back with evidence. Before irreversible actions, get explicit approval of exact action + target (`ask_question` on Antigravity, host prompt, or plain text + halt). Run checks yourself; missing prerequisites are BLOCKED, never simulated PASS. Redact secrets before writing. Label measured/inferred/guess; guesses never close gates. Never weaken tests or certify runtime from compilation.

**Visible-change rule:** For UI/layout/rendering changes, attach captured screenshots labeled with build, surface, and state (else `"no screenshot yet"`). A screenshot alone never proves interactions or persistence. Use [screen-equivalence](playbooks/screen-equivalence.md) only for pixel parity; skip screenshots for backend/data/CLI work.

## Playbooks (32)

Read the matched entry before acting:
- **Build & repair:** [investigation](playbooks/investigation.md), [bug-fix](playbooks/bug-fix.md), [backend-service-feature](playbooks/backend-service-feature.md), [architecture-design](playbooks/architecture-design.md), [refactoring](playbooks/refactoring.md), [decision-experiment](playbooks/decision-experiment.md).
- **Perf & ops:** [perf-issue](playbooks/perf-issue.md), [hillclimb](playbooks/hillclimb.md), [runtime-forensics](playbooks/runtime-forensics.md), [capture-analysis](playbooks/capture-analysis.md), [incident-response-and-recovery](playbooks/incident-response-and-recovery.md), [load-testing-and-capacity-planning](playbooks/load-testing-and-capacity-planning.md).
- **Data & security:** [concurrency-and-reliability](playbooks/concurrency-and-reliability.md), [data-migration-and-schema](playbooks/data-migration-and-schema.md), [api-versioning-and-deprecation](playbooks/api-versioning-and-deprecation.md), [event-pipeline-and-dlq-replay](playbooks/event-pipeline-and-dlq-replay.md), [legacy-decomposition-and-strangler](playbooks/legacy-decomposition-and-strangler.md), [security-and-auth-audit](playbooks/security-and-auth-audit.md), [dependency-upgrade-and-cve-remediation](playbooks/dependency-upgrade-and-cve-remediation.md).
- **Checks & UI:** [screen-equivalence](playbooks/screen-equivalence.md), [reachable-state-report](playbooks/reachable-state-report.md), [property-check-refresh](playbooks/property-check-refresh.md), [verification-map-audit](playbooks/verification-map-audit.md), [agent-eval](playbooks/agent-eval.md).
- **Delivery:** [multi-phase-plan](playbooks/multi-phase-plan.md), [autonomous-run](playbooks/autonomous-run.md), [opening-a-pr](playbooks/opening-a-pr.md), [pull-request-follow-through](playbooks/pull-request-follow-through.md), [shipping-and-release](playbooks/shipping-and-release.md), [session-pickup](playbooks/session-pickup.md), [pause-safely](playbooks/pause-safely.md), [worktree-retirement](playbooks/worktree-retirement.md).

## Principles (26)

Apply relevant rules automatically; open `../principle-<slug>/SKILL.md` for full checklists when a decision hinges on it:
- **design-data-shape-first**: Define types, schemas, and shapes before logic.
- **state-invariants-before-implementation**: Lock pre/postconditions and transitions before coding state.
- **make-invalid-states-unrepresentable**: Encode valid states in types/aggregates over conditionals.
- **exhaust-every-truth-table-case**: Explicit outcome or rejection for every flag/enum/null cell.
- **clean-structure-before-first-line**: Nesting <= 3, pure core vs thin I/O, typed errors from line 1.
- **bound-indirection-and-state**: Collapse pass-through wrappers; minimize mutable state.
- **prune-dead-paths-first**: Delete verified dead code/redundant checks before adding code.
- **remodel-broken-assumptions**: Fix broken models instead of bolting on workaround flags.
- **encapsulate-invariants-in-domain-objects**: Enforce rules inside constructors and methods.
- **composition-over-inheritance**: Compose injected collaborators over deep inheritance.
- **depend-on-abstractions**: Core depends on narrow inward ports, not concrete I/O.
- **enforce-static-type-contracts**: Narrow external payloads into strong domain types at edges.
- **validate-once-at-ingress**: Parse untrusted input once at boundaries; keep core framework-free.
- **fail-closed-at-trust-boundaries**: Default-deny missing, malformed, ambiguous, or errored checks.
- **idempotent-state-convergence**: Repeated or partial runs converge to one clean end state.
- **design-for-partial-failure**: Handle timeouts, mid-flight crashes, and partial writes explicitly.
- **explicit-consistency-and-isolation**: Name DB isolation, locks, CAS versions, and cache freshness.
- **partition-mutable-ownership**: Disjoint write ownership first; serialize only when unavoidable.
- **expand-and-contract-data-evolution**: Zero-downtime schema/API rollout across rolling deploys.
- **verify-executed-behavior**: Verify executed artifact and real state, never compilation alone.
- **assert-observable-contracts**: Assert public behavior so refactors pass and breaks fail.
- **resolve-causal-origin**: Trace symptoms to the first broken decision and fix it there.
- **falsify-failed-assumptions**: After 2 failed fixes on one premise, test the premise directly.
- **gate-incremental-units**: Ship small green units, verifying each before starting the next.
- **preserve-coordinator-context**: Offload bulk reads/fan-out to workers; keep compact summaries.
- **prevent-recurrence-structurally**: Encode recurring fixes in types, lints, tests, or hooks.
