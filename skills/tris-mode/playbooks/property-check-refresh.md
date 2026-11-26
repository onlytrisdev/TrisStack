# Property Check Refresh

Reconcile existing executable property checks with changed code. Follow [tris-mode](../SKILL.md) and [formal logic and invariants](../../formal-logic-and-invariants/SKILL.md).

1. **Pin the comparison.** Read the last verified SHA and its run receipt, then diff guarded files and symbols through the target SHA. Follow moved code and indirect dependencies. Inspect contract changes, guards, error paths, and atomicity or ordering boundaries, not just signatures.
2. **Separate drift from defects.** Map each changed behavior to its property, model action, and adapter. Update stale models or harnesses to match intended semantics; never weaken a property to make it pass. Check counterexamples against real code. Keep verification updates and product fixes in separate changes, even when the refresh exposes a product bug.
3. **Prove the gate still detects a bug.** Run the checks on the target. Follow the [mandatory negative-control protocol](../../executable-property-checks/SKILL.md#mandatory-negative-control). Record commands, revisions, rules, bounds, outcomes, and the counterexample if present.
4. **Advance only on proof.** Update the verified SHA only after the negative control is caught and mandatory clean checks pass on the revision being recorded. Keep the last earned SHA if any gate is missing or fails.

**Verdict:** Use `in-sync` (no verification edits, gates pass), `updated` (verification edits, gates pass), `product-bug` (real-code defect confirmed), or `blocked` (required evidence missing or inconclusive). If updating a stale model exposed a product bug, report `product-bug` with the verification updates listed separately.
