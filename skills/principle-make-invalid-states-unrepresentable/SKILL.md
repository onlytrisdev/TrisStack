---
name: principle-make-invalid-states-unrepresentable
description: "Apply when writing stateful logic, designing domain entities or aggregates, or when code branches repeatedly or shares shape assumptions across files."
disable-model-invocation: true
---

# Model the Domain

## Rule

Encode domain rules directly in data structures and domain types so invalid states become unrepresentable and branches disappear; keep boring local code when indirection removes neither branches nor invalid states:

1. **Collapse & Scope State**: Replace synchronized booleans (`2^k`) with closed `N`-variant enums/unions and scope conditional fields inside their owning variant.
2. **Three-Outcome Transitions**: Map every `(State, Event, Guard)` to `Apply(NextState)`, `Replay(NoOp)`, or `Reject(TypedError)` with immutable terminal states.
3. **Persistence & Domain Roles**: Enforce snapshot DDL constraints + atomic CAS/single-write-path transitions, separate Value Objects/Entities/Aggregates, and fail closed on corrupt rows.

Re-read this full leaf `SKILL.md` before implementing or verifying.

## Engineering Rationale

Scattering state invariants across `if/else` chains forces every caller and future maintainer to rediscover implicit rules across multiple files. An invalid combination of two booleans, a `Shipped` row missing its `shipment` record, or an unguarded `UPDATE` jumping out of a terminal state compiles cleanly and surfaces only under rare production interleavings. Encoding legality into domain structures, atomic transition paths, and matching storage constraints eliminates whole classes of state corruption and reduces reader cognitive load.

### Detailed Rules & Mechanisms

Encode domain rules directly in data structures and domain types so invalid states become unrepresentable and conditional branches disappear. Replace scattered boolean flags, loose primitive bags, and repeated phase checks with explicit state models, typed Value Objects, cohesive Entities, and closed variant hierarchies. Do not force heavy abstraction when data shape is small, local, and unlikely to grow; keep boring local code when indirection removes neither branches nor invalid states.

When the run uses TrisStack Strict state on any harness, record the domain data shape summary, state-transition table pointer, and invariants in the session's `tris-state.md` (under `## Domain Data Shape` and `## State Transitions`); outside Strict runs or for extended detail, keep the full model table in a linked design note. Pair directly with `principle-enforce-static-type-contracts`, `principle-encapsulate-invariants-in-domain-objects`, `principle-state-invariants-before-implementation`, and `principle-exhaust-every-truth-table-case` (and with companion domain skills `formal-logic-and-invariants`, `oop-and-domain-modeling`, and `clean-code-from-day-1` when present in the installed suite).

Apply formal state, object, and persistence rules:
- **Collapse impossible combinations:** Replace `k` synchronized booleans (`2^k` combinations) with a closed `N`-variant enum or tagged union containing only legal states. Keep independent orthogonal dimensions separate only when all combinations are genuinely legal.
- **Three-outcome transition matrix:** For every `(State, Event, Guard)` tuple, specify exactly one outcome—`Apply(NextState)`, `Replay(NoOp)` (when idempotent replay is supported, including at terminal states), or `Reject(TypedError)`—ensuring terminal states have zero `Apply` transitions and `Replay`/`Reject` never mutate state or re-emit side effects.
- **Scope fields to their state:** Move state-conditional attributes (such as `shipped_at` or `failure_reason`) inside the specific variant that owns them instead of keeping top-level nullable fields on a flat record.
- **Persistence parity vs. transition enforcement:** Separate *snapshot validity* from *transition legality*. Enforce record-level invariants in storage DDL (`CHECK` constraints, `ENUM` or foreign-key reference tables, subtype-row/foreign-key constraints so a `Shipped` row cannot omit its `shipment` data). When multiple writers can update state, enforce transition legality through a single write path using atomic compare-and-swap on prior state/version (or database transition triggers), and fail closed with a storage-corruption error when re-hydrating unrecognized tags or valid tags with missing/invalid variant payloads.
- **Role-specific domain objects:** Separate immutable, self-validating **Value Objects** (structural value equality via explicit equality semantics and immutable internal containers—never mutable shared lists), lifecycle-bearing **Entities** (stable identity), and **Aggregates** (transactional consistency boundaries referencing external aggregates by typed ID only), mutating state through intention-revealing domain methods rather than anemic setters.
- **Fail-closed error semantics:** Reject illegal transitions with an explicit typed domain rejection error without mutating in-memory or persisted state, and never silently coerce, repair, or fall back when persisted data violates variant invariants.

### Multi-Stack Mechanism Matrix

| Stack | Closed Variant & Static Exhaustiveness | Immutable Value Object & Structural Equality | Runtime Fallback Guard |
|---|---|---|---|
| Python 3.14+ | `Enum` or tagged `dataclass` `Union` checked by `mypy --strict` / `pyright` + `typing.assert_never` | `@dataclass(frozen=True, slots=True)` with `__post_init__` and `tuple`/`frozenset` fields | `assert_never` raises `AssertionError` on unexpected runtime tag |
| TypeScript / Node.js | Discriminated union (`readonly kind`) checked via `tsc --noEmit --strict` + `never` helper | Class with `readonly` fields, defensive copies, and explicit `.equals(other)` (avoid `===` on objects) | Helper throws `Error` if untyped input bypasses boundary |
| Go | Unexported state enum/sealed interface checked by `golangci-lint` (`exhaustive`) | Unexported struct fields + `New...` constructor + value `Equal(other)` method | Explicit `default` returns domain/internal error |
| PHP 8.3+ | Backed `enum` + PHPStan `level 8+` / Psalm verifying `match` exhaustiveness | `final readonly class` with constructor validation and value `equals()` | `match` throws `UnhandledMatchError` on invalid runtime value |
| Java 21+ | `sealed interface` + `record` checked by `javac` exhaustive `switch` expression | `record` with defensive copies and compact-constructor validation | Compiler-guaranteed for closed `sealed` hierarchy (or `IllegalStateException` on corrupt data) |
| C# (.NET 8+) | Closed enum / `switch` expression with Roslyn `CS8509`/`CS8524` as errors (note `abstract record` alone is not compiler-closed without analyzer/guard) | `readonly record struct` (or `sealed record` when `default` bypass must be impossible) | Explicit `_ => throw` invariant guard on open hierarchies |

## Violation Smell

- Candidate flag groups (`is_*`, `has_*`, `paid`/`pending`) where at least one combination is illegal yet representable in code or schema.
- A status enum paired with top-level nullable fields (`failure_reason`, `shipped_at`) that are only valid in one phase, or normalized subtype tables where the parent status can exist without its required child row.
- Growing `if/else` or `switch` chains spread across handlers, public setters (`setStatus(...)`), or direct `UPDATE` queries that skip prior-state/version checks.
- Value Objects holding mutable caller-owned arrays/lists or compared by reference (`===`) instead of value equality.

## Verification Criterion

Audit domain models, transition handlers, re-hydration loaders, and migrations. When independent verification is required, have a fresh session or subagent that did not author the change run the checks below on the exact clean integrated commit SHA:
1. Flag-group review: search stateful modules for candidate boolean groups; for each group, either prove all combinations are genuinely independent legal dimensions or collapse them into a closed state variant.
2. Three-outcome transition tests: run tests directly driven from the `(State, Event, Guard)` matrix covering valid `Apply(NextState)` transitions (asserting destination state and invariants), idempotent `Replay(NoOp)` cases including terminal states (asserting zero state change and zero duplicate side effects), and illegal `Reject(TypedError)` jumps (asserting error type and unchanged state).
3. Value Object tests: confirm two distinct instances with identical values compare equal via the defined equality API, and mutating caller-supplied collections/inputs after construction does not alter the Value Object.
4. Re-hydration & persistence integration tests: test loader hydration on (a) a valid row, (b) an unrecognized status tag, and (c) a valid status tag with missing/corrupt subtype payload—confirming (b) and (c) fail closed with storage-corruption errors and perform zero silent repairs; test storage migrations by attempting direct invalid row inserts (missing subtype/violated `CHECK`) and confirm DDL rejects them; separately test forbidden transitions (e.g., `Shipped -> Cancelled`) using valid source and valid target snapshots (e.g., `Cancelled` with `shipped_at = NULL`) and the current matching version when CAS is used, invoking the transition through the layer responsible for transition enforcement (single write path or DB transition trigger), confirming it rejects specifically for the forbidden transition (not a snapshot `CHECK` or version mismatch) and re-reading the persisted row to confirm source state and fields remain unchanged.
5. Static exhaustiveness check: add a temporary variant to a fixture or verify in CI that omitting a variant in a dispatcher fails the stack's static checker or exhaustiveness test with a non-zero exit code.
