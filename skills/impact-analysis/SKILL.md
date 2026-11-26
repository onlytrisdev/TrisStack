---
name: impact-analysis
description: Prove what a change can break beyond grep across services, SQL schemas, outbox/events, wire contracts, caches, authZ, retries, ORM queries, pools, DI/reflection wiring, config/env drift, and runtime boundaries using a 5-step evidence ladder. Use for blast radius checks or risky diffs.
disable-model-invocation: true
---

# Impact Analysis

Listing callers via grep is trivial and insufficient. The job is finding **hidden downstream breakage where grep stops** and proving every keystone safety invariant (`"the facts it is safe because of"`) on an explicit evidence ladder before shipping.

---

## Core Impact-Analysis Rules

- **Rule**: Never rely on prose plausibility, caller lists, or a single necessary condition treated as sufficient; enumerate all independent safety predicates, climb the 5-step evidence ladder, decouple `highest_evidence_rung` / `probe_status` / `verdict`, and account for every backend surface `1..10` honestly.
- **Engineering Rationale**: Backend incidents stem from schema locks, wire drift, duplicate commit-before-ACK deliveries, cache collisions, retry storms, ORM lazy-loading, pool starvation, clock skew, ungreppable DI/reflection wiring, and config/env drift; moreover, proving one invariant (`outbox atomic`) does not prove another (`old consumer decodes new payload`).
- **Violation Smell**: Reporting `"looks safe based on grep"`, dismissing uninspected dynamic/reflection bindings as `"not in callers"`, conflating Rung 2–3 source traces with Rung 4–5 execution, listing proposed commands as `executed`, marking uninspected surfaces as `Cleared` or omitting them from the `1..10` matrix, or claiming execution on unavailable toolchains.
- **Verification Criterion**: Report records each independent safety predicate with `highest_evidence_rung` (`1..5`), `probe_status` (`RAN | NOT_RUN`), `verdict` (`Confirmed Risk | Cleared | UNPROVEN`), scoped assumptions, and explicit `1..10` matrix accounting; overall `Cleared` holds ONLY when zero required predicates AND zero matrix surfaces (`1..10`) are `UNPROVEN` or `Confirmed Risk`, with every `UNPROVEN` surface mapped to an open predicate/blocker.

---

## 5-Step Confidence Evidence Ladder

Climb as high as cheap, separating **`highest_evidence_rung`** from **`probe_status`** and **`verdict`**:

1. **Assertion**: Claimed in prose ("safe because X") — **insufficient**.
2. **Source Line**: Pointed to exact `file:line` in app code or pinned dependency source (never trust training memory over installed source).
3. **Reachability Trace**: Walked preconditions and data flow step-by-step showing how the bad path is prevented or triggered.
4. **Executed Probe**: Ran a minimal repro script or test calling the real shipped code/library with explicit trigger condition, expected result, exit status, and observed output.
5. **Live App Reproduction**: Executed an end-to-end scenario in the running service or staging environment against a pre-defined pass/fail criterion (inspection alone without end-to-end execution is not Rung 5).

**Decoupled Reporting Rule**:
- When `probe_status` is **`RAN`**: record exact `command`, `cwd`, `exit code`, `trigger condition`, `expected`, and `observed` output. Counterexample observed -> `Confirmed Risk`; trigger unmet -> `UNPROVEN`; invariant satisfied -> `Cleared` **strictly for the scoped predicate and assumptions**.
- When `probe_status` is **`NOT_RUN`** (missing credentials/env/SDK): keep the true `highest_evidence_rung` reached (`1..3`), record exact `blocker` and `proposed_command` (NEVER invent `observed` output), and set `verdict` to **`UNPROVEN`** (never `Cleared`).

---

## Backend "Where Grep Stops" Matrix (`1..10`)

Account for **all 10 surfaces** across **Python, TypeScript/Node.js, Go, PHP, Java, and C#**:

1. **SQL Schemas, Migrations & Locks**: `ALTER TABLE` table/metadata lock duration, missing defaults/backfills, dropped/invalidated indexes, non-`expand-and-contract` column changes, non-reversible rollbacks (Alembic/Django, Prisma/Knex, `golang-migrate`, Doctrine/Laravel, Flyway/Liquibase, EF Core).
2. **Outbox, Queues & Event Consumers**: Payload schema drift, consumer strictness on unknown fields, partition-key/ordering shifts, transactional outbox atomicity, DLQ poisoning, and **commit-before-ACK redelivery** (re-delivering the same event ID after business commit and before broker ACK must yield at most one business effect; if deduplication-to-effect atomicity is not verified, mark `UNPROVEN`).
3. **Serialization & Wire Contracts**: JSON field nullability/casing, enum additions breaking exhaustive `switch`/`match`, Protobuf/gRPC tag reuse, `int64` precision loss in JS/JSON, PHP empty array `[]` vs object `{}` encoding.
4. **Cache Invalidation & Key Versioning**: Shared Redis/Memcached key collisions, stale serialized DTOs during rolling deploys (`N-1` / `N+1`), TTL stampedes / negative-cache poisoning.
5. **AuthZ Middleware & Tenant Scoping**: Route-order shadowing, missing tenant filter on background jobs/exports/webhooks, default-allow fallback, trusted-proxy header spoofing.
6. **Retry, Timeout & Backoff Storms**: Amplified retries across API gateway + HTTP client + queue worker (`N * M`), missing timeout/cancellation propagation (`context.Context`, `AbortSignal`, `CancellationToken`).
7. **ORM Lazy-Loading & N+1 Traps**: Implicit SQL queries triggered inside serializers or loops (SQLAlchemy/Django, Prisma/TypeORM, Doctrine, Hibernate/JPA, EF Core), detached-session errors, unintended `flush` boundaries.
8. **Connection Pool & Resource Exhaustion**: Holding DB connections open across outbound HTTP calls, unclosed result sets/streams/rows (`with`, `using`, `try-with-resources`, `defer rows.Close()`), pool size vs worker concurrency mismatch, blocking async event loops.
9. **Timezone, Clock & Locale Boundaries**: Naive vs timezone-aware datetimes, DST fold/gap ambiguity, SQL `TIMESTAMP` vs `TIMESTAMPTZ`, monotonic vs wall-clock drift (`time.monotonic`, `process.hrtime`, `Instant` vs `LocalDateTime`).
10. **Runtime Teardown, Config/Env, Signals & Rolling Deploys**: Graceful `SIGTERM` draining, in-flight request/transaction cancellation, config/environment-variable/feature-flag drift (renamed or retyped `os.environ` / `process.env` / `appsettings` / Helm / Compose keys, changed fallback defaults), and mixed `N-1` / `N+1` compatibility across rolling workers and environments.

---

## 6-Step Execution Workflow

1. **Inspect the Full Diff**: List added, modified, and deleted symbols, config/env/feature-flag keys, DI/decorator/string-keyed registrations, and every non-obvious behavioral delta.
2. **Name All Keystone Safety Predicates**: Identify `"the facts it is safe because of"` as a conjunction (`P1 && P2 && ...`) covering every independent assumption whose failure breaks the change.
3. **Trace Where Grep Stops (`1..10`)**: Inspect pinned dependency code plus runtime reflection, dynamic dispatch, and DI/decorator/string-keyed registration across all 6 backend stacks (Python `importlib`/`getattr`/decorator registries, TS/Node.js dynamic `import()`/IoC container bindings, Go `init()` driver registration/implicit interface satisfaction/build tags, PHP service-provider container bindings/magic methods, and Java/C# reflection, annotations/attributes, or assembly-scanned DI wiring). Assign every surface `1..10` exactly one status: `Confirmed Risk | Cleared | UNPROVEN | N/A` (with one-line scope reason for `N/A`; uninspected dynamic/reflection bindings or external consumers are `UNPROVEN`, never `"not in callers"` or `N/A`).
   Beyond backend callers, trace a queued callback firing after unmount despite unsubscribe; check teardown ordering (stop producers and drain callbacks before freeing their target). Inspect the exact pinned dependency version including local patches, and follow cross-language consumers through generated bindings or wire decoders.
4. **Separate Risks, Unproven Gaps & Cleared**: Record `Confirmed Risks` (`file:line`, failure mode, likelihood/impact, trigger, repro check) separately from `UNPROVEN` gaps and `Cleared` surfaces (naming exact predicate, assumptions, and proven scope). Never infer whole-change safety from one necessary check, and never fabricate callers, schemas, or unavailable SDK runs.
5. **Run Probes & Update Coordinator State**: Execute cheap Rung 4 probes (or true end-to-end Rung 5 checks) against the exact shipped function or library, not a reimplementation. List risks disproved by observed results separately from unrun or unverified risks; record `RAN` or `NOT_RUN` honestly. When `tris-mode` is active, use the resolved Strict state/run directory per the [state schema](../tris-mode/references/state-schema.md): initialize all 8 mandatory headings first if `tris-state.md` does not yet exist; only the coordinator updates `Verification Predicate` and `Open Blockers` (preserving other headings), workers return handoff notes, and neither invents ad-hoc state paths if resolution fails.
6. **Escalate When Wide**: If a single design needs structural decoupling, escalate to [system-architect](../system-architect/SKILL.md); if coupling spans multiple services, schemas, or ownership boundaries, escalate to [parallel-bakeoff](../parallel-bakeoff/SKILL.md) (competing designs) and/or [adversarial-review](../adversarial-review/SKILL.md) (adversarial probing).

---

## Output Contract

If `prose-precision` is available, apply it ONLY to narrative prose without altering commands, outputs, or `UNPROVEN` / `NOT_RUN` labels; otherwise apply directly (strip unsupported claims, never present proposed commands as executed):
1. **What It Does**: Concise behavioral summary including non-obvious side effects.
2. **Keystone Safety Predicates**: Overall summary + per-predicate table (`Predicate | Scope & Assumptions | highest_evidence_rung (1..5) | probe_status (RAN/NOT_RUN) | verdict (Confirmed Risk/Cleared/UNPROVEN) | Command/Blocker & Observed Output`). Overall change is `Cleared` ONLY when zero required predicates AND zero matrix surfaces (`1..10`) are `UNPROVEN` or `Confirmed Risk` (every surface `1..10` must be `Cleared` or scope-justified `N/A`, and every `UNPROVEN` surface must map to an open predicate/blocker).
3. **Matrix Coverage (`1..10`)**: All 10 backend surfaces with exact status (`Confirmed Risk | Cleared | UNPROVEN | N/A`) and proof/blocker/reason (any `UNPROVEN` or `Confirmed Risk` surface blocks overall `Cleared` and maps to its Section 2 predicate/blocker).
4. **Confirmed Risks**: `file:line`, failure mode, likelihood/impact, and reproduction command.
5. **Before Shipping**: Cheapest regression test (`red-green-tdd` if available, or native test command) or probe to keep permanently.
