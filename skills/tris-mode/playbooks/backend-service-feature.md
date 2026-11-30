# Playbook: Backend Service Feature

Deliver a backend service capability (HTTP/RPC/webhook/worker, aggregate, ACID persistence + outbox/idempotency, fail-closed trust boundaries, observability) from contract through Day-1 clean code and independent verification. If truncated at 4800 chars, re-read full file for Section 5 Appendix.

## 1. Pre-Edit State, Logic & Clean-Code Gates

- **Routing**: `>= 3` aggregates/services or contested shapes -> `architecture-design.md`; live breaking DDL -> `data-migration-and-schema.md`; defects -> `bug-fix.md`.
- **State (`tris-state.md`)**: Coordinator initializes 8 headings (`<= 4500` target / `<= 6000` UTF-16 units, `state-schema.md`) pre-edit **or** pre-dispatch; validates order/uniqueness pre-close.
- **Formal Logic (`formal-logic-and-invariants`)**: Declare input domains (idempotency key/hash class & `version`) + truth table (`ABSENT`, `NULL`, empty, bounds, UTC/encoding); define `(Pre, Post, Error Post, Invariant, Frame)`; freeze row IDs pre-code and tabulate exclusive/ordered `S x E -> S' | Replay | Reject` + default reject.
- **Domain & Clean Code (`oop-and-domain-modeling`, `clean-code-from-day-1`)**: Immutable VOs + Aggregates (`Tell, Don't Ask`, `0` setters); **Pure Core** (`Apply | Reject`, `0` Port I/O/ambient clock/RNG) vs **Thin Shell**; narrow Ports (`1-3` methods) + DI; `nesting <= 3`; 4-class errors (`Validation`, `Domain Reject`, `Transient` vs `outcome_unknown`, `Invariant Bug`).

## 2. Ordered Execution Workflow

1. **Frame & Boundary ([backend-engineering](../../backend-engineering/SKILL.md) + [stack leaf](../../backend-engineering/references/multi-stack-patterns.md))**: Lock API/RPC/event contract (additive versioning, cursor pagination, RFC 9457 errors, body/timeout/rate bounds) and fail-closed trust checks (server-derived `tenant_id`/`actor_id`, default-deny AuthN/AuthZ).
2. **Lock Model Pre-Code ([formal-logic-and-invariants](../../formal-logic-and-invariants/SKILL.md), [oop-and-domain-modeling](../../oop-and-domain-modeling/SKILL.md), [clean-code-from-day-1](../../clean-code-from-day-1/SKILL.md))**: Write truth tables and `S x E` matrix with frozen row IDs in module spec; log summary + `Verification Predicate` in `tris-state.md` pre-edit.
3. **Failing-First Tests ([red-green-tdd](../../red-green-tdd/SKILL.md))**: Encode Port/entrypoint tests first: transitions, terminal rejections, boundary/null/UTF-8/UTC, cross-tenant IDOR (`403`/`404`, `0` writes), replay + conflict (`409`/`422`), CAS/outbox atomicity. Confirm red at target assertions.
4. **Implement Core & Shell**: Build VOs, closed states, pure transitions, narrow Ports, adapters: single ACID TX for domain + `idempotency_keys` + `outbox`, closing DB TX *before* broker/HTTP I/O; JSON logs (`traceparent`/`correlation_id`, secret redaction); RED/USE metrics; `/healthz/live` vs `/healthz/ready`.
5. **Optimize, Harden & Verify**: When throughput, latency, or hot-path efficiency matters, chain [100x-speedup](../../100x-speedup/SKILL.md) + [benchmark-vetting](../../benchmark-vetting/SKILL.md). Run unit + real-adapter integration + **dual `N >= 8` barriers**: (a) distinct keys vs `expected_version` -> `1` commit, `N - 1` conflicts; (b) identical key+payload -> `1` commit, `N - 1` replays (`version + 1`, `1` outbox row). Surface undocumented edge assumptions via [invariant-hunt](../../invariant-hunt/SKILL.md), audit 6 vectors ([adversarial-review](../../adversarial-review/SKILL.md)) + 10 surfaces ([impact-analysis](../../impact-analysis/SKILL.md), N+1, rollback), lock confirmed regression classes via [bugs-to-properties](../../bugs-to-properties/SKILL.md), and back non-trivial runtime claims with [empirical-engineering](../../empirical-engineering/SKILL.md).
6. **Audit & Independent Verification**: Pin `integrated_sha` + baseline; validate [tris-comment-auditor](../../../agents/tris-comment-auditor.md) `v1` receipt (`base_sha`, `target_base_commit_sha`, `v1`, aux digests) AND [tris-verifier](../../../agents/tris-verifier.md) (`expected_target_mode=commit`, `expected_revision_or_snapshot=<integrated_sha>`) in a fresh non-author session on **same** SHA.

## 3. Failure-Mode & Recovery Gates

- **Ambiguous Write**: Separate `known_applied`, `known_not_applied`, `unknown` (`outcome_unknown`); never blindly retry non-idempotent writes; reconcile + fence stale epochs before re-issue.
- **Outbox / Broker Crash**: Commit domain + outbox atomically; relay claims via expiring lease + `claim_epoch`, releases lock pre-I/O, marks published post-ACK guarded by `claim_epoch`; consumer commits `inbox` (`UNIQUE`) + DB effect in **1 TX** before ACK (external sinks need target idempotency). Test claim, publish/mark, and consumer crashes.
- **Auth Outage & Scoped SDKs**: Fail closed (`401`/`403`/`503`, `0` writes) on verifier outages. Probe **required** SDKs natively: out-of-scope -> `N/A`; missing required SDK -> `NOT RUN` (`BLOCKED`).

## 4. Exit Criteria & Output Contract

- **Pass Predicate**: `required_row_ids - verified_row_ids == empty` (`0` unapproved skips); `0` silent catches; `nesting <= 3`; `0` core outer-imports; TX/crash & dual `N >= 8` barriers pass; auditor + verifier `PASS` on same `integrated_sha`; `Open Blockers: None`.
- **Output**: (1) Scope (`integrated_sha`), (2) Invariants (`Domain Data Shape`, `S x E`), (3) Matrix (`command`, `cwd`, `counts`, `exit`, `measured` vs `N/A`/`NOT RUN`), (4) Receipts, (5) `Open Blockers` (None only when all required gates pass).

---

## Extended Reference Appendix

### 5. Six-Stack Service Contract & Candidate Check Matrix

Aligned with `../../backend-engineering/references/multi-stack-patterns.md`. Probe only required in-scope toolchains natively; mark out-of-scope stacks `N/A`, missing required SDKs `NOT RUN` (`BLOCKED`), and execute available required suites cleanly.

| Layer / Contract | Python 3.14+ | TypeScript / Node.js v26+ | Go 1.22+ | PHP 8.3+ | Java 17+ | C# .NET 8+ |
|---|---|---|---|---|---|---|
| **Boundary Parse & VO** | `Mapping` guard (`type(x) is int`), `@dataclass(frozen=True, slots=True)` VO | `JSON.parse` reviver + `isWellFormed()`, `unique symbol` brand / `private ctor` | `MaxBytes+1`, `DisallowUnknownFields`, unexported struct + `NewX()` + `IsValid()` | `strict_types=1`, `JSON_THROW_ON_ERROR`, `final readonly class` | Exact int check, `record` compact ctor + `Result<T,E>` | `JsonUnmappedMemberHandling.Disallow`, `sealed record` `Create()` |
| **Closed State & Core** | PEP 695 `type` union + `match` + `assert_never` | Discriminated `kind` union + `never` exhaustiveness | Unexported marker interface + switch + `nil` guard | `@phpstan-sealed` / `enum` + `match` (`UnhandledMatchError`) | `sealed interface ... permits` + `Visitor<R>` | `abstract class` (`private` ctor) + nested `sealed class` variants + `IVisitor<R>` |
| **Ports & Shell DI** | `typing.Protocol` (`1-3` methods) + ctor DI | Structural `interface` port + `#field` ctor DI | Small consumer-side `interface` + `NewService()` in `main` | Domain `interface` + `readonly` ctor promotion | Domain `interface` + `final` ctor DI | Domain `interface` + ctor DI |
| **ACID TX, CAS & Outbox** | `SERIALIZABLE` (`40001` retry), `WHERE version = ?`, single-TX `outbox` + `idempotency_keys` | `withTx(Serializable)` (`40001` retry), `updateMany(id, version)` (`count === 1`), single-TX `outbox` | `BeginTx(LevelSerializable)` + `defer Rollback()`, `RowsAffected() == 1`, `tx` outbox | `SERIALIZABLE` / sorted `FOR UPDATE`, `rowCount() === 1`, PDO single-TX `outbox` | `SERIALIZABLE` + CAS `executeUpdate() == 1`, single-TX `outbox` | `BeginTransactionAsync(Serializable)` + `ExecuteNonQueryAsync() == 1` |
| **Test & Real-Adapter Barrier** | `unittest`/`pytest` + `threading.Barrier(N>=8)` + AST `nesting <= 3` | `node --test` + `N>=8` async barrier + AST depth `<= 3` | Real-adapter multi-conn CAS/replay barrier (`sync.WaitGroup(N>=8)` + start gate); `go test -count=1 -race ./...` additional *(NOT RUN if `go` absent)* | Unconditional `if (...) throw new AssertionError(...)` sequential CAS/replay contract + `N >= 8` OS-process barrier (`proc_open`/`pcntl_fork` against shared DB; *NOT RUN* if multi-process harness absent) + PHPStan (`CountingPdo` strictly for N+1 query-budget pins) | JUnit/`java -ea` + `CountDownLatch(N>=8)` | Real-adapter multi-conn barrier: arrival counter (`Interlocked.Increment`) releasing `TaskCompletionSource` at `N>=8` + timeout fail *(NOT RUN if `.NET SDK` absent)* |

### 6. Verified Cross-Links & Historical Dry-Run Anchor

- **Skills & Agents**: `../SKILL.md`, `../worker.md`, `../references/state-schema.md`, `../../backend-engineering/SKILL.md`, `../../backend-engineering/references/multi-stack-patterns.md`, `../../formal-logic-and-invariants/SKILL.md`, `../../clean-code-from-day-1/SKILL.md`, `../../oop-and-domain-modeling/SKILL.md`, `../../red-green-tdd/SKILL.md`, `../../adversarial-review/SKILL.md`, `../../impact-analysis/SKILL.md`, `../../../agents/tris-comment-auditor.md`, `../../../agents/tris-verifier.md`.
- **Principles**: `../../principle-fail-closed-at-trust-boundaries/SKILL.md`, `../../principle-design-for-partial-failure/SKILL.md`, `../../principle-explicit-consistency-and-isolation/SKILL.md`, `../../principle-exhaust-every-truth-table-case/SKILL.md`, `../../principle-state-invariants-before-implementation/SKILL.md`, `../../principle-encapsulate-invariants-in-domain-objects/SKILL.md`, `../../principle-depend-on-abstractions/SKILL.md`, `../../principle-clean-structure-before-first-line/SKILL.md`, `../../principle-idempotent-state-convergence/SKILL.md`, `../../principle-validate-once-at-ingress/SKILL.md`, `../../principle-make-invalid-states-unrepresentable/SKILL.md`, `../../principle-assert-observable-contracts/SKILL.md`, `../../principle-verify-executed-behavior/SKILL.md`, `../../principle-expand-and-contract-data-evolution/SKILL.md`.
- **Historical Dry-Run Anchor**: `../../../verification/dry-runs/dryrun_01_python_outbox/outbox.py` and `../../../verification/dry-runs/dryrun_01_python_outbox/dryrun_01_execution.log` (`Python 3.14.4`, `15` tests, `4/4` checks including `6`-thread replay—historical anchor only, NOT a substitute for a fresh `N >= 8` dual-barrier feature run); local simulated hook harness verified in `../../../verification/dry-runs/dryrun_05_antigravity_hooks/dryrun_05_execution.log` (`6/6`, `STATUS: PASS`; live Antigravity runtime not exercised).
