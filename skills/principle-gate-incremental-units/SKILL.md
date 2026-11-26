---
name: principle-gate-incremental-units
description: "Apply to multi-step work (sweeps, data/schema evolutions, refactors, parallel worker slices, and commit stacks). Break work into small cohesive units that each end in a verified green state before starting the next, ordered so the sequence proves itself."
disable-model-invocation: true
---

# Sequence Verifiable Units

## Rule

Break multi-step work into cohesive units moving from a verified baseline (`U_0`) through one bounded change to an explicit green gate.

1. **Gate every unit**: Declare checks pre-edit; never advance on red or skipped checks (even after codemods). Fix or revert to the last green unit on failure.
2. **Integrate serially**: Prepare parallel slices concurrently, then merge and gate one slice at a time on the latest green baseline.
3. **Proving order**: Repro before fix, pin before delete, delete before reshape, baseline before tuning, additive before drop.
4. **Track state**: Owner logs `## Completed Units` per [state schema](../tris-mode/references/state-schema.md).

## Engineering Rationale

Each verifiable unit establishes a clean transition check: when an identical predicate passes on `U_{k-1}` and fails on `U_k` under equivalent inputs and environment, `U_k` is the first delta to investigate (even when interaction with earlier changes contributes, and acknowledging that untested predicates can still harbor latent defects).

Batching unverified edits, accepting skipped checks, or merging concurrent slices without per-merge gating entangles failures, breaks bisection, and leaves half-migrated callers failing mid-flight.

## Violation Smell

- **Big-bang unverified diffs**: Editing models, persistence repositories, handlers, and tests across a dozen files before running a single compiler, linter, or test suite.
- **Unchecked automated sweeps**: Running a codemod or bulk search-and-replace across modules without checking each unit or target boundary incrementally.
- **Unchecked concurrent slice merges**: Accepting two worker slices with disjoint files solely on their separate baseline runs without gating the merged integration state.
- **Destructive cutover ordering**: Dropping a legacy database column, API field, or endpoint before verifying backfill parity, zero live readers/writers (including old binaries, jobs, and supported rollbacks), and a tested recovery path.
- **Entangled behavioral and structural changes**: Combining formatting/rename sweeps with behavioral fixes in one unit so reviewers and `git bisect` cannot isolate regressions.
- **Stacking on red or skipped checks**: Continuing to unit `U_{k+1}` while `U_k` fails, skipped required tests, or modified a package without testing affected downstream callers.
- **Broken interface seam transitions**: Changing a shared repository, service port, or DTO contract in-place across all callers at once instead of adding the new contract -> migrating implementations and callers per unit -> removing the legacy signature.

### Stack-Specific Unit Sequencing Examples

| Runtime Stack | Big-Bang Smell | Verifiable Unit Sequence & Gate |
|---|---|---|
| **Python 3.14+** | Rewriting a repository protocol, 8 callers, and SQL tables together | Add new method -> migrate callers by module (`pytest -q` per unit, 0 skips on required checks) -> remove legacy method |
| **TypeScript / Node.js** | Modifying a shared DTO type and all route handlers in one unbuilt pass | Add optional/versioned field -> update producers & consumers (`tsc --noEmit && node --test`) -> tighten type |
| **Go** | Refactoring package exports without testing downstream caller packages | Move cohesive unit -> satisfy interface seam -> run `go test -count=1 ./<pkg> ./<caller_pkgs>...` (when Go SDK installed) |
| **PHP 8.3+** | Dropping a legacy database column right after a `phpunit` pass | Additive column -> dual-write & backfill -> reader cutover (`phpunit`) -> verify zero live/rollback readers & recovery path -> drop column |
| **Java / C#** | Combining automated IDE rename sweeps with behavioral logic changes in one commit | Unit 1: mechanical refactor (`mvn test` / `dotnet test` when SDK installed); Unit 2: behavioral fix |

## Verification Criterion

A multi-step change passes this principle only when initial baseline `U_0` and every accepted unit `U_k` satisfy all 6 conditions:

1. **Verified `U_0` and defect-fix separation**: Record `U_0` ref and green baseline gate before `U_1`. For defect fixes, capture the expected reproducer failure separately while confirming unaffected baseline checks stay green (never count the red reproducer as a completed unit), then verify that same reproducer passes post-fix.
2. **Pre-declared non-vacuous gate**: Before editing `U_k`, name the command, working directory, affected caller scope, and required checks; after `U_k` (including codemods), verify the exact revision ran all named checks with expected outcomes (`skipped` required checks or absent toolchains are `blocked`, never green).
3. **Single cohesive seam & proving order**: `U_k` touches one bounded concern without mixing renames, subtraction, and new behavior; tests precede fixes, baselines precede tuning, subtraction precedes restructuring, and additive compatibility precedes deletion.
4. **Serial integration of parallel slices**: Workers may prepare disjoint slices concurrently, but only the coordinator merges one slice at a time onto the latest green integration revision and gates the merged state before accepting the unit.
5. **Stop-on-red and safe cutover/rollback**: On any non-zero or blocked gate, halt progression and fix or revert `U_k` to `U_{k-1}`; destructive drops require a separate final unit gated on backfill parity, zero active/rollback consumers, and a tested data-recovery path.
6. **Canonical owner state tracking**: When harness state is active, the coordinator/run owner (not workers) records each accepted unit under `## Completed Units` at the hook-resolved state path with revision/ref, command/test IDs, result, and artifact path per [state schema](../tris-mode/references/state-schema.md).
