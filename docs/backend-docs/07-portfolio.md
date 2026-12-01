# Portfolio: investments, payouts, timeline

| | |
| --- | --- |
| Status | **Needed now** · frontend built (Step 6) |
| Screens | Portfolio (`/app/portfolio`, `?status=completed` or `cancelled`): summary, three tabs, rows with countdowns or results, Show more. Investment page (`/app/portfolio/{id}`): where it is now, figures, auto-renew switch, timeline, Cancel during the first 15 minutes |
| Checked by | `src/lib/api/schemas/investment.ts` |
| Rules | Every endpoint here follows [00-rules.md](00-rules.md) |

| # | Endpoint | Body | Answers |
| --- | --- | --- | --- |
| 47 | `GET /portfolio/summary` | | `PortfolioSummary` |
| 48 | `GET /investments?status=active\|completed\|cancelled&cursor=` | | `{ data: Investment[], nextCursor }` |
| 49 | `GET /investments/{id}` | | `Investment` |
| 50 | `GET /investments/{id}/events` | | `InvestmentEvent[]` |
| 45 | `POST /investments/{id}/cancel` + `Idempotency-Key` | none | The cancelled `Investment`: in [06-invest.md](06-invest.md) |
| 46 | `PATCH /investments/{id}` | JSON `{ autoRenew }` | The updated `Investment`: in [06-invest.md](06-invest.md). **The switch is now on the investment page** |

The `Investment` object is in [01-shared-objects.md](01-shared-objects.md).
An investment that doesn't exist, or that belongs to another investor,
answers `404` with code `not_found` (endpoints 49, 50, 45 and 46).

## Before you start

- **Amounts are in US dollars**, integer cents with `"currency": "USD"`
  ([rules 1 and 2](00-rules.md)).
- **Paged lists** follow [rule 7](00-rules.md): `{ "data": [...], "nextCursor": "..." }`,
  `nextCursor: null` on the last page, 20 per page by default. The app sends
  only `status` and, from the second page, `cursor`.
- **What each field means once an investment has ended** is what this file
  adds. The `Investment` shape itself doesn't change.
- **The app doesn't do the maths.** It shows `currentValueCents`, `result` and
  the summary exactly as sent. It never adds up rows or works out a fee.
- **The app re-asks while money is working.** On the investment page it asks
  for endpoints 49 and 50 again 2 seconds after `maturesAt`, then every 30
  seconds while the investment is `"calculating"`, and stops once it is
  `"paid_out"` or `"cancelled"`. Portfolio rows switch from the countdown to
  "Calculating" by the phone's clock and update on the next visit.

| Enum | Values | Unknown value in the app |
| --- | --- | --- |
| `status` query | `"active"` · `"completed"` · `"cancelled"` | The app only sends these three |
| Investment `status` | `"active"` · `"calculating"` · `"paid_out"` · `"cancelled"` | Read as `"calculating"`: the money shows as still working, never as paid |
| Event `type` | `"invested"` · `"started"` · `"calculating"` · `"paid_out"` · `"renewed"` · `"cancelled"` | The event is left off the timeline and logged; the others still show |

A `"paid_out"` investment whose `result` is `null` is shown as calculating, never
as paid with no figures.

## What changes at payout

This is the moment Steps 5 and 6 meet. The app re-reads each of these when the
investor opens the screen, so the numbers only need to be right.

| Moment | The investment | `GET /wallet/summary` | History (34) |
| --- | --- | --- | --- |
| Timer ends, data not in yet | `status: "calculating"`, `result: null`. Add a `"calculating"` event | No change: the money is still in `inHighRiskCents` or `lockedLowRiskCents` | Nothing yet |
| Paid out | `status: "paid_out"`, `result` filled in. Add a `"paid_out"` event at `result.paidOutAt` | `payoutCents` moves into `availableCents`, the amount leaves the plan's part. `nextPayoutAt` or `nextUnlockAt` moves to the next one | A `"payout"` of `amountCents + profitCents`, and when there is a fee a `"transaction_fee"` of `−transactionFeeCents`, both with this `investmentId`. Together they add up to `payoutCents` |
| Paid out and auto-renewed | This one is `"paid_out"` with `renewedToId` set. Add `"paid_out"` and then `"renewed"`. A **new** investment of `payoutCents` starts, with `renewedFromId` pointing back, and its own `"invested"` and `"started"` | `payoutCents` goes straight into the plan's part again, never through `availableCents` | The payout pair above, then an `"invest"` for the new investment |
| Auto-renew on, but the product is closed or full | Paid out as normal, `renewedToId: null` | As a normal payout | As a normal payout |

## Endpoints

### 47. `GET /portfolio/summary`

The card at the top of Portfolio.

```json
{
  "currency": "USD",
  "investedNowCents": 500000,
  "currentValueCents": 503240,
  "allTimeProfitCents": 31240
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `investedNowCents` | integer | The sum of `amountCents` over the investor's `"active"` and `"calculating"` investments. Shown as "Invested now" |
| `currentValueCents` | integer | The sum of `currentValueCents` over the same investments. Shown large as "Current value", with the difference from `investedNowCents` as "+$32.40 profit so far, not paid out yet" |
| `allTimeProfitCents` | integer | Over every `"paid_out"` investment: the sum of `payoutCents − amountCents`, so **after fees**. Negative for an overall loss. Shown as "All-time profit, after fees: +$312.40", or "−$15.00 loss" |

All `0` for an investor with no investments. Every field is required.

### 48. `GET /investments?status=active&cursor=`

One Portfolio tab.

| `status` | Which investments | Order |
| --- | --- | --- |
| `active` | `"active"` and `"calculating"` | Soonest `maturesAt` first, so the next payout is at the top |
| `completed` | `"paid_out"` | Latest `result.paidOutAt` first |
| `cancelled` | `"cancelled"` | Latest `createdAt` first |

```json
{
  "data": [ /* Investment */ ],
  "nextCursor": "eyJpZCI6Imludl84ZjJjIn0"
}
```

What each row shows:

| Tab | Right-hand side of the row |
| --- | --- |
| Active | `currentValueCents`, then "Returns in 14h 20m" (High risk) or "Unlocks in 6d 4h" (Low risk) counting to `maturesAt`. "Calculating" once the timer has ended |
| Completed | `result.payoutCents`, then "Profit $20.00" or "Loss $15.00" from `result.profitCents` |
| Cancelled | `amountCents`, then "Cancelled, no fees" |

Every row also shows the product name, the plan, "24 hours" or "15 days" from
`lockDays`, and `amountCents`. A missing or bad `status` query answers `422`
`validation_failed`.

### 49. `GET /investments/{id}`

The investment page. Same `Investment` as everywhere else. How the page uses
each field after Step 5:

| Field | On the investment page |
| --- | --- |
| `status` | The badge: Active, Calculating, Completed or Cancelled |
| `maturesAt` | While `"active"`: the big countdown, "Returns in" or "Unlocks in", and "at 3:17 pm tomorrow". After it, "Ended at …" while calculating |
| `cancellableUntil` | While `"active"` and before this time: "You can cancel for 12m 05s more" and the Cancel button (endpoint 45) |
| `currentValueCents` | While `"active"`: "Worth now $1,011.50 +$11.50 profit". **Before fees.** For Low risk keep it at or above `amountCents`: the money in is protected, and the page says "you get back at least $1,000.00" |
| `startUnitValue` | "Unit value at start" |
| `currentUnitValue` | "Unit value now", with the change since the start ("+1.15%") |
| `result.payoutCents` | "Paid out $1,019.50" (Low risk: "Unlocked and paid out") |
| `result.profitCents` | "Profit $20.00" or "Loss $15.00", **before the fee**: `payoutCents = amountCents + profitCents − transactionFeeCents` |
| `result.transactionFeeCents` | "Fee $0.50" (2.5% of the profit, rounded down), or "No fee" when `0` (always so on a loss) |
| `result.endUnitValue` | "Unit value at the end", with the change since the start |
| `result.paidOutAt` | "Back in your Available balance, 30 Nov, 3:17 pm" |
| `autoRenew` | The switch, while `"active"` or `"calculating"`. Afterwards: "Auto-renew was on" |
| `renewedToId` | When set: "Renewed automatically" and a button to the new investment, instead of "Invest again" and "Withdraw" |
| `renewedFromId` | When set: a "Renewed from: Earlier investment" link |

Keep `payoutCents = amountCents + profitCents − transactionFeeCents`
exactly; the page shows all four, and an investor will check the sum.

| Error `code` | Status | When |
| --- | --- | --- |
| `not_found` | 404 | Doesn't exist, or not this investor's. The app shows its "page not found" |

### 50. `GET /investments/{id}/events`

The timeline. A plain list (`{ "data": [...] }` is accepted too), oldest first:

```json
[
  { "type": "invested", "at": "2026-11-29T15:17:00Z" },
  { "type": "started", "at": "2026-11-29T15:17:01Z" },
  { "type": "calculating", "at": "2026-11-30T15:17:00Z" },
  { "type": "paid_out", "at": "2026-11-30T15:21:40Z" },
  { "type": "renewed", "at": "2026-11-30T15:21:40Z" }
]
```

| `type` | When | Shown as |
| --- | --- | --- |
| `invested` | Endpoint 44 succeeded (`createdAt`) | "Invested" |
| `started` | The money started working, at the unit value in `startUnitValue` | "Started" |
| `calculating` | The timer ended and the result isn't in yet. Leave it out if the payout is immediate | "Calculating the return" |
| `paid_out` | `result.paidOutAt` | "Paid out", or "Unlocked and paid out" for Low risk |
| `renewed` | Auto-renew started the investment in `renewedToId` | "Renewed" |
| `cancelled` | Endpoint 45 succeeded | "Cancelled, money back in your wallet" |

While the investment is `"active"`, the app adds the step still to come itself
("Returns" or "Unlocks" at `maturesAt`); don't send future events.

Both fields are required. An investment with no events yet answers `[]`, not
`404`. If this endpoint fails, the page still shows everything else and says
"The timeline didn't load".

## Checking your work with the app

1. Set `API_BASE_URL` in the website's `.env.local` to your server and sign in
   as an investor with a few investments: one active, one paid out with a
   profit, one paid out with a loss, one cancelled.
2. Open **Portfolio**. The summary matches the sums above; Active lists the
   soonest return first, with a ticking countdown.
3. Switch to **Completed** and **Cancelled**: the address changes to
   `?status=completed`, so a reload or a shared link keeps the tab. With more
   than 20, **Show more** adds the next page.
4. Open an active investment within 15 minutes of investing: Cancel shows with
   its countdown. Turn auto-renew off and on, then reload: the switch keeps
   what was saved.
5. Let a High risk investment reach `maturesAt` with the page open. It shows
   "Calculating", then, within 30 seconds of the payout, "Paid out" with the
   profit or loss and the fee, without a reload. The timeline gains the new
   steps, and Home's "Returning soon" no longer lists it.
6. Open a paid-out investment that renewed: "See the renewed investment" opens
   the new one, which links back with "Renewed from".
7. A shape that doesn't match shows the screen's "didn't load" state, and the
   website server log names the endpoint and field, for example
   `[api contract] GET /portfolio/summary $.allTimeProfitCents: expected integer, got string`.

## Decided (were "still to agree")

1. **Pull to refresh** on Portfolio is built (Step 8): pulling the list down
   asks for 47 and the first page of 48 again.
2. **Low risk value while locked:** `currentValueCents` is never below
   `amountCents` for Low risk, as this file asks; the payout is floored the
   same way.
3. **Payouts use only complete, checked sales data**, so an investment can
   stay `"calculating"` until the data is in; an admin can then pay it out by
   hand. A payout can be corrected later with a `"payout_adjustment"`
   transaction ([05-wallet.md](05-wallet.md#which-transactions-each-money-movement-makes)),
   and the investment's `result` then shows the corrected figures. Details:
   [../admin/backend-docs/07-investments-payouts.md](../admin/backend-docs/07-investments-payouts.md).

Statements (a monthly PDF of investments and payouts) are in
[08-notifications-account.md](08-notifications-account.md).
