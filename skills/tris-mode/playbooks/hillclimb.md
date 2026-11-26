# Hillclimb Playbook

Tune 1 metric (`p95`/`p99`, QPS, mem, SQL) vs pred; else `bug-fix.md`/`perf-issue.md`/`investigation.md`.

Compaction: caps `tris-state.md` (`6,000`, `skills/tris-mode/references/state-schema.md`) & playbooks (`4,800`, `principle-preserve-coordinator-context`); re-read for §5.

## 1. Invariants

1. **Baseline**: Clean `HEAD^{commit}`+`git status --porcelain --untracked-files=all` (else isolate); hash harness+fixtures; rebuild `HEAD` (`build_id`). Lock workload/concur/mode, metric/dir, pred, iter/pivot/deadline, caps+cmd, held-out ID/hash+pred+cap (`tris-state.md`, `principle-state-invariants-before-implementation`).
2. **Empirical (`skills/benchmark-vetting/SKILL.md`)**: Unmeasured profiler (`limiter` `file:line`), CPU delta, Q7/Q4, locked `N>=6` `AB`/`BA` (1-shot; straddle->`INCONCLUSIVE`; `FASTER`: CI past margin). Serialize CPU/DB/cache/ports, reset, `resource_id`.
3. **Ledger (`skills/decision-audit-trail/SKILL.md`)**: 6-col `decisions.tsv` by state (`BLOCKED` if none; Python/Node/`pwsh`/POSIX, no `.sh`), `[REDACTED]`. `start` (`#row`) pre-1, `pending` (`iter`,`base_sha`) pre-edit, `post_sha`; reconcile. For parallel work: use configured models and isolated worktrees (`principle-partition-mutable-ownership`). On Antigravity use `workspace: "branch"` and `swarm_wait`; elsewhere use the host completion wait and direct receipts.
4. **Keep/Revert**: Start in clean isolated `best_sha`; 1 `limiter` edit vs `A=best_sha`. Keep ONLY if tests (`>0`,`exit 0`), caps, Q4/Q7, `AB`/`BA` `FASTER` (`principle-verify-executed-behavior`), committing tested cand->`post_sha` (`best_sha=post_sha`). Else discard iter edits, verify clean `best_sha` (`principle-prune-dead-paths-first`: split cleanup).
5. **Anti-Overfit**: Ban fake wins (hardcoding, skip authZ/fsync, enqueue timing, unbounded cache, weak tests). 1-shot held-out (pred+cap; re-tune voids). `Go`/`.NET` absent: `NOT RUN`!=`PASS`.

## 2. Workflow

1. **Baseline**: TSV `start`, `HEAD^{commit}`+`--untracked-files=all`+hashes, lock deadline/budgets/held-out/caps (`2..5` cmd timeout=deadline->`BUDGET_EXHAUSTED`; no stale/unbuilt).
2. **Profile**: Rebuild `HEAD` (`build_id`), unmeasured profiler (`limiter`), Q4/Q7+CPU delta, freeze hashes+cfg, base (`locked`/fail); `BASELINE_MEETS_TARGET` if met (no `FASTER`).
3. **Iterate**: Iter/deadline (`BUDGET_EXHAUSTED`). From clean `best_sha`, TSV `pending` (`best_sha`), 1 `limiter` edit, build+tests+caps+`A=best_sha` vs `B=cand`; keep->commit `post_sha` & `best_sha=post_sha`, else discard iter edits & verify clean `best_sha`; close TSV; if `best_sha` meets pred->jump 5 (trigger only).
4. **Plateau**: Pivot/iter/deadline (`BUDGET_EXHAUSTED`, not a pass). On `>=3` non-kept, re-profile; pivot if budgeted else `STOPPED_PLATEAU`.
5. **Final**: On `best_sha` (`HEAD` `build_id`; in deadline else `BUDGET_EXHAUSTED`): fresh `N>=6` `AB`/`BA` (`A=base`,`B=final`->`FASTER`) + final-run pred (val/thresh/verdict != `FASTER`; no iter), 1 receipt/cap (curr Step 5 `final_run_id`, +`cap_probe_id` if split in 5; `best_sha`/`build_id`/val/thresh/verdict/ptr; no iter/pre-5; missing/stale/`NOT RUN`/fail blocks), Q4/Q7, `skills/red-green-tdd/SKILL.md` (`>0`,`exit 0`), held-out, `skills/impact-analysis/SKILL.md` (`Cleared`), `agents/tris-comment-auditor.md` (read-only audit -> `PASS`), a fresh non-author review of the exact integrated SHA, `## Attention`.

## 3. Failure Guards

| Mode | Cause | Guard |
|---|---|---|
| Dirty base | Stale build | `HEAD^{commit}`, `--untracked-files=all`, hashes+`build_id` |
| Overfit | Re-tuned | Fixed `N` pairs + 1-shot held-out pred+cap |
| Skew | Shared | Serialize runs + reset + `resource_id` |
| Crash | Unlogged | `start` pre-1; `pending` pre-edit; reconcile |
| Weak gate | Stale | Final gate; `NOT RUN`!=`PASS`; deadline |

## 4. Exit Criteria

- **Status**: `PASS` ONLY on `best_sha` (`build_id`) when final-run meets pred (val/thresh/verdict != `FASTER`; no iter), `N>=6` `AB`/`BA` (`FASTER`), cap receipts (curr Step 5 `final_run_id`, +`cap_probe_id` if split in 5; `build_id`/val/thresh/verdict/ptr; no iter/pre-5; missing/stale/`NOT RUN`/fail blocks), Q4/Q7, tests (`>0`,`exit 0`), held-out, `impact-analysis` (`Cleared`), auditor (`PASS`), `## Attention`; `BASELINE_MEETS_TARGET` ONLY on clean `HEAD` `build_id`+hashes/cfg+fresh run+pred/caps/tests (no `FASTER`); else `STOPPED_PLATEAU`, `BUDGET_EXHAUSTED`, `INCONCLUSIVE`, `BLOCKED`.
- **Reply**: Goal/pred; Base->Final (med,range,CI/margin,%,Q4/Q7,`AB`/`BA`,final pred val/thresh/verdict != `FASTER`,`build_id`,`resource_id`); Kept/rev+SHAs; Caps (`build_id`/`final_run_id`+`cap_probe_id`,cmd,n,exit,val,thresh,verdict,ptr); `limiter`; Held-out,`impact-analysis`,auditor,`## Attention`; TSV+manifest; Next.

## 5. 6-Stack Profiler & Benchmark Matrix (Re-Read Full File After Compaction)

Execute only runtimes/SDKs installed on the host; mark absent toolchains `NOT RUN` (never fabricate `go test` or `dotnet test` runs):

- **Python 3.14+**: `python -B -X utf8 -m cProfile -s cumtime <script.py>` or `py-spy` (profile-only), `time.perf_counter_ns()`, `tracemalloc`, `python -B -X utf8 -m unittest` / `pytest`.
- **TypeScript / Node.js v26+**: `node --cpu-prof --heap-prof <entry.mjs>` (profile-only), `performance.now()` / `process.hrtime.bigint()`, `node --test`.
- **Go 1.22+** *(when installed; otherwise mark `NOT RUN`)*: Profile-only (exclude timings from comparative manifest): `go test -bench . -cpuprofile=cpu.out -memprofile=mem.out` + `go tool pprof -top cpu.out`; comparative A/B runs with profiling off (`go test -bench . -benchmem -count=1`).
- **PHP 8.3+**: OPcache enabled, `hrtime(true)`, Xdebug profiler (`xdebug.mode=profile`) / Blackfire, `php -d zend.assertions=1 vendor/bin/phpunit <test-path>` (assert executed tests `> 0`).
- **Java 17+** *(when tools/SDK installed; otherwise mark `NOT RUN`)*: `jcmd <pid> JFR.start duration=30s filename=rec.jfr` / `async-profiler` (profile-only) / JMH, `System.nanoTime()`.
- **C# / .NET 8+** *(when installed; otherwise mark `NOT RUN`)*: `dotnet-trace collect` / `dotnet-counters monitor` (profile-only) / BenchmarkDotNet, `dotnet test -c Release`.
- **SQL / Database Backends**: PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)` / MySQL 8+ `EXPLAIN ANALYZE` for query plan, index usage, buffer hits, and lock waits (mark `N/A` if pure in-memory with no DB).
