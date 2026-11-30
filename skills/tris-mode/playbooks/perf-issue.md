# Perf Issue

Diagnose performance bottlenecks, isolate the true limiter, and prove empirical speedups without breaking domain correctness.

## Trigger & Anti-Trigger Routing

- **Use When**: Concrete latency, throughput, memory, lock, or query bottleneck needing profiling and verified fix.
- **Route Elsewhere**: Iterative tuning: `hillclimb.md`; cleanup: [refactoring.md](./refactoring.md); crash/OOM: `runtime-forensics.md`; bug: `bug-fix.md`.

## Pre-work, session state and worker coordination

- Read [tris-mode](../SKILL.md), [worker](../worker.md), [state-schema](../references/state-schema.md), and [benchmark-vetting](../../benchmark-vetting/SKILL.md) first.
- **Single-Writer State**: Coordinator locks metric, workload/concurrency, error spec, margin, and manifest in `tris-state.md` (target `4500`, cap `6000` UTF-16 code units via `stateRaw.trim().length`), logs `decision-audit-trail` TSV and reports inconclusive or blocked results without claiming a pass.
- **Delegation**: Select configured models within quota. Prefer higher reasoning for lock analysis and verification when available. Keep the Line 1 kickoff and use Antigravity `swarm_wait` or the host completion wait with a direct receipt. A fresh non-author session verifies the exact integrated B commit.

## Ordered Execution Steps

1. **Lock Spec**: Lock in `tris-state.md` metric/direction, workload/concurrency, cold/warm rules, expected vs unexpected errors, margin (`+-X ms`/`%`), CI rule, and target.
2. **Probe & Baseline**: Probe runtime SDK (`--version`/`go version`) and optional profiler separately (absent required SDK -> `BLOCKED` below). Else run [benchmark-vetting](../../benchmark-vetting/SKILL.md) (Q1–Q7 baseline, CPU delta, warmed JIT/`NODE_ENV=production`/OPcache/pools).
3. **Separate Profile & Step-Change Redesign**: Never profile timed runs. Capture unmeasured profile for `limiter` + Amdahl/physical bounds; apply 7 Mantras cheapest-first (*skip -> cache -> batch -> outbox -> precompute -> concurrency -> micro-opt*). When seeking an order-of-magnitude (`10x-100x`) architectural leap or modeling a physical floor `L`, chain [100x-speedup](../../100x-speedup/SKILL.md).
4. **Pin Invariants & Isolation**: Pin [formal-logic-and-invariants](../../formal-logic-and-invariants/SKILL.md), [backend-engineering](../../backend-engineering/SKILL.md), [impact-analysis](../../impact-analysis/SKILL.md) (N+1/pools), and [red-green-tdd](../../red-green-tdd/SKILL.md) pre-edit: short ACID TXs (no lock I/O), equality-first indexes, bounded pools, deterministic order, UTC/monotonic clocks. Before shipping new caching/batching/concurrency shortcuts, chain [invariant-hunt](../../invariant-hunt/SKILL.md) to check hidden edge assumptions (e.g., negative caching blocking retries). For tenant batching/caching, pin a 2-tenant shared-local-ID fixture with distinct values (warm cache included) proving caller-only output ([adversarial-review](../../adversarial-review/SKILL.md) on authZ/concurrency) and back causal claims with [empirical-engineering](../../empirical-engineering/SKILL.md).
5. **Implement & Verify Exact B**: Apply one hypothesis/unit (`clean-code-from-day-1` `nesting <= 3`, pure core/thin shell; `oop-and-domain-modeling` outer adapters); re-architect via `principle-falsify-failed-assumptions` after 2 fails. Re-run Step 4 pins on exact B, run `>= 6` counterbalanced `AB`/`BA` pairs across **all Q1–Q7 gates** (zero *unexpected* errors; expected + unexpected vs submitted, Q7 in-window completion), run [tris-comment-auditor](../../../agents/tris-comment-auditor.md) + [tris-verifier](../../../agents/tris-verifier.md) on B (`PASS` needed before speedup verdicts; timings diagnostic-only on fail), and emit `FASTER | SLOWER | NO MEASURABLE DIFFERENCE | INCONCLUSIVE`.

## Failure Modes & Recovery

- **Invalidated Gate / Pin Fail**: Profiler overlap, missing/failed Q1–Q7 gate, unexpected error, or CI crossing margin -> **`INCONCLUSIVE`**; failed pin or non-`PASS` verifier forces `INCONCLUSIVE` with diagnostic-only timings.
- **Two-Strike Stall**: After 2 failed attempts, escalate `limiter` via `system-architect`.
- **Absent SDK vs Profiler**: Missing required SDK -> early-exit `BLOCKED`; missing optional profiler never blocks benchmarks.

## Reply & Verification Contract

- **Early-Exit (`BLOCKED`)**: `BLOCKED — benchmark NOT RUN`, missing prereq + probe evidence, completed pairs (`0`/partial), stats `N/A`, target `NOT EVALUATED`, blockers.
- **Comparative Verdict**: `FASTER | SLOWER | NO MEASURABLE DIFFERENCE | INCONCLUSIVE`, metric + unit, `AB`/`BA` pairs (`>= 6` if conclusive), median/range, CI vs margin, `limiter`, expected + unexpected errors vs total, Q7 proof, target pass/fail (`NOT EVALUATED` if `INCONCLUSIVE`), manifest (SDK/profiler probes), isolation status, and [tris-verifier](../../../agents/tris-verifier.md) B receipt (`PASS` for conclusive verdicts; on non-`PASS`, emit `INCONCLUSIVE` with actual receipt, failed pin, and diagnostic-only timings).

> **Compaction Guard**: If truncated at `4800` chars, re-read `<pluginRootPosix>/skills/tris-mode/playbooks/perf-issue.md` (`BLOCKED` if unreadable) before profilers below.

## 6-Stack Separate-Run Profiler & DB Appendix

*(Probe native runtime SDKs via `--version`/`go version` and optional profilers separately; record both in the manifest. Mark missing required SDKs `NOT RUN` / `BLOCKED` and never fabricate runs—e.g., if `go` or `dotnet` is absent on the host, record `NOT RUN`; a missing optional profiler does not block benchmarking.)*

| Stack | Unmeasured Profiler & Timer | Production & Bottleneck Checks |
|---|---|---|
| **Python 3.14+** | `python -X utf8 -m cProfile -s cumtime` / `py-spy`; `time.perf_counter_ns()` | SQLAlchemy/psycopg N+1 query count, GIL/event-loop blocking |
| **TypeScript / Node.js v26+** | `node --cpu-prof --heap-prof`; `process.hrtime.bigint()` | `NODE_ENV=production`, event-loop lag, JSON/GC pressure |
| **Go 1.22+** *(when `go` installed)* | `go test -bench . -benchmem -cpuprofile=cpu.out` + `go tool pprof` | `sync.Mutex` contention, unclosed `rows.Close()` pool leaks |
| **PHP 8.3+** | Xdebug profiler (`xdebug.mode=profile`) / `hrtime(true)` | OPcache enabled, PDO query-count pin (`13 -> 2` batching) |
| **Java 17+** | `jcmd <pid> JFR.start` / `async-profiler`; `System.nanoTime()` | Warmed JIT separated from timed window, HikariCP pool wait |
| **C# .NET 8+** *(when `dotnet` installed)* | `dotnet-trace collect` / BenchmarkDotNet; `Stopwatch.GetTimestamp()` | Release build, `Span<T>`, EF Core `AsNoTracking()` / split queries |
| **OS & DB** | `Get-Counter` (Windows `pwsh`), `pidstat`/`vmstat 1 5` (Linux), `top -l 2` (macOS) | PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)`, MySQL `EXPLAIN ANALYZE` |
