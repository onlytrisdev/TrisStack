# Capture Analysis

Analyze an existing dump, profile, or trace without changing the product or collecting live data. Follow [tris-mode](../SKILL.md).

1. **Preserve and identify.** Keep the original immutable, hash it, and analyze read-only or from a restricted copy. Record the captured build SHA, module and symbol identity (such as build ID or GUID/age), runtime/OS/architecture, workload, capture window, and sampling mode. Mark absent metadata explicitly; never use nearby-build symbols as a match.
2. **Make it queryable.** Convert or index a copy with the matching symbol set. Record the input digest, tool/version, commands, filters, and output location. Preserve secret/PII redaction in exports, queries, receipts, and reports; never publish raw memory or payloads.
3. **Follow the relevant evidence chain.**
   - **CPU:** Rank hot samples, expand their call trees, and separate self from inclusive cost using the sample denominator and time window.
   - **Heap:** Trace retained objects through their retainer paths to GC roots; distinguish retained size from allocation volume and a snapshot from growth.
   - **Stall/deadlock:** Inspect thread states and frames, identify wait objects and their owners, and follow the wait chain. Report a deadlock only when the capture establishes the cycle or equivalent proof.
4. **Bound attribution.** Report exact reproducible queries, frames/symbols/source lines where available, and what the capture does not identify. Missing symbols or a missing baseline control makes causal attribution hypothesis only. Do not mutate code or request live probes when the capture already answers the question.

**Verdict:** Answered when the redacted evidence chain supports the stated conclusion. Otherwise report hypothesis only or blocked, with the missing identity, control, or evidence named.
