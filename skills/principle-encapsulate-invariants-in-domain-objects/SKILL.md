---
name: principle-encapsulate-invariants-in-domain-objects
description: "Apply when modeling stateful domain entities, aggregates, or value objects so invariants are enforced inside constructors and intention-revealing methods rather than scattered across external services."
disable-model-invocation: true
---

# Encapsulate Invariants in Domain Objects

## Rule

Enforce structural and behavioral invariants inside every domain entity, aggregate root, and value object at construction and across every transition:

1. **Always-Valid Construction**: Enforce snapshot invariants in constructors, factories, and ORM/serialization hydrators with zero unvalidated bypasses.
2. **Atomic Tell, Don't Ask**: Expose domain methods instead of setters; validate and stage before mutating so rejections leave prior state untouched.
3. **Alias-Safe Copies**: Store immutable elements or deep-copy mutable elements on both ingress and egress.
4. **Aggregate & Cohesion**: Reference peer aggregates by typed ID only; extract sub-invariants into value objects or domain policies.

Re-read this full leaf `SKILL.md` before implementing or verifying.

## Engineering Rationale

- Enforcing snapshot invariants at creation/reconstitution and transition preconditions inside domain methods guarantees one authoritative boundary across HTTP handlers, workers, CLI jobs, and tests.
- Atomic/staged transitions eliminate partial-mutation corruption when an aggregate updates multiple child entities or raises mid-operation.
- Deep alias isolation prevents silent invariant corruption when a caller mutates an input collection, element, or getter result after construction.
- Decoupling peer aggregates via typed IDs isolates object-graph ownership and prevents cross-aggregate cascading mutations.

### Detailed Rules & Mechanisms

Every domain entity, aggregate root, and value object MUST enforce its structural and behavioral invariants at construction and across every state transition:
- **Always-Valid Construction & Hydration**: Enforce snapshot invariants inside constructors, factories, and ORM/serialization reconstitution paths; disallow unvalidated half-built objects and language-level bypasses (e.g., Go exported zero-values when zero is invalid, or C# `public init` setters on cross-field invariants).
- **Closed Mutators and Atomic Tell, Don't Ask**: Expose intention-revealing domain methods (e.g., `order.cancel(reason)`) instead of public field setters (`setStatus`, `setBalance`) or external `get*`/`set*` chains; validate preconditions and stage state before mutating children or pending events so rejected operations raise a typed domain error and leave prior state untouched.
- **Alias-Safe Defensive Copies**: Treat shallow copies and read-only views as outer-container guards only; store immutable elements or deep-copy mutable elements on both ingress and egress so caller or accessor mutations cannot alias internal state.
- **Aggregate Consistency Boundaries**: An aggregate root owns its children's invariants; cross-aggregate references MUST hold typed IDs (enforcing cross-aggregate uniqueness at persistence/transaction boundaries) rather than shared mutable object graphs.
- **Cohesive Domain Ownership**: Keep state-transition invariants on domain objects rather than anemic DTO + external service scripts, extracting self-contained sub-invariants into immutable value objects or focused domain policies to prevent God classes.

### Multi-Stack Mechanism Matrix

| Stack | Construction & Closed Mutator Mechanics | Collection Isolation (Outer View/Copy; Deep-Copy Mutable Elements) |
|---|---|---|
| Python 3.14+ | `@dataclass(frozen=True)` + `__post_init__`; `_private` attrs + `@property` + domain methods | `tuple(...)` / `types.MappingProxyType` (copy input dict/elements first) |
| TypeScript / Node.js | `private constructor` + `static create()`; `#` / `private readonly` fields | `ReadonlyArray<T>` / `[...items]` / `new Map(...)` (shallow unless elements frozen) |
| Go | Unexported struct behind interface or invariant-valid zero value + `NewX(...) (*X, error)` | `slices.Clone` / `maps.Clone` on ingress & egress + clone mutable element fields |
| PHP 8.3+ | `final readonly class` (values) or `private` props + `public static function create(...)` | Cloned/re-indexed arrays or immutable collections of immutable elements |
| Java 17+ | `record` compact constructors; `private final` fields + factory/domain methods | `List.copyOf` / `Collections.unmodifiableList` (deep-copy mutable elements) |
| C# | `private init` / `private set` (never `public init` for multi-field invariants) + factories | `IReadOnlyList<T>` / `.AsReadOnly()` + copy mutable inputs/elements |

### Companion Skills

Companion skills: `principle-make-invalid-states-unrepresentable` (local); sibling M3 domain skills `oop-and-domain-modeling`, `formal-logic-and-invariants`, `clean-code-from-day-1`.

## Violation Smell

- Anemic entities exposing public fields or trivial getters/setters (`setStatus`, `setBalance`) mutated by external `OrderService` / `Validator` `if (get...) set...` branches.
- Constructors leaving objects invalid until `.validate()`, exported Go structs permitting invalid zero-values (`var x domain.X`), C# `public init` on invariant-coupled properties, or binding raw HTTP/JSON payloads directly onto domain entities (mass-assignment bypass).
- Mutating a child entity before checking a later precondition, or returning/retaining mutable collections or nested mutable elements by reference.
- Holding direct mutable references to peer aggregate roots instead of typed IDs.

## Verification Criterion

- **Visibility, Construction & Bypass Audit**: Search domain types for public mutable fields, raw setters (`set[A-Z]`, unguarded `@<field>.setter`), C# `public init` on invariant-bearing properties, and exported Go structs with invalid zero-values; count MUST equal `0`. Verify all constructors, factories, DTO/ORM hydrators, and external package instantiation paths enforce snapshot invariants.
- **Invariant Classification & Atomic Transition Check**: For each domain operation, classify snapshot invariants (create/restore), transition preconditions/postconditions (domain methods / event replay), and cross-aggregate uniqueness (persistence boundary). Test both outcomes per operation: success satisfies postconditions; rejection raises the typed domain error and leaves an independently captured before-state snapshot (including child entities and pending events) identical.
- **Ingress & Egress Alias Tests**: Confirm every collection uses immutable elements or deep-copied mutable elements; run two alias tests per collection (mutate caller-retained input container/element post-construction; mutate accessor result/element) and verify aggregate state remains unchanged.
- **Ownership & Compaction Check**: Verify every invariant has a named owner (entity, value object, or focused domain policy) and no external service mutates entity state via `get*`/`set*`; verify the first 900 body characters retain core rules and the full-skill re-read directive.
