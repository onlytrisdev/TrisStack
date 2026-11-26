---
name: sre-and-production-operations
description: "Validate service boot, shutdown and capacity; set user-facing SLO gates, progressive flags and executable rollback drills."
disable-model-invocation: true
---
# SRE and production operations

## SRE-LIFE-01 · Validate before bind

**Rule.** Parse all runtime configuration once into an immutable typed object. No lazy env reads or
production dev-secret defaults. Require nonblank infra/security keys, valid URLs, ports 1..65535,
signing/encryption keys >=32 bytes, 0 < pool_min <= pool_max, positive timeouts and
pool_idle_ttl < upstream_keepalive. Validate route and capacity equations below before listening.
From the first signal, the **sum** of LB drain delay, shutdown grace, cancel/join, telemetry flush,
pool close and safety margin must fit orchestrator termination grace.
**Verification Criterion.** Break each bound: nonzero exit, zero bound sockets, never READY.
DSNs, tokens and key values in diagnostics appear only as [REDACTED].

## SRE-LIFE-02 · Drain in dependency order

**Rule.** Normal lifecycle: STARTING -> READY -> DRAINING -> STOPPING -> STOPPED. SIGTERM/SIGINT
sets a signal/event; coordinator performs shutdown outside the handler/listener loop.
One absolute deadline from first signal. Duplicate signals do not restart timers.

| Stage | Required behavior |
|---|---|
| STARTING | First signal or config failure goes directly to STOPPING. Never bind/become READY after cancellation. |
| READY -> DRAINING | Atomically close admission against in-flight registration. Keep listener open during lb_drain_delay: readiness 503, liveness 200; fresh and keep-alive work both get 503 + Connection: close. |
| After LB delay | Close listener; finish admitted work up to shutdown_grace_timeout. Clean requires **both** in_flight == 0 and active_resource_holds == 0. |
| Grace expired | Cancel remaining contexts; bounded cancel_join_timeout. If work or handles remain, mark forced_abort. |
| STOPPING | Flush telemetry within telemetry_flush_timeout; record completion or timeout/drop. On clean drain close DB/broker pools **last**, bounded by pool_close_timeout. Never clean-close under live holders. |
| STOPPED | Exit 0 only for clean drain and clean cleanup. Forced abort or cleanup timeout exits nonzero before orchestrator deadline. |

**Rationale.** Listener-first close resets traffic during LB propagation. Request count alone
does not prove released handles.
**Verification Criterion.** Signal during startup; probe new/reused connections during drain,
including an admitted request finishing 200. In child processes test orphan hold, ignored cancel,
hung flush and hung pool close; parent measures actual exit/time. Test real POSIX SIGTERM separately;
Windows simulation is not signal-delivery proof.

## SRE-SLO-01 · Use a denominator users experience

**Rule.** Over a rolling window (e.g. 30d), valid events exclude synthetic health probes and client
4xx faults; include 5xx, exceptions and timeouts as bad. Availability = good/valid;
latency = fast_good(<= T_slo)/valid. A slow 200 is available but not fast.
Zero valid or missing telemetry = NO_DATA before division, even with a healthy synthetic probe.
For each SLO express allowed bad fraction as n/d. Burn = (bad/valid)/(n/d);
remaining budget fraction = max(0, 1 - bad*d/(valid*n)). Freeze deploys if **either**
bad*d >= valid*n; use integer cross-products, not floating-point subtraction.
**Verification Criterion.** At 999/1000 target, 9/10/11 bad of 10,000 -> allow/freeze/freeze.

## SRE-SLO-02 · Separate page action from recovery status

| Long window | Short confirmation | Both at least | Action (30d SLO) |
|---|---|---|---|
| 1h | 5m | 14.4x | PAGE (2% consumed) |
| 6h | 30m | 6x | PAGE (5%) |
| 1d | 2h | 3x | TICKET (10%) |
| 3d | 6h | 1x | TICKET (10%) |

**Rule.** Evaluate complete finite pairs for both SLIs. Highest action wins: PAGE > TICKET > OK.
Missing peer data never suppresses a confirmed page. Page on user symptoms, not CPU/queue
saturation alone (dashboards/tickets).
Evaluate health independently, in order:

1. NO_DATA for no valid events, missing telemetry or any missing/nonfinite value in the 7 windows
   for either SLO. A confirmed PAGE and health NO_DATA may coexist.
2. PAGE while any pair pages. After page clears, any residual long **or** short burn >1x
   means PAGE_CLEARED, not recovered.
3. RECOVERED only with valid >0, sample floor met or healthy synthetic probe, and all 14 values
   <=1x throughout recovery hold.

**Verification Criterion.** Brief 5m spike alone does not page. Reset 1h/5m while 6h/30m pages;
then elevate or omit each window separately. Neither absent nor residual burn closes the incident.

## SRE-REL-01 · Make rollout decisions repeatable

**Rule.** Typed trusted descriptor: key, owner, default_safe_value, mode, created_at, expires_at.
Pure evaluation port. Unknown key -> false + warning even if caller says true. Known key,
missing row, timeout or parse error -> descriptor safe default, no exception.

- ROLLOUT: bucket = uint32_be(SHA256(UTF8(flag_key + ":" + subject_id))[0:4]) % 10000.
  Enroll iff bucket < rollout_bps. A wider cohort retains all prior members.
- Expiry <= 90d from creation. Once now > expires_at return safe default without redeploy;
  CI fails expired rollouts. At 100% past cleanup SLA, fail CI and use runtime safe default.
  PERMANENT_OPS_SWITCH entries are explicit
  exceptions, not forgotten rollouts; kill switch immediately forces safe state.
- Every change: immutable redacted UTC timestamp, actor, key, old/new values, reason, ticket ID.

**Verification Criterion.** Cross-stack golden buckets; expand 10% to 50%. Exercise unknown
vs known-missing with true default, store outage, clock expiry, kill override and audit.

## SRE-REL-02 · Validate whole paths and peak concurrency

**Rule.** client_or_lb_timeout > route_deadline > sum of sequential work. Count downstream attempts
(attempt cap * max attempts), all backoffs, DB statement, pool acquire and local overhead.
At runtime clamp each acquire/backoff/attempt to remaining monotonic deadline. If remaining
<= min_hop_floor, return 504 before starting new work.

For **each** DB/broker: sum(peak simultaneous instances * pools per instance * pool_max) over all
consumers, plus admin and external workload reserves, must not exceed backend maximum. Include
surge AND draining instances. Shed excess waiters with 429/503.
**Violation Smell.** Each hop fits alone, or pools fit only at steady state.
**Verification Criterion.** Route sum equal to deadline fails like excess; strictly below passes.
Surge-only overflow fails before bind. Exhausted runtime budget opens zero new attempts.

## SRE-OPS-01 · Give every page a usable runbook

**Rule.** Resolve runbook_url to pinned revision. Require four nonempty level-two sections outside
code fences: Symptom, Triage, Mitigation / Rollback, Recovery Check. Syntax-check shell and SQL
in target dialect. Triage is read-only (no mutating SQL or HTTP); reserve changes for mitigation.
Use environment references or [REDACTED]; scan prose **and stdout/stderr** for JWTs, Bearer tokens,
credentialed DSNs, API keys and private-key blocks.
**Verification Criterion.** Reject fenced-only headings, invalid snippets, mutating triage or leaks.

## SRE-OPS-02 · Choose the fastest applicable reversible lever

1. Disable the faulty feature by kill switch.
2. Shed load/cap queue for overload; no artifact rollback for an unrelated traffic spike.
3. Abort canary / shift affected traffic to 0%.
4. Roll back stateless artifact/config only with verified N-1 schema compatibility.
5. Stateful/destructive recovery: explicit human confirmation and verified backup snapshot.

**Rule.** Record why a lever is inapplicable; advance only if SLIs fail to recover. Close only on
sustained RECOVERED. **Verification Criterion.** Drill bad release vs pure overload, refuse
unconfirmed destructive recovery. Record command, cwd, SDK, test count and real result;
unavailable runtime/OS signal support = NOT RUN.

Runtime traps: Python BaseServer.shutdown must run outside serve_forever's thread. In Go keep
handler workCtx independent of signalCtx until grace expires; in Node unref cleanup timers.
PHP-FPM needs SAPI-level drain; Windows CLI without pcntl cannot prove signal handling.
Budget Java shutdown phases and .NET host ShutdownTimeout within the same orchestrator deadline.
