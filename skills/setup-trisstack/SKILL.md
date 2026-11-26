---
name: setup-trisstack
description: Inspect the live TrisStack installation and guide interactive workspace setup on explicit /setup-trisstack requests.
disable-model-invocation: true
---

# /setup-trisstack

1. **Identify the active harness and inspect the package.** Use `antigravity`, `claude-code`, `cursor`, `codex`, or `generic` from the [harness adapters](../../docs/harness/README.md). From the full checkout at `<ROOT>`, run `node <ROOT>/scripts/trisstack_doctor.mjs --harness <active> --json`. In Antigravity, use the `antigravity` profile (the CLI default). Record the exit status and measured results, including Node, Git, and relevant SDK versions. In Antigravity, check installed directory health and rule links; avoid NTFS junctions on Windows. Static package checks do not prove live host discovery. Local hook subprocess smoke does not prove live Antigravity hook dispatch. Mark probes that did not run as unverified.
2. **Check live discovery and dispatch for the requested work.** Confirm discovery in the active host and use the operator's or session's configured model. For Strict work, check whether a fresh non-author session or subagent can run the required checks on the exact clean integrated SHA. A different model is optional. Report observed capability separately from untested capability. In Antigravity, recheck live inventory for quota loss instead of reinstalling.
3. **Offer project setup.** Resolve the project skill root through the active adapter. Default to `.agents/skills/verify-<app>/SKILL.md`; use `.claude/skills/` or `.cursor/skills/` where the adapter specifies it. Preserve an existing verification skill's path. If missing, offer to generate it with the [app verification harness](../app-verification-harness/SKILL.md) and wait for acceptance. Outside a project, mark this step not applicable.
4. **Report and stop.** State the requested scope and one verdict: `READY` if all required checks passed, `DEGRADED` if only optional checks are missing or unverified, or `BLOCKED` if a required check failed or could not be measured. List each gap with its evidence and next action. Give the exact install or update command for the active harness, referring to its [adapter](../../docs/harness/README.md) for discovery or reload steps. Never mutate user config without explicit approval. After an approved repair, repeat the failed probes.

| Active harness | Install | Update |
|---|---|---|
| Antigravity | `git clone https://github.com/onlytrisdev/TrisStack.git ~/.gemini/config/plugins/trisstack` | `git -C ~/.gemini/config/plugins/trisstack pull --ff-only` |
| Claude Code | `git clone https://github.com/onlytrisdev/TrisStack.git ~/.local/share/trisstack`, then `claude --plugin-dir ~/.local/share/trisstack` | `git -C ~/.local/share/trisstack pull --ff-only` |
| Cursor | `git clone https://github.com/onlytrisdev/TrisStack.git ~/.cursor/plugins/local/trisstack` | `git -C ~/.cursor/plugins/local/trisstack pull --ff-only` |
| Codex | `git clone https://github.com/onlytrisdev/TrisStack.git ~/.local/share/trisstack`, then follow the adapter's OS-specific skill discovery steps or use explicit paths | `git -C ~/.local/share/trisstack pull --ff-only` |
| Generic | `git clone https://github.com/onlytrisdev/TrisStack.git ~/.local/share/trisstack`, then use the adapter's explicit-path invocation | `git -C ~/.local/share/trisstack pull --ff-only` |
