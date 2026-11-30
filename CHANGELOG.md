# Changelog

All notable changes to **TrisStack** are documented in this file.

## [Unreleased]

### Added
- **Five forcing-lens skills (`54 -> 59` total skills; `33` workflow/domain + `26` principles, `32` playbooks, `3` agents):**
  - [`100x-speedup`](skills/100x-speedup/SKILL.md) — order-of-magnitude work elimination with physical lower-bound modeling, anti-cheat veto gates, and dual comparative/target verdicts.
  - [`radical-simplification`](skills/radical-simplification/SKILL.md) — high-ratio net production SLOC reduction via contract consolidation with pinned denominator and behavioral parity gates.
  - [`bugs-to-properties`](skills/bugs-to-properties/SKILL.md) — historical bug-corpus mining into universal property tests with mandatory historical or labeled surrogate negative controls.
  - [`invariant-hunt`](skills/invariant-hunt/SKILL.md) — reverse-engineering undocumented implicit invariants into `PROVEN [scope]`, `COUNTEREXAMPLE FOUND [model|implementation]`, or `UNPROVEN`.
  - [`empirical-engineering`](skills/empirical-engineering/SKILL.md) — pre-registered falsifiable experimentation covering both `"be empirical"` and `"prove empirically"` triggers.
- **Guide routing tables (`docs/trisstack-guide.md`):** added `## Process and docs` and `## Forcing lenses`, wired from `skills/tris-mode/SKILL.md` (keeping `<= 12 KiB`) and `skills/tris-help/SKILL.md`, with exact `59/3/32` validation in `scripts/trisstack_doctor.mjs`.

## [1.0.0] - 2026-11-25

### Added
- **Antigravity-first, multi-harness plugin (`trisstack`)**: 54 skills (including 26 engineering principles, `setup-trisstack`, `app-verification-harness` with worked feature-map example, `code-and-decision-trace`, and `executable-property-checks`), 32 playbooks (including `autonomous-run.md`, `opening-a-pr.md`, `pull-request-follow-through.md`, `screen-equivalence`, `verification-map-audit`, and `worktree-retirement`), 3 specialist agents (`tris-architect`, `tris-verifier`, `tris-comment-auditor` — prompt-scoped read-only review and verification roles), and four always-on rules in `rules/AGENTS.md`.
- **Multi-harness manifests & adapters**: native root `plugin.json` + `hooks.json` for Antigravity, `.claude-plugin/plugin.json` for Claude Code, `.cursor-plugin/plugin.json` + `docs/harness/cursor/trisstack.mdc` for Cursor, plus per-harness adapters under `docs/harness/` covering Antigravity, Claude Code, Cursor, Codex (CLI & App), OpenCode, Windsurf, and generic agents, with portable Strict state resolution (`<target-workspace>/.trisstack/runs/r-<uuid>/tris-state.md` fallback outside Antigravity).
- **Lite vs Strict risk tiering**: work without Strict risks follows a repro or characterization, fix, and same-surface verification loop without mandatory state or independent review. Strict requires session state and fresh independent verification of the exact clean integrated SHA (model-agnostic) for auth, crypto, tenant isolation, persistence, migrations, concurrency, retries, events, caches, and release or audit work.
- **Progressive-disclosure stack references** under `skills/backend-engineering/references/`: compact stack index (`multi-stack-patterns.md`) plus dedicated leaves for Python, TypeScript/Node.js, PHP, Java/C#, and Go.
- **Antigravity lifecycle hooks** (`hooks.json` and `scripts/trisstack_hook.mjs`): `SessionStart` reminds mode sessions of pre-work and state requirements. `PreInvocation` isolates read-only help, scans a bounded 2 MiB transcript tail, and restores state and recent context once per compaction window. Consecutive polling prompts Reactive Wakeup, and read errors emit sanitized diagnostics.
- **Zero-installer setup & built-in CLI tools**: direct `git clone` per harness + `/setup-trisstack`, backed by zero-dependency cross-OS Node.js CLIs (`scripts/trisstack_doctor.mjs` with `--harness` profiles, `scripts/decision_log.mjs`, `scripts/worktree_audit.mjs`, `scripts/statechart_render.mjs`) and cross-platform GitHub Actions CI.
