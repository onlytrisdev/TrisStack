---
name: principle-design-data-shape-first
description: "Apply before writing logic: define core types, schemas, and access-matched data structures first, isolate shared mutable state across concurrent actors, and scaffold shared infrastructure ahead of features."
disable-model-invocation: true
---

# Foundational Thinking

## Rule

1. **Shape Before Logic**: Define core types, persistent schemas, and keys before feature logic; match structures to dominant read/write paths and cardinality.
2. **DRY the Structure, Not Every Line**: Normalize the primary data shape under one authoritative write path; prefer small local repetition over premature helper extraction.
3. **Isolate Shared Mutable State**: Before sharing state across concurrent actors, trace concurrent writes. Exempt only deeply immutable data or single-actor state; otherwise prefer one writer or name the lock, transaction, or atomic op enforcing ordering, uniqueness, and invariants.
4. **Scaffold First**: Clear dead scaffolding, then land CI, tests, and shared contracts ahead of feature logic in small increments.

## Engineering Rationale

Excessive branching, N+1 queries, race conditions, and cross-module glue code are usually symptoms of choosing the wrong primary data representation or mutating shared state across actors. Fixing a core data shape after ten handlers depend on it multiplies blast radius; choosing the right structure before writing logic makes invariants local and control flow linear.

- **Access-Pattern & Persistence Alignment**: Modeling records and composite indexes after dominant `WHERE`, `JOIN`, and `ORDER BY` predicates lets the database engine support these access paths and avoid full-table scans when selective (verify query plans at representative cardinality for performance-sensitive paths); separating external API wire DTOs from internal domain types prevents schema coupling.
- **Multi-Stack Backend Examples**:
  - *Python 3.14+*: Deeply immutable `@dataclass(frozen=True)` with immutable field values (`tuple`/`frozenset`/`MappingProxyType`) and `dict[Id, Entity]` keyed lookups instead of scanning `list`s; treat `TypedDict` as static structural dict typing only (runtime-mutable and not exempt under Rule 3 unless actor-confined or converted to frozen structures), and avoid module-level mutable globals or shared objects across `asyncio` tasks or worker processes.
  - *TypeScript / Node.js*: Discriminated unions and `Map`/`Set` keyed by domain ID instead of parallel arrays; zero shared mutable module or injected-service caches across concurrent async handlers without explicit synchronization.
  - *Go*: Explicit struct/slice/map ownership—any value reachable via `context.Context` across goroutines must have exclusive ownership or explicit synchronization instead of unprotected shared maps.
  - *PHP 8.3+*: `readonly class` prevents property reassignment only; restrict shared immutable types to scalar or deeply immutable nested values, paired with SQL composite indexes matched to query predicates rather than untyped associative array bags.
  - *Java / C#*: `record` / deeply immutable DTOs backed by immutable nested collections (`List.copyOf`, `ImmutableArray`) and `ConcurrentHashMap` / `ConcurrentDictionary` or actor-confined state rather than unsynchronized shared fields.

## Violation Smell

- Writing feature logic inside endpoint handlers, loops, or service methods before defining core domain types, wire contracts, or database access keys.
- Multiple uncoordinated write paths mutating overlapping source-of-truth fields, or premature shared helper wrappers extracted around 2–3 lines of unstable local logic that couple unrelated callers instead of normalizing the primary data shape.
- Parallel arrays or dictionaries that must stay index- or key-synchronized, or nested $O(n)$ scans (directly or inside loop callees) for lookups that belong in a keyed map or database index.
- Shared module-level caches, singletons, injected mutable caches, shared rows/files, or shared append logs written by concurrent actors without isolated ownership or a named lock, transaction, or atomic uniqueness/ordering invariant.
- Untyped property bags (`dict[str, Any]`, `any`, `Record<string, any>`, `array<string, mixed>`, `Map<string, Object>`) crossing internal module boundaries where strict domain types belong (distinct from external unvalidated input awaiting boundary parsing).
- Adding feature logic before CI, test harnesses, or shared contract definitions exist, or mixing dead-code cleanup with new feature logic in one sprawling change.

## Verification Criterion

1. **Pre-Logic, Structure & Scaffold Order**: Ordered commit/snapshot evidence shows core domain types, schemas/indexes, concurrency ownership, single authoritative write paths (without premature cross-caller helper wrappers around local code), and Rule 4 scaffolding (CI, test runner, shared contract types) preceding the first feature-logic change—with reasoned `N/A` where persistence or concurrency is absent.
2. **Compaction-Safe Rule Budget**: The markdown body prefix from `# Foundational Thinking` through the end of `## Rule` fits within `<= 900` characters so that, when selected for post-compaction restoration within the hook's 6-principle cap, all 4 rules remain intact.
3. **Bounded Write & Lookup Inventory**: Use `rg` and static inspection as discovery to produce a bounded inventory of changed request paths, naming each shared write target (module globals, injected caches, shared rows/files, append streams) with its isolation/atomicity mechanism and each repeated lookup callee with its cardinality bound or index.
4. **Stack Type-Checker & Boundary Check**: Record the exact type-checker command, strict configuration, scope, and clean exit status (`exit code 0` / zero errors across `mypy`/`pyright`, `tsc --strict --noEmit`, `go build ./...` + `go vet`, `phpstan`, or `javac`/`dotnet build`), and separately verify via boundary lint or inspected internal interfaces that zero untyped domain bags cross internal boundaries.
