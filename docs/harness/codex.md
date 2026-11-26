# TrisStack in Codex (CLI & App)

Codex discovers skills from `.agents/skills/<name>` (project) and `~/.agents/skills/<name>` (user) and reads repository `AGENTS.md` files. Because TrisStack workers also need `worker.md`, playbooks, `agents/*.md`, and `scripts/*.mjs`, always keep a **complete local checkout** (`<ROOT>`) alongside skill discovery. Read this adapter once per Codex session.

## Install, Update, and Invoke

- **Step 1 — Clone full checkout (`<ROOT>`):**
  ```bash
  git clone https://github.com/onlytrisdev/TrisStack.git ~/.local/share/trisstack
  ```
- **Step 2 — Expose TrisStack to Codex without breaking companion links:**
  - **Recommended on all OSes (zero broken relative links — Windows, macOS, and Linux):** Do **not** copy individual `skills/*` folders into `~/.agents/skills/`, because 17 TrisStack skills link relatively to `../../docs/`, `../../agents/`, and `../../scripts/` inside `<ROOT>`. Instead, create a single lightweight pointer skill at `~/.agents/skills/trisstack/SKILL.md` (if it does not already exist) pointing at your full checkout:
    ```markdown
    ---
    name: trisstack
    description: Load TrisStack workflows from the full local checkout using the Codex harness adapter.
    ---

    Read `~/.local/share/trisstack/docs/harness/codex.md` once per session, then read the requested file directly from `~/.local/share/trisstack/`:
    - Mode work: `skills/tris-mode/SKILL.md` and `skills/tris-mode/worker.md`
    - Routing help (read-only): `skills/tris-help/SKILL.md`
    - Setup check: `skills/setup-trisstack/SKILL.md`
    ```
  - **Direct explicit-path mode (works everywhere with zero extra files):**
    ```text
    Read ~/.local/share/trisstack/docs/harness/codex.md and ~/.local/share/trisstack/skills/tris-mode/SKILL.md, then apply TrisStack to: <task>
    ```
  - **Optional per-skill symlinks (macOS / Linux / Windows with symlink privilege):** Only if your Codex client resolves relative links through symlink realpaths; always test from a separate project that `<ROOT>/docs/harness/README.md`, `<ROOT>/agents/tris-verifier.md`, and `<ROOT>/scripts/trisstack_doctor.mjs` resolve cleanly.
- **Update:**
  ```bash
  git -C ~/.local/share/trisstack pull --ff-only
  ```
  Start a new Codex session after pulling. Because the pointer skill references `<ROOT>` directly, no skill re-copying is needed.
- **Invoke:**
  - **Codex CLI:** Use `/skills`, `$trisstack` (with the pointer skill above), or `$tris-help` / `$setup-trisstack` / `$tris-mode` when per-skill symlinks are verified (do not assume bare `/tris-mode` is a built-in CLI slash command).
  - **Codex App:** Select `trisstack` (or the linked skill) from the session skill picker, or use explicit-path mode directly against `<ROOT>`.
  - **CLI and App qualification:** Track Codex CLI and Codex App verification separately; discovery passing in one does not prove the other.
- **No silent `AGENTS.md` edits:** Never modify a target project's `AGENTS.md` just to install TrisStack. If the operator wants always-on guidance, propose a concise pointer to `<ROOT>/docs/harness/codex.md` and `<ROOT>/rules/AGENTS.md` and wait for approval.

## Tool, Subagent, and Isolation Mapping

| TrisStack / Antigravity term | Codex equivalent |
|---|---|
| `read_file` / `write_file` / `edit_file` / `run_command` | Codex shell/file/patch tools (respecting sandbox mode) |
| `invoke_subagent` | Codex subagent tool if enabled in the session, or an independent fresh `codex exec` / new thread for Strict verification |
| `agents/tris-*.md` | **Role reference Markdown**, not auto-registered Codex TOML agents. Instruct the fresh verifier/architect/auditor thread to read `<ROOT>/agents/<role>.md`, `<ROOT>/skills/tris-mode/worker.md`, and `<ROOT>/skills/tris-mode/SKILL.md`. |
| `Workspace: "share"` or `"branch"` | Explicit `git worktree add` per writer; Codex does not automatically create per-worker worktrees. |
| `Workspace: "inherit"` (read-only) | Read-only sandbox (`-s read-only`) + pre/post fixture manifest or `git status` verification. |
| `ask_question` | Codex user-input prompt if interactive, otherwise halt and ask in plain text before irreversible actions. |
| `native_swarm`, `swarm_pane`, `plan.json`, `open_board`, `#seq`, `swarm_wait`, `swarm{action:"models"}` | **Not present in Codex.** Skip with a one-line note (`Skipped in Codex: native swarm board; using direct thread/subagent receipts.`) and use the operator/session's configured model. |
| Project verify skill | `<project>/.agents/skills/verify-<app>/SKILL.md`. |

## Strict State, Manual Resume, and Smoke Check

- **Strict state path:** Use an operator-supplied persistent run directory or `<target-workspace>/.trisstack/runs/r-<uuid>/tris-state.md` per [state-schema.md](../../skills/tris-mode/references/state-schema.md). Never write into `~/.gemini` or into a read-only sandbox; if no writable state path is available, report Strict persistence `BLOCKED`.
- **Manual resume:** Codex does not run Antigravity `hooks.json`. On resume or compaction, manually read: (1) operator goal, (2) pinned `tris-state.md`, (3) active playbook, (4) open blockers, and (5) exact tested commit SHA.
- **Verify package contract:**
  ```bash
  node ~/.local/share/trisstack/scripts/trisstack_doctor.mjs --harness codex --json
  ```
  Verify from a separate target project that Codex can read `<ROOT>/skills/tris-mode/worker.md`, `<ROOT>/agents/tris-verifier.md`, and execute the doctor command.
