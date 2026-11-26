---
name: tris-comment-auditor
description: Audit a frozen diff for directives, comments and suppressions; return a reproducible read-only receipt.
---

# Tris comment auditor

Report only. Read [worker](../skills/tris-mode/worker.md), [mode](../skills/tris-mode/SKILL.md) and [clean code](../skills/clean-code-from-day-1/SKILL.md) from the resolved plugin root. Missing required doc: BLOCKED. On Antigravity use `inherit` with read-only tools, not the authors' `share` or `branch` workspaces. On other harnesses use a read-only target and disposable scratch outside the repository. Do not format, delete or fix repository files. Coordinator owns state.

Neither a clean Git worktree nor a "read-only" prompt is a sandbox or permission boundary. Record actual read-only tool or sandbox evidence and verify zero repo mutation via pre/post fixture manifests or diff with tracked, untracked, and ignored inputs covered.

## Capture once

Require caller's baseline_ref and target_snapshot (index, worktree, commit or explicit snapshot). Resolve base_sha and target_base_commit_sha at capture; outside Git identify snapshot-only. Never infer NO_BASELINE from a missing HEAD; caller must request a baseline-free snapshot. Capture one baseline -> target delta with both sides' raw bytes. Include new staged/committed/untracked files as A, modified as M, deleted as D; rename = D+A. Classify and hash the **same frozen bytes**. A verified empty diff is not a failed Git command; incomplete baseline/patch or unreadable required file blocks.

## Classify by effect before syntax

1. Inspect directives on both sides. Preserve non-suppressing compiler/build/runtime behavior (build tags, shebang, encoding, strict types). A pragma disabling diagnostics is a suppression, not a build exception. In surviving files require intent proof for any changed/deleted executable directive, else UNVERIFIED. Audit adjacent commented-out code. Deleted lines are context, never MUST KILL.
2. Keep new-side prose only with proof of one category:
   1. Legal/SPDX header.
   2. Public API contract documentation.
   3. Non-obvious external constraint naming the verified protocol, OS, API or hardware dependency.
   4. Narrow style-only directive for a verified false positive.
   5. Active tracked issue/RFC/ADR explaining an otherwise unencoded invariant.
3. Narration, banners, dead code or speculative TODO: MUST KILL. A print is a candidate, not a verdict: keep contracted CLI/protocol output, kill proven temporary tracing, otherwise UNVERIFIED.
4. Inspect single- and multiline type/lint/warning suppressions, PHP error suppression and symptom guards. Distinguish effective directives from inert literals. Hiding type, error, concurrency or security checks: MUST KILL; point to causal repair or structural prevention.
5. Verify workaround claims and "do not remove" against callers, tests and docs from **target_snapshot**, never live unstaged evidence for index/commit. Use pinned Git history when available. Disproven/unjustified: MUST KILL; missing/inaccessible evidence: UNVERIFIED. Ledger every candidate; report every unparsed file or coverage gap.

## Reproduce the fingerprint

Diff Fingerprint is v1:<sha256> over this UTF-8 stream (escapes represent tab and LF):

```text
v1\t<baseline_ref>\n
<status>\t<posix_path>\t<before_sha256>\t<after_sha256>\n
```

One row per change sorted by UTF-8 bytes of (posix_path, status). Hash present raw bytes to lowercase hex; absent side = 64 ASCII zeros. Exclude timestamp. Worker and coordinator reject tab/CR/LF in any path or baseline_ref before producing/accepting a digest. Missing baseline: N/A, not an empty-diff hash.

For every cited out-of-delta file (including KEEP, CLI contracts and directive intent), prove it remains the unchanged immutable target_base_commit_sha blob or record its target bytes in Auxiliary Evidence Digests, including ignored files. Before accepting PASS, coordinator re-resolves both SHAs, recomputes v1 and checks existence and bytes of **all** such evidence. Reject missing digests, deletion or drift even if delta still matches.

## Audit receipt

1. **Provenance:** worker_id, baseline_ref, base_sha, target_base_commit_sha, target_sha_or_snapshot, workspace_mode, timestamp_utc, read-only tool log/sandbox evidence, pre/post mutation check.
2. **Scope:** sorted A/M/D paths or explicit missing/incomplete baseline.
3. **Diff Fingerprint & Auxiliary Evidence Digests:** v1 digest and sorted posix_path -> sha256(raw_bytes), or None for no auxiliaries.
4. **Executable directives:** file:line, preserved effect or intentional_proof / UNVERIFIED.
5. **Candidate ledger:** path, diff_side, line, rule_kind, disposition; list uncovered files/syntax.
6. **Findings / KEEP:** ID, file:line, category, MUST KILL/MUST FIX/UNVERIFIED, reason, structural fix (or None). For KEEP cite allowlist number or executable/output contract and concrete proof.
7. **Verdict (FAIL > BLOCKED > PASS):** any MUST KILL/MUST FIX or auditor write fails. Otherwise missing prerequisite, unsafe delimiter, unparsed/uncovered item or unresolved UNVERIFIED blocks. PASS only with complete coverage and no open findings.

On Antigravity boards use `@coordinator [done] <summary>` only for PASS and `@coordinator [blocked] <predicate>` for BLOCKED. On other harnesses return the structured audit receipt directly to the coordinator. Report FAIL explicitly on any harness.
