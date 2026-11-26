# Multi-Phase Plan

Sequence multi-milestone delivery into DAG-ordered, independently verifiable stages before implementation.

## Trigger & Anti-Trigger Routing

- **Use When**: Work spans coupled modules, services, repos, schema waves, or rollout/compatibility dependencies needing a DAG, per-node gates, and operator review.
- **Route Elsewhere**:
  - For implementation, route to [autonomous-run](autonomous-run.md) or `adaptive-workflow` regardless of wave count. Planning may be a sub-step; an intermediate plan does not require approval to continue reversible work.
  - Contested shapes: run `system-architect` or `parallel-bakeoff` (`architecture-design.md`) first.
  - Isolated schema evolution: route to `data-migration-and-schema.md`.
  - 1–2 file task *(only if settled AND free of multi-wave compatibility/approval gates)*: route to `backend-service-feature.md`, `bug-fix.md`, or [refactoring.md](./refactoring.md).

## Pre-work and session state

- Read [tris-mode](../SKILL.md), [worker contract](../worker.md), [state-schema](../references/state-schema.md), and cited `principle-*` leaves.
- **Single-Writer State**: Coordinator initializes `tris-state.md` in the resolved Strict state/run directory (`<run-dir>` per [state schema](../references/state-schema.md); 8 headings, target 4500, cap 6000 UTF-16 units), sets `Active Playbook: multi-phase-plan.md`, selects one `plan_path` (default `<run-dir>/plan-<slug>.md`, or chosen repo ADR), and links `plan_path` + `decision-audit-trail` TSV.
- **Parallel planning**: Give each branch a disjoint scope. Use configured models, the resolved two-line kickoff and no polling. Have a fresh non-author session review the exact integrated SHA. When the requested deliverable is a plan, verify `plan_path`; a verified plan alone does not close an implementation request.

## Ordered Execution Steps

1. **Apply Routing & Lock `plan_path`**: Skip planning ONLY under Route Elsewhere; else lock the single `plan_path` and initialize `tris-state.md`.
2. **Settle Unknowns via Isolated Spikes**: Inspect read-only or run spikes under `<run-dir>/spike-<slug>/` with fixture-only credentials and verified isolation from shared DBs/queues (else `BLOCKED`, `NOT RUN`). Escalate shape ties to `system-architect`/`parallel-bakeoff`; ask operator only for product calls.
3. **Build Acyclic DAG**: Apply `formal-logic-and-invariants`, `oop-and-domain-modeling`, `clean-code-from-day-1`, `principle-state-invariants-before-implementation`, and `principle-gate-incremental-units`. Record the target end-state architecture: final owners, boundaries, and dependencies to remove. Permit temporary breakage only on an isolated branch: name the failing check, the phase that restores it, and the observable recovery condition. Never merge an exception; require the full integration gate green on the recovered branch tip against the current base. Define `{id, depends_on, scope, recovery}` (reject cycles/dangling edges; admit ready nodes riskiest-first: `repro -> pin -> subtract -> expand -> cutover -> contract`), Aggregate owners, Ports, `nesting <= 3` pure-core/thin-shell splits, 4-class errors, pre/postconditions, and boundary proofs (`null`/empty, overflow, UTF-8, UTC/DST).
4. **Attach Falsifiable Node Gates**: Bind each node to `backend-engineering`, `red-green-tdd`, `impact-analysis`, `adversarial-review`, and `tris-comment-auditor` (or justify `N/A`). Where tenant-scoped, verify Principal A reads/writes A and fails closed (`403`/`404` per contract, 0 leak/mutation) on B; enforce `principle-fail-closed-at-trust-boundaries`, `principle-expand-and-contract-data-evolution`, and `principle-design-for-partial-failure`.
5. **Deliver Bound Plan Snapshot**: Pin `plan_path` (`expected_target_mode`, `expected_revision_or_snapshot` per `tris-verifier`) for `PLAN_APPROVED` review; for a planning-only request, stop without editing code.

## Failure Modes & Recovery

- **DAG Node Failure**: Block transitive dependents, keep green sibling branches, and run node-scoped rollback or forward-fix restoring invariants.
- **Schema Drop Fence**: Separate `N-1`/`N` coexistence from `DROP`: require pinned keyset + watermark parity (`missing == extra == unequal == 0`), verified `N+1` new-only writes, and drained/disabled legacy consumers + rollback targets before operator-approved `DROP`.
- **Missing Prerequisite**: Probe host SDKs; absent required runtime/creds -> `BLOCKED`/`NOT RUN` (never mock).

## Reply & Verification Contract

- Return bound `plan_path` digest, `PLAN_APPROVED` (`measured` vs `inferred`; `PASS` is for implemented code), `tris-state.md`, DAG, node gates (`cwd`, runner, non-empty counts), and `Open Blockers`.

> **Compaction Guard**: If truncated at `4800` chars, re-read `<pluginRootPosix>/skills/tris-mode/playbooks/multi-phase-plan.md` (`BLOCKED` if unreadable).

## 6-Stack Phase Gate Command Templates (Appendix)

*(Templates only — each phase must specify `cwd`, resolved runner/target, non-zero test counts, and build-wired linters. Probe native host SDKs via `--version`/`go version`; on this verification host `Python 3.14.4`, `Node.js v26.12.1`, `PHP 8.3.30`, and `Java 17+` are installed while **Go and .NET SDK are absent**, so never fabricate `go`/`dotnet` runs.)*

| Stack | Executable Gate Template | Migration & Contract Tooling |
|---|---|---|
| **Python 3.14+** | `python -X utf8 -m unittest discover -s tests -v` + `mypy --strict` / `ruff` | Alembic/Django sequential waves; separate `CREATE INDEX CONCURRENTLY` from TX DDL |
| **TypeScript / Node.js v26+** | `tsc --noEmit --strict` + `node --test <suite>` | Prisma/Knex additive-first DDL; test `int64`/JSON bounds & `AbortSignal` timeouts |
| **Go 1.22+** *(probe `go version`)* | `go test -count=1 -race ./...` + `go vet ./...` | `golang-migrate`/`goose` phased SQL; consumer-owned `interface` seams per slice |
| **PHP 8.3+** | `php -d zend.assertions=1 vendor/bin/phpunit` + `vendor/bin/phpstan analyse` | Doctrine/Laravel expand-backfill-cutover-contract (`dryrun_03_php_migration`) |
| **Java 17+** | `mvn test` / `./gradlew test` (with `-Xlint:all` wired in compiler plugin/DSL) | Flyway/Liquibase online DDL + contract parity gates |
| **C# .NET 8+** *(probe `dotnet --version`)* | `dotnet test` (with Roslyn `CA1031` / `TreatWarningsAsErrors` in `.csproj`) | EF Core phased migrations separating deployable app waves |
