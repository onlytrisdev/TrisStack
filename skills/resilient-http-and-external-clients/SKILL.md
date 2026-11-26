---
name: resilient-http-and-external-clients
description: "Bound outbound HTTP/RPC calls, gate retries by outcome and replayability, and authenticate and deduplicate inbound webhooks."
disable-model-invocation: true
---
# Resilient HTTP and external clients

## RHC-01 · Spend one deadline

**Rule.** Convert the caller's remaining budget to a local monotonic deadline. Include pool wait,
DNS, TCP connect, TLS handshake, request write, TTFB/headers, per-chunk body idle and total read.
Each phase has a finite cap: min(phase_cap, max(0, deadline - monotonic_now)). Recompute before
each wait/hop. If expired or below minimum viable reserve, fail before dialing. Cancel actual I/O.

**Rationale.** Body idle detects a missing chunk; only the total deadline stops a continuous drip.
**Violation Smell.** Resetting the full timeout on redirects, retries or the second service hop.
**Verification Criterion.** Stall each phase independently, including write. Bound elapsed time by
the smaller cap + tolerance; distinguish idle gap from slow drip. Two hops share 160 ms, not 320.
Expired budget opens zero sockets; abort leaves none outstanding.

## RHC-02 · Isolate pools and own the response body

- **Rule.** Per dependency bound total/per-host connections, pending acquires and acquire timeout.
  Isolate critical dependencies in separate pools. Excess or expired waiters get PoolExhaustedError.
- Enforce client_idle_timeout < server_keepalive_timeout including LB limits; set an explicit
  margin (e.g. half keepalive or >=5 s). Limit total connection lifetime to refresh DNS/LB targets.
- Bound Content-Length **and actual streamed bytes** on all statuses, redirects and errors included.
  Settle ResponseTooLargeError before destroying stream, so abort does not mask cause. In finally
  close or drain within byte/time budget; never return an unread body to a reusable connection.

**Verification Criterion.** Measure socket retirement before peer close. Saturate active + pending;
next acquire sheds while other bulkhead returns 200. Stream cap+1 and run >=25 sequential errors:
no leaked lease or socket growth past cap.

## RHC-03 · Decide replay separately from certainty

**Rule.** Default NO_RETRY. Permit a retry only if **all** gates pass:

1. Transient transport fault or 429/502/503/504.
2. Proven zero bytes sent, **or** replay-safe by endpoint contract (GET/HEAD/OPTIONS/PUT/DELETE,
   or stable caller Idempotency-Key deduplicated downstream). An ambiguous write is not unsent.
3. Identical body available (no source bytes consumed, or fully buffered/rewound) and no response
   bytes forwarded. Zero socket bytes alone cannot rewind a consumed upload.
4. Attempts remain; per-dependency retry budget (allowed percentage R, window W, burst B) and
   generation-fenced breaker permit it. OPEN rejects; HALF_OPEN permits one probe. Ignore stale
   generation completions; probe success closes, failure/timeout reopens.
5. Full jitter = uniform(0, min(cap, base * 2^attempt)). Parse Retry-After delta-seconds or HTTP-date
   against UTC, floor at zero. delay = max(jitter, Retry-After). If delay > max_retry_delay or
   delay >= remaining deadline, abort **without sleeping**. Recheck deadline and permit after sleep.

| Final observation | Operation-level certainty (not retry permission) |
|---|---|
| Success / terminal redirect | No retry; applied only per endpoint contract. |
| 202 / 409 | accepted_pending (poll/reconcile) / unknown. Neither is a retry instruction. |
| Pre-write failure | known_not_applied only absent any prior uncertain write. |
| 400/401/403/404/422 | No retry. known_not_applied only if endpoint guarantees no mutation and no prior uncertain write. |
| Ambiguous write / exhausted timeout | unknown; reconcile downstream, never infer failure from silence. |

**Violation Smell.** Unkeyed POST retries on 503; a later 401 erases an earlier uncertain write.
**Verification Criterion.** Seed RNG and advance a fake scheduler. Test unsent vs ambiguous POST,
consumed upload, forwarded response, keyed retry with identical bytes/key, prior uncertainty
followed by 401 or unsent fault. Retry-After beyond budget causes zero sleep/attempts.
Storm test bounds retries and admits exactly one half-open probe.

## RHC-04 · Verify bytes before interpreting them

**Rule.** Provider adapter specifies exact signed bytes: raw body, or timestamp header + "." +
raw body. Enforce max_webhook_bytes **before buffering**, including chunked input; overflow = 413.
Do not parse, normalize whitespace or re-encode JSON first. Payload-only signatures prove no freshness.

Validate active and optional retiring keys at startup: active required; no empty/whitespace entry.
Strictly decode provider hex/base64 and check digest length before constant-time HMAC comparison
against accepted keys. Missing/malformed/mismatched signature: 401, zero mutations or publishes.

**Verification Criterion.** Raw noncanonical JSON passes; changing one space fails. Retiring key
passes until removal. Reject empty ring and valid+blank ring. Chunked input at cap passes, +1 fails.

## RHC-05 · Bound replay by receiver acceptance, not sender schedule

**Rule.** For timestamp-signed contracts accept only finite nonnegative numeric signed timestamps in
[now_utc - max_past_skew_sec, now_utc + max_future_skew_sec], inclusive (e.g. -300s/+60s).
Reject before dispatch/persistence. Obtain event ID only from verified payload or signed header.

Insert unique (provider, event_id) **in the same transaction** as local effect or async outbox/job.
Commit before 200/202 ACK; async consumer is idempotent. Duplicate ACK commits no new effect;
same ID under another provider is independent. Dedup unavailable: 503, no dispatch.

| Receiver contract | Dedup retention |
|---|---|
| Every redelivery preserves original signed_ts | Acceptance cutoff = signed_ts + past_skew. A fixed TTL from receipt may use past_skew + future_skew + margin. |
| Re-signing allowed but immutable signed event expiry/time enforced | Use **actual event cutoff** + margin, not the skew-sum shortcut. |
| No receiver-enforced immutable cutoff (including payload-only) | Permanent unique key, expires_at = NULL. Provider retry schedule does not prevent replay. |

Finite TTL also requires one authoritative non-decreasing DB/store clock for cleanup **and**
post-lock checks across NTP steps, restarts and failover (e.g. atomically persisted max time).
Without that guarantee retain permanently. At now == cutoff accept/dedup, only later reject.
For deletion at now > expires_at require expires_at >= cutoff + drift_margin; for deletion at
now >= expires_at add max(1 tick, drift_margin) instead. Apply to inline and automatic purges.
After locking/inserting a new key re-read that clock **inside the transaction**, before effect;
past cutoff roll back, 401/410. A check before waiting for the lock is insufficient.

**Verification Criterion.** Race two deliveries, crash before commit, purge while redelivery waits,
freeze at cutoff then advance one tick; step clock backward after purge/restart. In all cases at
most one effect. Test future-dated original, re-signing past skew-sum but before actual expiry,
and payload-only replay beyond provider schedule.

## RHC-06 · Keep transport and credentials inside the adapter

**Rule.** Domain uses narrow ports; map failures to typed phase/deadline, oversize, pool, circuit
and retry-delay errors. Apply [egress controls](../backend-engineering/SKILL.md): HTTPS, resolve once
per validated hop, normalize IPv4-mapped IPv6, block private/link-local destinations, pin socket IP
with original hostname for SNI. Revalidate redirects; compare origin (scheme, host, port).
Strip Authorization, Cookie, session, tenant and tracing headers across cross-origin redirects;
populate approved headers afresh only for explicitly trusted destinations. Propagate traceparent
and X-Correlation-ID only internally or to allowlisted partners.

**Verification Criterion.** Capture a real trusted-to-untrusted 302: no internal headers arrive.
RED labels only dependency and normalized route_template. Vary IDs/query secrets: identical labels,
zero secret/signature/token/URL-query sentinels in errors, logs, retry events or metrics.

Transport checks: bound the outer request as well as library-specific phase timers. Stream rather
than preload (Python httpx stream, Node response stream, Go LimitReader(max+1), PHP curl write
callback, Java ofInputStream, .NET ResponseHeadersRead); close on every terminal path.
