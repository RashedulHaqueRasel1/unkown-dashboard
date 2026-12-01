# Invest: estimate, start, cancel, auto-renew

| | |
| --- | --- |
| Status | **Needed now** · frontend built (Step 5) |
| Screens | Invest (`/app/products/{slug}/invest`): plan and amount with a live estimate, review, and the success screen with the countdown and Cancel |
| Checked by | `src/lib/api/schemas/investment.ts` (and `browse.ts` for the product, `account.ts` for the summary) |
| Rules | Every endpoint here follows [00-rules.md](00-rules.md) |

| # | Endpoint | Body | Answers |
| --- | --- | --- | --- |
| 16 | `GET /wallet/summary` | | `availableCents` decides between "Review investment" and "Deposit $X to invest": in [02-app-shell.md](02-app-shell.md) |
| 25 | `GET /products/{slug}` | | `plans`, `campaign` and `limits` decide what can be invested: in [04-browse.md](04-browse.md) |
| 28 | `GET /products/{slug}/estimate?plan=&lockDays=&amountCents=` | | `Estimate` |
| 44 | `POST /investments` + `Idempotency-Key` | JSON `{ productSlug, plan, lockDays, amountCents, autoRenew, acceptedRisk }` | `Investment`, `201` |
| 45 | `POST /investments/{id}/cancel` + `Idempotency-Key` | none | The cancelled `Investment` |
| 46 | `PATCH /investments/{id}` | JSON `{ autoRenew }` | The updated `Investment` |

The `Investment` object is in [01-shared-objects.md](01-shared-objects.md).
A product or investment that doesn't exist, or an investment that belongs to
another investor, answers `404` with code `not_found`.

## Before you start

- **Amounts are in US dollars**, integer cents with `"currency": "USD"`
  ([rules 1 and 2](00-rules.md)). Investing moves money out of
  `availableCents`; nothing is paid in crypto at this point.
- **Two plans.** `"high_risk"` runs 24 hours and the investor can make or lose
  money. `"low_risk"` is locked for 7 or 15 days, and the money put in is
  protected: a loss is never paid out below the amount invested.
- **`lockDays` goes with the plan**: always `1` for High risk, `7` or `15` for
  Low risk. Anything else answers `422` with `fields.lockDays`.
- **The product decides the limits.** The app reads `limits` from endpoint 25
  and checks the amount before sending:
  `minInvestmentCents ≤ amount ≤ min(maxInvestmentCents, spaceLeftCents)`.
  The backend is still the one that decides, because the pool can fill between
  the page loading and Confirm.
- **Investing needs an approved identity check.** The app reads `kycStatus`
  from `GET /me` and only shows the invest form when it is `"approved"`.
  Endpoints 28 and 44 should still refuse with `403` `kyc_required` on their
  own.
- **`acceptedRisk` must be `true`.** The investor ticks "I understand I can lose
  money" (High risk) or "I understand my money is locked for 15 days" (Low
  risk). Please store when they ticked it with the investment.
- **Money-moving POSTs carry an `Idempotency-Key`** header, a UUID the app makes
  once per attempt ([rule 11](00-rules.md)). This matters most here: if Confirm
  times out, the app says "Try again" and sends **the same key**. The same key
  twice must return the first answer (the same `Investment`, `201`) and invest
  nothing twice. A new review (a changed amount, plan or lock) gets a new key.
  Cancel (45) works the same way.
- **Error codes** can be `UPPER_CASE` or `lower_case`; the app compares them
  in lower case. Per-field messages can be in `details` (`{ field: [messages] }`)
  or `fields` (`{ field: message }`).

| Enum | Values | Unknown value in the app |
| --- | --- | --- |
| `plan` | `"high_risk"` · `"low_risk"` | An investment with another plan fails the screen that asked for it. In a product's `plans`, an unknown plan is not offered |
| Investment `status` | `"active"` · `"calculating"` · `"paid_out"` · `"cancelled"` | Read as `"calculating"`: the money shows as still working, never as paid |
| Estimate `basis` | `"history_90d"` · `"company_forecast"` | Read as `"company_forecast"`, the more careful label |

## What changes when someone invests

The app re-reads the summary and the product after each of these, so it only
needs the numbers to be right; it never works them out itself.

| Moment | `GET /wallet/summary` | `GET /products/{slug}` | History (34) |
| --- | --- | --- | --- |
| Investment started (44) | `availableCents` down by the amount; `inHighRiskCents` (High risk) or `lockedLowRiskCents` (Low risk) up by it. `nextPayoutAt` or `nextUnlockAt` updated | `campaign.poolCents` up, `limits.spaceLeftCents` down, `investorCount` up if this is their first investment in it | An `"invest"` transaction, `amountCents` negative, `investmentId` set, status `"completed"` |
| Cancelled within 15 minutes (45) | The amount back in `availableCents`, out of the plan's part | `poolCents` down, `spaceLeftCents` up | An `"invest_cancel"` transaction, `amountCents` positive, same `investmentId`, no fee |
| Paid out (Step 6) | See [07-portfolio.md](07-portfolio.md) | | `"payout"` and `"transaction_fee"` |

`totalCents` doesn't change when someone invests or cancels: the money only
moves between parts.

## Endpoints

### 28. `GET /products/{slug}/estimate?plan=low_risk&lockDays=15&amountCents=100000`

The three cases on the invest screen. The app asks again each time the
investor stops typing (after 0.4 seconds), and again when they press
"Review investment". It only asks for amounts inside the product's limits.

```json
{
  "currency": "USD",
  "amountCents": 100000,
  "returnsAt": "2026-12-14T15:17:00Z",
  "goodCents": 103100,
  "expectedCents": 102200,
  "poorCents": 100000,
  "basis": "history_90d"
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `amountCents` | integer | **The amount asked for, unchanged.** The app drops an answer whose `amountCents` doesn't match what is typed now |
| `returnsAt` | date-time | When the money would come back if invested now: now + 24 hours for High risk, now + 7 or 15 days for Low risk. Shown as "Back 3:17 pm tomorrow", and on the review as "Comes back" or "Unlocks" and "Locked until…" |
| `goodCents`, `expectedCents`, `poorCents` | integer | What comes back, **after every fee**. Good is the best quarter of past results, expected the middle, poor the worst quarter. The app shows each with the difference from the amount ("+$31.00 profit", "−$15.00 loss") |
| `poorCents` | integer | For Low risk, **never below `amountCents`**: the money in is protected. For High risk it can be below |
| `basis` | string | `"history_90d"`: "Based on the last 90 days". `"company_forecast"` when the product has fewer than 30 days of results: "Company forecast" |

Keep `goodCents ≥ expectedCents ≥ poorCents`. Every field is required.

How the three cases are worked out from the unit value history, and the
forecast before there is enough of it:
[../admin/backend-docs/04-sales-content.md](../admin/backend-docs/04-sales-content.md#estimate-investor-endpoint-28).

| Error `code` | Status | When |
| --- | --- | --- |
| `kyc_required` | 403 | Identity check not approved |
| `campaign_closed` | 409 | The product isn't open for investment |
| `validation_failed` | 422 | Bad `plan`, `lockDays` or `amountCents`. Put the message in `fields.amount` (or `fields.plan`) to show it under that field |

On any error the app shows the `message` in the estimate box and still lets the
investor continue to the review, which asks again.

### 44. `POST /investments`

```http
POST /investments
Idempotency-Key: 7f1c9a52-3d4e-4b8a-9c11-2f6e5d4c3b2a

{
  "productSlug": "dhaka-tea-co-premium-blend",
  "plan": "low_risk",
  "lockDays": 15,
  "amountCents": 100000,
  "autoRenew": false,
  "acceptedRisk": true
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `productSlug` | string | The product's `slug` |
| `plan`, `lockDays` | string, integer | See "Before you start" |
| `amountCents` | integer | Above 0. Checked against the product's limits, the space left and `availableCents` |
| `autoRenew` | boolean | The "Renew automatically" switch on the review. Off by default |
| `acceptedRisk` | boolean | Always `true`; refuse anything else with `422` `fields.acceptedRisk` |

Checks everything again, takes the amount from `availableCents`, adds it to
the pool, and answers `201` with the new `Investment`:

```json
{
  "id": "inv_8f2c",
  "product": { "slug": "dhaka-tea-co-premium-blend", "name": "Premium tea blend", "imageUrl": null, "companyName": "Dhaka Tea Co" },
  "plan": "low_risk",
  "lockDays": 15,
  "currency": "USD",
  "amountCents": 100000,
  "status": "active",
  "autoRenew": false,
  "createdAt": "2026-11-29T15:17:00Z",
  "maturesAt": "2026-12-14T15:17:00Z",
  "cancellableUntil": "2026-11-29T15:32:00Z",
  "startUnitValue": 120.0,
  "currentUnitValue": 120.0,
  "currentValueCents": 100000,
  "result": null,
  "renewedFromId": null,
  "renewedToId": null
}
```

| Field | What the app does with it right after investing |
| --- | --- |
| `id` | Letters, numbers, `_` and `-`, up to 64 characters: it goes in page addresses and the cancel call |
| `status` | `"active"` |
| `createdAt` | When it was confirmed |
| `maturesAt` | `createdAt` + 24 hours (High risk) or + `lockDays` days (Low risk). The big countdown: "Returns in 14h 20m" or "Unlocks in 14d 23h", then "at 3:17 pm, 14 Dec" |
| `cancellableUntil` | `createdAt` + 15 minutes. "You can cancel for 12m 05s more". After this time the Cancel button goes and the screen says "Can no longer be cancelled" |
| `autoRenew` | "Auto-renew is on" or "off" |
| `startUnitValue`, `currentUnitValue`, `currentValueCents` | At start: the unit value now, and `currentValueCents` equal to `amountCents`. Shown on the investment page ([07-portfolio.md](07-portfolio.md)) |
| `result`, `renewedFromId`, `renewedToId` | `null` for a new investment |

Every field is required, as in [01-shared-objects.md](01-shared-objects.md).

| Error `code` | Status | When | What the investor sees |
| --- | --- | --- | --- |
| `kyc_required` | 403 | Identity check not approved | The app opens the identity check |
| `insufficient_funds` | 422 | More than `availableCents` | "You don't have enough Available in your wallet for this amount." Back on the amount, with the balance refreshed |
| `below_minimum` | 422 | Under `minInvestmentCents` | **Your `message`**, under the amount: "The smallest investment is $50.00" |
| `above_maximum` | 422 | Over `maxInvestmentCents` | **Your `message`**, under the amount: "The most you can invest in this product is $5,000.00" |
| `not_enough_space` | 409 | More than the space left in the pool. **Send `spaceLeftCents` in the error** (below) | "Only $120.00 of space is left. We've changed your amount to $120.00." The review shows again with a new estimate. If the space left is under the minimum, or `spaceLeftCents` is missing: "This product just filled up. Your money is still in your wallet." |
| `campaign_closed` | 409 | Not `"live"` any more, or past `endsAt` | "This product just closed to new investments. Your money is still in your wallet." |
| `campaign_paused` | 409 | The campaign is `"paused"`, or admins paused all new investments. Send your `message` (an emergency pause sends the admins' notice) | "This product is paused. Your money is still in your wallet." Until the app knows this code it shows the `campaign_closed` wording |
| `account_frozen` | 403 | The account is on hold | "Your account is on hold. Contact us." |
| `validation_failed` | 422 | Bad `plan`, `lockDays`, `autoRenew` or `acceptedRisk` | Your `message`, or `fields.amount` under the amount |

`not_enough_space` carries one extra field next to `code` and `message`:

```json
{ "error": { "code": "not_enough_space", "message": "Only $120.00 of space is left.", "spaceLeftCents": 12000 } }
```

A timeout, a network failure or a `5xx` tells the investor "We couldn't confirm
your investment. Try again: if it already went through, you'll see it here,
and it won't be invested twice." That promise only holds if the
`Idempotency-Key` works as described above.

### 45. `POST /investments/{id}/cancel`

```http
POST /investments/inv_8f2c/cancel
Idempotency-Key: 0b6f8a14-91c2-4c3e-a7d5-6e2f1b9c8d70
```

No body. Within `cancellableUntil`, puts the whole amount back in
`availableCents` with **no fees**, takes it out of the pool, and answers `200`
with the `Investment`, `"status": "cancelled"`. The app then shows
"Investment cancelled. $1,000.00 is back in your Available balance."

Cancelling an investment that is already cancelled answers the same cancelled
`Investment` again (`200`), whatever the key: the investor may have pressed
Cancel twice on two screens.

| Error `code` | Status | When | What the investor sees |
| --- | --- | --- | --- |
| `cancel_window_passed` | 409 | After `cancellableUntil`, or the investment isn't `"active"` | "This investment can no longer be cancelled. The 15 minutes have passed." |
| `not_found` | 404 | Not this investor's | Your `message` |

Use the server's clock for the 15 minutes. The app counts down with the
phone's clock and hides the button at zero, but a phone a minute fast or slow
must not decide.

### 46. `PATCH /investments/{id}`

```http
PATCH /investments/inv_8f2c

{ "autoRenew": true }
```

Answers `200` with the updated `Investment`. Turning it off after renewal has
started changes only the next renewal. Auto-renew is first chosen on the review
(sent in endpoint 44); after that, the switch on the investment page
([07-portfolio.md](07-portfolio.md)) calls this while the investment is
`"active"` or `"calculating"`.

| Error `code` | Status | When |
| --- | --- | --- |
| `not_found` | 404 | Not this investor's |
| `validation_failed` | 422 | `autoRenew` isn't a boolean, or the investment is `"paid_out"` or `"cancelled"` |

## Checking your work with the app

1. Set `API_BASE_URL` in the website's `.env.local` to your server and sign in
   as an investor whose `kycStatus` is `"approved"`, with some money in
   `availableCents`.
2. Open a live product, press **Invest**, type an amount and wait: the three
   cases appear under the amount. Change the plan and the lock: the estimate
   follows.
3. Type more than the Available balance: the button reads "Deposit $X to
   invest" and opens Deposit with the difference.
4. Review, tick the box, press **Invest**. The success screen shows the
   countdown from `maturesAt` and Cancel from `cancellableUntil`. The balance
   chip in the top bar drops by the amount.
5. Press **Cancel investment** within 15 minutes: the money is back, and
   History shows the `"invest"` and `"invest_cancel"` pair.
6. A shape that doesn't match shows the screen's "didn't load" state (or the
   error message on Confirm), and the website server log names the endpoint and
   field, for example
   `[api contract] POST /investments $.cancellableUntil: expected ISO 8601 date-time, got missing`.

## Decided (were "still to agree")

1. **The transaction fee at payout is 2.5% of the profit**, profit only, taken
   at payout, rounded down. `0` on a loss. The review can say "Fee: 2.5% of
   any profit, at payout".
2. **Auto-renew** starts a new investment of the payout only when the
   campaign is `"live"` and has space for the whole payout; renewed money
   counts against `spaceLeftCents` like a new investment. Otherwise the payout
   stays in `availableCents`, `renewedToId` is `null`, and the investor gets a
   **`renew_skipped`** notification ([08](08-notifications-account.md)).
3. **Low risk has no early exit** after the 15 minutes. Only an admin can end
   one early ([../admin/backend-docs/07-investments-payouts.md](../admin/backend-docs/07-investments-payouts.md#a101-cancel-at-any-time)).
4. **How the estimate is worked out**: in the admin docs (link above).

## Still to agree

1. Whether `GET /me` will send `kycStatus` (also asked in
   [05-wallet.md](05-wallet.md)): without it no one can invest.
