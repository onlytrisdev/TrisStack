# Runtime Forensics

Follow [tris-mode](../SKILL.md). Route active P0/P1 or SLO burn to [incident containment](incident-response-and-recovery.md) first.

## Diagnosis only: observe, localize, hand off

If a valid existing dump, profile or trace matches the target/build and covers the symptom window, go directly to [capture-analysis](capture-analysis.md). Apply the redaction and dump-security rules below to existing captures too. Probe live only for an evidence gap.

1. **Pin identity and limits.** Record replica/container ID, PID, process start, commit/image SHA, runtime, observation window, probe limits, and exit authorization. Substitute equivalent evidence for optional profilers only. Missing mandatory tool or SDK: BLOCKED/NOT RUN.
2. **Capture volatile evidence first.** Take non-terminating stacks and FD samples, then heap/locks, DB waits, structured logs, and traceparent. On serving replicas, use only abortable probes within both <=5% CPU delta and <=30s. Stop at the first limit or SLO breach. Record PID, baseline, CPU denominator, duration, and stop reason. Use Windows Get-Counter delta (not cumulative process CPU) or Linux pidstat. Capture GC/allocation profiles away from measured traffic. Use uncancellable stop-the-world heap dumps only on isolated non-serving replicas with about 2x headroom.
3. **Pick the smallest probe that distinguishes the cause.**

   | Signal | Evidence to distinguish it |
   |---|---|
   | Crash/panic | Dump/stack, exit or exception code, faulting module, runtime crash report, and kernel/orchestrator event. Use Windows WER where applicable. |
   | OOM/leak | Kernel/cgroup OOM evidence, RSS/heap/GC trends, and allocations. Exit 137 is a SIGKILL clue, not proof of OOM. |
   | Deadlock/stall | Non-terminating stack snapshots, wait-for graph, and event-loop delay. Do not use Go SIGQUIT on a serving process: it exits by default. |
   | FD/socket/pool | Handle count and limits, socket states, and actual pool waiters and usage. Permission failure is not zero. |
   | p99 latency | Queue, pool, GC, and DB waits plus phase timings. Profile separately under a bounded run. |
   | Trace/clock | Traceparent and monotonic ticks with clock domain. UTC labels events; report offset uncertainty and mark cross-domain order UNVERIFIED. |

   Choose runtime-native evidence: Python faulthandler/tracemalloc; Node diagnostic reports and event-loop delay; Go pprof/DBStats; PHP FPM slowlog and worker handles; Java jcmd/JFR/HikariCP; .NET counters, stacks, and WER. For DB waits inspect PostgreSQL pg_stat_activity/pg_locks, MySQL performance_schema.data_lock_waits, or SQLite WAL checkpoint starvation. An intentional process exit is a separate operation: require readiness=503, drained in-flight work, and explicit approval.
4. **Close the evidence chain.** Recheck target identity at the end. If it changes, stop and split captures. On target loss or probe limit, mark the gap UNVERIFIED; isolate or use historical evidence. Trace symptom to observing boundary to broken invariant to first causal origin. Cite file/line or host/event/config ID and time window. Without causal evidence, give hypotheses and the next discriminating probe. If live risk rises, return to containment, not deeper probes or code/config changes.
5. **Clean evidence before handoff.** Redact tokens/JWTs, cookies, PEMs, keys, DSNs, and environment before any persisted state, command receipt, or handoff. Restrict raw dumps to owner-only scratch outside VCS (0600 or Windows ACL); verify deletion after analysis. Resolve the repo root with `git rev-parse --show-toplevel`. From it, inspect `git ls-files -z` and `git ls-tree -r -z --full-tree --name-only <verified-commit>` for tracked dumps. Inventory scans and claim zero findings only in scanned scope.

**Diagnosis PASS:** Matching capture identity or separate captures, probe-budget and abort evidence, clean artifact and VCS scans, dump deletion when applicable, and an evidenced origin-to-observer-to-symptom chain. Missing required evidence stays UNVERIFIED unless a mandatory prerequisite already blocked execution. Diagnosis does not change the system or prove a fix.

## Remediation only: start when fixing is in scope

1. Route to [bug fix](bug-fix.md), [performance](perf-issue.md), or [concurrency](concurrency-and-reliability.md). Pin test ID, fixture, command, seed/barrier/workload, trial count N, and threshold. Require the intended assertion to fail with nonzero exit, not a setup failure. For races, 0/N without forced interleaving is not deterministic proof; keep invariant checks and record limits.
2. Apply the Two-Strike gate to fixes, not diagnostic probes. After two failures on the same (premise_id, gate_id), block attempt three until a preregistered probe confirms or refutes the premise and observations are logged.
3. Fix the causal origin. Use lexical cleanup and preserve Close/Rollback failures. Rerun the exact protocol with the same N and assertions. Compare red and green failure/run counts and require zero unapproved skips. Sweep sibling sites and record each as fixed or unaffected. Run impact and adversarial checks.

**Fix PASS:** Record Two-Strike disposition and matching red/green receipts (revision, command, cwd, test ID, N, counts, exit, observed assertion), plus the sibling sweep. Require auditor PASS on changed code/config (else reasoned N/A) and verifier PASS from a fresh non-author session on the exact integrated SHA. Report both verdicts separately. Static evidence does not verify runtime.
