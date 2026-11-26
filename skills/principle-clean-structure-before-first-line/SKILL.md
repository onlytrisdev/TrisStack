---
name: principle-clean-structure-before-first-line
description: "Apply before writing the first implementation line of any non-trivial function, handler, or module. Lock guard-clause early exits (nesting <= 3), value-fed pure domain core vs thin I/O shell, explicit typed error taxonomy, and cohesive single-purpose units."
disable-model-invocation: true
---

# Clean Structure Before First Line

## Rule

Read this full `SKILL.md` before issuing a verification verdict. Before line 1 of any non-trivial function or module, record a brief structural preflight (guards, core/I/O split, error contract, unit roles) and lock four invariants:

1. **Guard clauses**: Exit invalid/edge cases early via `return`, `throw`/`raise`, or error `Result` with control-flow depth `<= 3`.
2. **Value-fed pure core**: Thin shell calls ports, clocks, and RNG, then passes fetched values to a side-effect-free core.
3. **Explicit errors**: Propagate typed errors (`if err != nil` / `Result` / typed exceptions); forbid silent catches and require retry exhaustion to fail closed.
4. **Cohesive units**: Split action-selecting boolean flags into named units; avoid comment-patched blocks.

## Engineering Rationale

When I/O interleaves with business decisions, isolating decision tests typically requires extracting dependencies first, silent catches turn corruption into delayed downstream failures, and workflow-selecting boolean flags expand path combinations up to `2^k` configurations. Locking guard clauses, value-fed core/shell boundaries, and typed error propagation before line 1 lets domain rules be tested directly on plain data without fake I/O ports and bounds cognitive complexity from the first commit.

Use **principle-design-data-shape-first** for core data shapes and concurrency ownership, **principle-prune-dead-paths-first** to clear dead code first, **principle-bound-indirection-and-state** to collapse pass-through layers and narrow mutable scope, and **clean-code-from-day-1** plus **tris-comment-auditor** for diff and comment gating.

| Stack | Guard Clauses (`<= 3` depth) | Value-Fed Pure Core vs Thin I/O Shell | Explicit Error Taxonomy (Zero Silent Catches) |
|---|---|---|---|
| **Python 3.14+** | Early `if not ...: raise DomainError(...)` / `return` | `@dataclass(frozen=True)` + pure functions fed values from FastAPI/CLI shell | Specific `except ConcreteError as exc:` (forbid bare `except:` / `pass`) |
| **TypeScript / Node.js** | Boundary parse + early `return` / `throw` / discriminated result | Pure domain module decoupled from `req`/`res`, ORM, and `Date.now()` | Typed `Error` subclasses / `Result` union (forbid empty `catch {}` or `return null`) |
| **Go** | `if err != nil { return ..., fmt.Errorf("...: %w", err) }` | Pure domain functions accepting fetched values vs HTTP/DB shell | Sentinel/typed errors (forbid `_ = fn()` discards or `panic` for expected errors) |
| **PHP 8.3+** | `declare(strict_types=1);` + early `throw new DomainException` | Pure `readonly` domain classes fed fetched values by controller/repo shell | Typed exceptions (forbid `catch (\Throwable) {}` or `@` suppression) |
| **Java 17+ / C#** | `Objects.requireNonNull` / guard `throw` or `Result` | Pure domain service fed domain values by Spring/ASP.NET shell | `sealed` / typed exception hierarchy (forbid empty `catch (Exception ignored) {}`) |

## Violation Smell

- Arrowhead conditionals and nested blocks (`if { if { for { match { ... } } } }`, nesting depth `> 3`) where the happy path sits inside nested `else` blocks.
- Business calculations calling SQL/HTTP/filesystem APIs, ambient `datetime.now()`/`Date.now()`/`time.Now()`/RNG, or invoking I/O ports directly instead of receiving fetched values from the shell.
- Swallowed errors (`except Exception: pass`, `catch (_) {}`, `_ = repo.Save(...)`, `catch (\Throwable $e) { return []; }`, `catch (Exception ignored) {}`) or bounded retries returning silent success after exhausting attempts.
- Action-selecting boolean mode parameters (`save(order, dryRun)`, `process(data, skipAuth)` — distinct from domain-data booleans) or multi-responsibility functions patched with `// Step 1: ...`, `// Step 2: ...` section comments regardless of line count.

## Verification Criterion

1. **Preflight & Cohesive Signature Audit**: Confirm a brief pre-implementation structural note exists in `tris-state.md` or the plan before the first edit (otherwise certify final structure only, never preflight); inspect every modified signature and unit body to split any action-selecting boolean parameter into named operations and separate mixed responsibilities regardless of line count.
2. **Unified Nesting & Guard Check**: Aligned with **clean-code-from-day-1**, treat function body as depth `0`, increment `+1` for each nested `if`, `for`/`while`, `switch`/`match`, `try`/`catch`, `with`, or inline closure (flat `else if`/`elif` branches share the current depth level); verify depth `<= 3` (passing depth-3 fixtures, failing depth-4 fixtures) and confirm guards exit early via `return`, `throw`/`raise`, or error `Result` before main logic.
3. **Value-Fed Core Purity & Direct-Data Tests**: Inspect direct imports, indirect port/helper calls, and ambient clock/RNG usage inside pure domain modules—confirm zero I/O or non-deterministic calls in core units, and run unit tests calling core functions directly with plain data (without fake I/O ports).
4. **Error Propagation & Retry Exhaustion Tests**: Map every modified error/retry path to a test ID and expected outcome; confirm zero bare catches, discarded errors, or `@` suppressions (exempting only designated non-essential best-effort cleanup that never masks primary errors), and test retry exhaustion with a dependency failing every attempt asserting both attempt count and contracted terminal error.
5. **Static Analyzer & Independent Comment Gate**: Run the target repository's type-checker/linter (`ruff`/`mypy`, `tsc`/`eslint`, `go vet`, `phpstan`, or Java/C# analyzers as applicable to the target repo) with zero errors, dispatch **tris-comment-auditor** in a fresh non-author session or read-only host worker per **clean-code-from-day-1**, confirm zero unresolved `MUST FIX`/`MUST KILL` findings, and record completion in `tris-state.md` at the pointer resolved per the [state schema](../tris-mode/references/state-schema.md) (if the auditor cannot be dispatched, report `NOT VERIFIED` rather than self-certifying `PASS`).
