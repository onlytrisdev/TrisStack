# Python 3.14+: backend patterns

Use the [shared adapter contract and evidence](./multi-stack-patterns.md) for requirements common to all stacks.

## Types, ingress, and authorization

- Use frozen, slotted dataclasses for value objects. Validate every construction path with a factory or post-init guard. Tuples and mapping proxies are shallow; copy the backing map and isolate nested elements. Use canonical immutable components for equality and hashing.
- Use a PEP 695 union of separate pending/captured/failed variants. Check the final arm with assert_never and run mypy or pyright; matching alone is not a compile-time guarantee.
- Bound bytes and decode UTF-8 strictly. Fast-reject malformed JSON, duplicate keys where ambiguous, unsupported constants and non-object payloads. Validate exact keys for strict commands. Use a membership test for ABSENT vs explicit None. Use `type(amount) is int`, not isinstance, which accepts bool. Check money bounds and supported currency in the value object. Reject malformed Unicode and forbidden controls; measure ID bytes after documented normalization.
- Authenticate and check policy in middleware/dependencies with default deny. An unavailable verifier is not an anonymous or privileged fallback. Build TenantId and ActorId only from the verified principal. Pass them through explicit service/port arguments; ignore or reject payload tenant claims.

```python
@dataclass(frozen=True, slots=True)
class Money:
    minor: int
    currency: str

    def __post_init__(self) -> None:
        if type(self.minor) is not int or not 0 < self.minor <= MAX_MINOR:
            raise ValueError("invalid minor units")
        if type(self.currency) is not str or self.currency not in SUPPORTED_CURRENCIES:
            raise ValueError("unsupported currency")
```

Normalize currency at the boundary before constructing this value. Keep state private in aggregate roots; reconstitute from a validated snapshot without replaying creation. Let a command build a candidate before swapping it. Inject consumer-owned Protocols (such as OrderCasPort) into the shell; keep clock/ID/RNG sampling out of the domain.

## SQLite transaction, CAS, and outbox

- Own the SQLite connection or require a clean pinned test session. Reject conn.in_transaction before changing settings or issuing SQL; do not roll back the caller's open transaction. Use explicit SQL transaction control (for example, sqlite3 autocommit=True with SQL BEGIN/COMMIT/ROLLBACK, not no-op connection commit methods in that mode).
- Acquire the write reservation with BEGIN IMMEDIATE. Execute a parameterized UPDATE with verified tenant, ID and expected version. Measure actual affected rows on that session (finish result rows under PRAGMA count_changes, or use RETURNING and count); do not accept a misleading rowcount. On one row, insert the event and optional receipt before COMMIT. Roll back on zero, more than one, typed Err, or exception. A normal return of Err inside a transaction context manager can otherwise commit.
- Use one finite monotonic deadline from connection acquisition through COMMIT. Bound native busy waits; handle confirmed SQLITE_BUSY/SQLITE_LOCKED per phase. A busy COMMIT that leaves the transaction active can be retried within budget; do not rerun the update to recover it. Check cancellation between attempts and via a progress handler for executing SQL. Restore busy_timeout and handlers on a reusable session. If the driver cannot cancel an operation, do not claim prompt termination.
- Known rollback is distinct from outcome unknown. A lost commit ACK does not authorize a fresh transaction. Preserve the cause (`raise ... from exc`), reconcile using the receipt, and report secondary cleanup without masking the original or confirmed commit. Catch known sqlite3/OSError failures at the adapter; do not swallow cancellation or defects.
- Relay outside the transaction and mark only after durable ACK. Use a unique consumer/event key and commit receipt and consumer work together.

## Concurrency and verification

Nest asyncio.TaskGroup inside asyncio.timeout; the first fault cancels siblings and group exit joins them. Let CancelledError propagate after cleanup. A cancelled await on a thread-backed SQLite call does not stop the thread: wire a cooperative cancellation flag/bounded busy handler or interrupt as appropriate, then join before releasing the connection.

Build a unittest port contract with held independent sessions and a Barrier. Use one monotonic deadline for workers and final readback. Test prior caller-owned writes survive rejected ownership; exercise count_changes on and off, lock-held/released controls for read and write, cancellation during acquisition, and restoration of session settings. Test lost ACK separately from lock aborts.
