# Investments and payouts: how payouts work, stuck payouts, settlement, test controls

| | |
| --- | --- |
| Status | Draft · plan Step 7 (flows F8a, F14, F18) |
| Screens | Investments, an investment's page, Payouts → Stuck, the payout preview, test buttons |
| Rules | [00-rules.md](00-rules.md) |

| # | Endpoint | Answers |
| --- | --- | --- |
| A97 | `GET /admin/investments?status=&plan=&productId=&companyId=&investorId=&from=&to=&sort=` | `InvestmentAdmin[]`, with `total` |
| A98 | `GET /admin/investments/{id}` | `InvestmentAdmin` with `calculation` and `events` |
| A99 | `GET /admin/payouts/stuck` | Stuck investments |
| A100 | `POST /admin/investments/{id}/payout` | A preview, or the paid-out investment |
| A101 | `POST /admin/investments/{id}/cancel` | The cancelled investment |
| A102 | `PATCH /admin/investments/{id}` | The investment |
| A103 to A107 | `/admin/test/*` (test environments only) | See [Test controls](#test-controls-f18) |

Admin only. Permissions: `investment.read`, `payout.run`,
`investment.cancel`, `test.controls`.

## How a payout is worked out

The investor docs ([../../backend-docs/07-portfolio.md](../../backend-docs/07-portfolio.md))
say what the investor sees; this is the rule behind it.

1. At `maturesAt`, the system needs **every sales period** from
   `floor(createdAt)` to `floor(maturesAt)` to be **in** and **not flagged**
   (or released, A54). "Floor" cuts a time down to the formula's interval
   ([04](04-sales-content.md#which-unit-value-counts-when)). Until then the
   investment is `"calculating"`; nothing is guessed.
2. `startUnitValue` = the unit value at `floor(createdAt)` (set when the
   investment was made). `endUnitValue` = the unit value at
   `floor(maturesAt)`, by the formula in force then
   ([04](04-sales-content.md#unit-value-formula)). For a `"manual"` formula,
   the candle ending at `floor(maturesAt)` must exist.
3. `grossCents` = `amountCents × endUnitValue ÷ startUnitValue`, rounded down
   to the cent.
4. `profitCents` = `grossCents − amountCents`.
5. **Low risk floor:** if the plan is `low_risk` and `profitCents < 0`, then
   `profitCents = 0` (the money in is protected).
6. `transactionFeeCents` = **2.5%** of `profitCents` when it is above 0,
   rounded down; `0` on a loss. The rate is the one **in force when the
   investment started** ([08](08-settings-dashboard.md#a108-fees)), kept on
   the investment.
7. `payoutCents` = `amountCents + profitCents − transactionFeeCents`.
8. The periods used are **locked** (`lockedAt`), and the payout is written as
   in the investor docs: `"payout"` and `"transaction_fee"` transactions,
   `result` filled in, auto-renew if on and the campaign is `live`.
9. The money moves in the ledger: the amount comes out of the product's
   frozen pool, the profit out of the reserve fund, and a loss goes from the
   pool to the reserve fund ([09](09-money-flow.md#how-each-event-moves-money)).

An investor is **never paid more than this rule gives**, and never owes
anything afterwards (decided).

### Round payouts

A funding round investment ([03](03-products-campaigns.md#funding-rounds))
doesn't use the unit value:

1. The percent is **locked on the investment** when it is made
   (`returnPercent`): the round's `fixedReturnPercent` for Low risk, the
   slot's rate for High risk.
2. `maturesAt` is the round's `payoutAt` (Low risk) or the moment of
   investing plus the slot (High risk).
3. `profitCents` = `amountCents × returnPercent ÷ 100`, worked out in basis
   points and cut toward zero; at −100% or below, the whole amount is lost.
4. **No transaction fee** (only the wallet withdrawal fee applies).
5. `payoutCents` = `amountCents + profitCents`. It runs at `maturesAt`, with
   no sales periods to wait for.
6. If the round's money can't cover the payout, the **reserve fund pays the
   difference** first and it is recorded as the company's debt
   ([09](09-money-flow.md#round-money)). The investor is always paid on time.

A100 (pay out by hand) and settling a correction answer `409 round_investment`
for a round investment. Turning auto-renew on (46, A102) answers `422` "A
funding round investment cannot renew.", and a round investment never renews. `InvestmentAdmin` adds `lockedReturnPercent`, which staff
always see, even before a High risk slot ends.

## InvestmentAdmin

The investor `Investment` ([../../backend-docs/01-shared-objects.md](../../backend-docs/01-shared-objects.md)),
plus:

```json
{
  "investor": { "id": "inv_u_7a21", "name": "Amina Rahman" },
  "productId": "prd_1",
  "companyId": "co_1",
  "transactionFeePercent": 2.5,
  "createdBy": { "kind": "investor", "id": "inv_u_7a21", "name": "Amina Rahman", "onBehalfOf": null },
  "calculation": {
    "startUnitValue": 120.0,
    "endUnitValue": 122.4,
    "grossCents": 102000,
    "profitCents": 2000,
    "lowRiskFloorApplied": false,
    "transactionFeeCents": 50,
    "payoutCents": 101950,
    "periodsUsed": { "from": "2026-11-29T15:00:00Z", "to": "2026-11-30T15:00:00Z", "count": 24 },
    "formulaType": "profit_based",
    "settlements": []
  },
  "stuck": null
}
```

| Field | Notes |
| --- | --- |
| `createdBy` | Shows when an admin invested in an act-as session |
| `calculation` | `null` until paid out, except `startUnitValue`. `settlements` lists every later correction (below) |
| `stuck` | `{ since, reason, missingPeriods: [date-time] }` while stuck |

`events` in A98 is the investor timeline (endpoint 50) with an `actor` on
each event.

## A99. Stuck payouts

Investments `"calculating"` for over **2 hours** past `maturesAt`:

```json
{
  "data": [{
    "investmentId": "inv_8f2c",
    "product": { "id": "prd_1", "name": "Premium tea blend", "companyName": "Dhaka Tea Co" },
    "investorName": "Amina Rahman",
    "amountCents": 100000,
    "maturesAt": "2026-11-30T15:17:00Z",
    "reason": "data_missing",
    "missingPeriods": ["2026-11-30T14:00:00Z"]
  }],
  "nextCursor": null
}
```

`reason`: `"data_missing"` (a period has no sales row: the company gets an
email), `"data_flagged"` (a row waits for A54), or `"error"` (the system
failed: the message is in the server log, `requestId` in the audit).

## A100. Run a payout by hand

```json
{ "useLatestData": true, "reason": "Company confirmed no sales on 30 Nov.", "dryRun": true }
```

- `useLatestData: true` treats **missing periods as zero sales**, so the unit
  value holds for them. Flagged rows are still not used unless released.
- `dryRun: true` answers `calculation` as it would be, with no change.
- The real call: step-up: yes, `Idempotency-Key`. The missing periods are
  saved as zero rows (actor: the admin) and locked.
- `409 not_calculating` unless the investment is `"calculating"`.
- The low risk floor and the fee rules above always apply; the preview can't
  be edited.

## A101. Cancel at any time

`{ "reason" }`, step-up: yes. For an `"active"` investment, even after
`cancellableUntil`: the whole amount goes back to `availableCents` with no
fee, as investor endpoint 45, and an `"invest_cancel"` transaction. No
notification (it isn't the investor's own action). `409 not_active`
otherwise.

## A102. Change auto-renew

`{ "autoRenew", "reason" }`. Like investor endpoint 46.

## Settling a correction

When a correction (A55), a candle edit (A61) or a recalculation (A62)
changes the unit value used by investments already paid out, and the admin
chose to settle, each of those investments is worked out again with the same
rule. The difference:

| Difference | What happens |
| --- | --- |
| Investor was **underpaid** | The difference is added to `availableCents` as a **`"payout_adjustment"`** transaction (positive), `investmentId` set. Paid from the reserve fund |
| Investor was **overpaid** | Taken from `availableCents` **only up to what is there now**, as a `"payout_adjustment"` (negative). If `availableCents` is lower, the rest is **not taken, now or later**: it is recorded as `notRecoveredCents` and the **platform bears it** (decided) |
| No difference | Nothing |

- Balances never go below zero; running investments are never touched;
  investors never owe anything. They can withdraw exactly their
  `availableCents`.
- `"payout_adjustment"` is a **new transaction type** for the investor API
  (34, 35); the investor app shows it as "Payout correction". No notification
  is sent.
- The investment's `result` changes to the new figures; `calculation.settlements`
  keeps each step:

```json
{ "at": "2026-12-03T10:00:00Z", "by": { /* Actor */ }, "cause": "correction", "requestId": "req_9", "oldPayoutCents": 101950, "newPayoutCents": 101500, "differenceCents": -450, "takenCents": 300, "notRecoveredCents": 150 }
```

- A settlement report for the whole correction is in the request
  (`GET /admin/requests/{id}` gains `settlement`: the `SettlementPreview`
  numbers as they happened).

## Test controls (F18)

Only when `environment` is `"test"` (A5). In production every
`/admin/test/*` path answers **`404 not_found`** for everyone (rule S11).
Each is audited with action `test.*`.

| # | Endpoint | Body | Does |
| --- | --- | --- | --- |
| A103 | `POST /admin/test/investments/{id}/mature` | | Sets `maturesAt` to now; the normal payout rule runs |
| A104 | `POST /admin/test/investments/{id}/pay-out-now` | `{ "endUnitValue"?: number }` | Pays out at once, with the given end unit value or the current one |
| A105 | `POST /admin/test/investors/{id}/fake-deposit` | `{ asset, network, amountCents }` | Creates a deposit that goes `"pending"` then `"completed"` within 30 seconds, as if from the provider |
| A106 | `POST /admin/test/products/{id}/generate-sales` | `{ days, averageRevenueCents }` | Fills missing periods for the last `days` days with random but plausible rows |
| A107 | `POST /admin/test/kyc/{investorId}/approve` | | Approves without photos |

The investor app in a test environment shows "Test environment. Money here
isn't real." Test environments never talk to the real crypto provider.

## Checking your work

1. In a test environment, invest $1,000 High risk, call A103: the investment
   pays out by the rule, with a 2.5% fee on profit.
2. Remove one sales period, call A103 on another investment: it stays
   `"calculating"` and shows in A99 after 2 hours with `data_missing`.
3. A100 with `dryRun: true` shows the payout; the real call needs step-up.
4. Low risk with a falling unit value: the payout is exactly the amount in.
5. Settle an overpayment for an investor with $3 Available and $4.50 overpaid:
   $3.00 is taken, $1.50 is `notRecoveredCents`, Available is $0.00, and the
   next payout arrives in full.
6. Call A103 in production: `404`.
