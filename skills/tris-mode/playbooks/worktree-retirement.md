# Worktree Retirement

Default to a read-only plan. Follow [tris-mode](../SKILL.md).

1. **Enumerate exact targets.** Run the read-only audit against the target repository (`node <pluginRoot>/scripts/worktree_audit.mjs --repo <target-repo-path> --json`) first; retain the inventory before proposing retirement. Cross-check it against `git worktree list --porcelain` (use `-z` for machine parsing). Resolve and inspect the absolute paths. Keep the primary, current, locked, or out-of-scope worktree; do not infer disposable status from its name.
2. **Verify each candidate.** Identify the true base branch from PR or branch history and confirm merge/PR status and that the work is preserved, including squash or rebase outcomes. Inspect staged, unstaged, untracked, and ignored files. Check owner and active processes/sessions. Unknown ownership, WIP, or unpreserved untracked/ignored data means keep.
3. **Propose, do not delete.** Report dry-run keep/retire decisions with exact paths, branches/SHAs, reasons, protected data, and estimated size. Obtain explicit approval for the exact retirement targets before acting; do not assume branch deletion is included.
4. **Recheck, retire, verify.** Reconfirm the approved path, SHA, contents, and inactivity immediately before using `git worktree remove <exact-path>` without force. If Git refuses or evidence changes, stop for that target. Never use a blind recursive fallback delete. Re-list with `git worktree list --porcelain`; report actual reclaimed space from before/after measurements, separating it from estimates and shared Git storage. If actual space cannot be isolated, report it as unknown.

**Done:** Dry-run ends with the keep/retire plan and no changes. Approved execution ends with verified removals, retained targets and reasons, and measured reclaimed space or an explicit measurement gap.
