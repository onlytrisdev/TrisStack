---
name: principle-bound-indirection-and-state
description: "Apply when reviewing or shaping code that is hard to trace. Collapse pass-through wrappers while preserving true external I/O ports and policy seams, shrink mutable state scope, prevent alias mutations, derive secondary state, and enforce each invariant once per scope."
disable-model-invocation: true
---

# Minimize Reader Load

## Rule

Read this full `SKILL.md` before issuing a verification verdict; restored snippets are summaries only.

1. **Minimize two load axes**: Bound **indirection depth** (call hops to effect) and **mutable state** held in memory.
2. **Collapse pass-throughs, keep real seams**: Inline pure forwarding layers regardless of caller count—while **preserving** external I/O boundaries, cross-module policy seams, and multi-variant abstractions (**principle-depend-on-abstractions**).
3. **Narrow state scope and block alias mutation**: Prefer `returns > locals > private fields > module state > globals`; store immutable/copied fields, pass explicit typed context, and derive secondary flags from canonical state.
4. **Enforce each invariant once per scope**: Own immutable value invariants once per trust boundary; place shared-state checks at the atomic write.

## Engineering Rationale

Every forwarding wrapper adds a call hop without adding an invariant or architectural boundary, forcing readers to trace through empty layers (`Controller -> Manager[wrapper] -> Service[wrapper] -> Helper`). Meanwhile, hidden mutations (module singletons with mutable collections behind locks, thread-locals, dynamic `req.locals` bags, implicit ORM hooks) and shadow flags (`is_paid` stored alongside `status == PAID`) create cross-request leaks, state-desync bugs, and non-local reasoning.

Classifying layers by **observable responsibility** rather than caller count or test-fake existence resolves the tension with **principle-depend-on-abstractions**: an external DB, HTTP, queue, or clock port, a cross-module policy seam, or a boundary anti-corruption mapper isolates side effects or translates contracts cleanly and stays; pure forwarding wrappers collapse. Similarly, only *immutable value invariants* (copied/frozen fields that cannot stale) are enforced once per trust boundary and validated state; *shared-state invariants* (inventory, seat availability, balance) can change concurrently and must be enforced authoritatively at the atomic write operation. Use **principle-prune-dead-paths-first** to clear dead paths first, and **principle-clean-structure-before-first-line** for function-level nesting and core/shell purity.

- **Multi-stack backend applicability**:
  - **Python 3.14+**: Pass explicit context and return `@dataclass(frozen=True)` types using immutable/copied fields (`tuple` or `MappingProxyType(dict(...))` backed by a fresh private boundary copy with immutable/copied nested values—never a bare `MappingProxyType` view over a caller's mutable `dict`, since mutable `list`/`dict` elements inside a frozen dataclass can still be mutated via aliasing) with `__post_init__`/factory checks; compute `@property` derived flags from one canonical status.
  - **TypeScript / Node.js**: Pass typed request context explicitly rather than mutating `req.locals`; separate compile-time `readonly` types (erased at runtime) from runtime defensive boundary copies and frozen/cloned element objects (`Object.freeze([...arr].map(cloneOrFreeze))`) so caller mutations cannot alias; collapse one-line `Service.getById` pass-throughs while keeping I/O ports and boundary DTO mappers.
  - **Go**: Inject repositories/clients explicitly via typed struct fields or constructor parameters, reserving `context.Context` strictly for cancellation, deadlines, and request metadata (never hide dependencies in `context.Value`); defensively copy boundary slices/maps (`slices.Clone` and `maps.Clone`); avoid `ManagerImpl` pass-throughs.
  - **PHP 8.3+**: Derive predicates (`isPaid(): bool`) from a backed `enum` status instead of synced boolean columns; keep `declare(strict_types=1);` at file level and enforce business invariants inside `readonly` constructors/factories using immutable/cloned objects; avoid magic `__get`/`__set` bags.
  - **Java 17+ / C#**: Collapse pure pass-through `Manager -> Service -> Helper` wrappers when one layer owns logic, return `record` types backed by private-copy immutable collections (`List.copyOf` in Java; `ToImmutableArray()` or private copies rather than live `AsReadOnly()` views in C#, with immutable/copied elements), and keep explicit repository/client interfaces at I/O boundaries.

## Violation Smell

- Tracing a change hops through forwarding layers (`Controller -> Manager[wrapper] -> Service[wrapper] -> Domain`) that add no invariant, policy seam, or external I/O boundary.
- Storing synchronized shadow fields (`status` + `is_paid`, `items` + `item_count`) or exposing mutable internal collections inside a "frozen" wrapper so callers can mutate state via aliasing.
- Hidden cross-request state inside module singletons (even lock-protected mutable maps), globals, thread-locals, `context.Value`-injected dependencies, or dynamic request bags.
- Repeating the same value guard (`if amount <= 0`) across controller, service, and helper within the same already-validated trust boundary—or relying solely on construction checks for concurrent shared-state invariants.

## Verification Criterion

1. **Layer Responsibility & Call-Path Classification**: For every layer on a modified call path, record its observable responsibility (`external I/O boundary`, `cross-module policy seam`, `anti-corruption invariant`, or `multi-variant polymorphism`), collapse pure forwarding wrappers regardless of caller count, document before/after call paths, and confirm nesting depth `<= 3` (paired with **principle-clean-structure-before-first-line**).
2. **State-Scope, Alias & Write-Path Audit**: Inspect bindings AND reachable mutable objects (including lock-guarded singletons and collection fields) across touched modules—verify defensive copies/immutable collections, record owner/lifetime/rationale for any retained shared state, confirm zero derivable shadow flags, and for each added/changed mutable field trace all write paths from the owning module/type entrypoint in `<= 2` call hops (marking unresolved dynamic dispatch `unverified`, never pass).
3. **Invariant-Owner Matrix & Execution Tests**: Document `invariant -> owner -> entry paths`; use static/AST inspection to confirm internal consumers in the same trust-boundary scope do not duplicate value-invariant guards; execute independent entry-path tests verifying invalid inputs fail with zero downstream writes/publications, valid inputs succeed, and for shared-state invariants initialize a single unit of remaining capacity, execute two valid independent competing requests concurrently against it, and assert exactly one succeeds, final persisted state holds exactly one allocation for the winner, and the rejected request creates zero mutations or publications.
