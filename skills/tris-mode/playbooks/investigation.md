# Investigation Playbook

Read-only comprehension, root-cause narrowing, coupling audits, `"are we sure?"` checks, or tradeoffs before edits. Route defects to `bug-fix.md`, cleanup to `refactoring.md`, schema work to `data-migration-and-schema.md`.

Compaction: `PreInvocation` caps state at 6,000 UTF-16 units and playbooks at 4,800 chars. Re-read canonical state using the [state schema](../references/state-schema.md) and this file from `Source:` if cut.

## 1. Non-Negotiable Investigation Invariants

1. **Snapshot & read-only boundary.** Record baseline Git status/ref (disable optional Git locks) and file SHA-256. Do not edit the tree, Git state, session state or live systems. Isolated probe output may go only to disposable scratch. Return findings to the coordinator for any separately authorized state update.
2. **Hypothesis Tree (`principle-resolve-causal-origin`)**: Separate symptoms from causes. Per branch (`H1`, `H2`, ...): condition, trigger, discriminating check, observation, status (`CONFIRMED | FALSIFIED | UNPROVEN`; keep `UNPROVEN` if trigger unmet, ambiguous, or `NOT_RUN`).
3. **Trace & Boundaries**: Trace entrypoints to sinks (`path:line@sha256` or commit + deps; `principle-design-data-shape-first`, `backend-engineering`). Map `authN`/`authZ`/`tenant_id` (`principle-validate-once-at-ingress`), owners (`principle-make-invalid-states-unrepresentable`), pure-core/I/O-shell (`oop-and-domain-modeling`), transitions (`formal-logic-and-invariants`).
4. **Evidence & Safe Probes**: Tag claims `measured` (direct observation; source text proves existence, not execution), `inferred` (deduction with premises and unverified links), or `unknown` (unresolved or NOT_RUN; never proof). Static checks default; build/test/import ONLY in isolated sandbox (read-only src, scratch out, no live services), else `NOT_RUN`. SQL: estimated `EXPLAIN`; `ANALYZE` only on isolated replica with timeouts, labeling *estimated*/*executed*. Absent SDKs (`Go`, `.NET`): `NOT RUN`.

## 2. Execution Workflow (Ordered Steps)

1. **Snapshot & State**: Log baseline status/hashes, classify inquiry, frame sub-questions; read any existing canonical state without updating it. Report an unresolved path as BLOCKED if state is required.
2. **Hypothesis Tree**: Separate symptoms/causes; define discriminating checks for `H1`/`H2` (chain [empirical-engineering](../../empirical-engineering/SKILL.md) for pre-registered falsifiable tests and [invariant-hunt](../../invariant-hunt/SKILL.md) to classify undocumented assumptions as `COUNTEREXAMPLE FOUND`, `PROVEN [scope]`, or `UNPROVEN` under zero-write read-only rules).
3. **Trace & `skills/impact-analysis/SKILL.md` (`1..10`)**: Use [code-and-decision-trace](../../code-and-decision-trace/SKILL.md). For **how it runs**, follow entrypoints to sinks with `file:line` at the pinned SHA and distinguish executed steps from static flow. For **why it is shaped this way**, cite commit, PR and revert history. Map owners (`table`/`cache`/`lock`), invariants, trust filters; score 10 surfaces (`Confirmed Risk | Cleared | UNPROVEN | N/A`) + receipts (ran probes: `cmd`/`cwd`/`trigger`/`expected`/`observed`/exit; `NOT_RUN` != `Cleared`).
4. **Probe & Grade**: Run isolated probes only; tag `measured`/`inferred`/`unknown`, confidence (`High | Medium | Low`), falsifiers (`principle-verify-executed-behavior`).
5. **Tradeoffs & Handoff**: Challenge flawed premises (`principle-falsify-failed-assumptions`) + tradeoffs table. Verify that the baseline is unchanged; `Next playbook: NONE — <reason>` for pure Q&A, else name playbook (`bug-fix.md`, `refactoring.md`, `architecture-design.md`, `concurrency-and-reliability.md`, `data-migration-and-schema.md`, `perf-issue.md`, `hillclimb.md`) + `Domain Data Shape`, `State Transitions`, `Invariants`, `path:line@sha256`, `CONFIRMED`/`FALSIFIED`/`UNPROVEN`.

## 3. Failure-Mode Guards

| Mode | Cause | Guard |
|---|---|---|
| Side-effect probe | Mutating build/test/SQL `ANALYZE` | Static default; isolated sandbox + timeouts |
| Dirty/unborn tree | Requiring clean `git status`/`HEAD` | Pre/post snapshot + `path:line@sha256` |
| Confirmation bias | Stopping at `H1` or branch read | Discriminating checks; `UNPROVEN` if ambiguous |
| Evidence inflation | Hiding `NOT_RUN` or unverified links | Strict tags + `impact-analysis` `1..10` receipts |
| Forced handoff | Requiring edits on pure Q&A | Allow `Next playbook: NONE — <reason>` |

## 4. Verification & Reply Exit Criteria

- **Exit Gate**: Tree, Git and session state unchanged, citations at `path:line@sha256` or commit, claims tagged, `impact-analysis` `1..10` done (`NOT_RUN` != `Cleared`), `prose-precision` + `engineering-docs` on prose only (evidence/technical blocks byte-exact; `principle-bound-indirection-and-state`).
- **Reply**: Answer & Confidence (+ premise pushback); Causal Overview; Decision History when relevant; Flow & Ownership (`path:line@sha256`); Hypothesis Tree (`CONFIRMED`/`FALSIFIED`/`UNPROVEN`); `impact-analysis` `1..10` table; Evidence/Gap Ledger (`NOT RUN`/`NOT_RUN`); `Next playbook` (`NONE` or handoff).

## 5. 6-Stack Read-Only Diagnostic Matrix (Re-Read Full File After Compaction)

Default to static inspection; execute build/test/import probes ONLY in an isolated read-only-source sandbox with scratch output and zero live service access (else mark `NOT RUN`/`NOT_RUN`):

- **Python 3.14+**: Static `ast`/`inspect` inspection of source files (without importing project side effects); run `python -B -X utf8 -m unittest` discovery ONLY inside an isolated sandbox.
- **TypeScript / Node.js v26+**: `tsc --noEmit --pretty false` (no emit) or static AST checks; isolated `--experimental-strip-types` probes only in sandbox.
- **Go 1.22+** *(when installed; otherwise mark `NOT RUN`)*: `go list -deps`, `go doc`, static `go vet ./...`; `go test -run <probe> -race` only in isolated sandbox.
- **PHP 8.3+**: `php -l` syntax check, static token/AST inspection; `php -d zend.assertions=1` probes only in isolated sandbox.
- **Java 17+** *(when tools/SDK installed; otherwise mark `NOT RUN`)*: `javap -c -p` on existing artifacts, analyze existing thread dumps offline; isolated read-only JUnit only in sandbox.
- **C# / .NET 8+** *(when installed; otherwise mark `NOT RUN`)*: Static Roslyn/IL inspection (`dotnet build` omitted by default because it writes `bin/`/`obj/`; run only into isolated scratch `-o` dir in sandbox), `dotnet-dump analyze` on an existing dump in isolated scratch.
- **SQL / Database Backends**: Default to estimated `EXPLAIN` (no execution); run `BEGIN READ ONLY; SET LOCAL statement_timeout = ...; EXPLAIN (ANALYZE, BUFFERS) ...; ROLLBACK;` ONLY on an identified isolated replica after verifying zero side effects, labeling *estimated* vs *executed* plan.
