---
name: principle-validate-once-at-ingress
description: "Apply when wiring inbound APIs, CLI/config parsers, outbound adapters, or domain boundaries. Parse and narrow untrusted data at system boundaries; keep domain logic pure and framework-free."
disable-model-invocation: true
---

# Boundary Discipline

## Rule
Decode, normalize, and validate untrusted external data once at entry into invariant-enforcing domain values; inside the core, trust domain invariants without redundant wire re-checks. Encode domain values back to wire format at egress, map infrastructure errors to port errors, keep core logic framework-free, and read full `## Verification Criterion` before sign-off.

## Engineering Rationale
Scattering wire shape checks across internal helpers hides trust and parsing perimeters and couples business rules to web or database frameworks. Boundary adapters (HTTP/gRPC/CLI/queue consumers, config loaders, external API clients, and persistence mappers) act as Anti-Corruption Layers in three distinct directions: (1) **external to core**: decode and validate raw inputs into domain Value Objects, Entities, or commands before calling a domain port; (2) **core to external**: encode domain values into wire or query payloads per contract; (3) **egress error translation**: map infrastructure failures (timeouts, corrupt stored JSON, database driver or HTTP client errors) to typed port errors (such as `RepositoryError`) rather than leaking ORM or HTTP exceptions inward.

Two fast tests govern placement: (1) is data crossing a boundary right now? Internal helpers skip redundant wire-shape checks only when every constructor, hydration path, and mutation preserves the domain invariant (distinct from domain state-transition guards); (2) can the decision logic run as a pure unit called by a thin shell? Authorization and tenant checks at async workers or internal RPC entrypoints remain trust boundaries (see `principle-fail-closed-at-trust-boundaries`) and must not be elided as redundant.

Across stacks: validate wire types and domain invariants inside factory functions or `__post_init__` before returning frozen `@dataclass` / `NewType` values (Python 3.14 — type annotations alone do not enforce runtime invariants); parse into runtime-validated branded or discriminated domain types (TypeScript/Node.js); `Unmarshal` wire payloads into an exported boundary DTO before calling exported `NewX(...) (X, error)` factories returning types with unexported fields so external callers cannot bypass invariants via zero-value structs (Go); hydrate `readonly` domain classes via validating factories (PHP 8.3+); or validate inside compact `record` constructors (Java 17) and validating constructors/factories (C#).

## Violation Smell
- Re-validating or nil-checking already-enforced domain fields across controller, service, and domain helpers.
- Passing raw unparsed external bags (`dict`, `Record<string, unknown>`, `map[string]any`, `array`, `Object`), transport DTOs (even wrapped or aliased), or ORM models across domain port signatures.
- Accepting malformed wire inputs via silent or lossy coercion (such as coercing `"123"` to `123`, `"false"` to `false`, `NaN`/`Infinity`, or defaulting `null`/`""`) instead of rejecting at ingress.
- Embedding business branching inside HTTP controllers, CLI parsers, queue consumers, or SQL repositories, or allowing transitive imports (`core -> shared -> ORM`).

## Verification Criterion
- **Static / Structural Check**: Dependency check across declared core modules confirms zero direct or transitive imports of HTTP, CLI, queue, or ORM packages (verified with a negative fixture importing an ORM wrapper into core); port-signature and call-site inspection (resolving type aliases) confirms zero raw external DTO or wire bags cross domain ports while allowing domain-internal maps.
- **Failure Semantics**: Inbound entrypoints map validation failures to transport contracts (`400`/`422` HTTP, non-zero CLI exit code, dead-letter/reject-without-requeue queue disposition); outbound persistence/client adapters map corrupt stored records or transport faults to typed port errors (e.g., `RepositoryError`), never returning partial domain values or leaking stack/ORM exceptions.
- **Executable Proof**: Adapter tests verify (a) valid input invokes the domain port once with expected normalized values; (b) malformed wire payloads, missing required fields, present-but-wrong-type fields, disallowed `null` values, invariant-violating primitives, and non-coercible inputs (such as `"123"` for an integer, `"false"` for a boolean, `NaN`/`Infinity`, or `""` defaulted) reject at ingress with zero silent coercion; (c) missing optional fields apply declared defaults; (d) unknown fields reject on strict schemas and follow ignore/preserve policy on extensible schemas; (e) all rejected inbound inputs produce **0** domain port/use-case calls; (f) outbound adapters emit contract-valid wire payloads; (g) trust-boundary worker/RPC tests reject valid-schema wrong-tenant inputs before domain dispatch with 0 state changes; and (h) corrupt-stored-record and transport/driver fault-injection adapter tests return typed port errors (such as `RepositoryError`) with zero partial domain objects and zero leaked ORM, SQL, or HTTP exceptions.

- **Related**: `backend-engineering`, `clean-code-from-day-1`, `oop-and-domain-modeling`, `principle-fail-closed-at-trust-boundaries`, `principle-enforce-static-type-contracts`, `principle-depend-on-abstractions`.
