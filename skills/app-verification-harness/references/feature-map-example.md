# Checkout feature map

Example files under `<projectSkillRoot>/verify-shop/features/` (default: `<workspace>/.agents/skills/verify-shop/features/`). Use `.claude/skills/` or `.cursor/skills/` where the [harness adapter](../../../docs/harness/README.md) specifies it. Preserve an existing verification skill path.

Record three separate results: YAML and Markdown validity, live host skill discovery (or explicit-path access), and end-to-end execution against the running shop. Only the last result satisfies the mandatory behavioral gate.

## README.md

```markdown
# Feature map

| Journey | User entry | Feature spec | Proof |
|---|---|---|---|
| Place one paid order | Cart > Checkout | [Checkout order](checkout-order.md) | Confirmation ID matches HTTP response and committed row |
```

## checkout-order.md

**Sub-features:** cart total, order submission, confirmation, persistence.

**Prerequisites:** Launch a disposable shop DB with one signed-in test buyer, one cart item priced at 2400 cents, no tax or shipping, and a successful test payment method. Run Doctor. Record buyer ID and a unique cart ID; assert zero orders for that cart.

**User entry path:** Open Cart as that buyer and follow Checkout.

**Driving recipe (Playwright, including over CDP):**

1. Click `page.getByRole('link', {name: 'Checkout', exact: true})`. Assert `page.getByTestId('order-total')` shows `$24.00`.
2. Before clicking `page.getByRole('button', {name: 'Place order'})`, arm `page.waitForResponse` for POST to the app origin at `/api/orders`. Await that response; require HTTP 201 and a nonempty JSON `id`. Do not issue a separate API write.
3. Expect `page.getByTestId('confirmation-id')` to show that exact ID. Save the confirmation screenshot to `artifacts/<run-id>/checkout/confirmation.png`.

**Expected observable end state & side effects:** From an independent read-only DB connection, query `SELECT id, buyer_id, total_cents, status FROM orders WHERE cart_id = ?` with the seeded cart ID. Require exactly one committed row matching the response ID, buyer ID, 2400 and `paid`. Save the redacted API and DB results beside the screenshot.

**Gotchas:** A stale confirmation or a matching amount on someone else's order is not proof. Never retry the submit click to mask a timeout. Preserve available evidence and run Cleanup on failure as well as success.
