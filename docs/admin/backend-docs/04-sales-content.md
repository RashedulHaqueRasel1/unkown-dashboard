# Sales data, unit value, corrections, updates and questions

| | |
| --- | --- |
| Status | Draft · plan Step 4 (flows F8, F8a, F8b, F9) |
| Screens | A product's Sales data, Updates and Questions tabs; CSV upload; Unit value formula; Requests |
| Rules | [00-rules.md](00-rules.md) |

| # | Endpoint | Who | Answers |
| --- | --- | --- | --- |
| A50 | `GET /company/products/{id}/sales?from=&to=` | company, admin acting | `SalesRow[]` and status |
| A51 | `PUT /company/products/{id}/sales/{period}` | company, admin acting | `SalesRow` |
| A52 | `POST /company/products/{id}/sales/import` | company, admin acting | `SalesImport` (preview) |
| A53 | `POST /company/products/{id}/sales/import/{importId}/commit` | company, admin acting | `SalesImport` |
| A54 | `POST /admin/products/{id}/sales/{period}/release` | admin | `SalesRow` |
| A55 | `POST /company/products/{id}/requests` with `type: "correction"` | owner (request), admin acting (direct) | `Request` `202`, or the result |
| A56 | `GET /admin/requests/{id}/preview` | admin | `SettlementPreview` |
| A57 | `GET /company/products/{id}/unit-value-formula` | company, admin acting | `UnitValueFormula` |
| A58 | `POST /admin/products/{id}/unit-value-formula/preview` | admin | Old and new candles |
| A59 | `PUT /admin/products/{id}/unit-value-formula` | admin | `UnitValueFormula` |
| A60 | `GET /company/products/{id}/candles?from=&to=` | company, admin acting | `AdminCandle[]` |
| A61 | `PUT /admin/products/{id}/candles/{t}` | admin | `AdminCandle`, or a preview |
| A62 | `POST /admin/products/{id}/unit-value/recalculate` | admin | A preview, or the result |
| A63 | `GET` · `POST /company/products/{id}/updates` · `PATCH …/updates/{updateId}` | company, admin acting | `Update` |
| A64 | `GET /company/questions?status=&productId=` | company, admin acting | `Question[]` |
| A65 | `POST /company/questions/{id}/answer` · `PATCH` | company, admin acting | `Question` |
| A66 | `POST /admin/content/{kind}/{id}/hide` · `/unhide` | admin | `204` |

## Before you start

- **Sales data publishes at once.** No admin approval (decided). It feeds the
  investor app's Sales tab (endpoint 27), the product's 30-day metrics
  (endpoint 25), the unit value candles (endpoint 26), the estimate
  (endpoint 28) and payouts.
- **A period is locked once a payout used it.** After that, it changes only
  through a correction (A55), never by A51 or an import.
- **Payouts use only data that is in and not flagged.** Flagged rows wait for
  an admin (A54). See [07](07-investments-payouts.md#how-a-payout-is-worked-out).
- **The unit value formula is set by an admin**, per product (A57 to A59).
  Companies can read it but not change it.

## SalesRow

```json
{
  "period": "2026-12-01T14:00:00Z",
  "interval": "1h",
  "unitsSold": 12,
  "revenueCents": 6000,
  "profitCents": 1080,
  "stockInMarket": 3150,
  "enteredBy": { "kind": "company_user", "id": "stf_7", "name": "Rahim Uddin", "onBehalfOf": null },
  "enteredAt": "2026-12-01T15:02:00Z",
  "flag": null,
  "releasedBy": null,
  "lockedAt": null
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `period` | date-time | Start of the period, on the interval boundary (`…:00:00Z` for `1h`, `T00:00:00Z` for `1d`) |
| `interval` | `"1h"` · `"1d"` | The product's formula interval (A57) |
| `unitsSold` | integer ≥ 0 | |
| `revenueCents`, `profitCents` | integer | `profitCents` may be negative |
| `stockInMarket` | integer or null | The latest one feeds `metrics.stockInMarket` |
| `flag` | `{ code, message }` or null | `code`: `"unusual_value"` when revenue or profit is over 3× or under ⅓ of the 30-day average; `"unit_value_capped"` when the unit value change hit the limit ([formula](#unit-value-formula)). Flagged rows show in the investor app, but **payouts wait** until released (A54) |
| `releasedBy` | `Actor` or null | Who released the flag |
| `lockedAt` | date-time or null | When a payout first used this period |

A50 answers newest first, and with the list:

```json
{ "data": [ /* SalesRow */ ], "nextCursor": null, "status": { "lastPeriod": "2026-12-01T14:00:00Z", "expectedBy": "2026-12-01T16:00:00Z", "late": false } }
```

**Late data:** when the next period has no row one interval after it ended,
`late` is `true`, investor endpoint 25 sends `"live": false`, the product shows
in the admin dashboard's "Data late", and the owner gets an email (once per
day at most).

## What the investor app reads from sales rows

Nobody types these; the backend works them out from `SalesRow`s, payouts and
campaigns. Days and months are UTC.

| Investor field | Endpoint | Worked out as |
| --- | --- | --- |
| Sales `points[]` for `30D` | 27 | One point per UTC day, the last 30 days: the **sum** of that day's rows' `unitsSold`, `revenueCents` and `profitCents` |
| Sales `points[]` for `6M`, `12M` | 27 | One point per UTC month (`"YYYY-MM"`), summed the same way |
| `points[].paidToInvestorsCents` | 27 | The investors' share of that point's profit: `profitCents × investorSharePercent / 100`, **`0` when the profit is 0 or less** (a loss lowers the unit value instead) |
| `metrics.unitsSold30d`, `metrics.revenue30dCents` | 24, 25 | Sums over the last 30 days |
| `metrics.stockInMarket` | 25 | The latest row's `stockInMarket`; otherwise the product's own `metrics.stockInMarket` |
| `metrics.priceCents`, `metrics.marginPercent` | 25 | From the product ([03](03-products-campaigns.md#productadmin)) |
| `dataUpdatedAt`, `live` | 25 | `enteredAt` of the newest row; `live` is `false` when the data is late (above) |
| `dailyRevenueCents` | 31 | The company's revenue over the last 30 days ÷ 30, over all its products |
| `revenue12m` | 31 | One entry per UTC month for the last 12 months, all products |
| `paidToInvestorsCents` | 31 | Over all the company's paid-out investments: the sum of `payoutCents − amountCents` where that is above 0, i.e. profit actually paid after fees |
| `investorCount` | 31 | Distinct investors with any investment in the company's products, ever |
| `trackRecord[]` | 31 | One per `"completed"` campaign: `round` = its order among the company's completed campaigns (1 = first), `raisedCents` = the pool at close, `estimatedPercent` = the expected estimate when it opened, `actualPercent` = the amount-weighted average of `(payoutCents − amountCents) ÷ amountCents × 100` over its investments |

## A51. `PUT /company/products/{id}/sales/{period}`

```json
{ "unitsSold": 12, "revenueCents": 6000, "profitCents": 1080, "stockInMarket": 3150 }
```

Creates or replaces that period. Permission `sales.write`. Audit action
`sales.write` with before and after.

| Error `code` | Status | When |
| --- | --- | --- |
| `period_locked` | 409 | A payout used it: ask for a correction (A55) |
| `period_in_future` | 422 | The period hasn't ended |
| `period_not_aligned` | 422 | Not on the interval boundary |
| `validation_failed` | 422 | Negative units or revenue, with `fields` |

## A52, A53. CSV import

A52: `multipart/form-data` with `file` (CSV, UTF-8, up to 5 MB, 10,000 rows).
Nothing is saved yet. The template the app offers:

```csv
period,unitsSold,revenue,profit,stockInMarket
2026-11-28,281,1405.00,252.90,3150
```

`period` is a date (`1d`) or date and hour in UTC (`2026-11-28T14:00`, `1h`).
Money is in dollars with up to two decimals; the backend turns it into
cents.

```json
{
  "importId": "imp_3",
  "expiresAt": "2026-12-01T16:00:00Z",
  "summary": { "rows": 30, "new": 28, "changed": 1, "unchanged": 0, "errors": 1, "warnings": 1 },
  "rows": [
    { "row": 14, "period": "2026-11-14T00:00:00Z", "action": "error", "message": "revenue \"12,40O\" isn't a number", "before": null, "after": null },
    { "row": 22, "period": "2026-11-22T00:00:00Z", "action": "new", "message": "Revenue is 4× the 30-day average.", "before": null, "after": { /* SalesRow values */ } },
    { "row": 3, "period": "2026-11-28T00:00:00Z", "action": "change", "message": null, "before": { "revenueCents": 120000 }, "after": { "revenueCents": 125000 } }
  ]
}
```

`action` is `"new"`, `"change"`, `"unchanged"` or `"error"`. A locked period
is an `"error"` ("Paid out already. Ask for a correction."). Two rows for the
same period are both errors.

A53 (no body) saves every row that isn't an error, as one change, and answers
the import with `"committedAt"`. `410 import_expired` after 1 hour.

## A54. Release a flagged row

`POST /admin/products/{id}/sales/{period}/release` `{ "reason" }`. The row
keeps its numbers and its flag; `releasedBy` is set, and waiting payouts can
use it. Permission `sales.release`.

## A55, A56. Corrections

For a **locked** period. The company asks; an admin decides.

```json
{
  "type": "correction",
  "changes": { "period": "2026-11-30T00:00:00Z", "unitsSold": 250, "revenueCents": 125000, "profitCents": 20000 },
  "reason": "The shop in Chattogram reported twice."
}
```

This is a `Request` ([03](03-products-campaigns.md#request)). An admin acting
as the company still sees the preview first: send `"dryRun": true` to get it.

A56 answers what approving it would do:

### SettlementPreview

```json
{
  "currency": "USD",
  "investmentsAffected": 96,
  "underpaid": { "count": 10, "totalCents": 4210 },
  "overpaid": { "count": 86, "totalCents": 31800, "recoverableNowCents": 29500, "notRecoverableCents": 2300, "investorsShortCount": 4 },
  "candlesChanged": 25,
  "runningInvestmentsAffected": 41
}
```

| Field | Notes |
| --- | --- |
| `underpaid` | Investors who will be paid the difference |
| `overpaid.recoverableNowCents` | What is in those investors' `availableCents` right now and will be taken back |
| `overpaid.notRecoverableCents` | What can't be taken; **the platform bears it**. Nothing is ever owed |
| `investorsShortCount` | Overpaid investors whose `availableCents` doesn't cover it |
| `runningInvestmentsAffected` | Active investments whose start unit value changes |

Approving (A47, step-up: yes) applies the new numbers, recalculates the
candles from that period on, and **settles** every paid-out investment that
used them, as described in
[07](07-investments-payouts.md#settling-a-correction). Audit action
`sales.correct`.

## Unit value formula

Admins choose it per product (decided). The backend works out the candles,
the estimate and payouts with it.

### UnitValueFormula

```json
{
  "type": "profit_based",
  "startUnitValue": 100.0,
  "interval": "1h",
  "maxChangePercent": 2.0,
  "effectiveFrom": "2026-11-20T09:00:00Z",
  "history": [
    { "type": "profit_based", "startUnitValue": 100.0, "interval": "1h", "effectiveFrom": "2026-11-20T09:00:00Z", "setBy": { /* Actor */ }, "reason": "Launch." }
  ]
}
```

Each period *t* has a **change** `g(t)`, and the unit value moves by it:

`U(t) = U(t−1) × (1 + g(t))`

| `type` | `g(t)` | Needs |
| --- | --- | --- |
| `"profit_based"` (default) | `profitCents(t) × investorSharePercent / 100 ÷ poolCents(t)` | Sales rows with `profitCents` |
| `"revenue_based"` | `revenueCents(t) × marginPercent / 100 × investorSharePercent / 100 ÷ poolCents(t)`: the profit is **estimated** from revenue and the product's `metrics.marginPercent` | `metrics.marginPercent` set: A59 answers `422 fields.type` ("Set the margin first") without it |
| `"manual"` | None. Candles only come from A61 | |

- `poolCents(t)` is the campaign pool at the start of the period. When it is
  0, `g(t) = 0`.
- **Both calculated types follow the same idea**: the investors' share of the
  period's profit, spread over the money invested. Revenue-based only differs
  in where the profit comes from (an estimate, for products whose profit is
  reported late). The unit value never jumps because sales doubled from one
  hour to the next; it moves by the profit the pool earned.
- **Limit per period:** `g(t)` is kept between `−maxChangePercent` and
  `+maxChangePercent` (A59; default **2%** for `1h`, **10%** for `1d`). When
  the calculated change is outside it, the limit is used **and the sales row
  gets the flag `unit_value_capped`**: like `unusual_value`, payouts that need
  that period wait until an admin checks and releases it (A54) or corrects it.
  This stops one wrong number from paying everyone too much.
- A period with no sales row has `g(t) = 0`, and its candle is still sent
  (`o = h = l = c`), so the chart has no gaps. Payouts still wait for the row
  ([07](07-investments-payouts.md#how-a-payout-is-worked-out)).
- Unit values are rounded to 6 decimal places ([rule 12](../../backend-docs/00-rules.md)).

### Which unit value counts when

All times are cut down to the formula's interval boundary ("floor"): for a
`1h` formula, 15:17 becomes 15:00; for `1d`, 00:00 UTC that day.

| Moment | Unit value used |
| --- | --- |
| Campaign start | `U(0) = startUnitValue`, at `floor(startsAt)` |
| **`startUnitValue`** of an investment | The unit value at `floor(createdAt)`: the last completed period's end, the same number the product page showed |
| **`currentUnitValue`** while active | The unit value at the end of the latest completed period |
| **`endUnitValue`** at payout | The unit value at `floor(maturesAt)` |

So a High risk investment made at 15:17 on a `1h` formula uses the 24 periods
from 15:00 that day to 15:00 the next day. On a `1d` formula the same
investment uses one period: 00:00 to 00:00.

### Candles (investor endpoint 26)

For each candle interval, `o` = the unit value at its start, `c` = at its
end, `h` and `l` = the highest and lowest value at any period end inside it.
A `1h` formula drawn as `1d` candles uses the 24 hourly values.

### Estimate (investor endpoint 28)

- With **fewer than 30 days** of unit values: `basis: "company_forecast"`.
  `expectedCents` uses the middle of the product's `forecast`,
  `goodCents` its `maxPercent` and `poorCents` its `minPercent`.
- After that, `basis: "history_90d"`:
  1. Take every window of the plan's length (24 hours, 7 days or 15 days)
     whose end is in the last 90 days, one window per period.
  2. For each, the return `r = U(end) ÷ U(start) − 1`.
  3. Apply the payout rule to `amountCents` with that `r`: the low risk
     floor, then the 2.5% transaction fee on any profit
     ([07](07-investments-payouts.md#how-a-payout-is-worked-out)).
  4. `poorCents` = the 25th percentile, `expectedCents` = the median,
     `goodCents` = the 75th percentile of those results.
- Windows with a capped or flagged period still count, with the capped value.

### A58, A59. Preview and change it

A58 takes the same body as A59 without `reason` and answers the last 30 days
drawn both ways:

```json
{ "current": [ /* Candle */ ], "proposed": [ /* Candle */ ], "runningInvestmentsAffected": 41 }
```

A59 (step-up: yes, permission `unit_value.edit`):

```json
{ "type": "revenue_based", "startUnitValue": 100.0, "interval": "1h", "maxChangePercent": 2.0, "effectiveFrom": "2026-12-02T00:00:00Z", "reason": "Profit is reported a week late." }
```

- **Only periods from `effectiveFrom` on** use the new formula; earlier
  candles stay as they are, so the chart doesn't jump. `effectiveFrom` can't
  be in the past (`422 fields.effectiveFrom`).
- `startUnitValue` only matters before the campaign starts; afterwards the new
  formula continues from the last unit value.
- Running investments pay out with the unit value at `maturesAt`, worked out
  by whichever formula was in force then.

## Candles

### AdminCandle

```json
{ "t": "2026-11-30T00:00:00Z", "o": 121.1, "h": 121.6, "l": 121.0, "c": 121.38, "source": "formula", "editedBy": null, "usedInPayouts": true }
```

`source` is `"formula"` or `"manual"`. `usedInPayouts` is `true` when a
paid-out investment started or ended on it.

### A61. Edit a candle

`PUT /admin/products/{id}/candles/{t}` (step-up: yes, permission
`unit_value.edit`):

```json
{ "o": 121.1, "h": 121.6, "l": 121.0, "c": 121.2, "reason": "Late shop report.", "settlePayouts": true, "dryRun": false }
```

- `l ≤ o, c ≤ h`, all above 0: otherwise `422`.
- With `dryRun: true` it answers the `SettlementPreview` and the candles that
  would change.
- When `usedInPayouts` is `true`, **`settlePayouts` is required**: `true`
  settles those investments as in [07](07-investments-payouts.md#settling-a-correction);
  `false` changes the chart only. Missing: `422 fields.settlePayouts`.
- The next candle's `o` follows the edited `c`. Later candles from the formula
  are recalculated from the edited value.
- A hand-edited candle is **not** overwritten when new sales arrive; only A62
  replaces it.

### A62. Recalculate from sales

`{ "from", "to", "reason", "settlePayouts", "dryRun" }`. Works out every candle
in the range again with the formula in force, replacing hand edits. Step-up:
yes. Same preview and `settlePayouts` rules as A61.

## A63. Updates

```json
{ "id": "upd_1", "title": "New shop in Chattogram", "body": "We opened…", "postedAt": "2026-11-20T10:00:00Z", "editedAt": null, "hidden": false, "author": { /* Actor */ } }
```

- `POST` `{ title, body }`: title 3 to 80 characters, body 10 to 5,000, plain
  text (line breaks kept, no HTML or Markdown). **Publishes at once**, no
  approval (decided). Investors in the product and watchers get a
  `company_update` notification.
- `PATCH` `{ title?, body? }` sets `editedAt`. Audit keeps the old text.
- Investor endpoint 29 gains `editedAt` (an added field).

## A64, A65. Answer a question

A64 lists questions on the company's products, unanswered first then oldest
first: the investor `Question` plus `productId`, `hidden` and `answer.by`.
`askedBy` stays first name and initial.

A65 `POST /company/questions/{id}/answer` `{ "body" }` (10 to 2,000
characters, plain text): publishes at once, the investor who asked gets a
notification. `PATCH` the same path to edit: sets **`answer.editedAt`**,
which the investor app shows as "Edited" (an added field in investor
endpoint 30). `409 already_answered` for a second POST.

Questions unanswered for 48 hours show in both dashboards.

## A66. Hide and show content

`POST /admin/content/{kind}/{id}/hide` and `/unhide`, `{ "reason" }`, where
`kind` is `update`, `question` or `answer`. Hidden content disappears from
the investor app at once but is kept. Permission `content.moderate`.

## Checking your work

1. As a company, `PUT` an hour of sales: the investor Sales tab and the chart
   show it, and `live` is `true`.
2. Send revenue 4× the average: the row is flagged; a payout that needs it
   stays `calculating` until an admin releases it.
3. Import a CSV with one bad row: the preview shows it; commit saves the rest.
4. After a payout, `PUT` that period: `409 period_locked`. Ask for a
   correction; the admin preview shows under- and overpaid totals.
5. Change the formula from tomorrow: today's candles don't change.
6. Post an update: watchers get `company_update`; edit it: `editedAt` is set.
