---
name: principle-composition-over-inheritance
description: "Apply when sharing behavior, adding variants, or structuring extensible object hierarchies so capabilities are composed via injected collaborators and narrow interfaces rather than fragile inheritance trees."
disable-model-invocation: true
---

# Composition Over Inheritance

## Rule

Compose capabilities from injected collaborators and narrow interfaces instead of extending concrete base classes:

1. **Collaborator Injection**: Inject required collaborators and fail construction if missing; permit a no-op policy only when contract-explicit.
2. **Strict Liskov Substitution**: Honor 100% of supertype preconditions, postconditions, and multi-step state-history invariants with zero stub exceptions.
3. **Closed Variants**: Use sealed hierarchies, enums, or discriminated unions only for closed `is-a` variants (no stateful multi-parent mixins).
4. **Explicit Go Delegation**: Forward only permitted operations via named unexported fields instead of embedding leaks on `T`/`*T`.

Re-read this full leaf `SKILL.md` before implementing or verifying.

## Engineering Rationale

- Concrete implementation inheritance couples subclasses to parent internal call sequences (fragile base class problem), so changing a helper, transaction wrapper, or auth hook silently breaks subclasses.
- Multi-file inheritance chains obscure invariant ownership and force combinatorial subclassing as policy axes multiply.
- Distinguishing required collaborators from optional no-op policies prevents silent misconfiguration where a missing dependency passes construction and skips critical checks.
- Explicit named delegation in Go prevents promoted fields or methods on `T` and `*T` from exposing internal handles, locks, or clients.

### Detailed Rules & Mechanisms

Prefer composing capabilities from injected collaborators and narrow behavioral interfaces over extending concrete base classes for code reuse:
- **Collaborator Injection Over Concrete Reuse**: Delegate variable policies, transport, formatting, or persistence behavior to injected strategy/policy interfaces rather than subclassing parent utility classes. Fail construction when any required collaborator is missing; permit an explicit no-op policy object ONLY when the interface contract explicitly marks that policy optional.
- **Strict Liskov Substitution**: Inherit or implement a supertype ONLY when every subtype honors 100% of the supertype's preconditions (no strengthening), postconditions (no weakening), and invariants across sequential multi-step state histories; never override inherited methods with contract-violating `NotImplementedError` or `UnsupportedOperationException` stubs.
- **Closed Algebraic Hierarchies for True Variants**: When a domain concept has a closed set of true `is-a` variants, use sealed algebraic hierarchies, enums, or discriminated unions rather than open multi-level inheritance or stateful multi-parent mixins/traits.
- **Explicit Named Delegation Over Implicit Embedding**: In Go, avoid embedding concrete types or interfaces when promoted fields or methods leak internal locks, clients, or state onto `T` or `*T`; use a named, unexported field and explicitly forward only permitted operations.

### Multi-Stack Mechanism Matrix

| Stack | Composition & Collaborator Pattern | Closed Variants & Inheritance Guardrail |
|---|---|---|
| Python 3.14+ | `typing.Protocol` + `@dataclass` injected collaborators | Avoid deep MRO / stateful diamond mixins |
| TypeScript / Node.js | `interface` contracts + constructor/factory composition | Discriminated unions over multi-level `extends` |
| Go | Unexported concrete struct behind interface via `NewService(dep)` (or named unexported field if zero-value is contracted) | Audit exported fields & method sets of `T` and `*T` against approved API |
| PHP 8.3+ | `interface` + `final readonly class` constructor promotion | Keep traits stateless & narrow; prefer collaborator objects |
| Java 17+ | `final` classes + `interface` collaborators via DI | `sealed interface` + permitted `record` variants |
| C# | `sealed class` + `interface` collaborators via DI | `abstract class` (`private` ctors) + nested `sealed class` variants |

### Companion Skills

Companion skills: `principle-make-invalid-states-unrepresentable` (local); sibling M3 domain skills `oop-and-domain-modeling`, `clean-code-from-day-1`.

## Violation Smell

- Multi-level concrete inheritance chains or utility parent classes (regardless of name, e.g., `BaseService` or `SharedHelpers`) extended solely to share helper code.
- Subtypes overriding parent methods with contract-violating no-ops or `NotImplementedError` / `UnsupportedOperationException` / `NotSupportedException` stubs.
- Go structs embedding concrete types or interfaces that promote unintended fields or methods onto the outer type's exported API.
- `instanceof` / type-switch downcasts used to work around broken behavioral contracts (distinct from exhaustive dispatch over closed algebraic variants).

## Verification Criterion

- **Full Ancestor & Scope Trace**: Trace the complete ancestor chain of every modified type (including unchanged parents outside the diff, regardless of class name), AND when a supertype or interface contract changes, enumerate all affected implementations/subtypes in review scope (including unchanged ones) before mapping tests; flag inheritance depth `> 1` or implementation inheritance used merely for helper reuse and require composition or explicit contract justification.
- **Contract-Violation Candidate Audit**: Scan for `NotImplementedError`, `UnsupportedOperationException`, `NotSupportedException`, no-op overrides, `instanceof`/type-switches, and missing-collaborator fallbacks. Record `file:line`, contract clause, and classification for each hit; exhaustive dispatch over closed algebraic variants and contract-permitted optional no-ops are valid, while contract-violating stubs/downcasts and missing required collaborators MUST equal `0`.
- **Embedding & Trait Surface Audit**: In Go, compare the exported field and method sets of both `T` and `*T` separately against the pre-change API plus approved changes (unexplained promoted diffs fail), and verify required-collaborator types use an unexported struct behind an interface (or explicitly test external-package zero-value behavior if contracted); in PHP, verify traits carry zero hidden mutable state coupling.
- **Contract-Test Evidence & Compaction Check**: Generate the required `(implementation, contract clause)` pair list from all modified types and contract-affected unchanged subtypes before checking tests, then record test IDs and per-pair execution outcomes (`PASS` only when that pair's required cases ran and passed; `FAIL` on failure; `NOT VERIFIED` when missing, skipped, or unexecuted — overall `PASS` requires every required pair to `PASS`), covering input boundaries, specified errors, missing required collaborators, and multi-step state sequences (e.g., `reset -> retry`). Verify the first 900 body characters retain core rules and the full-skill re-read directive.
