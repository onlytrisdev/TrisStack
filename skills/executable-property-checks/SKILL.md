---
name: executable-property-checks
description: Check one high-consequence system promise under rare schedules or failures, and demonstrate that the check detects a violating behavior.
disable-model-invocation: true
---

# Make one promise executable

Pick one promise whose failure matters and whose trigger ordinary examples rarely exercise. State the quantified claim, observation point and forbidden outcome. Example: once a newer lease epoch commits, no write carrying an older epoch can commit for that key. A timeout or rejected request is not itself a violation; a stale durable write is.

## Select the check by the question

| Question | Method | What a green result supports |
|---|---|---|
| Can this event ordering break the protocol? | Model the transition system and explore bounded interleavings with a model checker such as TLA+/TLC. | The stated property holds over the explored model under the recorded bounds and assumptions, if exploration completed. |
| Does this implementation preserve the claim? | Use a code-level formal verifier/solver with contracts over the guarded symbols. | Only discharged obligations for that implementation under the encoded semantics and preconditions. List trusted or stubbed boundaries. |
| Is only generation available in this toolchain? | Generate command sequences, schedules or crash points against the implementation. Persist the seed and minimized failing sequence. | **Generated tests**, not formal proof. Report sampled cases and limits; never present sampling as exhaustive. |

If a requested toolchain is unavailable, mark its check **BLOCKED/NOT RUN** and name the missing prerequisite. Report any fallback separately. A timeout, incomplete exploration or unknown solver result is not green.

## Bind the check to real behavior

1. Record synced commit SHA, any working-tree delta, guarded files/symbols and the property predicate. Map each modeled transition or generated command to its implementation site and externally observable effect.
2. Split steps at real atomic boundaries. For a lease, distinguish reading an epoch, validating it and committing a write unless the implementation makes them indivisible. Identify where a second actor, crash or redelivery can intervene. Cite the transaction, lock or storage primitive behind every atomicity assumption.
3. Record initial states, environment assumptions (clock, storage, delivery, fairness as relevant), and finite bounds such as actors, keys, epochs and queue depth. Justify why the triggering schedule fits. Demonstrate reachability of the property's antecedent; an invariant can pass because its interesting state never occurs.
4. Record tool/version, working directory, exact replay command, configuration, seeds/bounds and completion criteria. Run the clean baseline. Preserve diagnostics, explored-state or generated-case counts where meaningful, and any outstanding obligations. If the baseline fails, report the counterexample as a finding, not a successful validation.

## Mandatory negative control

Use a disposable scratch copy of the synced baseline. Inject one defect that admits the forbidden behavior, such as dropping the epoch guard at commit. For a model check, mutate the transition, not the invariant; for an implementation check, mutate the guarded implementation. Keep the predicate, assumptions, bounds and runner unchanged.

Run the same command and require a **counterexample to this property**. Save the witness: initial state, ordered steps or minimized input, conflicting values and first violating observation. A build error, unrelated assertion or timeout does not count. If still green, investigate unreachable states, over-atomic transitions or a disconnected oracle. A check never seen failing proves nothing about its ability to detect this defect.

Revert only the scratch defect, verify the guarded inputs match the baseline again, and rerun the same command to green. Keep the witness and red/green outputs outside the disposable copy. Never reset an existing worktree to remove a control.

## Report the boundary

Hand off the claim, mapping, replay record, baseline -> negative control -> restored result, and excluded behaviors. A green abstract model does not prove the real code matches it. Call out unmatched transitions or unverified atomicity explicitly. Changes to guarded symbols, dependencies or atomic boundaries invalidate the sync claim until reviewed and rerun.

Maintenance references: `../tris-mode/playbooks/property-check-refresh.md` and `../tris-mode/playbooks/reachable-state-report.md`.
