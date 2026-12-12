# Products and campaigns: review, pause, resume, close, requests

| | |
| --- | --- |
| Status | Draft · plan Step 3 (flows F5, F6) |
| Screens | Products, New product, a product's Details and Campaign tabs, Requests, the admin Inbox |
| Rules | [00-rules.md](00-rules.md) |

| # | Endpoint | Who | Answers |
| --- | --- | --- | --- |
| A34 | `GET /company/products?reviewStatus=&campaignStatus=` | company, admin acting | `ProductAdmin[]` |
| A35 | `POST /company/products` | company, admin acting | `ProductAdmin`, `201` |
| A36 | `GET /company/products/{id}` | company, admin acting | `ProductAdmin` |
| A37 | `PATCH /company/products/{id}` | company, admin acting | `ProductAdmin` |
| A38 | `POST /company/products/{id}/submit` | owner, admin acting | `ProductAdmin` |
| A39 | `GET /admin/products?reviewStatus=&campaignStatus=&companyId=&q=&sort=` | admin | `ProductAdmin[]`, with `total` |
| A40 | `POST /admin/products/{id}/approve` | admin | `ProductAdmin` |
| A41 | `POST /admin/products/{id}/request-changes` | admin | `ProductAdmin` |
| A42 | `POST /company/products/{id}/campaign/pause` | owner, admin acting | `ProductAdmin` |
| A43 | `POST /company/products/{id}/campaign/resume` | owner (request), admin acting (direct) | `Request` `202`, or `ProductAdmin` |
| A44 | `POST /company/products/{id}/requests` | owner (request), admin acting (direct) | `Request` `202`, or `ProductAdmin` |
| A45 | `GET /company/requests?status=` · `DELETE /company/requests/{id}` | company, admin acting | `Request[]` · `204` |
| A46 | `GET /admin/requests?status=&type=&companyId=` | admin | `Request[]`, with `total` |
| A47 | `POST /admin/requests/{id}/approve` | admin | `Request` |
| A48 | `POST /admin/requests/{id}/reject` | admin | `Request` |
| A49 | `POST /company/products/{id}/campaign/close` | owner (request), admin acting (direct) | `Request` `202`, or `ProductAdmin` |

The investor app reads products through investor endpoints 24 to 33
([../../backend-docs/04-browse.md](../../backend-docs/04-browse.md)). This
file is where that data comes from.

## Before you start

- **Two statuses.** `reviewStatus` is the product's way to approval; investors
  never see it. `campaign.status` starts once approved; investors see it.

  | `reviewStatus` | Means |
  | --- | --- |
  | `"draft"` | Being written. Every field can change |
  | `"in_review"` | Sent by the owner (A38), waiting for an admin |
  | `"changes_requested"` | An admin asked for changes (A41); editable again |
  | `"approved"` | Approved (A40); `campaign` is set |

  | `campaign.status` | Investors | New investments |
  | --- | --- | --- |
  | `"scheduled"` | "Opens on 5 Dec" | No |
  | `"live"` | Normal | Yes |
  | **`"paused"`** (new) | "Paused" | No. Running investments carry on; auto-renew is skipped |
  | `"fully_funded"` | "Fully funded" | No |
  | `"closed"` | "Closed to new investments" | No |
  | `"completed"` | Results | No |

- **Who needs approval** (plan rule 3):
  - Publishing a product: admin approval (A38 → A40).
  - **Pausing: never.** A company owner pauses at once (A42).
  - Resuming, changing terms, closing, removing a risk: a request (A43, A44,
    A49) that an admin approves (A47).
  - An admin, or an admin acting as the company, does all of these directly.
- **Running investments never change** when terms change: a new limit, share
  or end date applies to new investments only.
- Only products with `campaign.status` `live`, `paused` or `fully_funded`
  appear in investor lists (endpoint 24), plus `scheduled` on the company's
  own page.

## ProductAdmin

```json
{
  "id": "prd_1",
  "slug": "dhaka-tea-co-premium-blend",
  "company": { "id": "co_1", "slug": "dhaka-tea-co", "name": "Dhaka Tea Co" },
  "reviewStatus": "approved",
  "name": "Premium tea blend",
  "imageFileId": "fil_4",
  "imageUrl": "https://cdn.example/p/123.jpg",
  "category": "food_and_drink",
  "description": "A black tea blend grown in Sylhet and sold in 340 shops.",
  "plans": ["high_risk", "low_risk"],
  "investorSharePercent": 40,
  "limits": { "minInvestmentCents": 5000, "maxInvestmentCents": 500000 },
  "forecast": { "minPercent": 4.0, "maxPercent": 7.0 },
  "metrics": { "priceCents": 500, "marginPercent": 18.0, "stockInMarket": 3150 },
  "risks": [{ "id": "rsk_1", "text": "Tea prices rose 12% last year." }],
  "documents": [{ "fileId": "fil_9", "title": "2025 accounts" }],
  "campaign": {
    "status": "paused",
    "currency": "USD",
    "targetCapCents": 5000000,
    "poolCents": 3200000,
    "investorCount": 214,
    "startsAt": "2026-11-20T09:00:00Z",
    "endsAt": "2026-12-05T13:00:00Z",
    "runningCents": 1840000,
    "runningCount": 96,
    "autoRenewCount": 41,
    "watcherCount": 312,
    "pausedAt": "2026-12-01T15:05:00Z",
    "pausedBy": { "kind": "company_user", "id": "stf_7", "name": "Rahim Uddin", "onBehalfOf": null },
    "pauseReason": "Fire at the factory.",
    "pausesLast30Days": 1
  },
  "reviewComments": [],
  "openRequests": [{ "id": "req_5", "type": "resume", "status": "pending" }],
  "submittedAt": "2026-11-15T10:00:00Z",
  "approvedAt": "2026-11-16T12:00:00Z",
  "createdAt": "2026-11-14T09:00:00Z"
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `plans` | `("high_risk" \| "low_risk")[]` | At least one. Low risk always offers 7 and 15 days |
| `investorSharePercent` | number, 1 to 100 | Share of net profit that goes to investors (investor endpoint 25) |
| `limits` | object | `minInvestmentCents ≥ 100`, `maxInvestmentCents ≥ min` |
| `forecast` | `{ minPercent, maxPercent }` | The company's forecast. The estimate uses it (`basis: "company_forecast"`) until the product has 30 days of sales; then it uses history ([04](04-sales-content.md#unit-value-formula)) |
| `metrics` | object | Each may be `null` ("Not reported"). `unitsSold30d` and `revenue30dCents` in the investor API come from sales data, not from here |
| `risks` | `{ id, text }[]` | At least one to submit. Shown to investors as a list |
| `campaign` | object or null | `null` until approved. The first seven fields are the investor `campaign` object; the rest are for staff |
| `campaign.runningCents`, `runningCount`, `autoRenewCount`, `watcherCount` | integer | Shown in the pause and close dialogs: what will be affected |
| `campaign.pausedAt`, `pausedBy`, `pauseReason` | | `null` unless paused |
| `reviewComments` | `{ field, message, by, at }[]` | From A41. `field` is a field path such as `limits.minInvestmentCents`, or `null` for the whole product |
| `openRequests` | `{ id, type, status }[]` | Pending requests for this product |

## A35, A37. Create and edit

A35 takes the editable fields and starts as `"draft"`. Only `name` is needed
to save a draft; everything is checked on submit (A38).

On A35 and A37 any field may be `null` for "not filled in yet". The API keeps
it empty (`""` for text, `0` for numbers and limits, `null` for a forecast), and
A38 and A40 name each empty field that must be filled in.

A37 takes any subset. What can change depends on `reviewStatus`:

| Field | `draft` or `changes_requested` | `in_review` | `approved` |
| --- | --- | --- | --- |
| `description`, `imageFileId`, `documents`, `metrics` | ✅ | ❌ `409 in_review` | ✅ at once, audited |
| Adding a risk | ✅ | ❌ | ✅ at once |
| Removing a risk | ✅ | ❌ | Request `remove_risk` (A44) |
| `name`, `category`, `plans`, `investorSharePercent`, `limits`, `forecast` | ✅ | ❌ | Request `change_terms` (A44) |
| `campaign.targetCapCents`, `startsAt`, `endsAt` | ✅ (proposed values) | ❌ | Request `change_terms` (A44) |

A gated field sent to A37 on an approved product answers
**`409 needs_request`** with the field names in `fields`. An admin acting as
the company (S8) can send every field to A37 directly; each change still
needs `reason`.

The owner can take a product back from `in_review` to `draft` by
`PATCH { "reviewStatus": "draft" }`.

## A38. Submit for review

No body. Checks everything; problems answer `422` with `fields`, for example
`{ "risks": "Add at least one risk.", "campaign.endsAt": "The end must be after the start." }`.
Then `reviewStatus: "in_review"`, and the product shows in the admin Inbox.
`403 company_suspended` while the company is suspended.

## A40, A41. Approve or ask for changes

A40 `{ "startsAt"?: date-time, "reason"?: string }`: sets `reviewStatus` to
`"approved"` and creates the campaign as `"scheduled"` (or `"live"` when
`startsAt` is now or past). An admin can approve a draft directly.

A41 `{ "comments": [{ "field", "message" }] }`: `reviewStatus`
`"changes_requested"`; emails the owner. Comments show next to their fields.

## A42. Pause (direct, no approval)

```json
{ "reason": "Fire at the factory." }
```

Allowed while `campaign.status` is `"live"` or `"fully_funded"`. At once:

1. `campaign.status` becomes `"paused"`; investor lists and the product page
   show it within a minute.
2. New investments answer `409 campaign_paused` (below).
3. Every admin gets an email, and the pause shows in the admin Inbox as
   "Paused by company" **to look at, not to approve**.
4. Audit action `campaign.pause`.

`409 invalid_campaign_status` from any other status. Pausing twice answers
the same paused product (`200`).

## A43. Resume

`{ "reason" }`. From `"paused"` only.

- **Company owner:** creates a `resume` request, answers `202` with the
  `Request`. The campaign stays paused until an admin approves.
- **Admin acting as the company:** resumes at once and answers the
  `ProductAdmin`.

On resume, `campaign.status` becomes `"live"`, or `"fully_funded"` if no space
is left. People with the product on their watchlist get a `campaign_resumed`
notification. After `endsAt`, resume answers `409 campaign_ended`: change
`endsAt` first.

## A44. Requests

```json
{
  "type": "change_terms",
  "changes": { "campaign.endsAt": "2026-12-20T13:00:00Z", "limits.maxInvestmentCents": 800000 },
  "reason": "Factory output doubled."
}
```

| `type` | `changes` | When approved |
| --- | --- | --- |
| `"resume"` | `{}` | As A43 for an admin |
| `"change_terms"` | Any gated field from A37, by path | Applied to the product; new investments use the new terms |
| `"close"` | `{}` | As A49 for an admin |
| `"remove_risk"` | `{ "riskId": "rsk_1" }` | The risk is removed from the product page |
| `"correction"` | See [04](04-sales-content.md#a55-a56-corrections) | Applied as in 04 |

### Request

```json
{
  "id": "req_5",
  "type": "resume",
  "status": "pending",
  "product": { "id": "prd_1", "name": "Premium tea blend" },
  "company": { "id": "co_1", "name": "Dhaka Tea Co" },
  "changes": {},
  "current": {},
  "reason": "The factory is repaired.",
  "requestedBy": { "kind": "company_user", "id": "stf_7", "name": "Rahim Uddin", "onBehalfOf": null },
  "requestedAt": "2026-12-01T16:00:00Z",
  "decidedBy": null,
  "decidedAt": null,
  "decisionReason": null
}
```

| Field | Notes |
| --- | --- |
| `status` | `"pending"` · `"approved"` · `"rejected"` · `"cancelled"` · `"expired"` |
| `current` | The present value of every field in `changes`, so the admin sees before and after |
| `decisionReason` | Required on reject; sent to the company by email |

One pending request of each type per product: a second answers
`409 request_pending` with the open request's `id`. A pending request
**expires** (`"expired"`) when it can no longer apply, for example a `resume`
after the campaign closed; the owner gets an email.

## A45 to A48. Listing and deciding

- A45: the company's requests, newest first. `DELETE` cancels a pending one
  (`409 already_decided` otherwise).
- A46: oldest pending first. Pending for over 24 hours shows red; at 24 hours
  every admin gets a reminder email.
- A47 `{ "reason"?: string }` applies it. A48 `{ "reason": string }` refuses
  it. Both answer `409 already_decided` for a decided request. Step-up: yes
  for `change_terms` and `close`.

## A49. Close a campaign

`{ "reason", "confirmName": "Premium tea blend" }`. Allowed while `live`,
`paused` or `fully_funded`.

- **Company owner:** creates a `close` request, `202`.
- **Admin acting as the company:** closes at once. Step-up: yes, and
  `confirmName` must match the product name (`422 fields.confirmName`).

`campaign.status` becomes `"closed"`. Running investments carry on and pay out
as normal; auto-renew is skipped for them like a pause. When the last one has
paid out, the system sets `"completed"` and adds the round to the company's
`trackRecord`. A closed campaign can't open again: a new round is a new
product.

## What the system does on its own

| When | Change | Actor |
| --- | --- | --- |
| `startsAt` passes | `scheduled` → `live` | `system` |
| Space left reaches 0 | `live` → `fully_funded` | `system` |
| Space opens again (a cancel, a bigger target) | `fully_funded` → `live` | `system` |
| `endsAt` passes | `live`, `paused` or `fully_funded` → `closed` | `system` |
| Last running investment paid out | `closed` → `completed` | `system` |
| `endsAt` is **24 hours away** and the campaign is `live` | A **`closing_soon`** notification (investor endpoint 51, an existing type) to everyone watching the product who has no active investment in it, linking to the product. **Once per product per investor**; not sent again if `endsAt` moves | `system` |

Each one is an audit entry with the `system` actor.

## What investors see

Changes to the investor API ([../../backend-docs/](../../backend-docs/README.md)),
to agree with the frontend before sending:

- **`campaign.status: "paused"`** in endpoints 24, 25, 32a and 33. The app
  needs an update to show "Paused"; until then it shows "Closed".
- **`POST /investments` (44)** answers **`409 campaign_paused`** for a paused
  campaign, or while the emergency switch pauses all investments
  ([08](08-settings-dashboard.md#a110-emergency-switches)). Message: "This
  product is paused. Your money is still in your wallet."
- **Auto-renew while paused or closed:** the investment pays out as normal,
  `renewedToId: null`, the payout stays in `availableCents`, and the investor
  gets a **`renew_skipped`** notification ("Dhaka Tea Co paused this
  product, so your money is back in your wallet."), linking to the
  investment.
- **`campaign_resumed`** notification to watchers, linking to the product.
- Cancelling within 15 minutes (45) still works while paused.

## Funding rounds

A product raises money in one of two ways, chosen when it is made
(`fundingModel`):

- **`"classic"`** (the default, everything above): investors come in any
  day, lock for 24 hours or 7/15 days, and the result follows the unit value.
- **`"round"`**: the company raises money for one project in a fixed
  window. A round uses **one plan**:
  - **Low risk, fixed return.** The company states its own money, the
    target, the funding window (`campaign.startsAt` to `endsAt`), when the
    work ends (`round.workEndsAt`) and the payout day (`round.payoutAt`).
    Every investor gets `amount × (1 + fixedReturnPercent)` on the payout
    day. If the target isn't reached, the work goes ahead and the percent is
    paid on what was raised.
  - **High risk, slots.** The company opens slots of **4, 8, 12, 16 or 24
    hours** and sets each slot's result in advance (`slotRates`, −100 to
    +1000 percent). A slot starts the moment the investor invests. The
    investor sees the result only when the slot ends.

### ProductAdmin.round

`null` for a classic product.

```json
{
  "fundingModel": "round",
  "round": {
    "plan": "low_risk",
    "ownContributionCents": 2000000,
    "fixedReturnPercent": 6.5,
    "slotHours": [],
    "slotRates": [],
    "workEndsAt": "2026-12-30T00:00:00Z",
    "payoutAt": "2026-12-31T00:00:00Z",
    "money": {
      "raisedCents": 3000000,
      "releasedAt": "2026-12-16T09:00:00Z",
      "releasedCents": 3000000,
      "repaidCents": 0,
      "runningCents": 3000000,
      "owedCents": 3195000,
      "cashCents": 0,
      "shortCents": 3195000,
      "reserveCents": 0,
      "debtCents": 0
    }
  }
}
```

| Field | Notes |
| --- | --- |
| `fundingModel` | `"classic"` or `"round"`. Can't change once approved |
| `round.plan` | The one plan in `plans` |
| `round.ownContributionCents` | The company's own money in the project, shown to investors next to the target. Optional |
| `round.fixedReturnPercent` | Low risk only. Above 0 |
| `round.slotHours` | High risk only. The open slots |
| `round.slotRates` | High risk only: `{ slotHours, percent }[]`, one per open slot. **Staff only**: never sent to investors. Can change while live (A37, audited); the percent is locked on each investment when it is made, so a change affects new investments only |
| `round.workEndsAt`, `payoutAt` | Low risk only. Funding end < work end ≤ payout day. Moving `payoutAt` on a live round moves the payout of its running investments |
| `round.money` | `null` until approved. See [09](09-money-flow.md#round-money) |

Rules on submit (A38) and approve (A40), answered as `422` with `fields`:

| Field | Message |
| --- | --- |
| `plans` | "A funding round uses one plan: Low risk or High risk." |
| `round.fixedReturnPercent` | "Enter the fixed return." |
| `round.workEndsAt` | "Enter when the work ends." / "The work must end after funding ends." |
| `round.payoutAt` | "Enter the payout date." / "The payout must be on or after the day the work ends." / "The payout must be in the future." |
| `round.slotHours` | "Open at least one slot." |
| `round.slotRates` | "Set the result for every open slot." |

`investorSharePercent` and `forecast` aren't needed for a round. A company
that still **owes the reserve fund** for an earlier round can't submit or be
approved: `409` "This company owes the reserve fund for an earlier round. It
must pay that back first."

`fundingModel` and `round.*` (except `slotRates`) are gated like the other
terms: on an approved product they need a `change_terms` request (A44).

### What investors see of a round

- Endpoints 24 and 25 add `funding`: `null` for classic, otherwise
  `{ model: "round", plan, ownContributionCents, fixedReturnPercent,
  slotHours, workEndsAt, payoutAt, releasedAt }`. `estimate` is `null`.
  Slot results are never in it.
- `POST /investments` (44) takes `slotHours` (High risk) instead of
  `lockDays`; `autoRenew` is always off. The cancel window is **5 minutes**,
  and cancelling is refused (`409 round_released`) once money was sent to
  the company.
- The investment's `round` is `{ slotHours, returnPercent, resultAt }`.
  `returnPercent` is `null` for High risk until `resultAt` passes.
- Endpoint 28 (estimate) answers the fixed result for a Low risk round and
  `409 estimate_unavailable` for High risk.

## Checking your work

1. As a company owner, create a product, submit it with no risks: `422`.
   Add a risk, submit, approve it as an admin: it shows on Explore.
2. Pause it as the owner: Explore shows "Paused" (or "Closed" before the app
   update), Invest answers `409 campaign_paused`, admins get an email.
3. Ask to resume: `202`, still paused. Approve the request: it is live again
   and watchers get `campaign_resumed`.
4. As the owner, `PATCH` `limits` on the approved product: `409 needs_request`.
5. As an admin acting as the company, close it with a wrong `confirmName`:
   `422`. With the right one and a step-up token: `closed`.
