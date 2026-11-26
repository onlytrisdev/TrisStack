# TrisStack Harness Adapters

TrisStack is **Antigravity-first** and **model-agnostic**. Every skill, playbook, principle, and verification gate works across models and agent harnesses with zero vendor lock-in.

Read **only** the adapter page for the harness you are currently running in. Do not load every adapter into session context.

| Harness | Support mode | Adapter guide | Notes |
|---|---|---|---|
| **Antigravity** (primary) | Native plugin + lifecycle hooks | [antigravity.md](antigravity.md) | Uses root `plugin.json`, `hooks.json`, `rules/AGENTS.md`, `agents/`, and `skills/`. Full compaction recovery and board support. |
| **Claude Code** | Plugin manifest (`--plugin-dir`) | [claude-code.md](claude-code.md) | Uses `.claude-plugin/plugin.json` with auto-discovered `skills/` and `agents/`. Commands use `/trisstack:<skill>`. |
| **Cursor** | Local plugin manifest | [cursor.md](cursor.md) | Uses `.cursor-plugin/plugin.json` and explicit `docs/harness/cursor/trisstack.mdc` rule; does not register Antigravity `hooks.json`. |
| **Codex (CLI & App)** | Skills pointer + full checkout | [codex.md](codex.md) | Points `~/.agents/skills/trisstack/SKILL.md` (or explicit path) at the full checkout so all companion links stay intact. |
| **OpenCode / Windsurf / Generic** | Skills discovery or explicit-path | [generic.md](generic.md) | Works with any Agent Skills client or plain file-reading agent via explicit checkout paths. |

## Portable Guarantees Across All Harnesses

1. **One engineering bar:** Lite vs Strict risk routing, the four R2 pillars, clean-code hygiene, and four-state verdicts (`PASS`, `FAIL`, `BLOCKED`, `UNVERIFIED`) never relax on non-Antigravity hosts.
2. **Model-agnostic verification:** Use whatever model is configured by the operator or session. Strict verification requires a **fresh non-author session or subagent** checking the exact clean integrated commit SHA — a different model is optional and never a blocker.
3. **Full checkout required:** Always keep a complete local checkout of TrisStack (`<ROOT>`) accessible to workers so they can read `skills/tris-mode/worker.md`, playbooks, `agents/*.md`, `references/`, and `scripts/*.mjs`. Never copy only a single `SKILL.md` and treat that copy as `<ROOT>`.
4. **Honest fallback:** If a host lacks Antigravity hooks, swarm boards, or a model-quota API, skip the host-specific step with a one-line note and use the adapter's equivalent. Never skip mandatory Strict evidence, isolation, or independent verification; if a required capability is missing, report `BLOCKED`.
5. **Doctor profile:** Run `node <ROOT>/scripts/trisstack_doctor.mjs --harness <name> --json` to verify package integrity without requiring Antigravity's `~/.gemini` install directory.
