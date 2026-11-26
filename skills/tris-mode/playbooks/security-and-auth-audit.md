# Security and Auth Audit

## 1. Scope and evidence

1. Use [tris-mode](../SKILL.md) for shared gates. Limit the audit to defensive review and controlled negative checks on the owned target.
2. Reconcile HTTP, RPC, queue, and outbound surfaces against independent adapter and route inventories. Pin (surface_id, variant, case_id), the expected transport outcome, and an allow control for each variant. An absent required native SDK is BLOCKED/NOT RUN. Use N/A only for scope proven absent.

## 2. Check each boundary

| Boundary | Invariant and observable check |
|---|---|
| Startup and liveness | Missing, empty, or weak signing configuration (decoded HMAC <32 B or asymmetric key below policy) exits nonzero with CONFIG_ERROR before listen, with no HTTP oracle. With the DB down, public /healthz/live returns 200 and makes zero DB calls. Unclassified routes and empty mandatory gate sets deny even authenticated callers. Pin queue ACK or DLQ behavior and assert zero protected consumer calls on reject. |
| Token and verifier | Allowlist algorithms and matching key types. Reject none, unsupported crit, oversized tokens, malformed or noncanonical base64url, unknown keys, and unsafe key selection. Compare MACs in constant time. Require own-data exp, iat, nbf, iss, aud, sub, and tenant_id. Pin issuer, audience, max age, and skew <=300s. Reject `now >= exp+skew`, `now-iat > maxAge+skew`, `now+skew < nbf`, or `iat-skew > now`. Check revocation on the authoritative primary without stale fallback. Malformed, invalid, or revoked = 401. JWKS timeout, corrupt cache, or revocation/policy dependency error = VERIFIER_UNAVAILABLE with pinned 401/403/503, before healthy policy denial. |
| Dispatch | Require every member of a nonempty mandatory gate set to return Allow for the same immutable tuple actually dispatched. Missing, indeterminate, denied, or mismatched decisions fail closed. A healthy role denial is INSUFFICIENT_ROLE. Assert Allow(A) dispatches A once; trying B with the same decisions, or using empty or disagreeing gates, calls no protected handler and writes nothing to DB or outbox. |
| Tenant | Derive actor and tenant from verified credentials. Ignore client tenant for create, INSERT, and enqueue. Scope reads, updates, deletes, exports, and jobs by verified tenant; enforce RLS too. HMAC-bind opaque cursors to tenant. Missing or foreign scope returns uniform 403/404 with zero cross-tenant reads or writes. Check foreign IDs and cursors, and read back the verified tenant on create and enqueue despite conflicting input. |
| Input and browser | Bound byte size (413) and depth. Reject invalid UTF-8 (400), unsafe keys, prototypes, accessors, and out-of-range integers. Parse own-data fields once, validate actual byte-buffer slots, prevent check/use drift, and use safe deserializers. Bind SQL parameters and allowlist sort fields. Require SameSite plus CSRF token or Origin checks. Assert each rejection at the boundary. |
| Outbound | Allowlist HTTPS and resolve DNS once per hop. Normalize IPv4-mapped addresses, reject disallowed CIDRs, and pin the socket to the accepted IP while retaining the original hostname for TLS/SNI. Disable redirects or revalidate every hop. On rejection assert zero blocked-peer dials (redirect case: one allowed-origin dial); include a successful pinned HTTPS/SNI control. |

## Check durable effects and recovery

- **Webhook:** Verify provider-framed HMAC over timestamp, event ID, and raw body. Enforce the replay window before processing. Commit unique (provider, event ID), business mutation, and outbox in one local transaction, or require durable downstream deduplication for remote effects. Bad or expired signatures on a clean store add zero effects. First valid event adds one; sequential, concurrent, and post-crash replay add zero. Failure between dedup and commit rolls both back; retry adds one without bypassing signature or replay checks.
- **Provisioning:** Fail between external grant and local commit. Roll back local writes atomically and compensate or reconcile external grants idempotently. Inspect the provider after restart: zero usable orphans.
- **Revocation and rotation:** Do not report revocation success before durable commit. Deny indeterminate outcomes until reconciled. Check pre-commit, indeterminate, and committed cases across restart using an unaffected allow control. A committed deny survives failure. Keep valid verification keys until atomic cutover; failed rotation preserves verification, and zero valid keys blocks boot.
- **Evidence hygiene:** Allowlist error, log, and state fields (including Problem Details). Redact tokens, cookies, API keys, PEMs, DSNs, and PII before serialization or persistence. Require zero plaintext findings in scanned scope and zero silent catches.

## Pass gate

Require zero unclassified routes and an empty required-minus-verified set, including allow controls and the effect, outage, and rollback checks above. Complete adversarial cases 1-6, pass audit on changed code or config (otherwise prove N/A), and obtain independent verification on the exact target SHA. Report matrix/test IDs, command, cwd, counts, exit, observed allow/deny and effect results, recovery evidence, and uncovered cases. No PASS with open blockers. Verdict precedence: FAIL > BLOCKED > UNVERIFIED > PASS.
