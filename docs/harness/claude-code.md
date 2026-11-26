# TrisStack in Claude Code

TrisStack ships `.claude-plugin/plugin.json` so Claude Code auto-discovers `skills/` and `agents/` without registering Antigravity's `hooks.json`. Read this adapter once per Claude Code session and map Antigravity-native names with the tables below. `<ROOT>` is the full local TrisStack checkout.

## Install, Update, and Invoke

- **Install (clone once):**
  ```bash
  git clone https://github.com/onlytrisdev/TrisStack.git ~/.local/share/trisstack
  ```
- **Load in any project session:**
  ```bash
  claude --plugin-dir ~/.local/share/trisstack
  ```
- **Update:**
  ```bash
  git -C ~/.local/share/trisstack pull --ff-only
  ```
  Start a new Claude Code session (or reload plugins) after pulling.
- **Invoke (Claude Code prefixes plugin commands with `trisstack:`):**
  - `/trisstack:tris-help <question>` — read-only recommendation.
  - `/trisstack:setup-trisstack` — verify package integrity and workspace harness.
  - `/trisstack:tris-mode <task>` — start Lite or Strict engineering work.
- **Optional always-on pointer:** Claude Code does not automatically load `rules/AGENTS.md` as `CLAUDE.md`. Do not overwrite a project's `CLAUDE.md` without user approval. If the operator wants global TrisStack rules, add a concise pointer in `~/.claude/rules/trisstack.md` pointing to `<ROOT>/docs/harness/claude-code.md` and `<ROOT>/rules/AGENTS.md`.

## Tool, Subagent, and Isolation Mapping

| TrisStack / Antigravity term | Claude Code equivalent |
|---|---|
| `read_file` / `write_file` / `edit_file` / `run_command` | `Read` / `Write` / `Edit` / `Bash` (plus `Grep` and `Glob`) |
| `invoke_subagent` | `Agent` tool (or a fresh `claude` session for independent verification) |
| `tris-architect`, `tris-verifier`, `tris-comment-auditor` | `trisstack:tris-architect`, `trisstack:tris-verifier`, `trisstack:tris-comment-auditor` (or pass the role path under `<ROOT>/agents/` in the prompt) |
| `Workspace: "share"` or `"branch"` | `isolation: "worktree"` on `Agent` (or an explicit `git worktree add` per writer). Never let parallel writers share a working tree. |
| `Workspace: "inherit"` (read-only) | Read-only prompt + `Explore` / read-only `Agent` check. **Important:** Claude Code plugin subagents do not enforce frontmatter `permissionMode`, so verify actual zero-mutation via pre/post fixture manifest or `git status`/diff. |
| `ask_question` | `AskUserQuestion` (in non-interactive `-p` mode, ask in plain text and halt before irreversible actions). |
| `update_steps` / `update_focus` | `TodoWrite` when available; otherwise maintain a short checklist in your reply. |
| `native_swarm`, `swarm_pane`, `plan.json`, `open_board`, `#seq`, `swarm_wait` | **Not present in Claude Code.** Skip with a one-line note (`Skipped in Claude Code: native swarm board; using Agent/worktree results.`) and return structured completion receipts to the parent. |
| `swarm{action:"models", all:true}` | **Not present.** Use the operator/session's configured model; omit `model` to inherit unless the user specifies one. |
| Calling another skill (`/name`) | `Read` `<ROOT>/skills/<name>/SKILL.md` and apply it directly. |
| Project verify skill | `.claude/skills/verify-<app>/SKILL.md` (or existing `.agents/skills/verify-<app>/SKILL.md` if already present). |

## Strict State, Manual Resume, and Smoke Check

- **Strict state path:** Claude Code has no Antigravity `artifactDirectoryPath`. Use an explicit persistent run directory supplied by the operator, or `<target-workspace>/.trisstack/runs/r-<uuid>/tris-state.md` per [state-schema.md](../../skills/tris-mode/references/state-schema.md). Advise the operator to exclude `.trisstack/runs/` from Git; never edit `.gitignore` without approval.
- **No lifecycle hooks / compaction restore:** Antigravity `hooks.json` is intentionally not registered in `.claude-plugin/plugin.json`. After `/compact` or resuming a session, manually read: (1) current operator goal, (2) pinned `tris-state.md` path, (3) active playbook, (4) open blockers, and (5) exact tested commit SHA.
- **Verify installation and companion access (from a target project, not `<ROOT>`):**
  ```bash
  node ~/.local/share/trisstack/scripts/trisstack_doctor.mjs --harness claude-code --json
  ```
  Confirm the agent can read `<ROOT>/skills/tris-mode/worker.md`, `<ROOT>/agents/tris-verifier.md`, and run the doctor script. Static file presence does not prove live plugin loading until `/trisstack:tris-help` runs in a real Claude Code session.
