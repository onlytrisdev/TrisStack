## Summary
- What changed and why?

## Verification
- [ ] `node scripts/trisstack_doctor.mjs --skip-live-install --json` (`ok: true`, exit `0`)
- [ ] Bundled CLI smoke checks pass (`decision_log.mjs`, `worktree_audit.mjs`, `statechart_render.mjs`)
- [ ] No hardcoded local paths, secrets, or files > `12 KiB` in `skills/`
