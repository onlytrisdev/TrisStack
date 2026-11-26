# TrisStack in Antigravity (Primary)

Antigravity is TrisStack's primary native runtime. Root `plugin.json`, `hooks.json`, `rules/AGENTS.md`, `agents/`, and `skills/` load directly with zero extra setup.

## Install, Update, and Invoke

- **Install:**
  ```bash
  git clone https://github.com/onlytrisdev/TrisStack.git ~/.gemini/config/plugins/trisstack
  ```
- **Update:**
  ```bash
  git -C ~/.gemini/config/plugins/trisstack pull --ff-only
  ```
- **Invoke:**
  - `/setup-trisstack` — inspect the live plugin installation, SDKs, local hook subprocess smoke, and workspace verification harness.
  - `/tris-mode <task>` — start risk-tiered engineering work (Lite by default, Strict for high-risk surfaces).
  - `/tris-help <question>` — read-only routing recommendation (no edits, no state writes, no dispatch).
- **Important:** On Windows, clone as a real directory rather than an NTFS junction or symlink so language-server discovery and hook path checks behave reliably.

## Native Capabilities and Tool Mapping

| Capability | Antigravity native mechanism |
|---|---|
| Always-on rules | Loaded automatically from `rules/AGENTS.md` (`<= 4,500 B`). |
| Lifecycle hooks | `hooks.json` registers `SessionStart` and `PreInvocation` via `node scripts/trisstack_hook.mjs`. |
| Subagents & specialists | `invoke_subagent` (`tris-architect`, `tris-verifier`, `tris-comment-auditor`, or general workers) with `Workspace: "inherit" | "share" | "branch"`. |
| Parallel multi-agent board | Built-in `native_swarm` + `swarm_pane` (`plan.json`, `swarm{action:"title"}`, `open_board`, `#seq`, `@name`, `swarm_wait`) when the user invokes `/swarm` or multi-worker coordination is active. Query `swarm{action:"models", all:true}` when selecting swarm worker models; if no swarm is active, use `invoke_subagent` or fresh sessions. |
| Approval gate | `ask_question` for explicit confirmation of irreversible actions and targets. |
| Progress checklist | `update_steps` and `update_focus`. |
| Waiting for workers | Reactive Wakeup or `swarm_wait`. Never poll `manage_subagents` or loop `read_board` (`PreInvocation` warns after two consecutive polling turns). |
| Project verify skill | `.agents/skills/verify-<app>/SKILL.md` (or the repository's existing skill root). |

## Strict State, Compaction, and Verification

- **Strict state path:** `<artifactDirectoryPath>/tris-state.md`; if only a valid `conversationId` (`^[A-Za-z0-9_-]+$`) is available, `~/.gemini/antigravity/brain/<conversationId>/tris-state.md`. See [state-schema.md](../../skills/tris-mode/references/state-schema.md).
- **Compaction recovery:** `PreInvocation` scans at most the last 2 MiB of `transcript.jsonl` (refusing symlinks), injects live `tris-state.md` (up to 6,000 UTF-16 code units), and restores excerpts from up to two recently read playbooks and six principles. Always re-read live `tris-state.md` if the snapshot is truncated.
- **Verification smoke:**
  ```bash
  node ~/.gemini/config/plugins/trisstack/scripts/trisstack_doctor.mjs --harness antigravity --json
  ```
  Local doctor checks validate manifests, links, and local hook subprocess responses; they do not prove live Antigravity runtime dispatch until observed in a live session.
