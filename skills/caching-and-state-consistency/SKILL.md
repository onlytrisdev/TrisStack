---
name: caching-and-state-consistency
description: "Bound cache staleness, fence fills and invalidations, and protect origin capacity."
disable-model-invocation: true
---
# Caching and state consistency

## CACHE-ARCH-01 · Consistency tiers

| Tier | Rule |
|---|---|
| Authoritative | AuthZ, revocation, membership, balances, inventory reservations, idempotency: read linearizable primary decision/version **every request**, or prove equivalent commit/visibility linearization. No stale allow, replica fallback or SWR. Fail closed. |
| Bounded cache-aside | For projections with declared lag/TTL: hit or coalesced DB load + guarded fill. Commit DB before invalidating. Write-through is a post-commit versioned mirror; retry by outbox on failure. Never use write-behind for durability. |
| SWR | Derived data only. Validate positive durations and exact equality: T_hard_ttl == T_fresh + T_swr_window. Fresh before fresh_until; then serve stale with one background refresh; at hard expiry block for fresh or shed. |

Declare tier, T_fresh, T_swr_window, T_hard_ttl, T_neg, max_invalidation_lag, max_value_bytes,
L1 max_entries and L2 maxmemory/eviction. Bypass oversized values.
Carry absolute fresh_until and hard_expires_at from fetched_at across tiers. Reclassify **each**
L1/L2 hit; record fresh or stale_revalidating. Use a shared clock (guard=0) or verified
guard = 2 * max_clock_skew_ms; no cached serving/promotion with unverified skew.
Cap jittered TTL by hard_expires_at - now - guard; nonpositive means unusable.

- T_l1_cap <= min(T_hard_ttl, max_invalidation_lag). For TTL-bounded invalidation expire L1 by
  min(now + T_l1_cap, hard_expires_at - guard, observed_at + max_invalidation_lag - guard).
  observed_at is when the confirming origin read **began**, not when promotion finished.
- Alternative: refresh authoritative observed_durable_prefix within lag SLO. Serve only with proof
  worker_applied_prefix covers it. Advance the latter only after applying every contiguous
  invalidation locally; refreshing proof cannot repair a missed final broadcast.

**Rationale.** Async invalidation is not revocation; promotion cannot reset age.
**Verification Criterion.** Revoke warm allow with relay delayed. Cross both SWR boundaries on L1.
Pause fill across commit, drop broadcast, skew clocks: no stale hit at commit + lag after proof refresh.

## CACHE-STAMPEDE-02 · Coalesce loads

- **Rule.** One flight per key/process. Shield waiters with independent deadlines;
  cancel origin only when no active waiters remain. Finally remove only the identical flight.
  Python: shield; Java: timeout a copy; Go: ref-count DoChan; JS: detach abort listeners.
  PHP-FPM needs cross-process coordination.
- Across processes take a short SET NX PX lease with unique token. Others jitter-wait/re-read
  within budget or use permitted SWR. Release atomically by compare-and-delete, never bare DEL.
  Memcached needs an external token-safe coordinator or versioned keys, not Redis Lua.
- XFetch early refresh when now - recompute_duration * beta * ln(U) >= expiry (0<U<1, beta>=1),
  or use SWR. Jitter positive and negative TTLs: clamp(base + uniform(-j,j), min,max), then hard cap.
- CacheHit(value,version) | CacheNegativeHit(v_absent_read) | CacheMiss. Cache only
  proven NOT_FOUND, never timeouts/503. Jitter short negatives (e.g. 5-30s); validate IDs,
  bound negative entries/prefixes and persistent floors against random-key floods.
  Read absence and create/delete/recreate generation in one snapshot, or bracket absence by equal
  before/after generations. No proof, no shared negative; fence fills after create.

**Verification Criterion.** >=50 readers, one call; leader cancellation spares waiters. Expired lease
cannot unlock successor. Jitter >=100 keys; race create vs absence: no stale shared 404.

## CACHE-RACE-03 · Fence publication

**Rule.** Commit mutation and outbox(tenant scope, entity, new revision, affected domains, active
schemas) together. Relay idempotently after commit. Never rely on blind SET or timed double-delete.

### A. Pin payload identity to version

Hash key kind, entity_version and params inside segment five. Resolve v_selected via primary
or persistent, non-evictable monotonic pointer. Advance existing pointer only by max.
For missing/unproven pointer read primary per request; replay may **not** initialize it.
While missing, each relay advances pointer_gen/recovery_floor. Restore by atomic CAS on unchanged
generation and auth_ver >= recovery_floor; merge by max or leave disabled. On misses, require
payload_ver >= v_selected even for replica/shared-flight results; otherwise reload primary or fail.

### B. Fence mutable slots with atomic Redis Lua

Same primary/hash slot: shard-tagged payload, floor and shard admission counter. TTL only on
payload/tombstone; PERSIST floor/counter under volatile-lru. Otherwise use A. Bound persistent
floors per shard. Both invalidate and fill reserve new floors atomically; never evict one for space.

| Operation | Atomic predicate and effect |
|---|---|
| CAS_INVALIDATE | Missing admitted floor: reserve once. Newer revision: advance floor + TTL tombstone. Older/equal: no-op, preserve same-version VALID. Confirm primary floor before L1 broadcast; broadcast even on replay. |
| At cap, no floor | Refuse new floor; bypass B in both tiers; broadcast anyway, never confirm floor. Existing floors cost no capacity. |
| CAS_FILL | Require caught_up_epoch >= primary_epoch and captured expected_epoch == primary_epoch. Reject below floor or slot. Missing floor requires primary proof and admission. Atomically reserve/advance persistent floor and write VALID with TTL. |
| Equal version | Fill absent slot or replace tombstone at floor. REJECT_SAME_VALID preserves existing value. REJECT_BELOW_FLOOR / REJECT_CAPPED_NO_FLOOR: discard unproven response, reload authoritative or fail even without caller watermark. |
| CAS_REFRESH | Same epoch gates, VALID version and expected slot generation match, fetched_at nondecreasing. Increment gen, renew deadlines; rejected refresh never extends expiry. |

- One shared projection revision: resolver must enumerate **all** parameter variants and active
  schema versions affected by the mutation. Multiple independent entity revisions: never max them.
  Advance durable projection scope_gen/required_db_seq at DB commit; stamp projection only from
  the same DB snapshot proving snapshot_db_seq >= required_db_seq. Use persistent outbox-invalidated
  scope generation: hash it in A or CAS by snapshot_scope_gen in B (no floor per epoch).
  Check snapshot/envelope >= current scope_gen at read, fill **and response**. Missing proof or
  lagging replica: primary snapshot or bounded failure, not a Redis generation stamped on old data.
- Failover: halt promotion, fill and refresh; treat unverified hits as misses, primary-only without
  publication. Recover per-node **contiguous commit-ordered** applied_prefix_seq to durable watermark.
  Replay all unapplied committed rows, including previously published and out-of-ID-order commits;
  never use MAX(id). Reopen only on proven catch-up in current epoch.
- Capture fill_token(local epoch, primary epoch) **before** lookup/load. Invalidate
  local payload, advance local floor by max and invalidate tokens on broadcast, floor eviction or
  primary change. At L1 write atomically check token, caught-up primary, local floor and deadlines;
  prior Lua success cannot authorize later local publication.
- Enforce caller min_version on positive AND negative hits, origin/flight and final response.
  Below selected version, floor or caller watermark: authoritative reload or bounded StaleReadError;
  never return the rejected replica value.

**Violation Smell.** Evicting floors or skipping replay fanout.
**Verification Criterion.** Pause v1 before CAS and before L1 write; invalidate v2, evict, replay v1.
Fail over behind out-of-order published rows: no stale reads/writes. Test 2 pages x 2 schemas,
lagging join snapshot, missing pointer, equal-version refresh and capped floor.

## CACHE-KEY-04 · Key and value format

Typed builders: `<env>:<domain>:<schema_v>:<tenant_scope>:<hash>`. Static env; allowlist domain
([a-z0-9_-]{1,32}); bump schema on incompatible change. Server-verified `t_<tenant_id>` only;
separate public builder emits pub_global. Reject empty/reserved (_global, pub_global), wildcard,
colon, whitespace/control IDs. SHA-256 (>=128 digest bits) over NFC, type/length-canonical inputs;
no raw PII/secrets. Logical ASCII [A-Za-z0-9_.:-], no braces; logical and physical keys <=256 bytes.
Validate object schema/version/gen/fetched_at/fresh/hard/kind/payload before use. No native object
deserialization or prototype keys. Wrong shape/version = miss; evict corrupt digest/gen by CAS,
never delete a newer repair or floor. Compress only above explicit threshold (e.g. 1-4 KB).

## CACHE-RESILIENCE-05 · Limit origin load

Cache connect <=50ms, commands <=20-50ms; generation-fence CLOSED/OPEN/single-probe HALF_OPEN.
Ignore old completions. Limit **all** origin loads independently of failing cache: global semaphore
or workers * permits <= DB cap. Try-acquire or cap queue/wait <=25ms;
shed full queues immediately, release permits in finally. Security: deny/503, no protected work.
Degradable: bounded origin or 503 + Retry-After + shed metric. Saturate under cache outage;
assert peak permits, bounded queue, zero leaked permits. Distinguish model tests from live Lua/DB.
