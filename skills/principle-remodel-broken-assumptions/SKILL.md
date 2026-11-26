---
name: principle-remodel-broken-assumptions
description: "Apply when integrating a structural requirement into an existing design: redesign from day-one assumptions instead of bolting on compatibility flags, then propagate uniformly and deliver incrementally."
disable-model-invocation: true
---

# Redesign From First Principles

## Rule

1. **Reject Bolt-On Flags**: When a requirement breaks a core assumption (single-tenant to multi-tenant, sync to async, one-shot to idempotent), record the old assumption, an unrepresentable case, and the invariant to keep or replace—then redesign from day one instead of adding mode flags.
2. **Structural vs. Local Scope**: Redesign only when the old model cannot express the requirement cleanly; keep local fixes or leaf handlers incremental.
3. **Inventory Full Blast Radius**: List affected callers, persistent fields, wire contracts, docs, and tests; document cross-service contract changes and rollout order first.
4. **Propagate Uniformly, Stage Safely**: Propagate the unified model across types, callers, contracts, tests, and docs; migrate callers then delete old APIs, syncing writes before reader cutover.

## Engineering Rationale

Bolting new requirements onto incompatible assumptions creates compatibility flags (`isV2`, `legacyMode`, `skipCheck`), dual code paths, and leaky invariants. Each compatibility branch multiplies the behavior combinations to maintain and test while obscuring the authoritative domain model. A first-principles target design collapses special cases into one coherent abstraction, while phased rollout bounds production deployment risk.

- **Live Persistence & Wire Safety**: When active `N-1` writers run concurrently with a backfill, writes occurring during or after backfill can leave the new column stale if only backfilled once. Stage live changes safely: add the new representation compatibly, dual-write or synchronize `N-1` writes alongside backfill reconciliation, verify equivalence and reader rollback before cutover, and delete the legacy form only after confirming zero remaining legacy consumers or inflight messages.
- **Multi-Stack Backend Examples**:
  - *Python 3.14+*: Replace `if is_batch:` branches inside a single-item processor with one unified `Sequence[Item]` batch contract across callers and tests (or use a thin local leaf wrapper only if the core invariant holds unchanged).
  - *TypeScript / Node.js*: Evolve an interface or discriminated union cleanly across producers and consumers rather than keeping parallel `handleItem` and `handleItemV2` adapters after caller migration.
  - *Go*: Refactor the canonical package interface and update every call site cleanly instead of stacking `DoWithContextV2` wrappers.
  - *PHP 8.3+*: Promote a bare integer amount into a typed `Money(int $minorUnits, string $currency)` `readonly class` across persistence, services, and serializers rather than passing nullable `$currency` overrides.
  - *Java / C#*: Model a new domain dimension (such as `TenantId` or idempotency key) directly on the canonical command/aggregate record rather than threading optional sidecar parameters.

## Violation Smell

- Adding boolean mode switches (`isV2`, `useNewFlow`, `legacyFallback`, `isBatch`) inside core domain logic to preserve an obsolete day-one assumption alongside the new requirement.
- Retaining internal translation shims or dual-path adapters between old and new shapes without a recorded location and observable deletion trigger after migration completes.
- Updating primary service code while leaving secondary callers, cache keys (e.g., keying by `itemId` alone after adding multi-tenancy), wire contracts, test fixtures, or design docs assuming the superseded invariant.
- Cutting over live readers after a one-shot backfill while `N-1` writers still mutate only the legacy column, or deleting legacy forms without verifying zero active consumers and rollback readiness.

## Verification Criterion

1. **Compaction-Safe Rule Budget**: The markdown body prefix from `# Redesign From First Principles` through the end of `## Rule` fits within `<= 900` characters so that, when selected for post-compaction restoration within the hook's 6-principle cap, all 4 rules remain intact.
2. **Design Justification & Scope Gate**: Engineering notes record the old assumption, a valid new-requirement case the old model cannot represent, the invariant preserved or replaced, and (across service boundaries) the changed contracts and rollout order—confirming a leaf handler alone could not satisfy the requirement.
3. **No Unbounded Bolt-On Flags**: Diff and static inspection show zero compatibility mode flags (`isV2`, `legacyMode`, `useNew*`) in core domain modules; any temporary transition adapter records its exact location and observable deletion condition.
4. **Inventory Propagation & Behavioral Proof**: Every item in the Rule 3 blast-radius inventory (callers, schemas, contracts, fixtures, docs) shows migration or bounded-exception evidence, supplemented by `rg` symbol checks and behavioral tests targeting implicit assumptions (e.g., colliding `itemId` across two tenants).
5. **Staged Rollout & Regression Pass**: Existing and new-requirement tests pass against the unified target model; for live persistence/wire changes, cross-version read/write synchronization, reader rollback prior to cutover, and zero remaining legacy consumers/messages are verified before deleting the legacy path.
