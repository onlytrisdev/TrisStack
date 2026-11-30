---
name: empirical-engineering
description: Enforce hypothesis-driven, pre-registered falsifiable experimentation and raw evidence whenever explicitly asked to "be empirical" or "prove empirically", even without code edits, prototypes, or prior failed fixes. Not a replacement for benchmark-vetting timing gates or end-of-task artifact verification.
disable-model-invocation: true
---

# Empirical Engineering

Treat every non-trivial engineering claim as a **falsifiable hypothesis to test against reality**, not an argument to win with plausibility. Both `"be empirical"` and `"prove empirically"` invoke this same protocol—even on pure investigations with zero edits, zero competing prototypes, and zero prior failed fixes.

Follow [tris-mode](../tris-mode/SKILL.md) and [worker contract](../tris-mode/worker.md). Distinguish from sibling skills: [principle-verify-executed-behavior](../principle-verify-executed-behavior/SKILL.md) checks final edits, [decision-experiment](../tris-mode/playbooks/decision-experiment.md) compares 2–3 scratch prototypes, and [principle-falsify-failed-assumptions](../principle-falsify-failed-assumptions/SKILL.md) triggers after two failed fixes. When a claim concerns performance or latency, delegate timing validity to a single [benchmark-vetting](../benchmark-vetting/SKILL.md) manifest—never invent a second timing protocol.

## 1. Pre-Register the Experiment and Stopping Budget Before Running

For every decision-bearing claim, write this compact plan **before** executing the check (multiple claims tested by one experiment share one receipt):
1. **Claim Type & Scope:** classify explicitly as a **descriptive/associational claim** (e.g., "error rate correlates with payload > 1 MB in prod logs") OR a **causal/interventional claim** (e.g., "enabling feature X causes Y"), plus exact domain/environment scope.
2. **Competing Hypothesis:** at least one plausible alternative explanation (e.g., "second request succeeded due to warm DNS/TCP state, not because of the retry header").
3. **Discriminating Prediction:** what exact observation supports the claim vs supports the competing explanation (what result would make you change your mind).
4. **Controls, Factors & Fixed Variables:** baseline/control condition, controlled intervention (required for causal claims), exact metric or predicate, and variables held constant (inputs, artifact/SHA, config, concurrency, cache state).
5. **Sample Budget & Stopping Rule (Anti-Peeking Gate):** for any statistical or multi-run claim, pre-register the sampling unit, fixed `N` / batch count (or a valid pre-specified sequential stopping rule), objective retry/exclusion criteria (e.g., harness crash only), and multiple-comparison handling **before running**. Never run repeated batches until one crosses the threshold and report only the winning batch.

## 2. Run Clean Controls and Respect Epistemic Limits

- **Single observation vs universal/causal claims:** one reproducible counterexample refutes a `"never"` / `"always"` claim; one passing run **never** establishes frequency, reliability, or causation.
- **Descriptive vs causal proof:** observational logs/metrics can support a **descriptive/associational** claim in scope (always naming key confounders), but **never** prove causation; causal claims require controlled intervention.
- **No post-hoc moving of goalposts or cherry-picking:** report **every** executed batch in the receipt, not just favorable ones. Never shift thresholds or drop ugly runs after seeing output. Any unexpected pattern noticed *after* running must be labeled **`exploratory`** until tested on a fresh pre-registered experiment.
- **Zero fabricated data:** cite actual commands, exit codes, raw counts/measurements, units, denominators, and redacted log paths.

## 3. Strict Four-State Epistemic Verdicts

Assign exactly one verdict per claim:
- **`SUPPORTED IN SCOPE`** — for a **causal** claim, pre-registered discriminating prediction held under clean control + controlled intervention across the full pre-registered sample budget; for a **descriptive/associational** claim, pre-registered observation held across the bounded dataset with confounders explicitly listed. Always state scope limits (finite evidence never proves universal truth).
- **`REFUTED`** — observed evidence contradicted the claim under the locked setup (cite exact contradicting observation).
- **`INCONCLUSIVE`** — confounders, variance, competing hypotheses remained indistinguishable, stopping rule was violated, or control failed.
- **`NOT RUN`** — prerequisite/environment/permission unavailable; state the exact blocker and never simulate output.

## 4. Required Receipt

Provide one compact ledger covering every claim and **all executed batches**:
`claim (descriptive|causal) -> competing_hypothesis -> discriminating_prediction -> pre_registered_plan (N/batches/stopping/exclusions) -> baseline/control -> intervention -> all_raw_observations (cmd, cwd, SHA, units/denominator, replay path) -> verdict + limits`

## 5. Workflow Chaining

- **Upstream triggers:** invoked directly or chained from [investigation](../tris-mode/playbooks/investigation.md), [bug-fix](../tris-mode/playbooks/bug-fix.md), [backend-service-feature](../tris-mode/playbooks/backend-service-feature.md), [100x-speedup](../100x-speedup/SKILL.md), or [invariant-hunt](../invariant-hunt/SKILL.md).
- **Downstream chain (respecting read-only mode):** route timing claims through [benchmark-vetting](../benchmark-vetting/SKILL.md); on **zero-write read-only investigations**, stop at the pre-registered evidence ledger without writing state or scratch files; when **writes are authorized** and the confirmed defect mechanism is not already queued by `invariant-hunt`, convert it once into a universal law via [bugs-to-properties](../bugs-to-properties/SKILL.md).

## Worked Example (Pre-Registered 2x2 Design)

- **Causal claim:** "Retry succeeds on attempt #2 because of the `X-Backoff` header, not because of warm DNS/TCP state."
- **Competing hypothesis:** Attempt #1 warmed DNS/TLS cache; retry succeeds whenever cache is warm regardless of header.
- **Pre-registered 2x2 plan (`N=10` paired trials per cell, 40 total runs, zero retries, report all 4 cells):** `(cold DNS vs warm DNS) x (without X-Backoff vs with X-Backoff)`.
- **Honest verdict:** If cold cells fail `10/10` with or without `X-Backoff` while warm cells succeed `10/10` with or without `X-Backoff`, emit **`REFUTED`** for the `X-Backoff` causal claim and **`SUPPORTED IN SCOPE`** for the pre-registered warm-cache hypothesis (if warm arms had not been pre-registered, label any DNS-cache explanation **`exploratory`** until a fresh run tests it).
