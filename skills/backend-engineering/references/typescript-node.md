# TypeScript / Node.js 26+: backend patterns

Use the [shared adapter contract and evidence](./multi-stack-patterns.md). Use erasable TypeScript for native execution: literal unions, explicit field assignments, no enum or constructor parameter properties. Run the type checker separately; stripping types does not check them.

## Runtime boundary and domain types

- Start with unknown; check object versus null/array, exact own keys for strict commands, presence versus null, and field types. Decode bounded UTF-8 with fatal decoding. Reject lone surrogates before UTF-8 byte measurement, forbidden controls, and invalid ID lengths after normalization.
- For an exact integer wire contract, inspect the original number token via the JSON.parse reviver's context.source or a strict token parser. Fail when the raw token is unavailable; never fall back to String(roundedValue). Match integer syntax, enforce length/range with BigInt, then convert only within safe integer bounds. Reject exponent, fractional, unsafe, boolean and string lookalikes. Detect duplicates before a parser overwrites them when duplicates are disallowed.
- Use a unique symbol brand for typed IDs, created only by validated parsing; brands alone have no runtime effect. Use guarded constructors and private fields for value objects. Object.freeze and readonly are shallow; clone Date and mutable nested data at ingress/egress. Use immutable snapshots for equality and return new values for value operations.
- Model states and outcomes as literal-tagged variants; enforce exhaustiveness with a never assignment in a throwing branch, not an “otherwise success”. Keep root commands in the root; validate reconstitution and swap candidate state only on success.
- Default-deny HTTP routing and authorization on action/resource. Catch verifier outage as denial/unavailability, not allow. Build verified tenant/actor separately from the input command and bind tenant in every SQL path.

```ts
type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
interface OrderCasPort {
  advanceIfVersion(cmd: AdvanceOrder, signal: AbortSignal): Promise<Result<number, PortError>>;
}
```

Inject the port with an explicit constructor parameter/field assignment. Catch known driver or transport faults and preserve cause using Error options; let abort and programmer errors propagate. Map typed rejections to safe public responses.

## Transaction and cancellation

- An owned transaction runner gets one pool client for the whole attempt. Set the required isolation; bind tenant, ID, expected version. Treat zero updated rows as conflict and more than one as a bug. Insert outbox/receipt with the same client. Make the runner distinguish commit from rollback explicitly; a resolved conflict Result must not be committed.
- Apply bounded jitter to known 40001/40P01 aborts only, restarting the entire attempt with the original expected version. Bound checkout, lock wait, statements, and readback using the same AbortSignal/deadline; pass it to actual driver operations. Promise.race without real cancellation is not cleanup. Unknown commit outcome is a distinct reconciliation path, not a retry.
- If running siblings, create a linked AbortController. Start children through Promise.resolve().then so synchronous throws enter the same failure path. Capture first fault before aborting siblings. Join all with Promise.allSettled and retain the initiating cause rather than a sibling AbortError. Release or discard the client after work stops; clean up abort listeners. Relay and consume using the shared outbox/inbox contract.

## Verify

Use node:test with per-session checkout and a readiness gate. Attach rejection handlers before waiting; a rejected checkout releases the others immediately with zero CAS calls, no unhandled rejections, and all children joined. If cancelled checkout resolves late, close the returned session before exit (including readback). Check connection identity for the first SQL attempt, forced lock waits, clean cancellation, and the shared deadline. Test authorization with invalid credentials, verifier outage, foreign ID access, and zero effects on deny.
