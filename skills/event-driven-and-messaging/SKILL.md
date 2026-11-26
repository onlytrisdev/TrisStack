---
name: event-driven-and-messaging
description: "Design Sagas, ordered projections, schema rollouts and rebalance-safe commits."
disable-model-invocation: true
---
# Event-driven architecture and messaging

## EDM-SAGA-01 · Choose the coordinator

| Topology | Rule |
|---|---|
| Choreography | Only <= 3 linear, decoupled, acyclic steps with independent failure owners. Trace correlation and causation. |
| Persisted orchestration | Required for >= 4 steps, branching, joins, shared timeout SLAs or strict reverse compensation. |

Classify steps before dispatch: compensable steps have semantic inverses, not distributed rollback.
At most one pivot commits an irreversible effect. After it, all steps are retriable forward.
Zero-based pivot_index: -1 = all compensable; first/final pivots legal.

## EDM-SAGA-02 · Persist decisions, not just messages

**Rule.** Key saga_state by (tenant_id, saga_id). Store type, phase, step/comp/pivot indices,
version, owner_epoch, lease expiry, step deadline, payload hash/snapshot and update time.
Reject conflicting starts. CAS tenant, Saga, expected version and epoch on each transition.
Increment version and insert the outgoing command in the **same ACID transaction**.
For DAGs persist per-node status, op_id, attempts, timestamps, selected edges and gateway decisions.

- Participant inbox: unique (tenant_id, op_id); commit dedup/fence and effect atomically.
  Encode (saga_id, direction, step index, step name) injectively, never by joining raw delimiters.
  Compensation has its own stable ID. Retries and ownership changes never mint another.
- Accept a reply only for the expected phase, node/index, op_id and epoch.
  Stale, duplicate and terminal replies change zero versions, effects or intents.
- In either forward phase dispatch a selected PENDING node exactly once: all selected predecessors
  must have SUCCEEDED **and no UNRESOLVED gateway may still add an incoming edge**.
  Resolve predicates only when their inputs exist. In the node-success transaction persist selection,
  transitively mark unreachable gateways NOT_APPLICABLE, enqueue newly ready nodes and test completion.
- Before enqueuing a pivot, in that same transaction require all selected pre-pivot nodes SUCCEEDED
  and no unresolved pre-pivot gateway. For a zero-pivot DAG this barrier completes without an intent.
  Never infer DAG completion from the last linear index.
- In the pivot-success transaction resolve known branches, retain reachable dynamic decisions as
  UNRESOLVED and prune unreachable ones. No selected successors and no unresolved decisions:
  go directly to COMPLETED; otherwise enter PIVOT_COMMITTED and dispatch only ready successors.
  Complete only after every selected successor succeeds and every gateway is decided or pruned.

| Phase | Deadline, failure or takeover |
|---|---|
| RUNNING | Pause forward/pivot dispatch on timeout. Claim a higher owner_epoch by CAS; fence/reconcile in-flight operations at participant. |
| UNKNOWN_OUTCOME | A read-only miss proves nothing. Map NOT_APPLIED to ABORTED_FENCED only with an immutable tombstone blocking late execution. |
| Reconciled success | Include the effect; resume if all uncertain branches succeeded and none failed. A committed pivot always rolls forward. |
| Confirmed pre-effect failure or fenced abort before pivot | Linear step k: compensate k-1 down to 0; k=0 goes directly to COMPENSATED. Also applies to an uncommitted pivot. |
| Failed pre-pivot DAG | Stop dispatch; fence/reconcile every dispatched sibling. Undo all successes in reverse topological order; skip only proven non-effects. |
| COMPENSATING | On deadline claim new epoch, reconcile/resend same inverse ID. Advance only on confirmed success. Bound attempts; park and alert on exhaustion/fatal error. |
| PIVOT_COMMITTED | Read-only reconciliation, **no abort tombstones**. Retry forward with bounded jitter; continue siblings or park ESCALATED_MANUAL for same-ID forward resume. |

**Rationale.** Timed-out siblings can still commit. COMPENSATED requires no unknowns or owed inverses.
**Violation Smell.** Inbox instead of outbox; timeout treated as failure.
**Verification Criterion.** Crash between state and publish; replay replies across owners/tenants.
Test first/final/absent pivots, delayed success, fenced abort, exhausted inverses, undecided joins
and nested pruning. Count intents/inverses; duplicates never reopen gateways.

## EDM-ORD-01 · Route by identity; fence by causal version

**Rule.** Use canonical UTF-8 framed (tenant_id, aggregate_id), or aggregate_id alone if globally unique.
Pin bytes, hash/partitioner and partition count across producers; expand only by drained cutover.
Enable idempotent, ordered single-sequence writes per partition. On compacted snapshot streams fence
**before append**, including failover and DLQ redrive: never regress (epoch, version).
Equal watermark permits identical canonical digest only; alert/reject conflicts or isolate retries.

| Consumer mode | Atomic projection guard (scoped to tenant + aggregate) |
|---|---|
| Full snapshot | Apply iff incoming (epoch, version) is lexicographically greater than stored pair. |
| Continuous delta | Apply iff epoch >= last_epoch AND version == last_version + 1. Lower epoch OR version <= last_version is stale. |
| Epoch resets sequence | Before accepting (new_epoch, 1), require authoritative checkpoint matching previous epoch and last version. |

Commit watermark + inbox + mutation together. Duplicates/stale: no effect, count; quarantine conflicting
applied content. Future delta: atomically transfer to bounded per-key reorder_buffer + BUFFERED_GAP;
checkpoint may pass that delivered record to reach its predecessor. When it arrives drain contiguous
deltas transactionally to APPLIED. On overflow/timeout confirm durable DLQ_QUARANTINED without moving
the projection watermark or blocking unrelated keys.

**Rationale.** Compaction retains last append, not highest version. Never latest-win a delta.
**Verification Criterion.** Compare routing vectors; compact/rebuild after stale/conflicting writes.
Crash with v3 buffered; deliver v2, apply both once. New epoch/same delta version is stale.

## EDM-SCH-01 · Gate schema changes

**Rule.** Immutable envelope: event_id, logical_event_id, event_type, schema_version, schema_id,
occurred_at (UTC ISO-8601), partition_key, aggregate_version or (producer_epoch, seq),
correlation_id, causation_id, traceparent, payload. Register each subject using its actual codec.

| Compatibility | Reader obligation | Deployment |
|---|---|---|
| BACKWARD | New reads old; JSON language old subset of new | Consumers first |
| FORWARD | Old reads new; new subset of old | Producers first |
| FULL | Both directions | Either order for the checked pair only |

Adjacent checks do not compose. Before publishing, verify **every active/lagging reader** can read
the new writer or defer/isolate. Before removing a decoder verify **every deliverable writer**
(backlog, redelivery, replay) or dispatch by schema_id until drained. TRANSITIVE checks all history;
require FULL_TRANSITIVE for compaction, long retention or replay spanning >= 3 versions.

- Distinguish registry compatibility from policy lints. Avro reader defaults may allow a deletion
  that deprecation policy forbids. JSON defaults never satisfy required; check additionalProperties
  and unevaluatedProperties in both directions, including constraints on formerly open properties.
- Ignore unknown additive fields; handle unknown enum at decode with default/fallback or quarantine.
  Incompatible types, narrowing or new required fields without defaults need an isolated new major.
  Dual-emit until old readers drain; dedup durably by logical_event_id across majors unless disjoint
  subscriptions are proven by a cutover watermark.
- Registry outage: bounded retry, no poison DLQ or checkpoint. Permanent unknown ID/major or
  malformed payload: advance only after durable DLQ confirmation.

**Verification Criterion.** Test registry vs policy, three-version backlog/lag, enum fallback,
dual delivery (one effect) and failed DLQ.

## EDM-OFF-01 · Commit delivered prefixes

**Rule.** Disable auto-commit. Durable means committed inbox + projection, durable gap transfer or
confirmed DLQ. In both modes advance only to last contiguous verified **delivered** offset + 1.

| Authority | Recovery contract |
|---|---|
| DB | Commit prefix frontier with local effects; serialize per partition or track completions durably. Seek DB next_offset on assignment. |
| Broker | Commit DB first, then generation-bound broker prefix. Lost ACK/redelivery hits inbox, never repeats effect. |

Claim partition_fence(group, topic, partition) with strictly increasing non-reusable generation
before work; zero rows abort assignment. Every inbox/buffer/projection/DB-offset transaction locks
that exact row through COMMIT and verifies generation, or conditionally writes it. Snapshot reads
are not fences. On revoke/loss cancel uncommitted work, drop unverified buffers; no stale ACK.
Bound work under max.poll.interval.ms or pause partitions, heartbeat and bound offloaded work.

Never checkpoint MAX(finished_offset).
**Verification Criterion.** For [10,12], 12 cannot pass pending 10; both durable permit 13.
Race stale claim/TX with takeover: zero stale DB writes/ACKs. Crash between DB and broker commits.
