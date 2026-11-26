---
name: clean-code-from-day-1
description: "Keep backend changes readable from the first line with ordered guards, a deterministic domain core, typed failures, and scoped diff hygiene."
disable-model-invocation: true
---

# Clean code from day 1

Apply these rules while writing code and tests, not as a final cleanup. Record core/shell boundaries, failure classes, and audit evidence in [session state](../tris-mode/references/state-schema.md) when the workflow uses it.

## Flatten control flow without scattering it

- **Rule:** Order guards by dependency: enforce cheap input size/format limits, establish identity and structural preconditions, parse bounded input and fetch only the minimal read-only ownership data needed, authorize, then read protected payloads or perform writes/publishes. Fail closed on missing decisions or verifier faults.
- Use early returns, typed errors, or throws for failed guards. Keep the happy path left-aligned with bounded **nesting depth <= 3**. Count conditionals, loops, switch/match/select, try/catch and inline closures as nested blocks; an else-if chain stays at its opening depth. Four sequential guards are depth one; if → closure → loop → if is depth four.
- Extract a named, cohesive operation when it separates abstraction levels. Do not mechanically micro-split a readable block just to pass a counter. Review any deeper block with its rationale. A complexity score is not a nesting measurement.
- Replace boolean mode combinations with explicit operations or closed variants. Remove speculative flags, dead fallbacks, and forwarding wrappers that add no contract or seam.

**Engineering Rationale:** Deeply nested branches obscure guard ordering, hide authorization gaps, and couple unrelated failure paths.  
**Violation Smell:** Happy path hidden in an else after return, multi-mode flag bags, or a business read hidden in an authorization helper.  
**Verification Criterion:** Inspect changed functions, including closures. Calibrate automated depth checks with the two examples above and record skipped/unparsed functions rather than counting them as clean. Malformed and valid-but-denied requests produce no protected reads, writes, or events; a necessary bounded ACL lookup is allowed.

## Separate decisions from effects

- Parse once at the boundary. Pass validated, immutable values into transport-free core functions. Keep domain transitions behind their owning domain APIs; deterministic calculations need no database, network, filesystem, ORM, or HTTP types.
- Inject repository, clock, ID generator, RNG, and other effectful ports into the thin application shell. The shell samples time/IDs/randomness and passes those values in. An injected clock call **inside** a supposedly pure function still makes it effectful.
- Keep orchestration at one level and ports at real boundaries. Keep a single deterministic helper concrete unless there is an actual policy or substitution seam.

**Smell:** Time-dependent business rules, ORM annotations on core types, or three layers passing the same arguments through.  
**Verify:** Check imports and reachable calls for effects, including aliased imports and injected nondeterminism. Use a failing check for an injected clock call in the core. Run deterministic in-memory domain tests without I/O fixtures.

## Preserve failure meaning

| Error class | Required behavior |
|---|---|
| Boundary validation | Reject malformed input with a typed error before business work. |
| Domain or policy rejection | Return a specific typed rejection and verify no committed business mutation. |
| Infrastructure | Keep the cause and retryability. Retry only read-only, confirmed-uncommitted, or atomically deduplicated effects. An ambiguous non-idempotent write/commit ACK is outcome_unknown: reconcile and give no retry hint. |
| Invariant or programmer bug | Fail loudly; never turn a broken invariant into successful fallback. |

Translate known faults at adapters into safe transport errors and keep structured cause chains internally. No silent catch, ignored returned error, log-and-continue after a failed guard, or fake null/zero/empty success. Keep transactions, locks, and streams lexical. Check flush, close, commit, and rollback; retain the primary error if cleanup also fails and surface the secondary via suppression, aggregation, or diagnostics. A cleanup fault after confirmed commit must not recast the mutation as retryable.

**Smell:** Broad catch returning an empty collection, stripped causes, or cleanup throwing over the first error.  
**Verify:** Run lint and failure injection for early exits, flush/close, commit/rollback, and primary plus cleanup failure. Force a lost commit ACK and verify unknown status, no retry advice, and one effect after reconciliation. Public errors contain no SQL, stack, or secrets.

## Review the actual diff

1. Review modified, deleted and new untracked files. Remove debug output, commented-out code, dead flags/imports/variables, unverified suppressions, and unrelated churn. Preserve executable compiler/runtime directives; they are behavior, not prose.
2. Retain a prose comment only for required legal text, public API contracts, verified external constraints, narrowly scoped style-only false positives, or a tracked issue/RFC/ADR explaining a non-obvious constraint. Never suppress type, error, concurrency, or security checks under the style exception.
3. Encode repeated “must call first” or “do not remove” constraints in types, schema, lints, or tests before deleting those comments. Fix the first broken invariant, not its symptoms.
4. Audit non-trivial code independently with [the comment auditor](../../agents/tris-comment-auditor.md) where the workflow requires it; apply [prose precision](../prose-precision/SKILL.md) on docs. Prove build directives survive while adjacent commented-out code is flagged. Record BLOCKED if the required audit dependency is unavailable; record NOT_APPLICABLE with a reason for exempt edits.
5. Seal the receipt against the final scoped content, including additions/deletions: file list, content fingerprint, reviewer or exemption, verdict, and unresolved findings. Clear required fixes before passing; rerun affected checks and audit after edits invalidate the fingerprint.
