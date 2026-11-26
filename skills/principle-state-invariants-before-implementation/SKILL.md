---
name: principle-state-invariants-before-implementation
description: "Apply before implementing stateful entities, workflows, or lifecycles. Define data invariants, preconditions, postconditions, and a complete legal-and-illegal state-transition matrix prior to coding."
disable-model-invocation: true
---

# State Invariants Before Implementation

## Rule
Before writing stateful code, declare aggregate invariants, operation preconditions and postconditions, and a complete state-transition matrix covering legal, replay, and forbidden paths. Violations must fail loudly with state unchanged. Read full `## Verification Criterion` before sign-off.

## Engineering Rationale
Discovering valid states ad hoc while coding leaves terminal states mutable, allows partial updates on failure, and corrupts cross-field invariants under concurrency. Record the full Design-by-Contract specification in the module spec before the first implementation edit, and in session workflows have the coordinator record a concise summary, spec link, and pre-implementation commit/hash reference under `## State Transitions` in `tris-state.md` in the resolved Strict state/run directory per the [state schema](../tris-mode/references/state-schema.md) (cap: 6,000 UTF-16 code units; the Antigravity `Stop` hook does not validate schema or test outcomes). Specify: (1) operation preconditions, (2) postconditions, (3) aggregate invariants (e.g., `reserved <= capacity`, `balance >= 0`), and (4) the complete $S \times E$ matrix over discrete state labels $S$ and event types $E$, where each cell declares mutually exclusive, exhaustive guards returning `Apply(next)`, `Replay`, or `Reject(reason)` (covering self-transitions and immutable terminal states).

Encapsulate state inside domain objects with unexported/private status fields and intention-revealing transition methods that verify guards and preconditions on `(old, event)` before building a candidate `next` state/copy, then verify aggregate invariants on `next` and postconditions on `(old, event, next)` *before* publishing to live references or emitting external side effects (record durable side effects in a transactional outbox inside the same database transaction or emit only after commit).

At persistence boundaries, use a status-only guard (`WHERE id = ? AND status = ?`) **only** when the status change itself invalidates every competing decision input; whenever another writer can mutate decision data without changing `status` (e.g., concurrent `capacity` reduction or double-reserve within `OPEN`), enforce an aggregate `version` incremented by every relevant writer (`WHERE id = ? AND version = ?`) plus atomic conditional capacity/row predicates inside the transaction.

Across stacks: enforce explicit transition tables with `Enum` + guarded `@dataclass` methods (Python 3.14), discriminated state unions + transition tables (TypeScript/Node.js), unexported state fields with `(error)`-returning methods (Go), backed `enum` + strict `match` transition methods (PHP 8.3+), or sealed state records/types with constructor and method guards (Java 17/C#).

## Violation Smell
- Exposing public mutable status setters that bypass precondition and invariant checks.
- Checking only one happy-path source state while silently no-oping on terminal states (`CANCELLED`, `SETTLED`, `REFUNDED`), or leaving self-transition invariants unchecked.
- Mutating live object state or dispatching external side effects before transaction commit, or guarding cross-field updates with `status` alone when `status` stays constant.

## Verification Criterion
- **Static / Structural Check**: Module spec (with pre-implementation commit/revision hash recorded in `tris-state.md` when used; absent ordering proof, verify contract existence without claiming design-before-code) documents invariants, preconditions, postconditions, and complete mutually exclusive $S \times E$ guard branches; state fields are non-public.
- **Failure Semantics**: Any failed precondition, postcondition, invariant, or commit check aborts before live-object publication and rolls back the enclosing transaction with zero emitted external side effects; for idempotent events, contract specifies the idempotency key, scope, and conflict behavior (same key + different payload -> conflict error), handling valid replay across subsequent states without repeating mutations or side effects.
- **Executable Proof**: Tests assert (a) every legal `(state, event, guard)` branch—including tight precondition boundaries such as `debit(10)` from `balance = 10` succeeding and persisting `balance = 0`—satisfies postconditions and invariants; (b) every illegal branch raises an explicit error with persisted and in-memory state unchanged; (c) for concurrent constant-`status` races: in a fault-free last-slot double-reserve race (distinct-key requests reading the same `version`), **exactly one** winner returns committed/accepted, all `N-1` losers return an explicit conflict/exhausted error with **0** side effects, and persisted `reserved` increments by **1**, while a concurrent `capacity`-shrink race never persists `reserved > capacity` and rejects any violating update loudly with **0** side effects; (d) injected postcondition and commit faults leave DB rows, in-memory objects, and side-effect sinks unchanged; and (e) duplicate replay after subsequent state advancement returns the committed outcome with 0 extra mutations/effects.

- **Related**: `formal-logic-and-invariants`, `oop-and-domain-modeling`, `backend-engineering`, `principle-exhaust-every-truth-table-case`, `principle-encapsulate-invariants-in-domain-objects`, `principle-idempotent-state-convergence`.
