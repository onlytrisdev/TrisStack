---
name: principle-falsify-failed-assumptions
description: "Apply when two or more fixes sharing one assumption fail the same gate: write the premise as one falsifiable sentence and run a direct differentiating test before writing another fix."
disable-model-invocation: true
---

# Attack the Premise

## Rule

1. **Two-Strike Stop Gate**: When two or more fix attempts sharing one assumption fail the same gate, stop fixing and suspect the shared premise (exclude read-only or recorded diagnostic-only edits).
2. **Record Premise & State**: Before Attempt #3, record the `gate`, two `attempt ID -> gate result` pairs, the one-sentence falsifiable premise, and diagnostic status under `## Open Blockers` in `tris-state.md` so state survives compaction.
3. **Run Discriminating Test**: Pre-register predicted outcomes for the premise vs. a competing cause plus validity rules; inspect `failures/observations` across strata when group differences apply. Stay blocked if `inconclusive`.
4. **Fix Upstream Structure**: If refuted, fix the upstream cause instead of adding retries or cleanup guards; if confirmed, trace deeper upstream rather than repeating the failed tactic.

## Engineering Rationale

Iterating fixes atop a false premise (such as raising timeouts when a connection pool leaks, or tuning regexes when bytes arrive in Latin-1 rather than UTF-8) wastes cycles and stacks symptom patches onto an unbroken fault. Testing the premise via a discriminating observation turns blind trial-and-error into structured elimination.

- **Discriminating Hypotheses & Stratification**: Falsifying one premise does not automatically prove a rival cause unless the experiment predicts distinct outcomes for each. Stratify observations with both failure counts and total observations (`failures/observations`) when failures may cluster by tenant, payload encoding, UTC/DST boundary, or shard; when testing a single fixed payload (e.g., inspecting raw UTF-8 vs. Latin-1 bytes), a direct single-case check suffices if justified.
- **Multi-Stack Backend Examples**:
  - *Python 3.14+*: Two `asyncio` timeout bumps fail -> premise "downstream API is slow" vs. "pool too small" vs. "session leak" -> compare pool acquire wait, upstream HTTP latency, AND post-request borrow/release balance -> discover unclosed sessions starving the pool.
  - *TypeScript / Node.js*: Two cache TTL adjustments fail -> premise "TTL is too long" vs. "invalidation key mismatch" -> log write vs. delete key formats per shard -> discover key-normalization mismatch leaving stale entries untouched.
  - *Go*: Two mutex-scope tweaks still flake -> premise "map write is unprotected" vs. "aliased buffer mutation" -> inspect `go test -race` stack distribution -> discover goroutine reading a slice backed by a shared reused buffer.
  - *PHP 8.3+*: Two query rewrites still time out -> premise "index lacks selectivity" vs. "type mismatch bypasses index" -> run `EXPLAIN ANALYZE` on high- vs. low-volume tenants -> discover implicit string-to-int cast bypassing the index.
  - *Java / C#*: Two retry-backoff changes still drop events -> premise "broker transiently rejects" vs. "poison payload validation" -> group `failures/observations` by payload size and status code -> discover oversized messages rejected with `4xx`.

## Violation Smell

- Launching fix Attempt #3+ tweaking the same or another knob against the same failing gate without recording two failed `attempt ID -> gate result` pairs, the shared premise, and discriminating diagnostic evidence under `## Open Blockers` in `tris-state.md` (via coordinator handoff when multi-worker).
- Treating an `inconclusive` observation (compatible with both hypotheses) as proof of an alternative cause and editing production code prematurely, or repeating the same failed tactic when the premise holds.
- Reporting raw failure counts per tenant/shard without observation denominators, or forcing multi-slice tables where a direct single-payload byte/contract observation settles the premise.
- Declaring a flaky race "deterministically fixed" after a few lucky green runs without reproducing the pre-fix failure or reporting `failures/runs` against a fixed trial budget.

## Verification Criterion

1. **Compaction-Safe Rule & State Persistence**: The markdown body prefix from `# Attack the Premise` through the end of `## Rule` fits within `<= 900` characters so that, when selected for restoration within the hook's 6-principle cap, all 4 rules remain intact; `tris-state.md` (`## Open Blockers`, written by the coordinator or submitted via worker handoff) records `gate`, attempt pairs, premise, and status so the stop gate survives resume even if this snippet is omitted.
2. **Attempt-Counted Stop Gate**: Engineering notes/state record two failed `attempt ID -> gate result` pairs sharing the same premise (counting gate runs, not file edits, with diagnostic-only changes logged separately) before any third fix attempt starts.
3. **Discriminating & Stratified Evidence**: Pre-registered predictions for the premise and a competing cause, validity criteria, observed output, and either `failures/observations` per stratum or a reasoned single-observation justification are recorded with status `refuted`, `confirmed`, or `inconclusive` (which keeps fixes blocked).
4. **Reproducible Regression Closure**: Record the exact command and failing case that reproduced red before the fix, then re-run that case plus a control case under fixed inputs/seed/schedule where controllable and verify both pass green; for probabilistic/race defects, declare run count `N` and acceptance threshold upfront, report `failures/runs`, and verify `failures/runs` satisfies the declared threshold.
