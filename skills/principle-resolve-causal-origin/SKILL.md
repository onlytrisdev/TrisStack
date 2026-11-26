---
name: principle-resolve-causal-origin
description: "Apply when debugging defects or unexpected state. Trace each symptom back to the first broken decision or invariant violation and fix it there; a guard is a fix only when the state is legitimate at that boundary."
disable-model-invocation: true
---

# Fix Root Causes

## Rule

Fix the causal origin, not the symptom. Trace each failure to the upstream event or unsynchronized interaction that broke the invariant, and repair it there.

1. **Reproduce first**: Reproduce on unmodified logic (recorded diagnostic-only edits allowed) to separate origin from observer.
2. **Classify fault**: Validate ingress and reject contract violations (**principle-validate-once-at-ingress**); handle operational failures at the observing boundary; never mask illegal internal state.
3. **Lock and escalate**: Fix sibling sites, enforce a structural check (**principle-prevent-recurrence-structurally**), and if 2 behavioral fixes sharing a premise fail the same gate, stop before attempt 3, log `Open Blockers` in `tris-state.md`, and run a discriminating check (**principle-falsify-failed-assumptions**).

## Engineering Rationale

Every runtime fault belongs to one of three distinct classes: (1) **boundary contract violations** (malformed or unauthorized external input), which must validate and fail closed at ingress; (2) **expected operational or dependency failures** (client disconnect, disk full, downstream timeout on valid input), which must fail cleanly at the observing boundary without reporting success; or (3) **internal invariant violations** caused by a broken upstream producer or unsynchronized concurrent interaction.

Adding a downstream null guard, fallback value, broad exception catch, or blind retry around an internal invariant violation masks the broken producer and converts loud crashes into silent data corruption, split-brain writes, or masked security bypasses. Halting before attempt 3 when two behavioral fixes fail the same gate prevents piling ad-hoc patches onto a false diagnosis.

## Violation Smell

- **Internal symptom masking**: Inserting `if x is None: return`, silent default fallbacks (`?? 0`), or clamped values deep inside domain helpers to silence crashes caused by broken callers.
- **Broad exception swallowing**: Catching base error types (`Exception`, `Throwable`, `Error`) and returning empty lists, `null`, or HTTP `200` instead of failing cleanly or propagating typed errors.
- **Blind retry wrapping over concurrency defects**: Adding a retry loop or sleep around a race condition, stale cache read, or non-atomic read-modify-write instead of fixing missing transaction atomicity, version-checked conditional updates, or database unique constraints.
- **Unchecked conditional update**: Using `WHERE version = ?` without incrementing `version` in the same statement or asserting `affected_rows == 1`, letting concurrent second writes silently report success.
- **Single-instance patching**: Fixing one broken handler while leaving identical sibling call sites, deserializers, or timezone/encoding conversions broken elsewhere.
- **Unvalidated domain construction**: Permitting partial or invalid objects to be instantiated and scattering defensive `null`/type checks across downstream consumers instead of enforcing invariants in the constructor or factory.

### Stack-Specific Symptom Masks vs. Root Fixes

| Runtime Stack | Symptom-Masking Smell | Root-Cause Fix |
|---|---|---|
| **Python 3.14+** | `except Exception: return None` on `KeyError`/`ValueError` | Fix the upstream deserializer or boundary validator and propagate typed exceptions |
| **TypeScript / Node.js** | `as TargetType` or `payload?.id ?? ""` downstream | Validate unknown ingress payloads at the boundary with runtime schema checks and reject contract violations |
| **Go** | `if req == nil { return nil }` inside an internal helper | Fix the caller ignoring constructor errors or passing uninitialized pointers; reject `nil` at public entry |
| **PHP 8.3+** | `@` suppression, `catch (Throwable)` returning `[]`, or `?? 0` for a broken SQL alias | Fix the SQL projection/query alias and enforce typed domain errors |
| **Java / C#** | Catching `NullPointerException`/`NullReferenceException` or adding a 3x retry loop over a race | Update `SET version = version + 1 ... WHERE version = ?`, fail on `affected_rows != 1`, and test concurrent writers so one wins and one conflicts |

## Verification Criterion

A defect fix passes this principle only when all 6 conditions hold:

1. **Pre-fix baseline evidence**: Record equivalent runs showing that the same defect-specific assertion fails on unmodified behavior and passes after the fix; recorded diagnostic-only edits are permitted before the behavioral patch, while races use controlled schedules/barriers or invariant-level reproducers (if neither reproduces the failure, record verification as blocked rather than passing).
2. **Causal origin and 3-class classification**: Notes name the violated predicate, upstream event(s) or multi-location interleaving that broke it, a trace/test separating origin from first observer, and classification as boundary contract violation, operational failure (verified not to report success), or internal invariant violation.
3. **Zero internal symptom masks**: The diff introduces no broad `catch`/swallow blocks, silent defaults, forced casts, or blind retry wrappers around illegal internal state.
4. **Sibling sweep with disposition**: Search command, scope, and per-match disposition (`fixed` / `unaffected` + rationale) are recorded, and every independent path is tested or proven to traverse the tested path.
5. **Enforced structural check**: A database constraint, type rule, lint rule, or invariant check prevents recurrence and demonstrates both rejection of the violating input/interleaving and preservation of valid cases.
6. **Premise escalation**: If 2 behavioral fixes (excluding diagnostic-only edits) sharing a premise fail the same gate, attempt 3 is blocked until `Open Blockers` in `tris-state.md` logs the gate, attempt IDs, shared premise, contradicting evidence, and a resolving discriminating test.
