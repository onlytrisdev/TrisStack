---
name: principle-enforce-static-type-contracts
description: "Apply when designing types, reviewing function signatures, parsing external payloads, or writing backend code in static or strictly checked gradual type systems."
disable-model-invocation: true
---

# Type System Discipline

## Rule

Make the type system and ingress boundary validators reject impossible states, mismatched primitives, and unhandled variants before core domain logic executes:

1. **Constructive & Validated Primitives**: Seal semantic wrappers against zero/empty/null/default bypasses and model valid invariants constructively.
2. **Parse Once at Trust Boundaries**: Validate untrusted external/ORM payloads at ingress into domain types; fail fast with zero coercion and zero core invocations on error.
3. **Exhaustive & Authoritative**: Statically enforce exhaustive variant handling, derive DTOs from authoritative schemas, and ban dynamic escape hatches/casts in core modules.

Re-read this full leaf `SKILL.md` before implementing or verifying.

## Engineering Rationale

Untyped payloads, interchangeable primitive strings or integers, unguarded default/zero values, and non-exhaustive switches defer simple structural mistakes to production runtime. Validating once at ingress or construction across both static compilers and strictly checked gradual type systems lets downstream domain code rely on proven invariants without defensive re-parsing or silent coercion.

### Detailed Rules & Mechanisms

Make the type system and boundary validators reject impossible states, mismatched semantic primitives, and unhandled variants before core domain logic executes. Wrap or brand semantic primitives validated once at creation, parse all untyped external payloads at the trust boundary into typed domain models, exhaustively handle every variant, and derive types from authoritative schemas rather than hand-rolling parallel definitions.

When the run uses TrisStack Strict state on any harness, record the semantic primitive types and boundary DTO-to-domain mapping summary (or path + section pointer to a detailed design note) under `## Domain Data Shape` in the session's `tris-state.md`; use standalone design notes as supplemental documentation or when not using Strict state. Pair directly with `principle-make-invalid-states-unrepresentable`, `principle-fail-closed-at-trust-boundaries`, `principle-state-invariants-before-implementation`, and `principle-exhaust-every-truth-table-case` (and with companion domain skills `formal-logic-and-invariants`, `backend-engineering`, `clean-code-from-day-1`, and `oop-and-domain-modeling` when present in the installed suite).

Enforce constructive representation, boundary parsing, and strict checking:
- **Constructive types over runtime re-checks:** Model invariants structurally—use non-empty wrappers where emptiness is illegal, `{start, NonNegativeDuration}` (or `PositiveDuration` with overflow-checked `end` calculation in constructor/factory) instead of unchecked `{start, end}` pairs, and explicit optional/result/sum types instead of magic sentinels (`-1`, `""`, `0`).
- **Separate anti-swapping from value validity:** Nominal aliases alone (e.g., Python `NewType` or Go `type OrderID string`) prevent parameter swapping but still permit raw zero/empty construction (`OrderId("")`, `var id OrderID`) unless construction is sealed behind unexported fields and validated factories. Explicitly close or guard zero/default/null construction paths on every wrapper.
- **Exhaustive variant handling:** Every branch over a closed union or enum must use a construct verified statically by the compiler or CI linter (not merely runtime exceptions), failing the build when a variant is omitted.
- **Parse once at trust boundaries:** Treat HTTP/JSON, RPC, webhook, CLI, environment config, queue message, and SQL/ORM row payloads as untrusted and untyped until validated once at ingress into domain types. Reject malformed, missing, wrong-type, or unknown-version payloads at ingress with structured validation errors—never coerce to empty defaults (`""`, `0`, `NaN`) or construct partially valid domain objects—and invoke the core domain service zero times on failure.
- **Single authoritative schema:** When OpenAPI, Protobuf, JSON Schema, or SQL DDL owns a contract, generate or derive transport/storage DTOs from that schema and enforce CI freshness checks (regenerate and fail on non-empty diff, or run parity tests verifying requiredness, nullability, and enum members) rather than maintaining parallel hand-written definitions.
- **Strict core isolation:** Define explicit core domain module paths versus boundary adapter paths. Enforce zero dynamic escape hatches (`any`, `Any`, `mixed`, `interface{}`, `Object`), zero unchecked casts/assertions (such as `as unknown as T` or unchecked type assertions), and zero type-ignore pragmas inside core modules across both static and strictly checked gradual stacks.

### Multi-Stack Mechanism Matrix

| Stack | Anti-Swap + Always-Valid Primitive | Ingress Boundary Parser | Build/CI Exhaustiveness & Strict Check |
|---|---|---|---|
| Python 3.14+ | `@dataclass(frozen=True)` with `__post_init__` validation (`NewType` only with validated factory + boundary enforcement) | Explicit schema/TypedDict parser -> validated domain type | `mypy --strict` / `pyright` (strict config) + `typing.assert_never` |
| TypeScript / Node.js | Opaque symbol-branded type or class with `private` constructor + smart factory | Schema-backed boundary parser -> typed domain model | `tsc --noEmit --strict` + `never` exhaustiveness check |
| Go | Unexported wrapper struct (`type OrderID struct { v string }`) + `ParseOrderID` + `IsZero()` check (avoid bare `type OrderID string` when empty is invalid) | `encoding/json` / protobuf decode -> validated constructor | `go vet` + `golangci-lint` (`exhaustive` linter) |
| PHP 8.3+ | `final readonly class OrderId` with `private function __construct` + `fromString()` | `declare(strict_types=1)` mapper -> validated domain DTO | PHPStan `level 8+` / Psalm verifying `match` (runtime `match` alone only throws `UnhandledMatchError`) |
| Java 21+ | `record OrderId(String value)` with compact constructor rejecting `null`/invalid values | Bean/JSON/gRPC mapper -> validated domain record | `javac` exhaustive `switch` **expression** (not `switch` statement; `-Xlint:all`) |
| C# (.NET 8+) | `sealed record` for always-valid heap Value Objects (note `readonly record struct` allows `default` bypass unless `IsValid` guarded) | Boundary serializer/DTO mapper -> validated domain type | `switch` **expression** with Roslyn `CS8509` in `<WarningsAsErrors>` and no `_` discard arm (reject unnamed enum values at ingress instead of promoting `CS8524`) |

## Violation Smell

- Functions taking consecutive parameters of the same raw primitive type (for example `userId: string, accountId: string, currency: string`) that callers can silently transpose.
- Domain wrappers that allow invalid zero, null, or empty values via direct construction (`OrderId("")`, `var id OrderID`, `default(OrderId)`, unvalidated Java `record` `null`).
- Raw JSON objects, webhooks, queue payloads, `dict`/`Record`/associative arrays, dynamic types (`any`/`Any`/`mixed`/`interface{}`/`Object`), or raw SQL/ORM rows crossing past ingress adapters into domain services.
- Unchecked casts or suppressions (`as unknown as`, `# type: ignore`, `@phpstan-ignore`, `@ts-expect-error`) inside core domain modules, or non-exhaustive `switch` statements with silent `default:` branches.
- Generated or hand-written DTOs that drift silently after an OpenAPI, Protobuf, JSON Schema, or SQL schema change.

## Verification Criterion

Run the stack's strict static checker and boundary test suite to verify:
1. Core isolation scan: enumerate core domain module paths and verify zero dynamic escape hatches (`any`/`Any`/`mixed`/`interface{}`/`Object`), zero unchecked type casts/assertions (verified by rejecting a fixture such as `raw as unknown as OrderId`), and zero unchecked ignore pragmas under the repo's explicit strict checker config (`mypy --strict`, `pyright` strict, `tsc --strict`, `golangci-lint`, PHPStan `level 8+`, or compiler warnings-as-errors).
2. Wrapper invariant negative tests: attempt to construct invalid/zero/null/empty primitives (and negative/overflowing durations) and verify construction fails or is blocked before any domain service executes.
3. Boundary rejection tests: list every ingress boundary (HTTP, RPC, webhook, queue, CLI, env, SQL/ORM) and test each with valid payloads (including legal `0` values) plus negative fixtures (missing required field, wrong type, unsupported version), confirming structured rejection and `0` core domain service invocations on invalid payloads.
4. Exhaustiveness & schema parity checks: run a two-step differential fixture under the repo's exact CI config—confirm a complete variant set (`{A, B}` without catch-all `_`/`default` arms) compiles and checks cleanly (`exit 0`), then add one new named variant (`C`) without editing the `switch`/`match` and confirm the build/static checker fails with the missing-branch diagnostic (such as Roslyn `CS8509`); additionally, regenerate schema-owned DTOs expecting an empty `git diff` or pass parity tests covering requiredness, nullability, and enum variants.
