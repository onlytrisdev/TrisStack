# Go 1.22+: backend patterns

Use the [shared adapter contract and evidence](./multi-stack-patterns.md). If Go is absent, these patterns are contract/static-only; mark go build and go test not run. The same boundary applies to C# without its SDK.

## Model and parse at the boundary

- Use unexported fields and validated NewX constructors for domain IDs and money. Prefer a valid zero value or an opaque implementation; if invalid zero is still representable, reject it at every use boundary before I/O. Do not expose a string alias that bypasses the constructor without normalizing/validating before use. Copy backing slices/maps and mutable nested items at ingress and egress. Compare/hash canonical value components.
- Use a marker interface with consistent pointer variants and handle both nil interface and typed nil. Check variant coverage with go-sumtype or equivalent tooling; type switches alone do not prove exhaustiveness. Unknown runtime variants fail loudly. Use private aggregate state, validated reconstitution and candidate-state swaps; do not embed locks or clients into the exported API.
- Read at most maxBytes+1 and reject excess before decoding. Validate UTF-8 and escaped surrogate pairs when required; encoding/json can replace invalid text. Use exact case-sensitive keys with map[string]json.RawMessage (DisallowUnknownFields alone permits case-insensitive struct matching). Check presence, reject explicit null for required fields, inspect exact integer token and range, and demand EOF after one value. Detect duplicate keys before decoding into a map when forbidden.
- Default-deny auth middleware and resource policy. Bind TenantID and ActorID from a verified principal. Normalize/validate tenant before DB checkout; require the scope in every query. Constructor-inject small consumer-owned interfaces. Inject effects into the application shell, not the pure domain.

## ACID, outbox, cancellation

- Acquire a clean session within the request budget. Open database/sql BeginTx with the needed isolation (sql.LevelSerializable for predicate invariants where supported). Defer rollback of unfinished owned work; handle cleanup errors without masking the primary cause. Use ExecContext/QueryContext, close rows and check rows.Err. Do not use context-free calls or run SQL through DB while an owned Tx is active.
- Parameterize the CAS UPDATE on tenant, ID and expected version. Check RowsAffected and its error: one row permits outbox and optional receipt insertion on the same Tx; zero rolls back as ErrOptimisticConflict; more is an invariant failure. For a queue relay, use a separate short claim and mark transaction, publish outside both, and mark after durable ACK. Insert inbox uniqueness and consumer effect together.
- Retry only confirmed SQLSTATE 40001/40P01 aborts within bounded jitter and deadline; use a fresh attempt with unchanged expected version. Treat indeterminate Tx.Commit as ErrCommitOutcomeUnknown with no automatic replay; reconcile. Retain the cause with %w and classify via errors.Is/As. Ignore only expected already-done cleanup states; report other cleanup failures, preserve the root cause, and do not recast confirmed success. Evict dirty sessions.
- Use context.WithTimeout for one shared budget and defer cancel. Pass derived context to errgroup.WithContext; cancel siblings on first error and join with Wait. A goroutine or driver must cooperate; wrapping a blocking call in a goroutine is not cancellation. For local elapsed time keep the monotonic part of time.Now(); call UTC only on persisted/serialized wall timestamps.

```go
type OrderCASPort interface {
    AdvanceIfVersion(ctx context.Context, cmd AdvanceOrder) (int64, error)
}
```

## Verify

Run a testing.T contract with distinct held SQL sessions, a start gate and deferred WaitGroup join. Check attempt-one session identity; one result is version +1, every other result matches the typed conflict, and independent persisted version is +1. Check held-lock release vs cancellation and zero outstanding workers/sessions. Exercise invalid tenants (no BeginTx), setup/rollback errors, abort then stale CAS (unchanged expected version), lost commit ACK (one attempt), and independent readback cancellation. Do not claim adapter evidence from a fake.
