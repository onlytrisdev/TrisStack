# Shipping and Release Playbook

Verify release candidates on an immutable SHA across hygiene, independent verification, schema parity, security, packaging, rollback, and PRs.

> **Compaction**: If truncated at `4800` chars, re-read `skills/tris-mode/playbooks/shipping-and-release.md` for Zone 2.

## Companion Contracts

- [tris-mode](../SKILL.md), [worker](../worker.md), [state-schema](../references/state-schema.md); siblings `data-migration-and-schema.md`, `security-and-auth-audit.md`.

## Hard Gates & Boundaries

1. **SHA Freeze**: Bind checks to `<candidate_sha>` (`expected_target_mode=commit`). Post-verify edits mark receipts `INVALIDATED` (new SHA restarts Step 1 `UNVERIFIED`).
2. **Approval Guard**: Builds, dry-runs, PRs, and audits run autonomously. Irreversible ops (prod deploy, tag push, registry publish, `Contract` `DROP`, force-push, announcements) MUST pause for affirmative operator approval (`ask_question` on Antigravity or the host confirmation prompt) bound to `(op, target, candidate_sha, artifact_sha256, rollback)`; denial/timeout/mismatch halts, re-verifying tuple pre-exec. Separate `release-ready` vs `released`.
3. **Precedence (`FAIL > BLOCKED > UNVERIFIED > PASS`)**: Failed check, `MUST FIX`/`MUST KILL`, unapproved skip, or phase-matrix break -> `FAIL`. Missing SDK, unavailable independent verifier, or missing/stale `required` auditor -> `BLOCKED`. Reject `inferred`/`guess`.
4. **Host Truth**: Probe target SDKs natively on the active execution host (`python --version`, `node --version`, `go version`, `php --version`, `java -version`, `dotnet --version`); treat any absent required SDK as `NOT RUN` / `BLOCKED` and never claim execution for missing toolchains.

## Open PR (review only)

1. Verify the intended base branch and inspect the full base...candidate diff against the requested scope: zero unrelated edits. Read the commits in order; each should describe one reviewable change. If cleanup changes the SHA, refresh its receipts.
2. Open a ready PR with a concise body: why, what changed, scope, tradeoffs, blast radius, and executed evidence (candidate SHA, commands, outcomes; distinguish unrun checks).
3. Return the PR link, base, and candidate SHA, then stop. Opening a PR does not start [follow-through watching](pull-request-follow-through.md), merging, tagging, or deployment.

## Release Protocol (1–7)

1. **Freeze SHA & Scope**: Clean tree (`git status --porcelain=v1` empty), pin `<candidate_sha>` (`rev-parse HEAD`), zero `.env`/debug/drift, valid 8-heading `tris-state.md` (`<= 6000` UTF-16, `Open Blockers: None`). Mark each gate `required` or `N/A` from diff/target (never flip failed `required` to `N/A`).
2. **Hygiene & Auditor**: Check `(baseline_ref, candidate_sha)` (`nesting <= 3`, pure core/thin shell, 4-class errors). If `code_or_config_changed`, require `tris-comment-auditor` `PASS` (`base_sha`, `target_base_commit_sha`, `v1:<sha256>`, `Auxiliary Evidence Digests`; else `auditor=N/A` + reason). Run `prose-precision`+`engineering-docs` keeping SHAs/cmds/counts/paths exact.
3. **Independent Verifier (`commit`)**: Dispatch `tris-verifier` in a fresh session that did not author the changes, targeting the exact integrated `<candidate_sha>`. Verify `fixture-v1:<sha256>` + pinned Git metadata (`git describe --tags --exact-match HEAD` if used), `required - verified == empty` (`run > 0`, `0` unapproved skips), `impact-analysis` (10 surfaces), `adversarial-review` (6 vectors), and `benchmark-vetting` (`>= 6` paired blocks, equal `AB`/`BA` + receipt if perf claimed).
4. **Schema Parity**: Enforce `data-migration-and-schema.md` phase matrix (`Expand->Backfill->Cutover->Contract`): ban `mixed_add_drop`, test supported versions, online DDL (`NOT VALID`->`VALIDATE`, `CONCURRENTLY`), `mismatch_count == 0`, `N+1` `INSERT`s; block `Contract` `DROP` if legacy reader/rollback active; strip old flags.
5. **Security & Obs**: Check `BE-SEC-01..04` (fail-closed AuthN/Z, server `tenant_id`, parameterized SQL, pinned SSRF, `[REDACTED]` logs/RFC 9457), `BE-OBS-01..03` (`traceparent`, bounded RED/USE, DB-free `/healthz/live` vs `/healthz/ready` `503`), and lockfiles when applicable.
6. **Package, Smoke & Rollback**: Build artifact once from verifier-pinned inputs (no `.gitignore`-d dirty configs), hash it, smoke-test that exact artifact in clean dir, and re-verify SHA-256 pre-publish. Document schema-compatible revert (never below current schema), kill-switch, pre-approved rollback vs newly-gated forward-fix, canary cohort/hold, and `SLI`/`SLO` abort thresholds.
7. **PR & Gate**: For a separately requested production release/deploy, confirm the ready PR matches the verified candidate, obtain affirmative approval bound to the Approval Guard tuple, then run approved step.

## Verification & Release Output Contract

- **PR (`<= 40` lines)**: `type(scope): subject`; ordered `##` headings: `Why` (goal first), `What changed`, `Scope`, `Tradeoffs`, `Blast Radius`, `Verification` (`<candidate_sha>`, `cwd`, cmds, counts, exits, log paths).
- **Release packet**: Emit `<candidate_sha>`, `release-ready` vs `released`, artifact SHA-256 + smoke result, per-role `verdict`/`digest`/`receipt_ref` (`N/A` if inapplicable), rollback cmd, bound approval; report completion only when the requested release predicates pass on the final SHA and `Open Blockers` is `None`.

---

## Companion Links (Zone 2 Reference)

- Skills: [backend-engineering](../../backend-engineering/SKILL.md), [clean-code-from-day-1](../../clean-code-from-day-1/SKILL.md), [formal-logic-and-invariants](../../formal-logic-and-invariants/SKILL.md), [impact-analysis](../../impact-analysis/SKILL.md), [adversarial-review](../../adversarial-review/SKILL.md), [benchmark-vetting](../../benchmark-vetting/SKILL.md), [prose-precision](../../prose-precision/SKILL.md), [engineering-docs](../../engineering-docs/SKILL.md)
- Principles: [principle-verify-executed-behavior](../../principle-verify-executed-behavior/SKILL.md), [principle-expand-and-contract-data-evolution](../../principle-expand-and-contract-data-evolution/SKILL.md), [principle-fail-closed-at-trust-boundaries](../../principle-fail-closed-at-trust-boundaries/SKILL.md)
- Agents: [tris-comment-auditor](../../../agents/tris-comment-auditor.md), [tris-verifier](../../../agents/tris-verifier.md)

## Multi-Stack Build, Packaging & Verification Matrix

> **Host Runtime Notice**: Probe the execution host dynamically (`python --version`, `node --version`, `go version`, `php --version`, `java -version`, `dotnet --version`) and mark absent required SDKs `NOT RUN` / `BLOCKED`. Package and smoke-test every built artifact in an isolated directory before publishing those exact bytes.

| Stack | Static & Type Gate | Test & Lockfile Gate | Artifact Packaging & Hygiene |
|---|---|---|---|
| **Python 3.14+** | `ruff check`, `mypy --strict` / `pyright` | `python -X utf8 -m pytest -q` (or `unittest`), `pip check` / lockfile hash | `python -m build --sdist --wheel`; install & smoke-test built wheel in clean venv; verify `0` `__pycache__`/`.env` |
| **TypeScript / Node.js v26+** | `tsc --noEmit --strict`, `eslint` | `node --test` (or local runner), `npm ci --ignore-scripts` lockfile parity | `npm pack --dry-run` (preflight) -> `npm pack` real tarball from pinned inputs; install & smoke-test tarball in empty dir |
| **Go 1.22+** *(static spec when SDK absent)* | `go vet ./...`, `golangci-lint run` | `go test -count=1 -race ./...`, `go mod verify` | Set `CGO_ENABLED=0` in process env (POSIX `CGO_ENABLED=0 go build ...`; `pwsh` `$env:CGO_ENABLED='0'; go build -trimpath -ldflags="-s -w"`) + smoke binary |
| **PHP 8.3+** | Enumerate in-scope `.php` files; run `php -l <file>` per file (`linted == scope_count`), `phpstan`/`psalm` | `php vendor/bin/phpunit`, `composer validate --strict` | `composer install --no-dev --optimize-autoloader` in clean staging dir (keep dev worktree intact) + smoke entry |
| **Java 17+** | Checkstyle / SpotBugs (`mvn -B verify` / `./gradlew check`) | Unit + integration suites with `-DskipTests=false` | Reproducible JAR/OCI build (`mvn -B package`), verify pinned `pom.xml`/`build.gradle`, smoke-run built JAR |
| **C# .NET 8+** *(static spec when SDK absent)* | `dotnet format --verify-no-changes`, Roslyn analyzers (`CA1031`) | `dotnet restore --locked-mode` -> `dotnet build -c Release --no-restore` -> `dotnet test -c Release --no-build` | `dotnet publish -c Release --no-build` (same project/config), verify `appsettings.*.json` secret-free + smoke output |
| **TrisStack Plugin Self-Release** | `node scripts/trisstack_doctor.mjs --skip-live-install --json` (`exit 0`, `ok: true`, `rules/AGENTS.md <= 4500` B, `0` broken links) | Bundled CLI smoke (`decision_log.mjs`, `worktree_audit.mjs`, `statechart_render.mjs`) + CI green on Linux & Windows | **Antigravity release gate only** (not required for other harness installs): verify full runtime SHA-256 parity via `node scripts/trisstack_doctor.mjs --json` against `~/.gemini/config/plugins/trisstack` after clean `git pull`/clone |

## Failure Modes & Remediation Matrix

| Block / Failure Mode | Severity / Verdict | Required Remediation |
|---|---|---|
| **Post-verification edit (`INVALIDATED` receipt)** | `INVALIDATED` / restart `UNVERIFIED` | Return to Step 1 on clean `HEAD`; refresh all required gates, package artifact/SHA-256, and bound approval |
| **Missing required auditor or independent verifier** | `BLOCKED` | Dispatch the missing role on the same candidate SHA; the verifier may use the same model as the author |
| **`mixed_add_drop` or `Contract` with active legacy reader/rollback** | `FAIL` | Split into `Expand`, `Backfill`, `Cutover`, and `Contract`; fence/revoke legacy readers & rollbacks before `DROP` |
| **Missing rollback runbook or canary `SLI`/`SLO` thresholds** | `BLOCKED` | Define schema-compatible revert, kill-switch, hold window, and abort metrics before deploy |
| **Uncommitted dirty tree or ignored/stale artifact skew** | `FAIL` | Clean/commit tree to `<candidate_sha>`, build strictly from verifier-pinned inputs, smoke-test & re-hash exact artifact |
| **Absent execution-host SDK (`go`, `dotnet`)** | `NOT RUN` / `BLOCKED` | Report exact missing binary honestly; never fabricate build or test runs |
