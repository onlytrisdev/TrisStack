---
name: system-architect
description: Compare competing system shapes and lock domain, ownership, boundary, replay, transaction, and rollout contracts before implementation. Use for /system-architect or non-trivial system design.
disable-model-invocation: true
---

# System architect

## Compare competing shapes

Trace HTTP/RPC, queues, jobs and migrations to services, tables, caches, brokers and external APIs. Set deterministic criteria **before** comparing ≥2 competing shapes. Sketch types/signatures, modules, dependencies, coupling and blast radius for each. Prefer fewer caller obligations and clear state ownership (one owner per mutable item).

Map each state item to owner, canonical mutation entrypoint and allowed writers, including background scripts. Remodel repeated workarounds rather than adding guards. Use [parallel bakeoff](../parallel-bakeoff/SKILL.md) for invariant ties, contested tradeoffs or ≥3 services/aggregates changing together.

## Draw the execution boundary

| Component | Contract |
|---|---|
| Domain | Validated immutable values with structural equality; distinct create/reconstitute paths; stable entity identity. Enforce cross-field invariants in aggregate behavior. Map each invariant to constructor, behavior or transition cell. Prefer injected strategies to inheritance, raw setters or repeated switches. |
| Pure core | Given validated command, loaded state and shell-sampled time/IDs/randomness, return `Apply(next_state,intended_effects)` or `Reject(typed_error)`. Handle `Replay(saved_outcome)` explicitly in core or shell. No Port I/O, ambient reads, in-place mutation or outer-framework imports. |
| Shell | Orchestrate repository, clock, ID and outbox Ports. Inject at composition root; adapters own transport and drivers. |

Inspect reachable calls, not imports alone. Run identical inputs twice: same outcome, loaded state unchanged. Replay and Reject emit no new effects.

## Lock contracts before coding

- Freeze API/RPC/event schema and typed error envelope. Derive tenant from verified context, not body. Fail closed on tenant ownership at every mutation and before idempotency lookup/replay. Cross-tenant target denies with exact 401/403/404 and zero protected data exposure/read/mutation or outbox effects; verified single-tenant/in-memory exemptions need reason.
- Scope key to tenant/op/key, add actor when required. Bind idempotency record, response snapshot, business mutation and outbox in one local TX. Live duplicate 409; completed matching hash replays stored outcome with one total effect; divergent hash 409/422 with no additional mutation. Non-atomic sinks need IN_FLIGHT→UNKNOWN_OUTCOME fencing/reconciliation; consumer dedup survives commit-before-ACK. Only participating storage I/O in TX, never external calls.
- Enumerate reachable state × command/event, guard precedence, Apply/Replay/Reject, next state/error, effects and frame condition. Include overlapping unauthorized+duplicate (deny, zero replay leak). Reject unspecified edges. Show N−1/N/N+1 reader/writer × expand/backfill/cutover/contract matrix, zero legacy readers/writers and verified rollback closure before approved DROP (or reasoned N/A).

## Plan recovery and handoff

For each write, dependency, queue and concurrency boundary, record failure point, remaining durable state, detection/typed error (domain/transient/permanent), deadline, retry/jitter budget, fence/replay rule and stop/DLQ. Cover commit followed by ACK loss, exhausted retries and silent catches.

Under [tris-mode](../tris-mode/SKILL.md), the coordinator initializes fresh state; for existing state update only Domain Data Shape, State Transitions, Invariants and Verification Predicate. Resolve optional designer/TDD before dispatch. If missing, record NOT RUN and use coordinator design and native tests.

## Verification Predicate

Deliver touched systems/trust map, two evaluated shapes with owner/entrypoint matrix, domain signatures and composition root, contracts/transition and version matrices, and failure-mode table. Map every critical invariant to command/test, expected, observed evidence and verdict. Use [TDD](../red-green-tdd/SKILL.md), [impact analysis](../impact-analysis/SKILL.md) and [adversarial review](../adversarial-review/SKILL.md). Design inspection or a plan is not runtime proof; unrun = UNVERIFIED, missing prerequisite = BLOCKED. Record actual results per target revision.
