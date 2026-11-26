# TrisStack in Cursor

TrisStack ships `.cursor-plugin/plugin.json` pointing to `docs/harness/cursor/trisstack.mdc` so Cursor auto-discovers `skills/` and `agents/` without injecting Antigravity's `rules/AGENTS.md` or registering Antigravity's `hooks.json`. Read this adapter once per Cursor session and map Antigravity-native names with the tables below. `<ROOT>` is the full local TrisStack checkout.

## Install, Update, and Invoke

- **Install (local plugin directory):**
  ```bash
  git clone https://github.com/onlytrisdev/TrisStack.git ~/.cursor/plugins/local/trisstack
  ```
  Reload Cursor (`Developer: Reload Window`) and verify TrisStack appears under Customize / Plugins and the `/` skill picker. Do not symlink outside Cursor's local plugins directory; if enterprise policy disables local plugin imports, fall back to [generic.md](generic.md) explicit-path mode and report the policy constraint instead of modifying settings silently.
- **Update:**
  ```bash
  git -C ~/.cursor/plugins/local/trisstack pull --ff-only
  ```
  Then run `Developer: Reload Window`.
- **Invoke:**
  - Pick `tris-help`, `setup-trisstack`, or `tris-mode` from the `/` skill picker (Cursor uses unprefixed skill names).
  - To keep `tris-mode` active across turns as a Cursor Custom Mode, select `tris-mode` from `/` and press `Option+Enter` (macOS) or `Alt+Enter` (Windows/Linux).
- **Important multi-manifest check:** When testing locally from a checkout containing `plugin.json`, `.cursor-plugin/plugin.json`, and `.claude-plugin/plugin.json`, verify Cursor loads exactly one `trisstack` plugin with `skills/`, `agents/`, and `docs/harness/cursor/trisstack.mdc` and registers **zero** Antigravity hooks.

## Tool, Subagent, and Isolation Mapping

| TrisStack / Antigravity term | Cursor equivalent |
|---|---|
| `read_file` / `write_file` / `edit_file` / `run_command` | Cursor file read/edit/search tools and Terminal tool |
| `invoke_subagent` | `Task` / Cursor subagent (or a fresh Cursor agent chat for independent verification) |
| `tris-architect`, `tris-verifier`, `tris-comment-auditor` | Subagent role from `agents/*.md` (pass resolved `<ROOT>` paths for `worker.md` and `SKILL.md` in lines 1–2) |
| `Workspace: "share"` or `"branch"` | `git worktree add` per writer or Cursor isolated worktree/cloud workspace. Confirm disjoint file ownership before editing. |
| `Workspace: "inherit"` (read-only) | Read-only subagent / chat; confirm zero repo mutation via pre/post fixture manifest or diff check. |
| `ask_question` | `AskQuestion` (or plain-text question waiting for explicit user confirmation before irreversible actions). |
| `update_steps` / `update_focus` | Cursor todolist (`TodoWrite`) when available, else inline phase checklist. |
| `native_swarm`, `swarm_pane`, `plan.json`, `open_board`, `#seq`, `swarm_wait` | **Not present in Cursor.** Skip with a one-line note (`Skipped in Cursor: native swarm board; using subagent/chat receipts.`) and return structured receipts directly to the coordinator. |
| `swarm{action:"models", all:true}` | **Not present.** Use the model configured in Cursor for the chat/subagent; omit model override to inherit unless requested. |
| Project verify skill | `.cursor/skills/verify-<app>/SKILL.md` (or preserve existing `.agents/skills/verify-<app>/SKILL.md` if already configured). |

## Strict State, Manual Resume, and Smoke Check

- **Strict state path:** Cursor has no Antigravity `artifactDirectoryPath`. Use an explicit operator-supplied persistent run directory, or `<target-workspace>/.trisstack/runs/r-<uuid>/tris-state.md` per [state-schema.md](../../skills/tris-mode/references/state-schema.md). Recommend excluding `.trisstack/runs/` from Git; never modify `.gitignore` silently.
- **No lifecycle hooks / compaction restore:** Antigravity `hooks.json` is not registered in `.cursor-plugin/plugin.json`. After context compaction or starting a fresh chat, manually read: (1) operator goal, (2) pinned `tris-state.md`, (3) active playbook, (4) open blockers, and (5) exact tested commit SHA.
- **Verify package contract:**
  ```bash
  node ~/.cursor/plugins/local/trisstack/scripts/trisstack_doctor.mjs --harness cursor --json
  ```
  Confirm from a separate project workspace that the agent can open `<ROOT>/skills/tris-mode/worker.md`, `<ROOT>/agents/tris-verifier.md`, and run the doctor command. Passing package checks does not prove live Cursor UI discovery until verified in Cursor.
