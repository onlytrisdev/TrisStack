---
name: benchmark-vetting
description: Empirically vet performance benchmarks, optimizations, and latency regressions using a 7-question gate, counterbalanced paired runs, limiter profiling, and cross-platform host/profiler tooling. Use before reporting speedups or performance verdicts.
disable-model-invocation: true
---

# Benchmark Vetting

Answer all 7 vetting questions from real executed runs before reporting any speedup, slowdown, or performance parity claim.

---

## Core Benchmark Rules

- **Rule**: Vet every comparative performance claim through the 7-question empirical gate using counterbalanced `AB`/`BA` paired blocks (`>= 6` pairs), separate-run profiling to identify the `limiter`, fair `tuning` parity (identical except for the declared change), bound/physical `limit` checks, expected vs. unexpected `error` accounting, `end-to-end` relevance, and work completion measured **inside** the timed window; mark any comparative claim with a missing or failed gate **`INCONCLUSIVE`**.
- **Engineering Rationale**: Fixed `A, B, A, B` ordering confounds variant differences with cache warming or thermal drift; undefined "jitter" turns identical logs into conflicting verdicts; timing enqueue without completion hides tail commit costs; and untuned baselines or fast rejections routinely fabricate fake speedups.
- **Violation Smell**: Reporting single runs or best-of-N timings, using fixed `A,B,A,B` without `BA` counterbalancing, deriving request `p95`/`p99` from 5 total run durations, keeping a profiler attached during timed runs, sorting Windows load by cumulative `CPU`, running unbounded `vmstat 1` on Linux, or comparing tuned candidates against misconfigured baselines.
- **Verification Criterion**: Report records the locked upfront primary metric, direction, workload/payload/concurrency, equivalence margin, uncertainty-interval method, sample unit/quantile/aggregation rules, counterbalanced `AB`/`BA` run order, `limiter` from an unmeasured profile run, error accounting, in-window Q7 work completion, and a recomputable raw artifact manifest — or `INCONCLUSIVE` / non-comparative `single-run ballpark` (only when explicitly requested).

---

## Decision Order, Pre-Run Discipline & Cross-Platform Host Load

1. **Decision Tree (Ballpark vs. Comparative)**:
   - *Quick Ballpark Branch*: Allowed **only** when the operator explicitly asks for a quick ballpark; verify Q4 (`error` count) and Q7 (work completed inside the timed region), report the measurement labeled `single-run ballpark`, and emit **no** comparative verdict (`FASTER`/`SLOWER`/`NO MEASURABLE DIFFERENCE`).
   - *Comparative Branch*: All 7 empirical gates are mandatory. Any missing or failed required gate (including unexpected errors or insufficient tail samples) forces **`INCONCLUSIVE`**.
2. **Lock Claim, Primary Metric, Workload & Equivalence Margin First**: Before the first timed run, lock: (a) **one primary metric** + improvement direction (e.g., `request p95 latency`, lower is better), (b) **primary workload, payload shape/size, and concurrency** (if sweeping multiple levels, pre-declare the primary level or cross-level aggregation rule before running; any post-hoc-selected slice MUST be labeled `exploratory` with no comparative verdict), (c) meaningful **equivalence margin** (e.g., `+-2 ms` or `+-3%`) and uncertainty-interval rule (e.g., paired bootstrap or Hodges-Lehmann CI over paired block deltas), (d) sample unit (per-request vs. per-run), quantile method, and aggregation rule across blocks (never infer request `p95`/`p99` from 5 run totals — mark tail metrics `INCONCLUSIVE` if sample counts are insufficient), and (e) target threshold (reported separately from A-vs-B comparison). Record the outcome that changes the choice: e.g., adopt B only if the entire paired interval shows a latency reduction of at least 5 ms; otherwise keep A.
3. **Inspect the Harness & Separate Warm vs. Cold**: Read the benchmark code end-to-end (timed boundaries, warmup criteria, error accounting, result consumption). Report cold-start and warm steady-state benchmarks separately; for warm runs, warm each variant under identical criteria before timing.
4. **Cross-Platform Host Capacity & Load Contention**: Capture core count and **current CPU delta** (never cumulative CPU) both before and alongside timed runs using OS-native commands:
   - **Windows (`pwsh`)**:
     - Logical cores: `(Get-CimInstance Win32_Processor).NumberOfLogicalProcessors`
     - System CPU load: `Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 1 -MaxSamples 5`
     - Active noisy processes (delta over a finite interval, NOT cumulative `.CPU`): `Get-Counter '\Process(*)\% Processor Time' | Select-Object -ExpandProperty CounterSamples | Sort-Object CookedValue -Descending | Select-Object -First 10 InstanceName, CookedValue`
     - High-resolution harness timing: `` `[System.Diagnostics.Stopwatch]::StartNew()` ``
   - **Linux**: `nproc`, `uptime`, `pidstat 1 5` (if `sysstat` is absent, note missing tool and use `vmstat 1 5` — always pass sample count so `vmstat` never blocks indefinitely).
   - **macOS**: `sysctl -n hw.ncpu`, `uptime`, `top -l 2 -n 10 -o cpu`.

---

## 7-Question Empirical Vetting Gate

1. **Why not double? (Identify the `limiter`)**: Profile in a **separate unmeasured run** (never attach profilers during timed runs) to locate the dominant bottleneck (`file:line`, CPU, syscall, lock wait, I/O, or GC) and verify the load generator is not saturated.
   - *Multi-Stack Profilers* (run only SDKs/tools installed on the host; mark absent tools `NOT RUN`):
     - **Python 3.14+**: `python -X utf8 -m cProfile -s cumtime <script.py>` or `py-spy`
     - **Node.js / TS**: `node --cpu-prof --heap-prof <entry.mjs>`
     - **Go** *(when installed)*: `go test -bench . -cpuprofile=cpu.out -memprofile=mem.out` + `go tool pprof -top cpu.out`
     - **PHP 8.3+**: Xdebug profiler (`xdebug.mode=profile`), Blackfire, or `hrtime(true)` phase timers
     - **Java 17+**: `jcmd <pid> JFR.start duration=30s filename=rec.jfr` or `async-profiler`
     - **C#** *(when .NET SDK installed)*: `dotnet-trace collect` / `dotnet-counters monitor`
     - **OS / DB**: Linux `perf` / `strace -c`; Windows Performance Recorder (`wpr`) / ETW counters; DB `EXPLAIN (ANALYZE, BUFFERS)` (PostgreSQL) / `EXPLAIN ANALYZE` (MySQL 8+) — mark `N/A` with justification for pure in-memory workloads with no DB.
2. **Was there fair `tuning`?**: Confirm both A and B share identical production settings **except the declared experimental change** (e.g., the new index or algorithm being tested): release/optimized builds, warmed JIT, `NODE_ENV=production`, PHP OPcache enabled, prepared statements, and sized connection pools.
3. **Did it break physical/theoretical `limit`s?**: Record the exact quantity, unit, and assumptions (NIC bandwidth, NVMe IOPS, memory bandwidth, core cycles, and **Amdahl's Law**, where eliminating a strictly sequential 10% critical-path stage yields at most `1 / 0.9 ≈ 1.111x` total speedup). If measured results exceed an estimated bound, keep **`INCONCLUSIVE`** until work volume and bound assumptions are reconciled (do not deduce a single cause from the inequality alone).
4. **Did it `error`?**: Pre-specify expected vs. unexpected outcomes, count HTTP `4xx`/`5xx`, timeouts, dropped connections, retries, and exceptions over total submitted operations, and assert response payload correctness. Any unexpected error invalidates comparative claims (`INCONCLUSIVE`).
5. **Does it `repeat`?**: Execute **counterbalanced paired blocks** (`>= 6` pairs with equal counts of `AB` and `BA` blocks in a seeded, recorded order, restoring equivalent state between turns) and analyze paired within-block differences on the **locked primary metric** (report median + min–max range, plus `p50`/`p95`/`p99` only when request sample counts support the quantile).
   - **Verdict Rule**: `FASTER` or `SLOWER` ONLY when the entire uncertainty interval lies outside the equivalence margin in that direction; `NO MEASURABLE DIFFERENCE` ONLY when the entire uncertainty interval lies within the equivalence margin; otherwise **`INCONCLUSIVE`**.
6. **Does it matter `end-to-end`?**: Measure the realistic full path under production-like payload sizes and concurrency — DB query plans (`EXPLAIN (ANALYZE, BUFFERS)` when DB-backed, else `N/A` with reason), row-lock contention, connection pool queue wait vs. query execution time, ORM N+1 query counts, serialization, and GC pauses — and state the candidate's true share of `end-to-end` latency.
7. **Did the work even happen inside the timed window?**: Lock the completion milestone to the claim (e.g., durable DB commit, flushed response, awaited future) and link timer start/stop to completion evidence via shared run/request IDs so work completes **before** the timer stops (if measuring enqueue only, name the metric `enqueue latency`). Reconcile submitted vs. executed vs. completed counts (rows, bytes, consumed iterators, non-eliminated results).

---

## Reporting Contract & TrisStack Integration

- Lead with one verdict: **`FASTER | SLOWER | NO MEASURABLE DIFFERENCE | INCONCLUSIVE`** (or `single-run ballpark` without comparative verdict when explicitly requested).
- **Recomputable Raw Manifest**: Artifact log MUST record build/config IDs for A & B, harness command, pre-locked workload/payload/concurrency/seed (plus `exploratory` tag if post-hoc sliced), warmup config, paired run order, warm/cold mode, submitted/completed/error counts, and raw per-run/request timings or histograms sufficient for a reviewer to recompute the headline number independently.
- Report primary metric + unit, paired block count, median & min–max range, uncertainty interval vs. equivalence margin, identified `limiter`, error count, Q7 in-window completion proof, target pass/fail (separately), and raw manifest path (apply `prose-precision` if installed without altering numbers, commands, or paths).
- Use the resolved Strict state/run directory per the [state schema](../tris-mode/references/state-schema.md): coordinator owns writes to `tris-state.md` (workers return artifact pointers); summarize with **one headline number** linked to the manifest. Beside every headline put the effect size, spread/range, paired run count, and named limiter (mark unavailable fields explicitly); integrate with `perf-issue.md` and `hillclimb.md` (`skills/tris-mode/playbooks/<name>.md`) **when installed**.
