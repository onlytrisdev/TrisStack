# Blind engineering evaluation

Use this comparison to test whether a prompt, skill, model, or workflow change improves engineering outcomes.

1. **Lock the tasks and rubric before either run.** Select 3-8 realistic held-out tasks spanning known failure modes, including feasible tasks and genuinely blocked cases. Do not reuse the training example or tune on held-out results. Freeze task fixtures, expected outcomes, executable checks, deterministic scoring rules, tolerances, minimum meaningful gain, and regression vetoes in a dated manifest.
2. **Run matched pairs.** Change only the variable under evaluation. Pin identical inputs, environment, permissions, budgets, and timeouts. Restore the same clean snapshot and start a fresh context for each arm. Alternate baseline-first and candidate-first across tasks. Give outputs opaque IDs, strip identifying labels from grading copies, and keep the mapping sealed.
3. **Grade blind.** Execute the locked checks on each submitted revision and apply the rubric before unsealing the mapping. Record per-task pass rate inputs (tasks meeting all gates / assigned tasks), false passes (claimed passes that fail checks / claimed passes), false blocks (claimed blocks on feasible tasks / feasible tasks), wall time, tokens and tool calls. Report counts and denominators; zero denominators are N/A, not zero. Mark missing receipts rather than estimating.
4. **Unblind and report.** Fill the paired table below with per-task rows and totals. Apply the locked thresholds: a veto or material loss is `REGRESSED`; a qualifying gain without a veto is `IMPROVED`; a valid comparison within tolerance is `NO_MEASURABLE_DIFF`. Missing decisive evidence or a broken blind is `INCONCLUSIVE`. Cite exact manifest, snapshot, mapping, raw run, executable-check and blinded scorecard artifact paths for replay.

   | Task / metric | Baseline | Candidate | Delta | Evidence path |
   |---|---:|---:|---:|---|
   | ... | ... | ... | ... | ... |
