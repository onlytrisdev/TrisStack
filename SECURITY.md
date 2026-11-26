# Security Policy

## Scope

TrisStack executes local lifecycle hooks (`scripts/trisstack_hook.mjs`) and bundled Node.js CLI utilities (`scripts/trisstack_doctor.mjs`, `scripts/decision_log.mjs`, `scripts/worktree_audit.mjs`, `scripts/statechart_render.mjs`). Security reports covering any of the following are in scope:

- Path traversal or unsafe symlink/reparse-point handling in `scripts/trisstack_hook.mjs` or bundled CLI scripts.
- Command injection, unintended file writes, or unbounded memory/CPU consumption in hook execution.
- Secret or PII leakage in hook diagnostics (`stderr`) or state-restoration prompts.

## Reporting a Vulnerability

Please do **not** open a public GitHub issue for an undisclosed security vulnerability.

1. Use **GitHub Private Vulnerability Reporting** (Security -> Advisories -> Report a vulnerability) on this repository if enabled, or contact the maintainer privately.
2. Include the affected file path, minimal reproduction steps, and observed vs. expected behavior.
3. Avoid attaching real credentials, private keys, or unredacted transcripts.
