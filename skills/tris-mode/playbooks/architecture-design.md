# Playbook: Architecture Design

Design module boundaries, state ownership, Hexagonal Ports & Adapters, domain models, transition/failure matrices, and rollout compatibility **before** coding. If truncated at 4800 chars, re-read full file for Section 6 Appendix.

## 1. Purpose & Sibling Boundaries

- **Scope**: Pre-implementation spec/contract locking for aggregate boundaries, state ownership, API/event contracts, tenant boundaries, or competing shapes. Stops at verified spec + state handoff (`0` code edits).
- **Routing**: Settled service -> `backend-service-feature.md`; milestone plan -> `multi-phase-plan.md`; behavior refactor -> `refactoring.md`; read-only mapping -> `investigation.md`.

## 2. Pre-Work Gate & Session State

- Read `../SKILL.md`, `../worker.md`, `../references/state-schema.md`, `../../system-architect/SKILL.md`, R2 skills (`oop-and-domain-modeling`, `backend-engineering`, `formal-logic-and-invariants`, `clean-code-from-day-1`), and Section 7 principles.
- **State (`tris-state.md`)**: Use the resolved Strict state/run directory (per [state schema](../references/state-schema.md)); report `BLOCKED` if the path cannot be resolved. Init 8 headings **only if absent**; else validate live file, merge ONLY the 4 architectural headings (`state-schema.md`), and verify the other 4 stay unchanged. Put large tables in `arch-<slug>.md` **beside resolved state file**.

## 3. Execution Workflow

1. **Attack Premise & Scope**: Contrast assumptions vs requirements; reject compat flags; list touched services, tables, queues, caches, and trust boundaries.
2. **Compare Shapes (`Shape A` vs `Shape B`)**: Sketch `>= 2` designs (`system-architect`). Assign **1 owner** + **1 canonical write path** per item (`State Item -> Owner -> Entry -> Writers`), minimizing caller surface. For an unresolved UX or interaction fork, use the [decision experiment](decision-experiment.md) instead of guessing or running a full bakeoff. Compare how users complete the primary journey, understand feedback, encounter errors, and recover; control count is not a success metric. For architectural forks, escalate invariant ties, `>= 3` services/aggregates changing together, or contested trade-offs to `parallel-bakeoff` (`BLOCKED` if unavailable).
3. **Model Domain & Hexagonal Boundaries**: Split **Pure Transitions** (`Apply(state, effects) | Reject(error)`, `0` Port I/O or ambient clock/ID/RNG) from **Application Shell** (`Clock`/`IdGenerator`/Ports) and **Adapters**. Assign `Replay(saved_outcome)` to core or shell. Use immutable VOs, Entities, Aggregates, Tell-Don't-Ask, and composition/strategy over inheritance.
4. **Lock Contracts & Matrices**: Lock schemas, RFC 9457 errors, trusted `tenant_id` write checks, scoped `(tenant_id, op, idempotency_key)` + `409`/`422` conflict + atomic business+outbox+idempotency TX, truth tables (`ABSENT`/`NULL`/empty/overflow/UTF-8/UTC), and `State x Event (+ Ordered Guards) -> Apply | Replay | Reject` with frame conditions (unauthorized + duplicate key -> `Reject`, `0` replay leak).
5. **Failure-Mode & Rollout**: List dependency failures, durable state, CAS/ordered locks, commit-before-ACK recovery, retry/DLQ bounds, and `expand -> backfill -> cutover -> contract` (`App x Schema`) + contraction gate. Mark inapplicable controls `N/A — <reason>`.
6. **Adversarial Design Review**: Run `impact-analysis` (10 surfaces) AND a revision-pinned review by a **fresh non-author session or subagent** (`tris-verifier` or a read-only `adversarial-review` spec check). Use the configured model; a different model is optional. Local `system-architect` covers authoring only.
7. **Persist & Hand Off**: Merge the 4 architectural headings into `tris-state.md`, record deferred runtime tests (`UNVERIFIED`), and sequence units.

## 4. Core Invariants & Failure Modes

- **Invariants**: Single owner + write path; `0` I/O/ambient clock/RNG in pure core; closed sum states; participating-connection-only DB TX (`0` HTTP/broker I/O in `BEGIN..COMMIT`); trusted `tenant_id` on every write; constructor invariant checks.
- **Failure Modes**: Split-brain writers -> reopen Step 2; contested `>= 3` services/aggregates -> `parallel-bakeoff`; state `> 4500` UTF-16 units -> offload beside state file; independent review unavailable or required review `NOT RUN` -> `BLOCKED` (never lock spec).

## 5. Exit Criteria & Output Contract

- **Exit Gate**: Satisfies 6 `system-architect` sections, `State Ownership`, `Pure Core`, `5-Check Contract` (`Tenant Write`, `Idempotency`, `Transition Matrix`, `TX Scope`, `Phased Migration`), `required_design_checks - verified_design_checks == empty`, `0` open `CRITICAL`/`HIGH`/`MEDIUM` findings, and an independent `PASS` on the pinned design.
- **Output**: 6-section Spec (`prose-precision`/`engineering-docs` optional without altering schemas/IDs/paths), resolved `tris-state.md` path, review receipt, and static vs deferred runtime `Planned` checks (`NOT RUN` until implementation).

---

## Extended Reference Appendix

### 6. Language-Agnostic 6-Stack Design & Candidate Check Matrix

Reference `../../backend-engineering/references/multi-stack-patterns.md` for concrete stack patterns. All columns list **candidate checks** (never pre-claimed as executed); report executed vs static vs `NOT RUN` per run with `revision/SHA`, `cwd`, tool version, expected vs observed, and `exit_code`/`counts` (or `NOT RUN` reason). On hosts lacking `go` or `.NET SDK`, Go and C# runtime checks stay `NOT RUN` (never fabricate `go test` or `dotnet test` logs).

| Design Dimension | Python 3.14+ | TypeScript / Node.js v26+ | Go 1.22+ | PHP 8.3+ | Java 17+ | C# .NET 8+ |
|---|---|---|---|---|---|---|
| **Hexagonal Port Abstraction** | `typing.Protocol` (`1-3` methods) | Structural `interface` port | Small consumer-side `interface` | Domain `interface` + `final readonly class` adapter | Domain `interface` + `final` adapter | Domain `interface` + `sealed` adapter |
| **Closed State & Value Objects** | PEP 695 union + `@dataclass(frozen=True, slots=True)` VO | Discriminated `kind` union + `__brand` / `private` ctor VO | Unexported marker interface + unexported struct + `NewX()` | `@phpstan-sealed` / backed `enum` + `final readonly class` VO | `sealed interface` + `Visitor<R>` + `record` compact ctor VO | *State:* `abstract class` (`private` ctor) + nested `sealed class` variants + `IVisitor<R>` (compile-checked); *VO:* independent `sealed record` |
| **Pure Core & Ambient-Call Check** | `domain/` AST import + forbidden ambient-call (`time`/`random`) check + factory DI | `domain/` ESLint/AST import check **plus** forbidden `Date.now()`/`Math.random()` direct+helper call checks + `#field` ctor DI | Package import DAG + forbidden `time.Now`/`rand` check + `NewService()` in `main` | Composer/PHPStan layer + forbidden global clock/RNG check + `readonly` ctor DI | ArchUnit/package check + injected `Clock` check + ctor DI | NetArchTest/Roslyn dependency + `DateTime`/`Random` ban + DI root |
| **Candidate Verification Commands** | `unittest` / `pytest` + AST purity fixtures (direct & helper ambient calls rejected) | `node --test` + `tsc --noEmit` + AST ambient-call negative fixtures | `go vet` / `go test -count=1 -race ./...` *(NOT RUN if `go` absent)* | `php -d zend.assertions=1` / PHPStan | `java -ea` / JUnit / `mvn test` | `dotnet test` *(NOT RUN if `.NET SDK` absent)* |

### 7. Verified Cross-Links & Principle Bindings

- **Mode & Workflow**: `../SKILL.md`, `../worker.md`, `../references/state-schema.md`, `../../system-architect/SKILL.md`, `../../parallel-bakeoff/SKILL.md`, `../../impact-analysis/SKILL.md`, `../../adversarial-review/SKILL.md`, `../../prose-precision/SKILL.md`, `../../engineering-docs/SKILL.md`.
- **Domain Pillars & Agents**: `../../backend-engineering/SKILL.md`, `../../backend-engineering/references/multi-stack-patterns.md`, `../../formal-logic-and-invariants/SKILL.md`, `../../clean-code-from-day-1/SKILL.md`, `../../oop-and-domain-modeling/SKILL.md`, `../../../agents/tris-architect.md`, `../../../agents/tris-verifier.md`.
- **Principles**: `../../principle-falsify-failed-assumptions/SKILL.md`, `../../principle-remodel-broken-assumptions/SKILL.md`, `../../principle-make-invalid-states-unrepresentable/SKILL.md`, `../../principle-depend-on-abstractions/SKILL.md`, `../../principle-composition-over-inheritance/SKILL.md`, `../../principle-encapsulate-invariants-in-domain-objects/SKILL.md`, `../../principle-bound-indirection-and-state/SKILL.md`, `../../principle-prune-dead-paths-first/SKILL.md`, `../../principle-validate-once-at-ingress/SKILL.md`, `../../principle-fail-closed-at-trust-boundaries/SKILL.md`, `../../principle-design-for-partial-failure/SKILL.md`, `../../principle-expand-and-contract-data-evolution/SKILL.md`, `../../principle-explicit-consistency-and-isolation/SKILL.md`, `../../principle-exhaust-every-truth-table-case/SKILL.md`, `../../principle-state-invariants-before-implementation/SKILL.md`, `../../principle-idempotent-state-convergence/SKILL.md`, `../../principle-gate-incremental-units/SKILL.md`, `../../principle-verify-executed-behavior/SKILL.md`.
