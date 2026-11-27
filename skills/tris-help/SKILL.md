---
name: tris-help
description: Read-only TrisStack guide to setup, risk tiers, engineering skills, playbooks and troubleshooting.
disable-model-invocation: true
---

# Tris Help

Answer the question. Do not edit files, install anything, read state to escalate, create or write state, or dispatch workers. This boundary holds even if a hook changes anchors. Read a referenced module before quoting it; say when it is absent. For an execution request, show the operator how to invoke [mode](../tris-mode/SKILL.md) separately. For Q&A, give the route and at most one ready-to-send prompt; ask one short question only if the choice matters.

## Quickstart

Give the objective, observable pass condition, known surface and constraints. Let scope, not diff size, set the cost:

| Path | Example | What to expect |
|---|---|---|
| Lite (default) | Fix a localized display bug; refactor a small non-persistent function | Reproduce or characterize the real surface, repair, repeat the same check. Evidence required; no mandatory full state or swarm. |
| Strict | Auth/crypto/tenant; persistence/migrations; concurrency/CAS/retries; event/DLQ/cache; release/audit | Coordinator writes the eight-section [state](../tris-mode/references/state-schema.md) before edit/dispatch. A fresh reviewer session that did not author the change checks the clean integrated SHA. |

Use the invocation for the active harness:

| Harness | Invoke Tris Mode |
|---|---|
| Antigravity | `/tris-mode` |
| Claude Code | `/trisstack:tris-mode` |
| Cursor | Pick `tris-mode` from the `/` skill picker |
| Codex | `$tris-mode` or select it via `/skills` in the CLI; use the session skill picker in the app |
| Generic | `Read <ROOT>/skills/tris-mode/SKILL.md and apply it to: <task>` |

Example objective and pass condition:

```text
Fix the preview cutting off the last line. Reproduce with the two-line input, keep wrapping unchanged, and show both lines on the same preview after the fix.
```

Risk determines the verification tier, not the number of workers. For parallel work, see the [worker and verification rules](../tris-mode/SKILL.md#parallel-workers-and-verification).

## Directory

[Mode](../tris-mode/SKILL.md) indexes all 32 playbooks and 26 principles. Pick the narrowest fit.

| If you need to... | Rather than... |
|---|---|
| Understand code or history: [code-and-decision-trace](../code-and-decision-trace/SKILL.md) or [investigation](../tris-mode/playbooks/investigation.md) | Fix code: [bug-fix](../tris-mode/playbooks/bug-fix.md) requires a real failing repro first |
| Create a harness: [app-verification-harness](../app-verification-harness/SKILL.md) | Audit or maintain an existing harness: [verification-map-audit](../tris-mode/playbooks/verification-map-audit.md) |
| Inspect a UI change: captured screenshots with build, surface and state | Prove pixel-exact parity: [screen-equivalence](../tris-mode/playbooks/screen-equivalence.md) |
| Analyze an existing dump or trace: [capture-analysis](../tris-mode/playbooks/capture-analysis.md) | Collect live evidence: [runtime-forensics](../tris-mode/playbooks/runtime-forensics.md). Stabilize active incidents first. |
| Specify transitions and test them with unit or integration tests: [formal-logic-and-invariants](../formal-logic-and-invariants/SKILL.md) | Run a model or property check: [executable-property-checks](../executable-property-checks/SKILL.md) or [reachable-state-report](../tris-mode/playbooks/reachable-state-report.md) |

| Need | Route |
|---|---|
| Design or restructure | architecture-design + system-architect + [architect](../../agents/tris-architect.md) for boundaries; parallel-bakeoff for competing implementations; refactoring for in-place parity, legacy-decomposition-and-strangler for staged extraction. |
| Service logic | backend-engineering for wire/ACID contracts; formal-logic-and-invariants for exhaustive guard rows; oop-and-domain-modeling for state ownership; clean-code-from-day-1 + [comment auditor](../../agents/tris-comment-auditor.md) for structural hygiene. |
| Distributed boundaries | event-driven-and-messaging for sagas/offsets; caching-and-state-consistency for freshness; resilient-http-and-external-clients for deadlines, retries and webhooks. |
| Security, testing, operations | application-security-and-crypto for credentials and untrusted input; integration-and-contract-testing for real engines and wire parity; sre-and-production-operations for lifecycle/SLOs. |
| Prove a change | red-green-tdd for failing-first tests; impact-analysis for downstream callers; adversarial-review + [verifier](../../agents/tris-verifier.md) for independent evidence; benchmark-vetting for performance claims. |
| Plan and communicate | adaptive-workflow for gaps; decision-audit-trail for long runs; engineering-docs and prose-precision for docs/PRs; mistake-proofing for recurrence; session-retrospective for lessons. |

Compare options with `decision-experiment`, evaluate prompt/skill changes blindly with `agent-eval`, open single or stacked PRs with `opening-a-pr`, follow open PRs with `pull-request-follow-through`, audit worktrees with `worktree-retirement`, and check live setup with [setup-trisstack](../setup-trisstack/SKILL.md).

## Setup and recovery

- For install, update, and the host's setup invocation, use the active adapter in [docs/harness/README.md](../../docs/harness/README.md).
- To check the package, run `node <ROOT>/scripts/trisstack_doctor.mjs --harness <active> --json`. It checks local files and runs hook subprocess smoke; it does not prove live host discovery or hook dispatch. Installed mirror parity is Antigravity-only. The decision log, worktree audit, and state chart CLIs can also run directly.
- For Strict recovery, use the [state schema](../tris-mode/references/state-schema.md) in the execution session. Antigravity can inject a state snapshot after compaction; the execution session re-reads the live file. Other harnesses resume manually from the pinned path. Help does not resume work from a checkpoint.
- Lost worker changes: require disjoint ownership, committed SHA/ref and confirmed handoff before kill. On an Antigravity board, wait via Reactive Wakeup or `swarm_wait`, not polling. Compile-only success: rerun the actual surface; label an unavailable mandatory gate BLOCKED.
