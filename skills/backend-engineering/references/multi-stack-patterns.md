# Backend stack matrix

The [backend rules](../SKILL.md) define the contract. Open only the stack you are implementing.

| Pattern | [Python](./python.md) | [TypeScript/Node.js](./typescript-node.md) | [PHP](./php.md) | [Java/C#](./java-csharp.md) | [Go](./go.md) |
|---|---|---|---|---|---|
| Closed outcomes | Union + checker + assert_never | Literal tags + never | Enum/match or sealed analysis | Sealed interface/Visitor; closed class/IVisitor | Marker interface + exhaustiveness lint |
| Value objects | Frozen, deep immutable dataclass | Branded IDs and guarded runtime constructors | final readonly + validated factory | Validated record; sealed reference record | Private fields + constructor and zero-value policy |
| Ingress | Strict UTF-8, exact int, mapping checks | unknown + raw integer token | JSON_THROW_ON_ERROR + exact types | Exact token/DTO and checked integer | RawMessage, exact keys, EOF |
| Ports | Protocol | Consumer interface | Narrow interface | Constructor-injected interface | Consumer interface + constructor |
| Cancellation | timeout + TaskGroup | AbortSignal + join with allSettled | Propagate remaining monotonic budget | Cancel and join futures/tasks | context + errgroup |
| ACID/CAS | SQLite BEGIN IMMEDIATE | Abort-aware transaction adapter | PDO owned transaction | JDBC/DataSource; ADO.NET | database/sql BeginTx |
| Errors | Ok/Err or typed exceptions | Tagged Result plus narrow catches | Typed exceptions | Typed Result plus narrow catches | Wrapped errors.Is/As |
| Contracts | unittest + Barrier | node:test + readiness gate | Unconditional stale test; process race separate | Latches/futures; async readiness | testing.T + readiness gate and WaitGroup |

## Shared adapter contract

- Authenticate at the boundary and authorize action/resource before protected work. Bind tenant from the verified principal. Reject malformed commands before effectful work. Strict command ingress and tolerant readers of compatible published schemas are different contracts.
- CAS binds tenant, ID, and expected version. One affected row means candidate success; zero means scoped conflict; more means an invariant failure. Roll back on conflicts, typed failures, or exceptions. Save event and aggregate together. Never publish while the transaction is open. Deduplicate inbox and consumer effect in one transaction.
- Retain the same expected version on a whole-transaction retry after confirmed serialization/deadlock abort. No automatic replay of indeterminate commit faults. Preserve the primary cause on cleanup failure, discard dirty sessions, and do not turn a known commit into a retryable failure.
- One monotonic budget covers acquire, lock, query, retries, and readback. Propagate cancellation to real driver operations and join children. A timed-out caller alone is not proof the operation stopped.

## Evidence to collect

Run the same observable port suite on the fake and real adapter. Fake parity is not isolation or cancellation proof. For the database race, hold at least eight distinct sessions behind a readiness barrier and confirm each first CAS used its own held session, without a second pool checkout. Assert one winner returning version +1, all other outcomes typed conflicts, zero unexpected errors, and an independent persisted read of version +1. Give workers and readback explicit closers and one shared deadline; join all tasks and verify no sessions or workers remain.

Negative controls: blocked/rejected checkout, one-slot pool or many wrappers over one connection, secretly shared CAS executor, wrong winner value, unexpected result, slow readback, and broken worker/readback release. A failed readiness gate executes no CAS. On a real held lock, compare release within budget with expiry or cancellation while still blocked; verify no pre-commit writes or live worker leaks. Separately force an outbox insert failure and lost commit ACK.

Record command, runtime, fixture, adapter identity, counts, and exit status. Keep simulation, dry runs, contract suites, and real DB evidence separate. Report executed, static-only, or not run. If Go or .NET SDK is absent, the corresponding guidance is contract/static-only, not runtime evidence.
