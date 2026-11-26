---
name: formal-logic-and-invariants
description: "Specify and verify input partitions, decision tables, operation invariants, state transitions, and retry semantics before writing stateful or boundary-sensitive code."
disable-model-invocation: true
---

# Formal logic and invariants

Before coding, write the domain, decision tables, contracts, transition matrix, and acceptance predicates. Keep full tables in the module spec. In a coordinated session, keep the spec link and revision plus the domain, transitions, invariants, and verification predicates in [session state](../tris-mode/references/state-schema.md). On resume, reload the spec before changing the implementation.

## Cover the input domain

Declare source representation, accepted values, canonicalization, and output type. Partition each domain into disjoint, exhaustive classes; cover **100% of partitions**, including rejected classes. Merge classes only with a justification that the same rule applies. Use explicit optional types, not sentinel values.

| Domain | Distinctions and rules |
|---|---|
| Presence | ABSENT is not NULL, empty string/array/object, false, or zero. Specify defaults, clearing behavior, and empty-set policy separately. |
| Numeric | Separate malformed, wrong type, NaN, infinities, out-of-range, endpoints and neighbors, and valid interiors. Document inclusive/exclusive bounds; prefer half-open time/index ranges. Check overflow/underflow, signed minimum negation and division by -1, zero divisors, and quotient/remainder rules. Use bounded minor units or fixed-scale decimals with currency exponent and rounding mode; no binary floats for money. |
| Text | Reject malformed/overlong UTF-8 and unpaired UTF-16 surrogates before replacement-capable encoders. Specify byte, scalar, or grapheme limits and test multibyte edges. Normalize with the stated policy before equality, hashing, or uniqueness. Reject forbidden controls in identifiers; never cut a code point in half. |
| Time | Require offset-bearing API timestamps; store, index, and compare UTC instants. Specify IANA zone, DST gap and fold policy for local schedules. Use monotonic time for local elapsed budgets, not cross-host leases; use authoritative expiry plus atomic fencing for leases. |

## Exhaust decision tables

For domains with sizes d1 through dk, enumerate their product, not automatically 2^k. For large or infinite inputs, use the product of the documented partitions. Give each row an ID and an outcome, rejection, or justified impossibility; no permissive or unexplained default. Encode as flat guards, table lookup, or exhaustive matching.

- Verify De Morgan equivalence, precedence, and short-circuit behavior against the rows. Guard partial operations before invoking them.
- Specify quantifier scope and emptiness: any on empty is false; all on empty is true unless explicitly nonempty. A quorum counts distinct valid matches. Negating all yields existence of a counterexample.
- SQL has TRUE, FALSE, UNKNOWN. For NOT IN: empty RHS → TRUE; any match → FALSE; no match with an unknown comparison → UNKNOWN; otherwise TRUE. WHERE drops UNKNOWN, but projection and negation distinguish it from FALSE. Prefer explicit NULL predicates, null-safe comparison, or NOT EXISTS with documented nullable-left behavior.

## Design by Contract

| Clause | What to write and enforce |
|---|---|
| Precondition | Validate pure shape/bounds early. Recheck shared-state guards at commit via constraints, isolation, locking, or CAS; entry reads are not proof. |
| Postcondition | Relate the result and committed state to prior state (including version and atomic outbox). For a clean rejection require no domain drift, business commit, or external effect. Classify an ambiguous commit separately; never assert rollback without evidence. |
| Invariant | Hold after construction/hydration and at public method boundaries, including failures. Do not weaken the invariant to make a failing implementation pass. |
| Frame | Enumerate the only state, fields, tables, and effects that may change. Everything else stays unchanged. |
| Loop/subtype | For each loop show initialization, preservation, and a strictly decreasing nonnegative variant or another bounded termination argument. A subtype cannot strengthen preconditions or weaken postconditions/invariants. |

## Specify state transitions and replay

**Rule:** Represent state with a closed enum or tagged union, not synchronized flags. Cross every state with every event. Each cell has an ID, guard, result state or typed rejection, and allowed effects. Reject illegal/forbidden state transitions explicitly; never let them silently succeed.  
**Engineering Rationale:** Implicit flag combinations hide illegal transitions and break replay idempotency.  
**Violation Smell:** Boolean flag bags, silent no-ops on illegal terminal transitions, or untested guard-false rows.  
**Verification Criterion:** Test every guard-true and guard-false branch separately and assert illegal/forbidden state transitions return typed rejections with zero mutation.

Example, **after** receipt resolution:

| State | Capture | Refund |
|---|---|---|
| PENDING | C1: guard true → CAPTURED; C2: false → reject | C3: illegal |
| CAPTURED | C4: illegal | C5: guard true → REFUNDED; C6: false → reject |
| REFUNDED | C7: illegal | C8: illegal |

Enforce schema parity: non-null status and version, allowed-status CHECK or enum (CHECK alone admits NULL), and unique scoped receipt key. Conditional transition writes include verified tenant, identity, expected state and version; increment version with the state change.

1. Define receipt scope (verified tenant/actor/operation/key), canonical payload fingerprint, and retention. Resolve the receipt before testing a new transition.
2. Matching completed receipt: return its canonical acknowledgment, even after terminal transition or lost ACK. Mismatched payload: typed conflict. Neither emits effects or increments version. Coordinate in-flight duplicates according to the operation contract.
3. No receipt: evaluate the matrix; persist transition, receipt, and outbox atomically. If a concurrent loser sees zero updated rows, a receipt uniqueness collision, a failed guard, or an illegal state after its initial miss, end its transaction and re-read the committed receipt in a fresh snapshot at least as new as the competing state. Match → original acknowledgment; mismatch → key conflict; absent → original typed rejection/conflict. Do not retry an indeterminate external effect blindly; use [backend idempotency](../backend-engineering/SKILL.md).

## Verify without overstating proof

- Map executable cases to every partition, decision row, and state/guard row. Check output/error, prior and next state, version, frame, and effect count. Probe DDL with NULL and invalid tags; test SQL UNKNOWN, numeric overflow, encoding, UTC and DST gap/fold.
- Race real transactions for the last unit (one commit). Force both duplicate interleavings: both miss and read old state before the CAS/unique collision; one misses then reads the other's already-committed new state and rejects before writing. Matching callers receive identical receipts, one version increase and one event. Test mismatched fingerprints, terminal lost-ACK replay, outbox rollback, and stale lease-holder rejection.
- Use boundary-biased property tests for canonical round-trip, idempotency including effects, and stateful equivalence to a small pure model after every legal, rejected, or repeated command. A sampled run, however large, is **not** a proof. Exhaustive checking covers only the declared finite domain/model and bounds; a claim beyond those bounds needs a separate derivation.
- If the state-transition table tests pass but safety under bounded concurrency or event interleavings remains unresolved, escalate to [executable property checks](../executable-property-checks/SKILL.md). For a Mermaid statechart derived from checker output, use the [reachable-state report](../tris-mode/playbooks/reachable-state-report.md).
- For concurrent/crash protocols, separate state invariants, action/frame properties, and temporal liveness. In TLA+, model terminal behavior deliberately; a terminal stutter is not a liveness proof. State the fairness assumptions and record executable evidence (revision, command, seed/bounds, specification and property IDs, states explored, exit result). Mark unavailable checks NOT RUN.
- Save shrunk seeds and traces. Turn implementation defects into deterministic tests against the real code. Fix abstraction or fairness defects in the model and rerun at identical bounds.
