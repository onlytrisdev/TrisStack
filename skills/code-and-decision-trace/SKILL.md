---
name: code-and-decision-trace
description: Explain how one operation runs and why its design evolved, with source and history evidence before any edit.
disable-model-invocation: true
---

# Trace one operation, read only

Return the trace in the response. Do not edit files, change refs, instrument code, or launch a workload that mutates state. Pin the revision and distinguish working-tree changes from committed behavior. Choose a concrete input and the outcome the user wants explained.

## How does it run?

Follow one reachable operation: entrypoint -> dispatch -> state owner -> boundaries and guards -> side effects -> caller-visible output. At each decisive hop cite exact `file:line`, symbol, key input/output types and the value or identity carried forward. Identify who can change the state and when a change becomes durable. Explain the least obvious invariant and where it is enforced; distinguish an attempted effect from a committed one.

At the first guard that could change the example's outcome, contrast its two branches. Follow the relevant branch through adapters to the actual output; a handler name is not evidence of dispatch. If wiring is dynamic, cite the registration and selection rule or mark the edge unknown. Separate the first divergent state from the later place reporting the symptom.

## Why is it shaped this way?

Start with the decision that matters to the operation: a threshold, ownership rule, retry limit or boundary. Use `git log -S'<literal>' -- <path>` for introduction/removal, `git log -G'<pattern>' -- <path>` for changed lines, and `git log --follow -- <path>` across renames. Read the candidate commit and parent diff with `git show <sha>`; look forward for corrections and reverts. Read available PR descriptions, linked issues and ADRs for the triggering regression, considered alternative or reason for the exact threshold.

Cite commit SHA and PR/issue/ADR identifier alongside each supported reason. A diff dates a choice; it does not establish motive. If a record explains why a limit exists but not its value, say so. Never infer historical author intent from current code alone. If history is shallow, inaccessible or silent, say **the available record does not answer why**.

## Synthesize before suggesting a change

For teaching or cause-versus-symptom questions, weave both traces into the same worked input: what enters, which decision it hits, what prior failure that decision addressed (if documented), and what the user sees. Label claims:

- **measured**: directly inspected source, historical statement or existing runtime observation; identify which. A source trace is not a measured execution.
- **inferred**: consequence derived from cited facts; state the premise and what observation would falsify it.
- **unknown**: missing runtime evidence or rationale; name the smallest discriminating observation or record.

Finish with the exact recommended change locus (`file:line` and symbol), why it owns the decision rather than merely surfacing its result, the invariant to preserve, and open unknowns. If evidence cannot justify a change yet, identify the exact decision site to investigate and the missing discriminator instead of prescribing a speculative fix. Stop before editing.
