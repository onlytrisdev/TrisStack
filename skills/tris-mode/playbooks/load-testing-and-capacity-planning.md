# Load Testing and Capacity Planning

Follow [tris-mode](../SKILL.md) and [benchmark vetting](../../benchmark-vetting/SKILL.md) for Q1-Q7. Verify disposable, isolated staging before applying load. Missing isolation or required SDK: BLOCKED/NOT RUN. Pin target RPS, payload/row mix, SLO and error budget, production-equivalent topology/settings, artifact/driver/config/seed digests, dwell/sample floors, knee/shed/recovery and abort criteria, retry scope/window, soak tolerances, and change log. Keep profilers out of timed runs.

## 1. Prove the measurement before raising load

1. Schedule arrivals independently of prior completions. Log scheduled_at, sent_at or miss, and completed_at. Per window, verify `scheduled == dispatched + generator_missed`. Measure latency from scheduled_at, not send time. Check generator headroom and dispatch lag with PID-scoped counters. Pin lag/miss caps before the run. A cap breach, coordinated omission, failed Q1-Q7, cold JIT noise, or stale soak leaves capacity UNVERIFIED. Fix the harness or isolation, normalize warmup, and rerun without dropping arrivals.
2. Give each attempt one terminal outcome. Track HTTP status, shed reason (429/503), and retry_of_request_id separately. Count original logical requests only in the error budget. Success requires the correct body and durable completion within the timed window. For each pinned dependency/window, compare admitted retries with `B+floor(R*original_calls/100)`. Use `in_flight ≈ achieved_rps × mean_latency` only in steady state.

## 2. Run ramp, spike, soak, and surge

| Run | Pass or stop condition |
|---|---|
| Ramp | Separate committed steps at <=100% from overload probes above 100% through 150%. Enforce dwell/sample floors. Record RED and USE, including queue, workers, DB pools, GC, FDs, and sockets. Report highest verified safe step and first observed failing step, or “breaking RPS not observed.” Confirm a candidate limiter in a separate profile/intervention outside timed runs (Q1). |
| Spike | Run 25% → 200%+ → 25%. Check pinned 429/503 shed/error allowances, original-call retry cap, bounded queues, and deadline recovery. Demonstrate that client cancellation releases backend work and DB slots, not merely that the client returns sooner. |
| Soak | At 70-80% of verified safe rate, run warmup, soak, and drain. Pin sampling interval, per-resource post-warmup slope, and post-GC/drain trough-to-baseline tolerance. Detect rising sawtooth troughs. Report “no growth above tolerance in window T,” not “zero leaks.” |
| Surge | For each DB instance prove `(hpa_max+rollout_max_surge)*per_replica_pool_max+other_db_clients+admin_reserve <= db_max_connections`. Exercise rollout surge and record cooldown and recovery. |

Abort at the pinned safety limit. Growth, cancellation leaks, or broken overload invariants FAIL: stop and drain, reduce pool or surge, or repair actual I/O cancellation, then retest. Use [runtime forensics](runtime-forensics.md) for suspected leaks. Do not profile serving production as a substitute.

Tune one parameter group at a time and record why. An app, driver, config, topology, or seed change (including pool/timeout) invalidates prior ramp, spike, and soak evidence. Rerun all three on final digests. Claim relative speedup only with >=6 counterbalanced AB/BA pairs.

## Publish the verified capacity envelope

Use one completion/verdict gate: open-loop Q1-Q7 green; committed ramp, spike, and soak pass on final digests; surge, DB-slot release, and limiter proven; envelope published. Require auditor PASS with target parity for changed code/config (else proven exemption), and independent verifier PASS on the same snapshot with fixture digest and no blockers. Verdict precedence: FAIL > BLOCKED > UNVERIFIED > PASS.

Publish safe rate and workload/topology limits, observed knee/failure, limiter evidence, shedding, surge, and rollback/abort thresholds. Link the run manifest and dedicated load receipts, not component dry runs. Include command, cwd, counts, exit, scheduled/dispatched/missed, achieved RPS, p50/p95/p99, errors/sheds/retries, resource and cooldown series, limits, and receipt status.
