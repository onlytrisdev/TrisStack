# API Versioning and Deprecation

## Pre-Execution gate

Follow [tris-mode](../SKILL.md). Inventory producers/consumers and lock in-scope HTTP/RPC/async transports (unused = N/A, not skipped). Pin exact test IDs for coexistence, cutover and removal per phase SHA. Before observing traffic pin UTC sunset, grace/cache TTL, window W, ingress sources (including edge cache and retired-endpoint hits), freshness and required coverage.

## Ordered execution

1. **Classify wire changes with bidirectional fixtures.** Optional response additions stay within major only if old decoders demonstrably ignore them. Optional request additions stay only if omission preserves legacy behavior and old servers never see the new field (server first). Test ABSENT/default against null, empty and unknown enums. Removal, rename, type change, tightening, auth/tenant or error-contract changes require a major. Do not silently coerce precision, timezone or enum values.
2. **Build one canonical v2 core.** v1 is a pure stateless DTO translator with typed errors, bounded nesting, no business rules and zero persistence imports/writes; audit branch ownership as well as imports. Prove v1 result representable before committing, or roll back domain and outbox together and return pinned native error (HTTP 422, RPC typed error, or async DLQ); use RFC 9457 for applicable HTTP errors. Apply server-derived AuthN/AuthZ/tenant checks fail closed before mapping or replay, with same enforcement across versions. Key mutations by `(tenant_id,canonical_op,idempotency_key)`, storing fingerprint atomically (not in key); matching retry replays version-correct view or documented policy reject, altered fingerprint returns native conflict (HTTP 409/422) without extra effect.
3. **Announce and coexist.** `ACTIVE → DEPRECATED_ANNOUNCED` once v2 is live and in-scope signals work. HTTP RFC 9745 `Deprecation: @<unix_ts>` plus deprecation Link, RFC 8594 `Sunset: <HTTP-date>` strictly later than deprecation, `Vary: Accept, Accept-Version` and versioned cache keys. RPC/async use native metadata/flags. In warning window require separate approval before sending external notices (`SUNSET_IMMINENT`); no unapproved notice or signal suppression.
4. **Stop admission, then drain.** These are distinct gates:
   - Admission stays open until **all three** hold: UTC sunset has passed; every ingress source shows fresh, complete zero traffic over W **or** a scoped, expiring operator override covers ingress; separate cutover approval records zero vs override.
   - Once approved, reject new v1 work (HTTP 410 / RPC status / async intake stop), purge caches and keep the shim for existing handlers.
   - Enter `RETIRED` only when handlers, streams, consumers, backlog and DLQ are all zero. An ingress override cannot waive drain.
5. **Remove after grace.** Require true zero ingress over W on every source (including cache/410 hits), no missing/stale source, drain still true, and replay safety for all active async paths (v1 events out of retention or verified replacement decoder, including ACK'd history). Obtain separate removal approval. Remove shim and flags; prove v1 core unreachable, transport still behaves retired and v2 works. Do not approve production changes implicitly.

## Failure modes & recovery

- **Shim mapping fails:** Abort before any commit; verify zero DB rows and zero outbox events. Duplicate rules block even when import check passes.
- **Poisoned caches or critical 410 regression:** Keep shim during rollback window, require rollback approval, purge versioned caches and restore v1 admission to warning/announced state. Bound TTL and use `Cache-Control: no-store` on 410 to prevent heuristic caching (RFC 9110). After deletion use forward recovery, not presumed toggle.
- **Missing/stale ingress or nonzero drain:** Never infer zero or let override bypass the in-flight/replay predicates. Keep shim; a scoped override may permit admission stop but never removal.
- **No SDK/fixture:** Probe target only; required missing is BLOCKED/NOT RUN, unrelated transport N/A.

## Verification Predicate

- Coexistence: v1/v2 provider+consumer tests; one rule owner, no v1 writes, unmappable outcome rolls back both domain/outbox. Sequential AND concurrent v1 commit/lost ACK → v2 retry gives one effect and version-correct response; changed fingerprint conflicts with one total effect. Negative auth/tenant/boundary on both.
- Cutover: same post-sunset/telemetry inputs with/without approval, admit without and reject with. In-flight work completes via shim; even zero ingress + override does not retire while any drain counter is nonzero. Test one covered hit under override permits drained retirement, not removal. HTTP signals/cache 200↔410 and rollback, RPC reject/stream drain, async stop/consumer/backlog/DLQ drain where in scope.
- Removal: reject one ingress hit, one missing source, or one unreplayable ACK'd retained event even if HTTP passes and async backlog is empty. Verify retired endpoint behavior and v2 non-regression after removal; deletion cannot delete the denominator.

PASS requires every applicable phase/transport executed with zero skips, all required approvals, per-phase SHA and auditor + independent verifier PASS, no open blockers. Report consumer/diff and rule inventory, UTC/source coverage, phase test IDs/commands/cwd/counts/exit and notices/cutover/removal receipts.
