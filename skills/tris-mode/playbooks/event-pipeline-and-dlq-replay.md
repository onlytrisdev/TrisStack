# Event Pipeline and DLQ Replay

## Pre-Execution gate

Follow [tris-mode](../SKILL.md). Pin topic/batch and redacted pre-parse manifest by `BrokerCoord(topic, partition, offset)`. Pin causal mode, effects, delivery vs replay counts, lag/DLQ baseline, attempt/RPS/burst/in-flight caps, pause/resume oracles and fixture IDs. Snapshot requires full-state replacement.

## Ordered execution

1. **Consume atomically.** Insert unique `processed_events(consumer,event_id)`; only one inserted row permits mutation + watermark + outbox in that local TX. Delta needs `v == watermark+1`; on gap roll back inbox insert and buffer in `pending_gaps`. Snapshot needs `v > watermark`. Advance offsets only across contiguous committed or durably quarantined coordinates per topic/partition, including rebalance; no external I/O inside TX.
2. **Classify in order.** Resolve intents and `publish_id` first: applied → `REPLAYED`, tombstone → stored disposition, unknown → unresolved. On verified bytes, first match wins:
   - Malformed UTF-8/JSON/domain or permanent auth/domain reject → `PERMANENTLY_REJECTED`.
   - Stale snapshot → `STALE_SUPERSEDED`.
   - Old schema + registered deterministic stepwise upcast → repair.
   - Valid event, exhausted timeout/5xx → replay unchanged.
   - Unknown cause → halt batch, no tombstone. Never classify unverified bytes. For an existing ID, reconcile-and-tombstone at destination before terminal close.
3. **Dry-run before replay.** Effect-free real/equivalent run; persist immutable `DryRunReceipt(coord,input_payload_hash,upcaster_rev,output_payload_hash,causal_mode)`; validation-changing redaction is fixture-only. Repairable/transient `QUARANTINED` becomes `DRY_RUN_VERIFIED` only on a bound receipt; clear quarantine reason. Bind grant to revision/output hash. Check both hashes before causal fields: mismatch → `QUARANTINED/PAYLOAD_HASH_MISMATCH`, no attempt/tombstone. Matching hashes: superseded snapshot wins over revision drift; delta gap waits without attempt/cap/tombstone, delta at/below watermark is unresolved unless applied. Revision drift requires fresh receipt.
4. **Claim and send.** Mint one deterministic `publish_id` before original outbox send (epoch 0, no receipt); reuse across DLQ and all epochs. Persist `claim_intent_id=(publish_id,n+1)` + expected epoch before destination CAS. Grant only with `n < cap` and causal readiness. Destination dedups the intent and advances `min_accepted_epoch=max(min_accepted_epoch,expected_epoch+1)` before DLQ CAS. CAS on observed status/epoch/attempt, assigning `REPLAY_IN_FLIGHT`, granted epoch, absolute `n+1` and fresh lease. CAS loser/duplicate cannot increment, renew or send. Winner rechecks receipt and causal readiness; gap waits, stale/anomaly/invalid goes to reclaim, expired unsent lease reclaims. Send in partition-key order; pause on error/lag breach, resume within bounds.
5. **Accept at destination.** In effect TX serialized with aggregate commits/reclaim, dedup `publish_id`, reject tombstoned or below-fence epochs, then hash actual canonical received bytes (SHA-256) against receipt for epoch >= 1 **before** using body fields. Mismatch leaves ID unconsumed, no tombstone. Read live watermark: stale snapshot sets immutable stale tombstone; wrong delta version rejects without consuming ID or tombstoning. Check active replay revision, commit effect + ID. Completion CAS matches epoch.

## Failure modes & recovery

- **Uncommitted claim/revoke:** Resolve exact intent before hash/revision/causality, even after repair. Applied/tombstoned wins; unknown holds; negative lookup reissues same idempotent intent + expected epoch (not a new intent). Clear only on recorded result or atomic cancellation of delayed execution. Recover granted claim via same DLQ CAS even at cap. Recover revoke via old-epoch DLQ CAS to `QUARANTINED` with returned fence, unchanged attempts and preserved mismatch reason, then reclassify. No extra fence bump or publish on revoke recovery.
- **Reclaim after send, invalid receipt or expired lease:** Do not reclaim a live lease merely for retry. Destination CAS checks applied/tombstone first and rejects stale epoch without changes, under publish/commit serialization; use live data. Unknown or bare negative lookup is not safe to retry or close. First match wins:
  1. Invalid hash → revoke.
  2. Superseded snapshot → stale tombstone.
  3. Delta gap → wait; delta watermark anomaly → unresolved. Neither tombstones, even at cap.
  4. Causally ready + invalid revision → revoke.
  5. Valid/ready + expired lease → retry grant.

  Before revoke persist `revoke_intent_id=(publish_id,current_epoch,"revoke")` and reason first: below cap fence monotonically then quarantine; at cap atomically tombstone permanent rejection. Ready expired retries at cap also tombstone permanent rejection. Cap must never overwrite applied or existing dispositions. Unlisted transitions reject.
- **Throttle, ACK, tools:** Assert admissions ≤ burst + RPS × elapsed, peak ≤ in-flight cap, zero new sends after pause. DLQ failure blocks only its partition. Missing required SDK: BLOCKED/NOT RUN.

## Verification Predicate

Pin barriers in one mixed-batch target fixture (not component runs):
- Pre-commit, post-commit/pre-send, post-effect/pre-receipt at cap=1 (applied/unknown/fenced-not-applied), pre-ACK crashes; dedup DLQ by coordinate; verify one-partition DLQ failure, poison/unknown/overlap precedence and upcast.
- Cap=1 late worker vs tombstone in both orders (applied wins if committed before CAS); cap≥2 old epoch arrives before replacement and is rejected; renewed lease cannot be stolen; stale expected=1 cannot lower fence 3; delayed epoch 2 rejected before epoch 3 applies exactly once.
- Snapshot staleness pre-claim, pre-reclaim and pre-accept, with concurrent revision drift (stale wins); revision-only drift after claim at cap=1 rejects before acceptance and closes permanent.
- Tampered old-looking payload before claim/restart and after claim at receiver/reclaim: no stale tombstone from forged version; valid bytes restored on active grant apply once, or fresh receipt after revocation. Lost epoch-0 ACK reconciles applied before staleness; delayed epoch 0 rejected by replay fence or poison tombstone.
- Crash after tombstone before DLQ write returns stored disposition despite newer watermark; race before tombstone TX uses live watermark. Grant/revoke crash after destination CAS, delayed request + negative lookup, restored receipt during revoke, dual-worker CAS and staleness during claim recovery: same intent, same epoch/attempt, one winning grant, loser no renewal; next attempt remains available. Recovery at cap=1 uses the original grant.
- Delta v2→DLQ, v3 buffered, replay v2 then v3 once each; final watermark 3, no pending gaps. Gap at cap waits for predecessor; delta v2 bypassed by v3 stays unresolved and late grant cannot apply or tombstone (contrast snapshot). Unknown error halts without publish/tombstone.

PASS only if manifest coordinates equal terminal coordinates 1:1, zero unresolved, exact domain deltas by `(consumer,event_id,effect_type)` (one first effect, zero duplicate/stale/rejected; exclude DLQ archive; all-stale valid), integrated fixture PASS, impact review and adversarial cases 1–6 complete, auditor + independent verifier PASS on exact target; no blockers. Report recon, fixture SHA/test ID/cmd/cwd/exit/observations/log and rate/lag. Absent fixture = UNVERIFIED.
