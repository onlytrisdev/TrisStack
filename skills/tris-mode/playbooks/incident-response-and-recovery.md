# Incident Response and Recovery

## Pre-Execution gate

Follow [tris-mode](../SKILL.md). For live P0/P1 or SLO burn, pin severity, bad SHA/deploy/config, affected scopes, detection time, governing SLO/source, W, interval, thresholds and sample floor before evaluation. Record reversible authority as action/scope/preconditions/stop condition; anything outside needs explicit scoped approval. Use [decision audit trail](../../decision-audit-trail/SKILL.md); redact tokens/cookies/PEMs/DSNs/PII before persistence.

## Ordered execution

1. **Freeze and attempt capture.** `DETECTED → FROZEN_AND_CAPTURED` or `CAPTURE_ATTEMPTED_UNVERIFIED`. Freeze deployments; before kill/restart attempt non-terminating stacks/FDs/locks/DB waits/logs + traceparent under ≤5% CPU delta AND ≤30s, abort on first limit or SLO breach. Record captured/already_exited/aborted_at_limit/probe_timeout independently of recovery. See [runtime forensics](./runtime-forensics.md). Never delay necessary containment for deep diagnostics.
2. **Contain the smallest affected scope.** Choose by positive evidence; combine applicable actions in this order:
   - Flag correlation → safe kill switch first.
   - Saturation → 429/503 + Retry-After, bounded breaker/timeouts, readiness 503 and drain.
   - Deploy correlation → verify last-known-good artifact and N−1 schema compatibility before rollback; read back deployed SHA and readiness.
   - Security evidence → scoped deny and rotation; require approval for irreversible revocation.
   - External or unknown → keep freeze; time-box dependency triage rather than treating missing evidence as a negative.

   Enter `MITIGATED` only on measured in-scope containment, not on command success.
3. **Measure real stabilization.** Measure RED/USE plus ingress drops/sheds, ingress-to-success per scope (not admitted-only). Require every bucket and scope green for ≥W, healthy sample count ≥ floor and nonzero throughput. Keep `MITIGATED` until full healthy W; then `STABILIZED`. Capture timestamps in UTC for display plus monotonic domain/tick/unit for durations; cross-domain or post-restart deltas UNVERIFIED. Pin stabilization time.
4. **Hand off diagnosis/fix.** After stabilization pin redacted reproducer status, bad/mitigated SHA and effective config. Assign separate `code_fix_handoff` via [bug fix](./bug-fix.md) and [TDD](../../red-green-tdd/SKILL.md), or N/A + infrastructure/vendor owner. Keep Two-Strike premise/gate IDs; do not hot-debug before containment and stabilization. Enter `HANDED_OFF`.
5. **Close postmortem.** Record causal timeline and error-budget delta in governing unit and period (bad/eligible events or bad/eligible time, policy revision, zero-denominator handling and freeze decision). Use [mistake proofing](../../mistake-proofing/SKILL.md): highest feasible tier, fail-then-pass L1–L3, or justified first isolated noneligible event. Code/config mitigations use typed errors, no silent catch. Close `CLOSED_POSTMORTEM` only after evidence review.

## Failure modes & recovery

- **Incompatible rollback or missing LKG:** Record ROLLBACK_FAILED and try in-envelope drain/flag/load shed/forward hotfix. No destructive down SQL. All viable reversible options exhausted → BLOCKED, freeze + accountable owner.
- **Only irreversible/out-of-envelope option:** Isolate affected shard and enter ESCALATED_IRREVERSIBLE. Execute only exact approved scope within expiry. Denial, timeout or no containment effect → BLOCKED, retain freeze/isolation. No auto-approval.
- **Renewed burn or stop condition before closure:** From MITIGATED/STABILIZED/HANDED_OFF return to original capture state, preserve capture evidence, clear partial W and repeat. Restore via canary ramp with bounded jitter retries and fenced breaker.
- **Blackhole or probe gap:** Missing buckets, zero or near-empty throughput and stale telemetry cannot pass. Readiness alone is not a user SLI. If capture was mandatory an unverified gap blocks closure regardless of SLI recovery. Reject unlisted state transitions.

## Verification Predicate

Require `T_freeze <= T_mitigate < T_debug_handoff`, independent reason-coded capture status, pinned deployment/config and measured per-scope ingress-to-success ≥W with no missing bucket and sample floor met. Prove a 999/1000 dropped-ingress fixture fails despite ready=200; test UTC step-back with valid monotonic delta and reject cross-domain subtraction. Record both reproducer and handoff, budget and prevention proofs, zero findings in scanned artifacts. Require canonical auditor (coverage, target parity and auxiliary digests; unchanged N/A with config revision) and a fresh non-author verifier session on the exact integrated SHA plus fixture digest. Report severity, timeline, containment/SLIs, evidence gaps, owners and receipts; no closure with open blockers.
