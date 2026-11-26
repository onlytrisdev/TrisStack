---
name: principle-fail-closed-at-trust-boundaries
description: "Apply when implementing authentication, authorization, tenant isolation, webhook signatures, or policy checks. Default-deny on every missing, malformed, ambiguous, or errored trust check."
disable-model-invocation: true
---

# Fail Closed at Trust Boundaries

## Rule
Every trust boundary—authentication, authorization, tenant isolation, signature verification, outbound target validation, and secret loading—must default-deny. Missing, expired, malformed, unverified, or errored checks must reject before handler execution; never fall back to default access. Read full `## Verification Criterion` before sign-off.

## Engineering Rationale
Trust boundaries protect security invariants where any permissive fallback turns outages, ambiguous headers, or tri-state policy results (`Allow` / `Deny` / `Indeterminate`) into privilege escalation or cross-tenant exposure. Missing, `null`, or empty tenant identifiers must reject immediately—never degrade to a wildcard or default tenant.

Isolate trust enforcement in middleware, filter, or `Authorizer` port gates executed via early-return guards before domain dispatch. When multiple mandatory gates apply to one entrypoint, dispatch only when **all** mandatory gates return explicit `Allow` for the exact verified `(principal, tenant, action, resource)` tuple bound to the dispatched handler invocation (`gate1.tuple == gate2.tuple == dispatch.tuple`, never dispatching for a mismatched resource or action); `Deny`, `Indeterminate`, missing decisions, unrecognized outcomes, or thrown exceptions must never dispatch.

Enforce server-derived principal and tenant scoping across all reads, creates, updates, bulk writes, and cross-record foreign-key relations for tenant-owned tables (explicitly classifying shared non-tenant tables separately; never trust caller-supplied `tenant_id`, `role`, or untrusted `X-Forwarded-*` headers). For webhooks, include both the timestamp and the deduplication event ID/nonce inside the signed payload (or derive the deduplication key from authenticated payload data), compare HMAC signatures in constant time, and enforce atomic deduplication (or idempotent state guards) inside the replay window so concurrent duplicate deliveries or mutated unsigned headers cannot double-apply effects. On outbound fetchers, validate normalized target URLs/IPs against an explicit allow-list and enforce the same policy at the actual connected destination—disabling redirects or re-validating every redirect hop.

Across stacks: verify signatures with `hmac.compare_digest` and explicit middleware/dependency guards (Python 3.14), `crypto.timingSafeEqual` and typed auth middleware (TypeScript/Node.js), unexported verified principal contexts and explicit middleware rejection (Go), `hash_equals` and strict route gates (PHP 8.3+), or filter/policy attributes defaulting to deny (Java 17/C#).

## Violation Smell
- Catching an authorization, signature, or token-verification exception and continuing with a guest, anonymous, or fallback principal.
- Using blocklists instead of explicit allow-lists for permissions, routes, or outbound hosts, or omitting a default-deny final branch in policy switches.
- Trusting client-supplied `user_id`, `tenant_id`, `is_admin`, or unverified proxy headers, or following outbound HTTP redirects without re-checking the target allow-list.

## Verification Criterion
- **Static / Structural Check**: Reconcile the full inventory of registered HTTP routes, RPC methods, and async job entrypoints against the security policy registry; every entrypoint must either declare an explicit `public` exemption or enforce mandatory pre-dispatch gates, and unclassified routes or silent `catch` blocks around security checks must fail the build/audit.
- **Failure Semantics & Transport Matrix**: Startup aborts immediately when required signing keys or secrets are missing; HTTP maps missing/invalid credentials to `401`, policy denial/`Indeterminate`/cross-tenant mismatch to `403`, and JWKS timeouts, corrupt auth-cache entries, or policy-store `5xx` outages to `401`/`403`/`503` per contract without dispatching; RPC/async jobs reject or dead-letter per contract with **0** domain handler invocations.
- **Executable Proof**: Dispatcher-level tests verify (a) one valid `Allow` case invokes the handler once with server-derived principal/tenant across read, list, create, and bulk write paths; (b) on a two-mandatory-gate entrypoint, `Allow(A), Allow(A), dispatch(A)` for matching `(principal, tenant, action, resource)` tuple `A` dispatches once, while testing **both orderings** `(Allow, X)` and `(X, Allow)` for `X` in `{Deny, Indeterminate, missing decision, thrown exception}`, returning two `Allow` results for mismatched tuples, or `Allow(A), Allow(A), dispatch(B)` (same principal, tenant, and action, `A != B`) produces **0** handler invocations; (c) negative cases (unclassified route, missing/expired/tampered token, unknown action, policy-store exception/timeout, corrupt cache, missing/cross-tenant ID, and allowed-to-disallowed outbound redirects) record **0** handler invocations, **0** disallowed second connections, and structured reason-coded audit logs containing zero credentials or sensitive payloads; and (d) for webhooks with fresh unseen event IDs, both invalid HMAC inside the replay window and valid HMAC with an out-of-window timestamp reject before dispatch with **0** handler calls and **0** committed effects, while sending two concurrent identical valid signed webhooks—or changing only unsigned header metadata—commits total business effects **== 1**.

- **Related**: `backend-engineering`, `principle-validate-once-at-ingress`, `principle-exhaust-every-truth-table-case`, `adversarial-review`, `red-green-tdd`, `security-and-auth-audit` (optional playbook when installed).
