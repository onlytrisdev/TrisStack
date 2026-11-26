---
name: principle-verify-executed-behavior
description: "Apply after completing any implementation or edit, before declaring done. Verify against the executed target artifact and real persisted or wire state—never a proxy, self-report, stale cache, or 'it compiles'."
disable-model-invocation: true
---

# Prove It Works

## Rule

Prove every claim by executing the final artifact and asserting observed output (exit code, payload, diff, persisted state) matches expectation. Proxies (compile, lint, mtimes, mocks, cached runs, self-reports) never count; any edit invalidates proof.

1. **Bind artifact and claim**: Match the running binary/deployment ID to the final edit; evaluate one expected-vs-actual predicate per claim.
2. **Prove checks can fail**: Confirm new checks fail on the target assertion—not setup errors—before trusting a pass.
3. **Suspect observation first**: Verify the probe and binding before patching code on unexpected failures.
4. **Aggregate strictly**: `FAIL` on any failure, `INCONCLUSIVE` if unrun, `PASS` only if all pass. Pair metrics with **benchmark-vetting** and long runs with **decision-audit-trail** if present.

## Engineering Rationale

Compilation, static typing, and mocked suites prove only local syntactic or mock-contract consistency—they routinely pass while dependency wiring, serialization, migration ordering, or database commits fail. Similarly, a tautological check or an assertion over an empty result set (`all(...)` on zero rows) passes vacuously without proving behavior.

Requiring fail-first confirmation on the target assertion catches many vacuous checks early; binding each probe to the final deployed/compiled artifact prevents stale-process false positives; invalidating proof on any edit prevents unverified "cleanup" regressions; and strict `FAIL > INCONCLUSIVE > PASS` aggregation stops unreachable checks from masking an observed failure.

## Violation Smell

- **Proxy-only completion**: Claiming an endpoint, job, or transform works after running only a compiler, static typechecker, or syntax linter without executing the target codepath against real inputs.
- **Unmatched observation**: Checking `exit_code == 0` or HTTP `200` without comparing the parsed payload, expected rejection status, or persisted database rows (read back via a fresh ID on an independent connection) against the claimed behavior.
- **Unobserved async or background side effects**: Leaving promises, futures, queues, or stream flushes un-awaited so handler tests exit green before background failures surface.
- **Stale artifact verification**: Reading pre-edit build directories, old logs, file mtimes, or querying a long-running service without confirming its build/deployment ID matches the final edit.
- **Tautological or vacuous checks**: Trusting a loop or universal check that passes when the result set is empty or when the target logic is deleted.
- **Stubbed boundary theater**: Verifying only mocked adapters or internal helper methods while the concrete dependency-injection wiring, serializer, or repository adapter remains unexecuted.

### Conditional Boundary Examples Across Stacks

Select the proof surface that matches the claim (for a pure computation assert returned values; for a file transform assert output bytes; for persistence assert committed rows on an independent connection):

| Runtime Stack | Rejected Proxy | Boundary-Matched Real Proof |
|---|---|---|
| **Python 3.14+** | `py_compile`, static type hints, or HTTP `200` without transaction commit | Run `pytest` or CLI against the live entrypoint; for persistence, insert a fresh ID and query it back on a new connection |
| **TypeScript / Node.js** | `tsc --noEmit` or reading a pre-edit `dist/` bundle | Rebuild after final edit, await all pending promises/flushes, and assert parsed outputs via `node --test` |
| **Go** | `go build ./...`, cached `go test ./...`, or struct-literal stubs bypassing SQL/router | Run `go test -count=1 -v <pkg>` (when Go SDK is installed), check `err` and `rows.Err()`, and retain named non-skipped results |
| **PHP 8.3+** | `php -l` syntax lint or empty-catch PDO stubs | Execute `php` / `phpunit` on real inputs; assert typed error classes and committed PDO state when persisting |
| **Java / C#** | `javac` / `dotnet build` or returning `202` from an un-awaited executor | Run `mvn test` / `dotnet test` (when SDK is installed), await futures/tasks, and assert output or persisted state |

## Verification Criterion

A task passes this principle only when every required acceptance claim has an auditable receipt containing all 6 gates:

1. **Executed-artifact binding**: Command ran *after* the final edit with zero subsequent source changes; receipt records target identity (SHA-256 of executed artifact/source and, for services, the responding process or deployment ID—never `mtime`).
2. **Per-claim expected vs. actual predicate**: Each claim records `command`, `cwd`, `input`, `expected` (including expected target exit code for negative tests), `actual`, and `verdict`; SHA-256/diff alone suffices only for content or file-integrity claims.
3. **Cardinality before element checks**: Collection or query assertions verify expected non-zero count or key presence before iterating element properties.
4. **Fail-first negative control**: Newly added checks demonstrated failure on the *same* probe surface for the target assertion (not a setup/timeout error) prior to the fix or via a deliberate fault, then re-ran green on the final artifact.
5. **Strict verdict aggregation**: Overall status is `FAIL` if any required predicate returned `FAIL`, `INCONCLUSIVE` if zero failed and any required surface was unreachable (naming the missing surface; never claim execution for uninstalled toolchains), and `PASS` only when 100% of required predicates passed.
6. **Self-contained evidence trail**: Receipts remain visible and reproducible inline (for TrisStack plugin deliverables, also pass `node scripts/trisstack_doctor.mjs --json` without fabricating logs).
