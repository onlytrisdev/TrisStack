# PHP 8.3+: backend patterns

Use the [shared adapter contract and evidence](./multi-stack-patterns.md).

## Decode and construct without coercion

- Use declare(strict_types=1), but do not rely on it across call sites: a non-strict caller can coerce scalar parameters. At public factories that accept untrusted scalars, take mixed and check is_string/is_int before normalization or driver access. Reject bool, float and numeric strings for exact integer input.
- Bound bytes before json_decode. Decode as objects with JSON_THROW_ON_ERROR and bounded depth; require stdClass at the top level. Use explicit property presence checks and an allowed-key set; distinguish missing from null. Reject out-of-range integer tokens converted to float and malformed UTF-8; do not use substitute/ignore flags. Reject duplicate names before decode when forbidden. Use strlen for byte limits, not a character count.
- Use final readonly value objects with private constructors and validated factories. Restrict nested objects to immutable values or make defensive snapshots; readonly is not deep. Use integer minor units plus a currency allowlist. Define value equality over canonical contents, not PHP's object identity operator.
- Model closed states with enum/match or final tagged variants with PHPStan/Psalm enforcement. No fallback success in match. Keep root fields private and apply transitions only after building a valid candidate. Separate snapshot hydration from creation.
- Default-deny middleware; verify credentials and resource policy before protected work. Derive TenantId from the verified principal, not body data; scope all PDO queries. Inject narrow domain interfaces via readonly collaborators in final services.

## Owned PDO transaction

1. Require PDO::ERRMODE_EXCEPTION and reject an already-active caller transaction before changing it. Use the PostgreSQL connection you own for this attempt. Open the transaction, then set SERIALIZABLE inside it before statements when required by the invariant.
2. Bind values in the tenant-scoped CAS UPDATE. Check driver false returns explicitly, even where exceptions are expected. rowCount() === 1 permits outbox and receipt insert on the same connection; zero means typed optimistic conflict after rollback; multiple rows are a bug. Never synthesize a conflict from execute() returning false.
3. Commit only after all local work succeeds. Treat false commit as failure, not version +1. Inspect SQLSTATE (PDOException errorInfo or code) for confirmed 40001/40P01 abort; roll back as needed and retry the full closure with unchanged expected version. If commit ACK is indeterminate, discard unsafe connection state and reconcile; no retry. Preserve previous exceptions and report rollback failures without replacing the root cause.
4. Relay with a separate short claim/mark transaction and publish outside it. Consumer inbox dedup and effect belong to one local transaction.

Use hrtime(true) for a finite operation deadline. Calculate remaining time before each hop/retry; configure actual DB lock/statement and HTTP connect/read timeouts. Synchronous PHP has no implicit sibling cancellation. Do not claim a blocking driver call stopped unless the driver/worker actually stopped.

## Verify

Use explicit failing checks (throw AssertionError), not optional assert(), for stale-version contracts. First write persists version +1; stale write returns a typed conflict and fresh read is unchanged. Probe non-strict callers with bool, int-as-ID, empty and oversized IDs: zero PDO touches; normalized valid IDs work. Spy on caller-owned transactions and inject false execute/commit, double faults, 40001 then stale CAS, and indeterminate COMMIT. Confirm serializable isolation in the owned PostgreSQL session. Label sequential stale tests as such. An eight-worker race requires independent OS processes and shared DB, held session evidence, and the shared contract checks.
