# TrisStack in OpenCode, Windsurf, and Generic Harnesses

Any agent harness that can read local Markdown files and run shell commands can run TrisStack at full engineering rigor. Read this adapter once per session. `<ROOT>` is the full local TrisStack checkout.

## Install, Update, and Invoke

- **Clone full checkout once:**
  ```bash
  git clone https://github.com/onlytrisdev/TrisStack.git ~/.local/share/trisstack
  ```
- **Update:**
  ```bash
  git -C ~/.local/share/trisstack pull --ff-only
  ```
- **Harness-specific discovery:**
  - **OpenCode:** Register `<ROOT>/skills` using your OpenCode version's local skill path setting (or expose skill folders under `.opencode/skills/` or `.agents/skills/`). Invoke via the `skill` tool (e.g., `{"id": "tris-mode"}`) or explicit-path prompt below.
  - **Windsurf:** Check your client version's skill directory (`.agents/skills/` or legacy `.windsurf/skills/`) and invoke `/tris-mode`, `/tris-help`, or `/setup-trisstack` when registered, or use explicit-path mode.
  - **Any other harness (explicit-path mode — always works):**
    ```text
    Read <ROOT>/docs/harness/generic.md and <ROOT>/skills/tris-mode/SKILL.md, then apply TrisStack to: <task>
    ```
- **Frontmatter compatibility note:** Most TrisStack `SKILL.md` files include `disable-model-invocation: true` so hosts that support explicit-only invocation (Antigravity, Claude Code, Cursor, OpenCode) do not auto-trigger heavy workflows on casual mentions. Strict Agent Skills reference validators that reject extension keys may warn on that field; on such clients, use explicit-path mode rather than hand-editing the source checkout.

## Tool, Isolation, and Fallback Mapping

| TrisStack / Antigravity term | Generic harness equivalent |
|---|---|
| `read_file` / `write_file` / `edit_file` / `run_command` | Host file read/write/search and shell tools. If shell execution is absent, mark runtime checks `NOT RUN` (`BLOCKED`), never `PASS`. |
| `invoke_subagent` / `agents/tris-*.md` | Host subagent tool when available; otherwise execute sequentially for Lite, and open a **fresh independent session** reading `<ROOT>/agents/tris-verifier.md` + `<ROOT>/skills/tris-mode/worker.md` for Strict verification. |
| `Workspace: "share"` or `"branch"` | Separate `git worktree` per writer, or sequential single-writer execution with disjoint file commits. |
| `ask_question` | Ask the operator in plain text and wait for explicit confirmation naming the exact irreversible action and target. |
| `native_swarm`, `swarm_pane`, `plan.json`, `open_board`, `#seq`, `swarm_wait`, `hooks.json` | **Antigravity-only.** Skip with a one-line note (`Skipped in <harness>: Antigravity board/hooks unavailable; returning structured receipt.`) and proceed with direct receipts. |
| Project verify skill | `<project>/.agents/skills/verify-<app>/SKILL.md` (or your harness's configured project skill directory). |

## Strict State, Manual Resume, and Smoke Check

- **Strict state path:** Use an explicit operator-approved persistent run directory, or `<target-workspace>/.trisstack/runs/r-<uuid>/tris-state.md` per [state-schema.md](../../skills/tris-mode/references/state-schema.md). Never write to `~/.gemini` or invent temporary paths outside approved directories; if no writable state path exists, report Strict persistence `BLOCKED`.
- **Manual resume:** Without hooks, manually re-read (1) operator goal, (2) pinned `tris-state.md`, (3) active playbook, (4) open blockers, and (5) exact tested commit SHA after context compaction or session restart.
- **Verify package contract:**
  ```bash
  node ~/.local/share/trisstack/scripts/trisstack_doctor.mjs --harness generic --json
  ```
  Verify from a separate target workspace that the agent can read `<ROOT>/skills/tris-mode/worker.md`, a playbook, `<ROOT>/agents/tris-verifier.md`, and run the doctor command.
