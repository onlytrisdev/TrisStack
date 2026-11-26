# Decision Experiment

Use when reading code cannot settle a design, UX, or technical fork. Follow [tris-mode](../SKILL.md).

1. **Register the decision before coding.** Write the exact question, the primary user journey or runtime contract, and the falsifiable observation that will pick a winner. Set thresholds, tie handling, and any disqualifiers before looking at results.
2. **Build 2-3 isolated scratch variants.** Put them behind one selector in a shared driver. Hold inputs, fixtures, workloads, and environment constant; vary only the design under test. Record the selector values and the command for replay.
3. **Run the same scenario on each variant.** For UI, drive the journey end to end and capture screenshots of equivalent states. Judge completion of the primary journey, quality of feedback, error handling, and recovery; control count is not a proxy. For runtime or performance, capture real outputs and timings, repeat under the same workload, and report variability.
4. **Apply the rule.** Compare observations with the preregistered thresholds and disqualifiers. Record the winner and tradeoffs, or say what evidence would resolve a tie or invalid run. Keep screenshots, outputs, timing receipts, and reproduction steps together.

**Done:** Deliver an evidence-backed decision or an explicit inconclusive result, with tradeoffs and artifact paths. Scratch implementations are evidence, not production code; implement the chosen design separately.
