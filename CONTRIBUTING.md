# Contributing to TrisStack

Contributions that sharpen engineering invariants, tighten verification gates, or reduce context overhead without weakening guarantees are welcome.

## Design Guidelines

1. **Keep skills crisp and bounded**: keep individual skill and playbook files under `12 KiB` and place language-specific code patterns in `references/` leaves rather than bloating `SKILL.md`.
2. **Preserve the 4-part rule structure**: core domain skills (`backend-engineering`, `formal-logic-and-invariants`, `clean-code-from-day-1`, `oop-and-domain-modeling`) and principles must retain explicit **Rule**, **Engineering Rationale**, **Violation Smell**, and **Verification Criterion** coverage.
3. **No personal paths or secrets**: never commit local user directories (`C:\Users\...`), credentials, or runtime session transcripts.

## Required Checks Before Opening a PR

Run the built-in doctor from the repository root:

```bash
node scripts/trisstack_doctor.mjs --skip-live-install --json
```

GitHub Actions CI automatically runs `trisstack_doctor.mjs` plus smoke tests for `decision_log.mjs`, `worktree_audit.mjs`, and `statechart_render.mjs` on both Linux and Windows.
