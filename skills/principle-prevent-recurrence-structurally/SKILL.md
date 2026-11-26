---
name: principle-prevent-recurrence-structurally
description: "Apply when a mistake or manual correction recurs a second time. Encode the rule structurally in architecture, types, lints, hooks, or tests rather than repeating prose reminders."
disable-model-invocation: true
---

# Encode Lessons in Structure

## Rule
When a correction or defect happens a second time, stop adding prose reminders and encode the fix structurally at the highest effective layer: architecture, type system, database constraint, automated lint/hook, or behavioral test—reserving prose rules solely for irreducible judgment calls. Read full `## Verification Criterion` before sign-off.

## Engineering Rationale
Prose rules decay as context grows and depend on human or agent recall, whereas structural constraints make the mistake impossible or catch it deterministically at the configured enforcement point. A newly added check cannot be trusted until the **same unchanged enforcer** is proven to reject the historical broken pattern *for the violated invariant* and accept the minimally corrected fixture.

Escalate recurring fixes strictly from strongest to weakest tier: (1) **Architecture & Data Model** (single state owner, one supported code path, hide internals so invalid usage cannot compile or link), (2) **Type System, DB Constraint & Automated Lint/Gate** (actionable diagnostics naming the required replacement), (3) **Automated Behavioral Regression Test**, and (4) **Prominent Rule + Concrete Failure Example** only when judgment is irreducible.

Apply structural guards across the full stack, stating explicitly **where** each check runs and **what action** it blocks: relational database `UNIQUE`/`CHECK`/foreign-key constraints (blocking invalid writes), startup configuration assertions (aborting service boot), module import-boundary rules and pre-merge CI checks (blocking PR merge), and host-supported runtime hooks (or a CLI/CI gate when hooks are unavailable). For example, Antigravity uses `scripts/trisstack_hook.mjs` via `hooks.json` for compaction recovery and anti-polling guards at `SessionStart` and `PreInvocation`. Note that `scripts/trisstack_doctor.mjs` is a standalone/CI verification gate and is **not** invoked by `scripts/trisstack_hook.mjs`.

Across stacks: enforce invariants via frozen dataclasses/static type checks/AST linters (Python 3.14), strict compiler flags and dependency-boundary lint rules (TypeScript/Node.js), unexported `internal/` package boundaries and static analyzers (Go), `strict_types` + static analysis rules (PHP 8.3+), or package/assembly visibility plus ArchUnit/Roslyn analyzers (Java 17/C#).

## Violation Smell
- Appending stronger "NEVER do X" warnings to rules or prompts after two identical regressions instead of adding a mechanical guard.
- Maintaining hand-synchronized lists across multiple files instead of generating or validating them from one authoritative source.
- Adding a lint, hook, or test without verifying it rejects the historical defect for the right reason, or allowing unexpiring suppressions and config-level exclusions.

## Verification Criterion
- **Static / Structural Check**: Every recurring defect (`>= 2` occurrences) is linked in review records either to (a) a committed structural enforcer (architecture boundary, constraint, type, lint/hook, or regression test) paired with pruned redundant prose once unrepresentable, or (b) an explicit irreducible-judgment exception explaining why automated distinction is infeasible plus a concrete failure example.
- **Suppression & Retirement**: Pre-merge gates reject all in-scope line-level suppressions and file/config exclusions that lack a reason, owner, or valid future expiry date (`current_UTC_date >= expiry_date` must fail, verified at the day-before-expiry pass / on-expiry fail boundary); retire obsolete prose rules to keep rule budgets lean.
- **Executable Proof**: Under the same unchanged enforcer version, CI/local runs execute two paired cases and pass only when both expectations hold: (1) the historical invalid fixture is rejected with the expected invariant violation reason (and when a pre-fix baseline exists, verify it accepted that fixture), and (2) the minimally repaired fixture passes—recording exact command, fixture IDs, expected vs actual outcomes, and revision.

- **Related**: `scripts/trisstack_doctor.mjs`, `scripts/trisstack_hook.mjs`, `hooks.json`, `mistake-proofing`, `session-retrospective`, `principle-enforce-static-type-contracts`, `principle-prune-dead-paths-first`.
