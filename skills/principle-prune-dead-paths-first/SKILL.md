---
name: principle-prune-dead-paths-first
description: "Apply when sequencing an addition, refactor, or rewrite. Remove verified-dead code, redundant internal checks, and orphan stubs first while preserving fail-closed external trust-boundary validation, then build on the simpler base."
disable-model-invocation: true
---

# Subtract Before You Add

## Rule

Read the full file (including Verification Criterion) before deleting code or concluding pass.

1. **Remove verified-dead weight first**: Delete dead code, unused flags, and unused routes/scripts/config after checking CI, DI, and external callers (retain if unconfirmed).
2. **Cut to observed spec**: Implement minimum behavior tied to an explicit requirement, caller, or bottleneck.
3. **Cut internal guards, never boundaries**: Drop duplicate internal checks only when every constructor/factory enforces the invariant—always **preserve** fail-closed boundary validation (**principle-fail-closed-at-trust-boundaries**, **principle-validate-once-at-ingress**).
4. **Retire stubs and columns safely**: Delete hollow stubs; forbid permanent wrappers while gating column drops on **principle-expand-and-contract-data-evolution** (zero readers/rollback safe).

## Engineering Rationale

Adding code on top of dead paths, obsolete flags, and duplicate internal checks forces every new change to route around legacy corpses, expands configuration space up to `2^k` Boolean combinations, and obscures where invariants are enforced. Subtracting verified-dead weight first shrinks the surface area before construction, making the minimal new design clear and reducing test and review scope.

Crucially, subtraction targets **verified-dead weight and redundant internal re-checking**, never external trust-boundary guards or active external entry points. Deleting a "deprecated" HTTP endpoint or deploy script solely because static repo grep shows zero callers breaks external clients and pipelines; deleting an internal null/empty check merely because a type is `frozen` or `readonly` breaks invariants if constructors accept `None` or `""`. Similarly, retiring a live database column requires bounded transitional adapters rather than immediate `DROP COLUMN` so rolling deploys and rollbacks stay safe. After clearing dead weight, use **principle-clean-structure-before-first-line** to shape newly added units cleanly and keep edits minimal without speculative hooks.

- **Multi-stack backend applicability**:
  - **Python 3.14+**: Delete unused internal helpers and dead flag branches, and drop redundant `if x is None` checks inside domain services only when `__post_init__`/factories enforce non-null/non-empty invariants across all instantiation paths—keeping Pydantic/boundary validation fail-closed and verifying external callers before deleting deprecated FastAPI/CLI routes.
  - **TypeScript / Node.js**: Remove dead handlers and unreferenced scripts only after verifying CI/deploy pipelines and external consumers have migrated; eliminate duplicate internal checks once strict boundary parsing produces validated domain types, while keeping HTTP/webhook signature and payload validation fail-closed.
  - **Go**: Delete dead unexported helpers, unused struct fields, and unreachable branches; verify external/gRPC/HTTP callers before removing exported endpoints, return typed errors at boundaries, and avoid duplicate `nil` checks only on non-pointer values guaranteed valid at construction.
  - **PHP 8.3+**: Remove dead `switch` branches and unused helpers; because `readonly string` still permits `""`, drop internal `empty()`/`isset()` guards only after verifying `declare(strict_types=1);` `__construct`/factory invariants reject invalid states, while keeping middleware and request validation fail-closed.
  - **Java 17+ / C#**: Remove unused Spring/ASP.NET filters and dead DI bindings only after checking reflection/config/annotation wiring; drop redundant internal null/range checks only when domain record compact constructors or factories enforce those preconditions, while preserving strict controller/DTO boundary validation.

## Violation Smell

- Deleting a deprecated HTTP route, `package.json`/CI script, or config key solely from static repo search without checking external clients, pipelines, or DI manifests.
- Dropping a live database column before legacy readers, scheduled jobs, and rollback-eligible versions can run without it.
- Adding a new service, cache layer, or generic extension hook alongside legacy paths without an observed requirement, caller, or measured bottleneck.
- Removing internal `None`/`""` guards purely because a class is `@dataclass(frozen=True)` or `readonly` without proving constructor-time enforcement—or deleting external boundary validation in the name of "simplicity".
- Leaving hollow stub files, commented-out blocks, or empty boilerplate doc sections instead of deleting them cleanly.

## Verification Criterion

1. **Candidate Disposition & Static Regression Gate**: Record every dead-code, route, script, or config candidate in the touched area as `removed`, `retained (with evidence)`, or `unresolved` (checking DI, CI, manifests, and external callers); run the repo analyzer (`ruff`/`mypy`, `tsc --noUnusedLocals`/`eslint`, `go vet`/`staticcheck`, `phpstan`, or Java/C# compiler checks as applicable to the target repo) with command and baseline recorded as a regression gate.
2. **Ordered Checkpoints, Spec Trace & Invariant/Boundary Tests**: Verify the subtraction checkpoint passes tests before the addition checkpoint (or record why atomic coupling is required), trace every new component to a concrete requirement or measured bottleneck, execute both positive and negative boundary tests confirming valid inputs succeed while rejected inputs return `4xx`/typed errors with zero protected state side effects, and—whenever any internal null/empty/range guard is deleted in reliance on type or value-object invariants—execute explicit constructor/factory negative tests across every reachable instantiation path (both raw construction and factory/deserialization paths) proving invalid, empty, or boundary inputs raise/reject rather than silently succeeding (e.g., an unvalidated `@dataclass(frozen=True)` or PHP `readonly` value object without `__post_init__`/`__construct` enforcement).
3. **Evolution Safety & Substantive Purpose Check**: For live persisted column or contract retirements, confirm transitional adapters specify removal criteria and schema smoke tests pass without the column after legacy consumers and rollback windows close; verify touched docs/stubs contain zero hollow boilerplate by checking each retained section states a concrete rule or mechanism (treating `>= 20` alphanumeric characters strictly as a structural minimum).
