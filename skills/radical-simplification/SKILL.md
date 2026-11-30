---
name: radical-simplification
description: Apply a high-ratio deletion and abstraction forcing lens when explicitly asked to "delete half the codebase without breaking anything" or radically shrink maintained code via contract consolidation. Not for routine local renames or cleanup (use refactoring or principle-prune-dead-paths-first).
disable-model-invocation: true
---

# Radical Simplification

Use an aggressive deletion target (e.g., `50%` net reduction) as **design pressure to discover shared abstractions and collapse duplicated contracts**, never as pressure to golf code, drop behavior, or weaken tests. The agent is allowed to miss `50%` when remaining code is essential; the agent is **never** allowed to cheat the denominator.

Follow [tris-mode](../tris-mode/SKILL.md), [worker contract](../tris-mode/worker.md), and [clean-code-from-day-1](../clean-code-from-day-1/SKILL.md). Delegate characterization and behavioral parity to [refactoring](../tris-mode/playbooks/refactoring.md), dead-code proof to [principle-prune-dead-paths-first](../principle-prune-dead-paths-first/SKILL.md), and caller discovery beyond grep to [impact-analysis](../impact-analysis/SKILL.md).

## 1. Lock the Denominator and Counting Rules Before Deleting

1. **Pin exact baseline identity and tooling:** commit SHA (or pinned snapshot manifest), exact in-scope file list/globs, formatter + SLOC counter **tool versions**, and **SHA-256 hashes of every exclusion/classification config** (`.clocignore`, formatter config, generated-file rules).
2. **Apply the identical pinned rule set to both snapshots:**
   - Metric: **net maintained production SLOC** = `(SLOC_before - SLOC_after) / SLOC_before`.
   - Report **tests, fixtures, generated files, vendored libraries, and docs separately**—never inflate reduction by deleting tests, comments, blank lines, or generated code.
   - Reconcile **every added, moved, renamed, and reclassified file**: all new or moved production code (shared helpers, extracted modules, adapters) counts in `SLOC_after`. Moving 400 lines to another directory or reclassifying a file as "generated" is `0%` real reduction.
   - Never alter exclusions, formatter config, or scope between before and after measurements.

## 2. Inventory Behavior Before Consolidation

1. **Enumerate the observable contract:** public APIs/CLI flags/UI flows, wire formats and ordering, error codes/messages, persisted schemas and side effects, configuration keys, telemetry/audit hooks, and dynamic/reflection/config callers (verify via [impact-analysis](../impact-analysis/SKILL.md)—"zero grep hits" is never proof of deadness).
2. **Consolidate only genuinely identical contracts:**
   - Merge two paths only when they enforce the same invariant and contract; express intentional differences via injected policies or data tables ([oop-and-domain-modeling](../oop-and-domain-modeling/SKILL.md)).
   - Extracting a shared runtime (e.g., one `JsonRuntime` replacing three hand-rolled parsers/cache writers) counts only when duplicated implementations disappear—**not** when branches are merely hidden behind one flag-driven mega-dispatcher.
3. **Prune in small verifiable waves:** remove proven-dead paths first, then consolidate one seam per wave, re-running characterization and contract suites after each wave.

## 3. Anti-Cheat Veto Gates (Any Violation = Invalid Simplification)

Reject any edit that inflates deletion numbers by:
- **Test/assertion erosion:** deleting, skipping, loosening, or mocking away existing tests or assertions.
- **Silent feature or safety removal:** dropping public endpoints, CLI options, error handling, fail-closed auth/tenant/input validation, rollback logic, or contracted observability.
- **Complexity laundering / code golf:** minifying identifiers, packing dense unreadable one-liners (violating `nesting <= 3` or clarity), stuffing executable logic into regexes/strings/JSON/YAML config/generated code, or adding external dependencies solely to lower local SLOC.
- **Unverified parity:** claiming "nothing broke" from compilation alone or without re-running the pinned behavioral surface.

## 4. Required Receipt

1. **Pinned Denominator & Config Parity:** base SHA, final SHA, fixed file scope, formatter/SLOC tool versions + config/exclusion SHA-256 hashes, `SLOC_before`, `SLOC_after`, net delta (`%`), file reconciliation (added/moved/reclassified), and separate counts for tests/generated/config.
2. **Eliminated Duplication & Dead Paths:** exact groups of redundant implementations/dead modules removed and the unifying abstraction that replaced them.
3. **Behavioral Parity Table:** pre-edit vs post-edit executed checks on the same real surface (plus [tris-comment-auditor](../../agents/tris-comment-auditor.md) and [tris-verifier](../../agents/tris-verifier.md) receipts in Strict mode).
4. **Retained Complexity & Target Verdict:** what was kept and why, plus explicit target result (`MET | MISSED | NOT EVALUATED` — e.g., `34.2% net production SLOC reduction with 100% parity; missed 50% target because remaining modules carry distinct external wire contracts`).

## 5. Workflow Chaining

- **Upstream triggers:** invoked directly or chained from [refactoring](../tris-mode/playbooks/refactoring.md) or [legacy-decomposition-and-strangler](../tris-mode/playbooks/legacy-decomposition-and-strangler.md).
- **Mandatory downstream chain:** trace callers via [impact-analysis](../impact-analysis/SKILL.md) + pin behavior with [red-green-tdd](../red-green-tdd/SKILL.md) -> check preserved implicit assumptions with [invariant-hunt](../invariant-hunt/SKILL.md) -> close Strict runs with [tris-comment-auditor](../../agents/tris-comment-auditor.md) and [tris-verifier](../../agents/tris-verifier.md).
