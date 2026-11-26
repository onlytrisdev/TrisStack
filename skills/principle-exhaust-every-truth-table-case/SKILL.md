---
name: principle-exhaust-every-truth-table-case
description: "Apply when branching on two or more booleans, enums, nullable fields, or policy flags. Enumerate the complete truth table before coding and assign an explicit outcome or rejection to every cell."
disable-model-invocation: true
---

# Exhaust Every Truth Table Case

## Rule
Before writing multi-condition branching logic, enumerate the full truth table across all discrete input classes—keeping null, absent, and boundary states distinct—and assign an explicit outcome or error to every cell. Never use silent catch-all branches. Read full `## Verification Criterion` before sign-off.

## Engineering Rationale
Ad-hoc nested conditionals and negated compound predicates routinely omit mixed combinations (such as `(expired=true, in_grace_period=true, revoked=true)`), leaving silent authorization or billing bugs in production. Formalize the finite input domains as named, disjoint, exhaustive equivalence classes forming the Cartesian product $D_1 \times \dots \times D_k$ (or $2^k$ for binary flags). Keep `ABSENT` (omit/unchanged in PATCH) and `NULL` (explicitly clear) separate at the boundary unless the contract explicitly normalizes them together; verify negated expressions with De Morgan's laws (`!(A && B) == (!A || !B)`); and partition continuous/temporal inputs into disjoint boundary classes (`< expiry`, `== expiry`, `> expiry`, plus any grace-period boundary at exact resolution).

Prefer flat decision tables, keyed lookup maps, or algebraic exhaustive matches over nested `if/else` pyramids so every combination is visible in one place and impossible combinations are excluded at construction. Record large tables in the module spec, and in `tris-state.md` in the resolved Strict state/run directory record the spec path/revision under `## Domain Data Shape` and exact verification working directory, command, and pass criteria under `## Verification Predicate` (per the [state schema](../tris-mode/references/state-schema.md)).

Apply decision tables before coding multi-factor backend policies such as entitlement/grace-period/revocation access, retry eligibility across status class + idempotency + budget, and tax or discount precedence rules.

Across stacks: enforce exhaustiveness via `match` + `typing.assert_never` and `@pytest.mark.parametrize` matrices (Python 3.14), discriminated unions with a `never` exhaustiveness helper (TypeScript/Node.js), explicit enum `switch` paired with an unknown-value error and exhaustiveness lint/test against declared constants (Go), strict `match` throwing `UnhandledMatchError` with data-provider tests (PHP 8.3+), enum `switch` expressions or polymorphic dispatch in Java 17 (reserving non-preview sealed pattern `switch` for Java 21+), and exhaustive `switch` expressions with parameterized tests (C#).

## Violation Smell
- Nested `if/else` chains ending in a generic `else` or `default: return true` catch-all whose reachable cells were never enumerated.
- Overlapping `if / else if` branches whose earlier guard silently shadows a mixed combination.
- Collapsing `ABSENT` and `NULL` prematurely, or rewriting negated compound predicates without De Morgan verification.

## Verification Criterion
- **Static / Structural Check**: Every multi-factor decision unit references a documented truth table whose key set equals the exact Cartesian product of declared input domains (`actual_keys == expected_keys`, multiplicity `1` per key, reporting any missing, duplicate, or out-of-domain key) with zero unexamined catch-all branches.
- **Failure Semantics**: Distinguish policy rejection (e.g., `Deny(reason=REVOKED)`) from unmapped or corrupt runtime inputs; discovering an unmapped enum constant, unexpected `null`, or corrupt combination raises an explicit exhaustiveness failure (`UnhandledMatchError`, `UnmappedStateError`, or `Deny(reason=INVALID_STATE)`) rather than coercing to a default boolean.
- **Executable Proof**: Testing operates at two layers: (a) boundary/constructor tests assert rejection for invalid raw inputs, and where the contract normalizes `ABSENT` and `NULL` together, test each raw form separately and assert the canonical contract result; (b) parameterized matrix tests execute 100% of constructible truth-table cells and assert `actual_outcome == specified_outcome` against the reviewed policy spec (not the implementation map), documenting the type/constructor invariant that renders excluded impossible cells unconstructible.

- **Related**: `formal-logic-and-invariants`, `backend-engineering`, `red-green-tdd`, `principle-state-invariants-before-implementation`, `principle-fail-closed-at-trust-boundaries`.
