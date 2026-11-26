---
name: engineering-docs
description: Write and review engineering docs with mode separation, plain instructions, and backend API, RFC, ADR, runbook, and migration contracts. Use for /engineering-docs.
disable-model-invocation: true
---

# Engineering docs

## Choose one reader goal

- **Tutorial (learn by doing):** guide each action to a visible result; link background.
- **How-to (complete a task):** put conditions before steps; show safe forks and verification.
- **Reference (look up facts):** mirror the system's schema, flags, limits and exact defaults. Omit opinion.
- **Explanation (understand why):** document constraints, alternatives, tradeoffs and failure history.

Split mixed goals into linked documents. Keep a reference table inline only when the procedure needs it.

## Draft and check sentences

- Use active present tense and address the reader as you. Put warnings and conditions before commands. Start with the common case. Use one H1, sentence-case headings with no skipped levels, complete list introductions, parallel list items and serial commas. Number ordered steps; use bullets otherwise. Bold UI labels and code-format real symbols, flags and filenames.
- One instruction per procedural sentence (≤20 words); one thought per descriptive sentence (≤25). Inline code counts as one word. Exclude code blocks, table cells and cited normative exceptions. Keep articles and structural “that”; do not write telegraphic fragments.
- One term per concept; ≤3 stacked noun modifiers. Put only/not next to what they modify. Bind pronouns to a noun, not a whole preceding clause; repeat articles to disambiguate grouping and name what and/or joins. Prefer periods to semicolons/dashes. No vague clause pronoun, prose slashes, Latin shorthand, parenthetical plural markers, buzzwords, or false ease (“simply”).
- Tag every code fence. Go tabs via gofmt (~100 columns); Python four spaces (88–100); PHP four (PSR-12/PER, full files use strict types); Java/C# four (~100); TS/JS two (80–100); JSON/YAML/Markdown two (no YAML tabs; parse examples); SQL/shell consistently two or four, safely quote paths. Use real repository paths and symbols.

## Backend artifact contracts

Mark inapplicable fields N/A with a concrete reason.

**API and event reference**

| Boundary | Required contract |
|---|---|
| All | AuthN/AuthZ, fail-closed tenant scope, schema types/bounds/nullability, ISO-8601 UTC, correlation propagation and failure handling. |
| HTTP/RPC | Version, deprecation/sunset, list cursor, CAS (ETag/version). Specify active duplicates, stored completed responses, same key with different hash (409), and expiry. |
| Errors | Body-bearing HTTP errors use RFC 9457 application/problem+json: type, title, status, detail, instance, code, correlation_id, retryable; optional errors. Map to RPC and CLI; omit stacks, SQL and internal hosts. HEAD and 304 have no body. |
| Async | Delivery guarantee, ordering scope, partition key, schema versions, idempotency, dedup/replay, ACK/NACK bounds and poison/DLQ handling. |

- **ADR (explanation).** Status (Proposed/Accepted/Superseded), Context and Constraints, Decision, Alternatives Rejected, Invariants and Blast Radius, Verification.
- **RFC (explanation).** Goal/Non-Goals, Domain Shape and Transition Matrix, N−1/N+1 Compatibility, Partial-Failure Recovery, Rollout/Rollback, SLIs/SLOs, Verification. Stateful matrix: every state/event guard, next state, effects and terminal-repeat handling; or explicit default deny with negative test proving zero mutation. Stateless N/A with reason.
- **Runbook (how-to).** Pin alert metric/threshold/window/burn, SLI/SLO/SLA impact. Diagnose read-only first. Put condition before each bounded idempotent action; include tenant/canary/etc. limit, target end state, dedup guard and stop condition. On timeout reconcile via read before retry, never blindly repeat non-idempotent actions. Require exact recovery query/threshold/hold, missing/stale telemetry handling, escalation and rollback trigger.
- **Migration note (how-to).** Follow [migration playbook](../tris-mode/playbooks/data-migration-and-schema.md). Expand with additive DDL and lock/statement timeouts; resumable throttled backfill with cursor/batch/sleep. Prove N/N−1 mixed-version reads/writes. Fence and drain legacy-only writers before sampling watermark, drain CDC gap-free, verify parity, switch reads. Allow ongoing legacy writes only with atomic same-TX sync. Keep compatible write path through rollback. Deploy N+1 on dual schema after fencing legacy readers and validating constraints; shift/drain N and revoke N/N−1 rollback. Require positive proof of zero legacy readers/writers, cron/DLQ and approved DROP; do not drop on a timer. Smoke-test post-drop. Give rollback per phase, point of no return and forward recovery.
- **PR/commit.** Apply sentence/code rules, not document-mode/H1 rules. Commit subject `type(scope): imperative summary` ≤72 chars. PR body ≤40 lines: Why, What changed, Scope, Tradeoffs, Blast Radius, Verification. Link verbose logs.

## Verification Predicate

Check mode, complete applicable contract, prose limits, runnable language-idiomatic snippets and exact path/revision facts. Generated counts/trees include regeneration command, git revision and output; unresolved HEAD or uncommitted artifacts are worktree-only/commit UNPROVEN, report live SHA-256. Run [prose precision](../prose-precision/SKILL.md) on narrative only: report entrypoint read, scope, protected-span diff preservation; if absent record NOT_RUN, not zero violations.
