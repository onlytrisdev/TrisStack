---
name: principle-assert-observable-contracts
description: "Apply when writing, modifying, or reviewing tests. Drive code through public boundaries and assert observable contracts so targeted behavioral breaks fail and internal refactors stay green."
disable-model-invocation: true
---

# Test Behavior, Not Implementation

## Rule

Assert only what callers and external boundaries observe through public ports: return payloads, typed errors/status codes, persisted state read back via public queries, and outbound collaborator effects. Judge each test by its target contract clause: (1) mutating the clause that test claims to cover MUST fail its assertion; (2) refactoring private internals while preserving external behavior MUST keep it green. Drive public entrypoints with concrete, requirement-derived expectations—never mock private helpers or compute expected values with the unit under test. Pair negative assertions with a same-observer positive or sentinel check, and assert error types/codes callers branch on, not prose.

## Engineering Rationale

Implementation-pinned tests fail during safe internal restructures, creating maintenance drag without catching real defects. Conversely, mocked-internal or tautological tests stay green when wiring, persistence constraints, serialization, or boundary semantics break. External port doubles (such as an in-memory store or fake HTTP transport) isolate service-level contracts cleanly, whereas patching private helpers or asserting internal call order locks tests to transient design details. Fakes prove port semantics only: SQL bindings, transaction commits, storage constraints, and serialization require testing through the real adapter or encoder.

Testing each test against a targeted contract-breaking mutation and a behavior-preserving refactor provides concrete evidence against silent false passes and brittle failures for those probed changes. For two-branch guards, comparing valid inputs that differ only on the guard condition—and confirming a disabled guard trips the negative assertion—prevents false greens from unrelated early rejections; for absolute prohibitions with no valid trigger, a fault-injected sentinel through the same port proves the observer is wired. Where an operation's contract spans transactional effects or duplicate delivery, asserting post-commit state and repeated boundary calls exposes non-idempotent side effects invisible to single-call happy paths.

## Violation Smell

- **Over-mocked persistence & boundary theater**: Claiming SQL binding, transaction commit, constraint, or serialization coverage from tests backed only by mocked repositories or in-memory fakes instead of the real adapter and post-serializer output.
- **Tautological expectations**: Computing expected results via the unit under test (`expected = service.calculate(x)`) or asserting fields on an unexercised fixture built inside the test itself.
- **Prose-coupled error assertions**: Matching unstable error message wording instead of the structured error class, status code, or machine-readable error code callers branch on.
- **Unwired negative assertions**: Asserting that a side effect never occurred without verifying the same observer catches an enabled branch or fault-injected sentinel, or testing a negative input that fails earlier before reaching the guard.
- **Python 3.14**: Using `unittest.mock.patch` (directly or via shared fixtures) on private helpers (`_calculate_fee`) with `assert_called_once_with(...)`, or matching `str(exc)` prose instead of asserting the raised exception class (`InsufficientBalanceError`, `ValidationError`) or HTTP status.
- **TypeScript / Node.js**: Spying on private members via `(svc as unknown as { _step: ... })` or checking substring error text instead of HTTP status, problem-detail error code, or discriminated union tag.
- **Go**: Exporting unexported helpers solely for tests, asserting mock-repository call sequence instead of verifying persisted rows in a real/test SQL adapter from a fresh query, or comparing `err.Error()` strings rather than `errors.Is` / `errors.As`.
- **PHP 8.3+**: Invoking `ReflectionMethod::setAccessible(true)` to test private methods or mocking PDO internals instead of verifying committed storage state and typed domain exceptions/enums.
- **Java / C#**: Verifying internal choreography (`verify(helper, times(1)).stepOne()`, strict `Moq` `Sequence`) or inspecting unpersisted entities before transaction commit instead of asserting committed state and typed exceptions (`DomainException`).

## Verification Criterion

Audit every added or modified test against four deterministic checks before marking work complete:

1. **Public Boundary, Adapter Scope & Independent Expectation**: Every test exercises a public entrypoint or external port with concrete inputs and specification-derived expected outputs—zero calls to the unit under test to compute expected values and zero assertions on unexercised test-fixture fields. Claims of SQL binding, commit, constraint, or serialization behavior MUST run through the real adapter/serializer and read back across an independent query or decoded wire payload (in-memory fakes substantiate port-level behavior only). For operations with transactional or duplicate-delivery contracts, cite the test IDs verifying rollback and repeated-call outcomes; for pure stateless logic, mark `N/A — pure function, no I/O`.
2. **Private-Internal Isolation Across Setup & Helpers**: Trace not only the test diff but also reused fixtures, auto-setup hooks, and shared helpers; confirm zero patches, spies, reflection hooks, or visibility-widening exports target private internals (external-port doubles are permitted only when classified as boundary ports).
3. **Structured Error & Guard-Observability Pairing**: Error tests assert typed exception classes, discriminated codes, `errors.Is`/`errors.As`, or HTTP/RPC status contracts rather than prose strings. For two-branch guards, verify two valid inputs differing only on the guard condition produce distinct public outcomes and disabling the guard fails the negative assertion; for absolute prohibitions, confirm a fault-injected sentinel emitted through the same port trips the negative assertion.
4. **Executed Dual-Mutation Gate**: Record the exact command, target test ID, executed test count (`>= 1`, non-skipped), and outcomes across three runs of the same test: (a) baseline **PASS**, (b) targeted contract-clause mutation **FAIL at the expected assertion** (not a compile, collection, or fixture failure), and (c) behavior-preserving internal refactor **PASS**. Static review cannot substitute for execution—missing any run marks the check `INCONCLUSIVE` / unverified. (Optionally pair with **`principle-verify-executed-behavior`**, or sibling workflow skills and verifier agents when installed in the runtime.)
