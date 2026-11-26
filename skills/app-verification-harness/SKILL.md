---
name: app-verification-harness
description: Generate and exercise a project-local skill that verifies an application's real user journeys from clean state.
disable-model-invocation: true
---

# Build a verification harness

## Interview the repository

Pick one app and its actual target environment. Trace a shipped entrypoint, not a demo. Read launch manifests, migrations, seeders, route or command registrations, and existing automation. Establish:

- Which surfaces users enter through; which command launches the intended build against a new data directory; which authenticated or user-visible operation first succeeds when it is actually usable. An open socket is not readiness.
- Which existing driver already reaches that surface without replacing the app. Otherwise use Playwright/CDP for a browser UI, an isolated PTY for an interactive CLI (subprocess for batch), or real HTTP for an API. Identify where to observe DOM, screenshots, transcripts, logs, and persisted DB or file effects.
- Which mutable resources need a run ID: profile, port, DB/schema, files, credentials, containers. Discover how to attribute each to this instance. Stop if isolation from shared data cannot be established.

Ask only for facts the repository cannot supply, such as access to a target device. Do not guess credentials or silently substitute a host demo.

## Generate the project-local skill

Resolve `<projectSkillRoot>` in the target workspace using the active [harness adapter](../../docs/harness/README.md). Default to `.agents/skills/`; use `.claude/skills/` or `.cursor/skills/` where the adapter specifies it. Preserve any existing project verification skill path.

Write `<projectSkillRoot>/verify-<app>/SKILL.md` with concrete commands, working directories, expected signals and these sections:

| Section | Required behavior |
|---|---|
| Launch | Allocate disposable state and a separate durable evidence directory. Initialize clean data, apply migrations, seed minimum prerequisites, launch, and poll the usable operation with a deadline. Record owned resource IDs and the teardown command, including on partial startup. |
| Doctor | Read only. Match expected build/version, verify listener ownership against the launched PID/container where applicable, and check auth as the intended principal without exposing secrets. On mismatch, stop before driving. |
| Drive | Use stable role/name, data-testid, route, or CLI flag handles. Wait for named state transitions, not sleeps or blind coordinates. Exercise the same public entry as the user. |
| Evidence | Capture the action, observable before/after state and expected side effects under one run ID. For a write API, pair the real HTTP exchange with an independent DB/file read keyed to that request. A dry run, success banner or exit code alone does not establish persistence. Redact secrets. |
| Cleanup | Kill only owned PIDs/containers after rechecking identity; remove only this run's disposable state. Never kill by port or name alone. Keep proof artifacts outside the teardown scope. |
| Helpers | Supply executable helpers where needed. Document each invocation, inputs, outputs, exit status and ownership assumptions; run it as documented. |

Check the Markdown and relative links. Parse the YAML frontmatter and require a nonempty `name` matching `verify-<app>` and a nonempty `description`. Separately, check whether the live host discovers the skill through its adapter. For explicit-path use, confirm access and report discovery as not applicable. Report untested discovery separately. Neither syntax validity nor discovery proves app behavior. See the [worked feature-map example](references/feature-map-example.md).

Beside that skill, seed `features/README.md` as an index and one file per feature for 3-5 top user-facing journeys. Choose by user impact, not ease of automation. Each map must specify **Sub-features**, **User entry path**, **Driving recipe**, **Expected observable end state & side effects**, and **Gotchas**. Include prerequisites and discriminating assertions. If a journey fails, record the failing step; never weaken the journey to pass.

## Handoff gate

The behavioral gate is mandatory on every host. Execute Launch -> Doctor -> Drive one mapped feature against the running app -> capture evidence -> Cleanup. Run Cleanup after **every failed end-to-end proof iteration** too, including partial launch. Before retrying, verify owned processes exited and their ports were released; stop if ownership or teardown is uncertain. Reopen the evidence after teardown and verify it shows this run's action and resulting state; confirm owned resources are gone. Report the feature, environment, observed result and surviving artifact locations. If blocked, name the first unexecuted step; do not hand off as verified. For a host stand-in, enumerate the target-only steps still unverified.

Maintenance playbook: [verification map audit](../tris-mode/playbooks/verification-map-audit.md).
