---
name: oop-and-domain-modeling
description: "Design cohesive SOLID boundaries, always-valid domain types and aggregates, composed policies, and Ports & Adapters with explicit constructor injection."
disable-model-invocation: true
---

# OOP and domain modeling

Before implementing a model, name its roots, entities, value objects, ports, and invariants. Keep that design in [session state](../tris-mode/references/state-schema.md) when coordinating work. Use [stack idioms](../backend-engineering/references/multi-stack-patterns.md) for enforcement details.

## Make SOLID boundaries testable

| Principle | Rule | Verification |
|---|---|---|
| SRP | Group state and behavior around one reason to change. Split business decisions from SQL, transport mapping, and presentation. | A rule change does not require editing serialization or infrastructure code. |
| OCP | Put open-ended policy variation behind a strategy. Use exhaustive matching for intentionally closed variants. | Add an open strategy without editing stable dispatch logic. |
| LSP | Do not strengthen preconditions or weaken postconditions, invariants, failure behavior, or required effects. A no-op is valid only where the contract permits it. | Shared observable contracts run against each implementation; no unsupported-method stubs or caller downcasts to bypass the port. Strategy outputs may legitimately differ. |
| ISP | Use narrow, consumer-owned ports. Prefer one to three cohesive methods. | Real callers and fakes need no unrelated methods or unused stubs. |
| DIP | Core and use cases depend inward on domain types and owned ports, not concrete adapters. | Enforce dependency direction including aliases and re-exports; include a negative import fixture. |

## Encapsulate state and hydrate deliberately

- **Tell, Don't Ask:** Expose commands such as `order.cancel(reason)`. Keep invariant-bearing fields private; no raw state setters or external getter/check/set scripts.
- **Always valid:** A constructor/factory rejects invalid state; no required later initialization. Parse transport DTOs before calling it. Never mass-assign untrusted data onto domain objects. Account for default/zero construction: make it valid, hide the invalid concrete form, and reject null or invalid defaults where they can still enter.
- **Hydrate separately:** Reconstitution validates structural and cross-field snapshot invariants and rejects corrupt persisted data. It does not run creation-only rules or invent a transition history. Validate edges when executing commands or replaying ordered events.
- **No aliasing:** Copy or deeply freeze mutable input and output collections, nested elements, and backing storage. A shallow readonly wrapper does not isolate nested references. Reject null entries when the invariant excludes them.
- **No partial mutation:** Check all guards, build a candidate state, then publish it through one non-throwing swap. If a swap is impossible, restore exact state before surfacing failure. This is local object safety, not a substitute for DB concurrency control.

**Rule:** Encapsulate invariant-bearing state behind explicit domain commands and separate creation from hydration.  
**Engineering Rationale:** Public setters and aliased collections let callers bypass invariants or mutate aggregates partially across failures.  
**Violation Smell:** Public setters, a factory storing caller-owned arrays, hydration accepting invalid states, or a throw between correlated assignments.  
**Verification Criterion:** Exercise every construction path and corrupt hydration separately from illegal commands. Mutate original and returned nested values and assert no internal drift. Inject pre-swap faults and compare every field and collection against an independent deep snapshot.

## Distinguish value, identity, and consistency

| Building block | Contract |
|---|---|
| Value Object | Immutable, validated, canonical value with structural equality and matching hash. Operations return new values. Model typed IDs, money, currencies, and ranges; reject invalid ranges, empty IDs, and non-finite values. Use minor units or fixed-scale decimals, not binary floats for money. |
| Entity | Lifecycle behind domain commands. Equality and hash use immutable identity: entity type, tenant scope where applicable, typed ID. Mutable attributes do not participate. |
| Aggregate | One root owns a local ACID consistency boundary and is the only external mutation and repository entry. Keep children private; refer to other roots by typed ID, not live object references. Save with expected version and persist cross-aggregate events in the same transactional outbox; consumers deduplicate. |

**Smell:** A repository per child, float money, reference equality for values, or an aggregate holding a mutable peer aggregate.  
**Verify:** Test normalized equality/hash, stable entity hash across transitions, and unequal identities across types/tenants. Two same-version saves produce one commit and one typed conflict. Fail outbox insertion and verify aggregate rollback from a fresh read; success persists both and duplicate consumption adds no effect.

## Composition over Inheritance: compose policies instead of inheriting machinery

- Inject collaborators at construction. Reject missing required collaborators; an explicit Null Object is allowed only where the port contract permits zero effect.
- Use strategy interfaces for open variations and exhaustive closed variants for fixed sets. Eliminate recurring tag switches, boolean mode matrices, and contract-evading casts.
- Keep concrete inheritance to at most one specialization level. Pure contract bases do not count. Prefer explicit delegation; do not promote hidden locks, clients, or mutable trait state into public APIs.

**Smell:** Base services for helper reuse; stateful mixins; repeated tag ladders across callers.  
**Verify:** Check the public API and inheritance graph for leaked machinery. Exercise variant exhaustiveness or strategy contracts.

## Wire ports at the composition root

- Define business-facing interfaces at genuine I/O, nondeterminism, cross-module policy, or existing multi-implementation seams. A one-implementation I/O adapter is a valid seam; a speculative interface for pure arithmetic is not.
- Require collaborators as constructor/factory parameters. Wire once at startup and fail fast on missing dependencies. No service locator or mutable global singleton. Sample clock, ID, and RNG in the application shell and pass values to deterministic domain methods.
- Keep application services to use-case orchestration. Keep business transitions in the model and move cohesive sub-invariants to value objects. Adapters map infrastructure faults to typed port errors without leaking SQL or stacks; distinguish permanent conflict, safe transient failure, and unknown commit.
- Bind tenant/actor at verified authentication. Require tenant scope in every repository access even when a global ID looks unique.

**Smell:** An anemic DTO mutated by services, one god service for pricing/email/SQL, or a tenant parameter ignored by a query.  
**Verify:** Run in-memory model and use-case contracts with fake ports; test real adapter error translation and cross-tenant read/write denial. Check for zero outer imports and ambient effect calls; remove interfaces not backed by a named seam.
