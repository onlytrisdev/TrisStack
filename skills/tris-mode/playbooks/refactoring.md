# Refactoring

Restructure coupled code cleanly with characterization pins and zero behavioral drift.

## Lite vs Strict

- **Lite:** For a small, localized non-persistence change, pin observable behavior with a characterization test, refactor, then rerun the same check. Report before/after results and stop. Skip the eight-section state and three-role sweep.
- **Strict:** Escalate only when touching auth/crypto/tenant boundaries, persistence/migrations, concurrency/retries, events/cache, or release/audit. Use the state schema, roles and independent verifier below. Choose by risk, not the invocation.

## Trigger & Routing

- **Use When**: Reducing coupling, deep nesting, primitive obsession, N+1 queries, or pass-through wrappers without altering external behavior.
- **Route Elsewhere**: New features -> `backend-service-feature.md`; broken invariants -> `bug-fix.md`; live schema evolution -> pair `data-migration-and-schema.md`; cross-service redesign -> `architecture-design.md` or `adaptive-workflow`.

## Strict workflow: pre-work and review roles

- Read [tris-mode](../SKILL.md), [worker contract](../worker.md), and [state-schema](../references/state-schema.md) before editing.
- **Single-Writer State**: Coordinator uses schema-resolved state path (target `<= 4500`, cap `<= 6000` trimmed UTF-16 code units) for domain shape, pin commands, invariants, and `decision-audit-trail` verdicts.
- **Delegation**: Assign refactoring and tests using configured models within quota. Have a fresh session that authored neither code nor tests verify the exact integrated SHA. Require resolved Line 1 kickoff, committed SHA + accessible ref confirmed received/integrated before writer retirement, and integrated-revision verification. Use Antigravity `swarm_wait` or the host completion wait; never poll.

### Strict execution steps

1. **Pin Behavior & Query Budget**: Trace callers via `impact-analysis` and run a [red-green-tdd](../../red-green-tdd/SKILL.md) **characterization pin** (ordered outputs, typed errors, persisted state — never lint/types alone) green **before** editing. For N+1 fixes on multi-parent, varying-child fixtures, record baseline query counts separately and predeclare a post-batching ceiling (`baseline > budget`, post `<= budget`) with identical behavioral parity.
2. **Pin Partition & Transition Denominator**: Tabulate ID-keyed rows (`formal-logic-and-invariants`) for applicable partitions (`null`/empty, overflow, UTF-8, UTC/DST), overlapping guard priority, legal/rejected `(state, event)` edges, and mid-failure rejections (outcome, final state, allowed side effects, test ID). Require `required - verified == empty` against executed pre/post tests before `PASS` (declared model only, not all concrete inputs).
3. **Name Target Domain Shape**: Via `oop-and-domain-modeling` and `clean-code-from-day-1`: self-validating Value Objects, Aggregate Roots, Ports (`1–3` methods at I/O seams, zero 1:1 helper interfaces), Composition (`<= 1` concrete depth), pure core / thin I/O shell, `nesting <= 3`, and 4-class error taxonomy. Escalate boundary changes to `system-architect`; leave clear local code untouched.
4. **Subtract Dead Weight Safely**: Via [principle-prune-dead-paths-first](../../principle-prune-dead-paths-first/SKILL.md) (and [radical-simplification](../../radical-simplification/SKILL.md) when targeting high-ratio consolidation across duplicated contracts), delete dead code and pass-through wrappers while keeping trust boundaries fail-closed (`principle-fail-closed-at-trust-boundaries`, `backend-engineering`) and never dropping live columns inline (`principle-expand-and-contract-data-evolution`). For an internal API whose callers are all repo-owned, migrate every caller and test in one wave. Scan dynamic registrations and reflection, then refresh the base branch and check for newly added callers. Migrate any stragglers and delete the legacy API in that same wave. Reserve expand-and-contract for public APIs, persisted schemas, and mixed-version rollouts. Move one cohesive seam per unit keeping behavioral pins green and meeting query budgets (e.g., `dryrun_03_php_migration`).
5. **Prove Equivalence & Reader-Load Delta**: Re-run behavioral pins, callers, and query budgets on real runtime; check preserved implicit assumptions with [invariant-hunt](../../invariant-hunt/SKILL.md); confirm lower reader load (`principle-bound-indirection-and-state`; revert if indirection grew without cutting coupling/invalid states); run [tris-comment-auditor](../../../agents/tris-comment-auditor.md).

## Failure Modes

- **Hidden Bug Uncovered**: Preserve pinned behavior first, or split defect to `bug-fix.md`.
- **Boundary / String-DI Miss**: Keep fail-closed authZ/validation; sweep SQL, JSON keys, DI manifests, reflection config.
- **Bloat Regression**: Revert slices adding indirection without cutting coupling or invalid states.

### Strict reply and verification

- Report pre/post pin and query-budget commands, `cwd`, exit codes, `required - verified` partition/transition diff, changed files, [tris-comment-auditor](../../../agents/tris-comment-auditor.md) verdict (`PASS|FAIL|BLOCKED`) + `v1:<sha256>` parity, independent [tris-verifier](../../../agents/tris-verifier.md) verdict (`PASS|FAIL|BLOCKED|UNVERIFIED`) + `expected`/`actual` `fixture-v1:<sha256>` parity on the same revision, and commit sequence. Route to `shipping-and-release.md` **ONLY** when both return `PASS`; else hold with `FAIL`/`BLOCKED`/`UNVERIFIED` and unmet predicates.

> **Compaction Guard**: If truncated at `4800` chars, re-read `<pluginRootPosix>/skills/tris-mode/playbooks/refactoring.md` (`BLOCKED` if unreadable).

## 6-Stack Refactoring Idioms & Traps Appendix

*(Probe native host toolchains in the execution workspace via `python --version`, `node --version`, `go version`, `php --version`, `java -version`, `dotnet --version`; if a target runtime is absent, emit `NOT RUN` and `BLOCKED` — use `N/A` only when out of scope.)*

| Stack | Ports, VOs & Pure Core Idioms | Portability & Refactor Traps |
|---|---|---|
| **Python 3.14+** | `typing.Protocol` ports, `@dataclass(frozen=True, slots=True)` VOs | `frozen=True`/`tuple`/`MappingProxyType` are shallow — deep-freeze nested mutables; `mypy --strict` |
| **TypeScript / Node.js v26+** | Native erasable TS `interface` ports, branded VOs, discriminated unions | Structural typing lets raw `{}` match ports; reject `as any` casts and deep-clone `Date`/arrays |
| **Go 1.22+** *(probe `go version`)* | Consumer-owned `interface` ports, unexported fields + `NewX()` | Typed-`nil` pointers in non-nil interfaces; avoid embedding mutex/`*sql.DB`; cyclic package imports |
| **PHP 8.3+** | `declare(strict_types=1);`, `final readonly class` VOs, interface ports | Batch queries (`RefactoredBatchOrderRepository` in `dryrun_03_php_migration`), PHPStan level 8+ |
| **Java 17+** | `record` VOs with `List.copyOf()`, `sealed interface` variants | Watch JPA/Hibernate dirty-checking & lazy-loading proxies leaking across core seams |
| **C# .NET 8+** *(probe `dotnet --version`)* | `sealed record` VOs (`private` ctor + `Create()`); avoid `struct` VOs unless default state is valid/handled (`default(T)` skips `Create()`, test `default(T)` in pin) | DI captive dependencies (`Scoped` repo inside `Singleton`); validate `with` paths; Roslyn `CA1031` |
