---
name: prose-precision
description: Remove filler and unsupported engineering claims from narrative prose without changing technical spans or evidence. Use for /prose-precision.
disable-model-invocation: true
---

# Prose precision

1. **Scope.** Edit narrative and clear descriptive comment/docstring clauses only. Parent explicitly loads skill; required missing = BLOCKED, skipped = NOT_RUN.
2. **Freeze protected spans in order.** Keep fences, inline code, literals/fixtures, directives, docstring delimiters/tags/parameters/types, signatures/symbols, governed UI, flags/env/commands, YAML/JSON data, headers/errors/SQL IDs, paths/URLs/SHAs, raw outputs and evidence labels byte-identical. Leave ambiguity unchanged; fix protected facts separately.
3. **Rewrite only prose.** Separate mechanisms from measured outcomes. Numbers need workload, baseline, sampling, command and result; else remove or mark UNPROVEN.
4. **Verify.** Require identical ordered protected spans; changed YAML value, Go directive, raw output or parameter tag fails, docstring prose-only passes. Anchored catalog IDs: 3, 5, 7–20, 22–37 (32 ordered/unique); reject deletion, duplication or reuse of retired 1, 2, 4, 6, 21. Extend at max(active ∪ retired)+1 (next 38). Report scope and evidence.

## Stable rule catalog

- **Rule 3**: Delete trailing participial clauses that add no fact. State actual effects directly.
- **Rule 5**: Name the source, standard or benchmark; delete vague attributions.
- **Rule 7**: Remove filler: additionally, crucial, delve, enhance, foster, landscape, pivotal, showcase, testament, underscore, vibrant. Keep literal lexicons and fixtures.
- **Rule 8**: Prefer "is" or "has" to "serves as", "stands as", "boasts" or "features".
- **Rule 9**: Replace "not just X, but Y" with the direct point.
- **Rule 10**: Group by the real count; do not manufacture triples.
- **Rule 11**: Use the same term for the same concept.
- **Rule 12**: Use ranges only on an ordered scale.
- **Rule 13**: Use periods or commas for clause breaks, not em/en dashes, spaced or double hyphens, or parenthetical asides. Keep compounds, kebab-case IDs, flags, YAML/JSON keys, URLs, API codes and compact technical clarifications such as `409 Conflict (payload mismatch)`.
- **Rule 14**: Introduce lists, blocks or examples with a colon; do not join loose clauses with one. Keep structured fields and error prefixes.
- **Rule 15**: Avoid bolding names and acronyms by default. Preserve governed UI labels and inline code.
- **Rule 16**: Cut bold colon labels that repeat the sentence. A bold lead-in ending in a period may introduce distinct detail.
- **Rule 17**: Use sentence-case headings; retain proper names, canonical acronyms and explicit `Core Rule <N>` labels.
- **Rule 18**: Remove decorative emoji from engineering prose, commits, PRs and docs.
- **Rule 19**: Use straight ASCII quotes.
- **Rule 20**: Cut chatbot greetings and sign-offs.
- **Rule 22**: Start with the answer, not praise, flattery or agreement.
- **Rule 23**: Cut padding: "in order to" becomes "to".
- **Rule 24**: Use at most one hedge for real uncertainty, or label the claim `inferred` or `UNPROVEN`.
- **Rule 25**: End with the next step, invariant or result. Omit generic wrap-ups.
- **Rule 26**: Avoid metaphor nouns: substrate, wedge, vector, nexus, primitive, harness, surface, scaffolding, paradigm, ratchet, north star, flywheel. Keep established terms such as "vector index" and "test harness".
- **Rule 27**: Describe project-specific behavior and how to measure it, not how it feels.
- **Rule 28**: Express one idea per sentence. Split sentences that need rereading.
- **Rule 29**: Name the actor and use active voice unless the actor is unknown or irrelevant.
- **Rule 30**: Replace weak adverbs with a precise verb and a verified metric or mechanism.
- **Rule 31**: Prefer plain words: "use", not "utilize" or "leverage".
- **Rule 32**: Replace metaphors, aphorisms and figurative verbs with literal statements.
- **Rule 33**: Write full sentences with articles and verbs. Reserve arrows for state transitions, tables and routing matrices.
- **Rule 34**: Replace quality claims with the exact mechanism. Quantify only with workload, baseline, sampling method, command and observed result.
- **Rule 35**: Bound safety claims by rejected inputs, contention paths, HTTP/CLI errors and untested cases.
- **Rule 36**: Replace readiness labels with verification command, runtime, scope and pass/fail counts.
- **Rule 37**: State the predicate, SQL constraint or contract instead of personifying a service, worker or database.

Pair with [engineering docs](../engineering-docs/SKILL.md) for structure. Claim code/comment audit only with receipt.
