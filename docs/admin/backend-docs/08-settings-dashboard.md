# Settings, emergency switches, messages, dashboards and the inbox

| | |
| --- | --- |
| Status | Draft · plan Step 8 (flows F7, F16, and the Dashboard and Inbox screens) |
| Screens | Settings (Fees, Rules, Emergency), Messages, the admin Dashboard and Inbox, the company Dashboard |
| Rules | [00-rules.md](00-rules.md) |

| # | Endpoint | Who | Answers |
| --- | --- | --- | --- |
| A108 | `GET` · `PUT /admin/settings/fees` | admin | `FeeSettings` |
| A109 | `GET` · `PUT /admin/settings/rules` | admin | `RuleSettings` |
| A110 | `GET` · `PUT /admin/emergency` | admin | `Emergency` |
| A111 | `GET` · `POST /admin/messages` | admin | `Message[]` · `Message` |
| A112 | `GET /admin/dashboard` | admin | `AdminDashboard` |
| A113 | `GET /admin/inbox?type=` | admin | `InboxItem[]`, with `counts` |
| A114 | `GET /company/dashboard` | company, admin acting | `CompanyDashboard` |

Coin and network settings are in [06](06-wallet-ops.md#a94-a95-coin-and-network-settings).

## A108. Fees

```json
{
  "current": { "transactionFeePercent": 2.5, "withdrawalFeePercent": 2.5, "effectiveFrom": "2026-11-01T00:00:00Z" },
  "scheduled": null,
  "history": [{ "transactionFeePercent": 2.5, "withdrawalFeePercent": 2.5, "effectiveFrom": "2026-11-01T00:00:00Z", "setBy": { /* Actor */ }, "reason": "Launch." }]
}
```

| Fee | Rate (decided) | Taken |
| --- | --- | --- |
| `transactionFeePercent` | **2.5%** | On the profit at payout, only when there is a profit ([07](07-investments-payouts.md#how-a-payout-is-worked-out)) |
| `withdrawalFeePercent` | **2.5%** | On the profit part of a withdrawal (investor endpoint 38) |
| Network fee | Per coin and network ([06](06-wallet-ops.md#a94-a95-coin-and-network-settings)) | On every withdrawal, always paid by the investor |

`PUT` `{ transactionFeePercent, withdrawalFeePercent, effectiveFrom, reason }`,
step-up: yes. Rates 0 to 50, up to 2 decimals. `effectiveFrom` now or later;
a later one becomes `scheduled`. **A new transaction fee applies only to
investments started after `effectiveFrom`**; a new withdrawal fee only to
withdrawals requested after it.

The investor app's fees page and FAQ show these rates; once the public site
reads them from the API, add them to the public `/platform` endpoint.

## A109. Rules

```json
{ "cancelWindowMinutes": 15, "addressCoolingOffHours": 24, "dataLateAfterMinutes": 60, "unusualValueFactor": 3, "companyPaymentDueDays": 7, "reserveAlertBelowCents": 1000000 }
```

`PUT` the same with `reason`, step-up: yes. `cancelWindowMinutes` sets
`cancellableUntil` for new investments only. `unusualValueFactor` drives the
sales `unusual_value` flag ([04](04-sales-content.md#salesrow)).
`companyPaymentDueDays` is how long after a period ends a company's profit
share for it is due; `reserveAlertBelowCents` is when the reserve fund counts
as low ([09](09-money-flow.md#treasury-a115)).

## A110. Emergency switches

```json
{
  "pauseInvestments": false,
  "pauseDeposits": false,
  "pauseWithdrawals": false,
  "platformNotice": null,
  "changedBy": null,
  "changedAt": null,
  "reason": null
}
```

`PUT` takes the switches, `platformNotice` (plain text, up to 140 characters,
or `null`), `reason`, and `confirmText: "PAUSE ALL"` when turning any switch
on. Step-up: yes, on and off. Every admin is emailed on every change.

| Switch | Investor API while on |
| --- | --- |
| `pauseInvestments` | 44 answers `409 campaign_paused` with the notice as `message`. Running investments pay out as normal |
| `pauseDeposits` | 36 sends `depositsOpen: false` on every pair; 37 answers `409 deposits_paused`. Coins that still arrive are credited |
| `pauseWithdrawals` | 36 sends `withdrawalsOpen: false` on every pair; 39 and 40 answer `409 withdrawals_paused`. Withdrawals already approved are still sent |

`platformNotice` is sent to investors in **`GET /me`** (investor endpoint 6,
an added field, see [05](05-investors-kyc.md#changes-to-get-me)); the app shows
it at the top of every screen while it isn't `null`.

## A111. Messages to investors

`POST /admin/messages`:

```json
{
  "audience": { "type": "product_investors", "productId": "prd_1" },
  "title": "Factory update",
  "body": "Premium tea blend is paused while the factory is repaired. Your money is safe.",
  "link": { "kind": "product", "id": "dhaka-tea-co-premium-blend" },
  "dryRun": true
}
```

| `audience.type` | Who |
| --- | --- |
| `"all"` | Every active investor |
| `"product_investors"` | Investors with an active or calculating investment in `productId` |
| `"product_watchers"` | Investors watching `productId` |
| `"kyc_not_started"`, `"kyc_rejected"` | By identity-check status |
| `"investors"` | `investorIds` (up to 1,000) |

- `title` up to 60 characters, `body` up to 140, plain text, by the investor
  wording rules. `link` as in investor endpoint 51.
- `dryRun: true` answers `{ "recipientCount": 214 }`. The real send needs
  step-up and can't be undone.
- Investors get a notification of the **new type `platform_message`**.
- `GET /admin/messages` lists sent messages: the request plus
  `{ id, recipientCount, sentBy, sentAt }`.

## A112. `GET /admin/dashboard`

```json
{
  "currency": "USD",
  "investedNowCents": 124050000,
  "investorCount": 3214,
  "todayDepositsCents": 4820000,
  "todayWithdrawalsCents": 2194000,
  "waiting": {
    "applications": 3,
    "productReviews": 2,
    "requests": 1,
    "companyPauses": 1,
    "kyc": 4,
    "withdrawals": 2,
    "stuckPayouts": 1
  },
  "attention": {
    "dataLate": [{ "productId": "prd_1", "name": "Premium tea blend", "lateSince": "2026-12-01T13:00:00Z" }],
    "unansweredOver48h": 5,
    "depositsConfirmingOver1h": 2,
    "oldestWaiting": { "kind": "application", "id": "app_12", "since": "2026-11-28T10:00:00Z" },
    "reserveLow": false,
    "companiesBehind": 1,
    "ledgerBalanced": true
  },
  "liveCampaigns": [{ "productId": "prd_1", "name": "Premium tea blend", "companyName": "Dhaka Tea Co", "status": "live", "poolCents": 3200000, "targetCapCents": 5000000, "endsAt": "2026-12-05T13:00:00Z" }]
}
```

"Today" is the UTC day. `liveCampaigns` covers `live`, `paused` and
`fully_funded`, ending soonest first, up to 20. Answer within 300 ms; counts
may be up to a minute old.

## A113. `GET /admin/inbox`

Everything waiting for an admin, in one list: company pauses first, then the
oldest. `type` filters: `application`, `product_review`, `request`,
`company_pause`, `kyc`, `withdrawal`, `stuck_payout`.

```json
{
  "counts": { "all": 12, "application": 3, "product_review": 2, "request": 1, "company_pause": 1, "kyc": 4, "withdrawal": 2, "stuck_payout": 1 },
  "data": [{
    "type": "company_pause",
    "id": "prd_1",
    "title": "Paused by company · Premium tea blend",
    "subtitle": "Dhaka Tea Co · \"Fire at the factory.\"",
    "since": "2026-12-01T15:05:00Z",
    "level": "alert",
    "link": { "kind": "product", "id": "prd_1" }
  }],
  "nextCursor": null
}
```

`level` is `"normal"`, `"warning"` (over the time target, plan section 10) or
`"alert"`. A company pause leaves the inbox once an admin opens it and marks
it seen: `POST /admin/inbox/company_pause/{productId}/seen`.

The app asks for `counts` every 30 seconds for the menu badge; keep it cheap.

## A114. `GET /company/dashboard`

```json
{
  "currency": "USD",
  "toDo": [
    { "kind": "sales_due", "productId": "prd_1", "text": "Send today's sales data", "dueAt": "2026-12-01T15:00:00Z" },
    { "kind": "unanswered_questions", "count": 2, "text": "2 questions waiting for an answer" },
    { "kind": "changes_requested", "productId": "prd_2", "text": "Admin asked for changes on \"Green tea\"" },
    { "kind": "request_decided", "requestId": "req_5", "text": "Resume approved for Premium tea blend" }
  ],
  "raisedCents": 3200000,
  "investorCount": 214,
  "paidToInvestorsCents": 1860000,
  "products": [{ "id": "prd_1", "name": "Premium tea blend", "reviewStatus": "approved", "campaignStatus": "live", "poolCents": 3200000, "targetCapCents": 5000000, "endsAt": "2026-12-05T13:00:00Z" }]
}
```

Totals are over the company's own products only. No investor names, phones,
emails or addresses ever reach a company (plan section 2).

## Emails

Every email the admin and company side sends. Plain, short, in English, from
a no-reply address, with one link. **Investors get none of these**: investor
emails stay as in the investor docs, and nothing an admin does as an investor
emails them ([05](05-investors-kyc.md#what-changes-inside-an-act-as-session)).

### To applicants and company teams

| When | To | Says | Link |
| --- | --- | --- | --- |
| Application approved (A18) | The new owner | "You're invited to manage {company} on Vestora." Expires in 7 days | The invite page (A7) |
| More information asked (A19) | The application's contact | The admin's message | The public apply page |
| Application rejected (A20) | The application's contact | The admin's reason | None |
| Team invite (A31), new owner (A27) | The invited person | "{inviter} invited you to {company} on Vestora." | The invite page |
| Product changes requested (A41) | Company owners | "An admin asked for changes on {product}." | The product |
| Product approved (A40) | Company owners | "{product} is approved and opens on {startsAt}." | The product |
| Request decided (A47, A48) | Company owners | "Your request to {type} {product} was approved" or "refused: {reason}" | The request |
| Request expired | Company owners | "Your request to {type} {product} no longer applies." | The request |
| Sales data late | Company owners, at most once a day per product | "We haven't had sales data for {product} since {time}. Payouts are waiting." | Sales data |
| Payout waiting for data (A99 `data_missing`) | Company owners | "Investors' payouts for {product} are waiting for sales from {period}." | Sales data |
| Company suspended or reactivated (A26) | Company owners | The fact, and for a suspension the reason | Sign-in |
| Password reset (A9) | The person | The reset link, valid 1 hour | Reset page |
| Two-step reset by an admin (A13) | The person | "Your two-step sign-in was reset. Set it up again when you next sign in." | Sign-in |

### To every admin

| When | Says |
| --- | --- |
| A company paused a campaign (A42) | "{company} paused {product}: {reason}" |
| A request has waited 24 hours | "{count} requests have waited over 24 hours." |
| An emergency switch changed (A110) | Which switch, on or off, by whom, the reason |
| A staff sign-in from a new device or country | Who, where, when |
| An admin was invited, suspended or reset (A11 to A13) | Who and by whom |
| The reserve fund went under `reserveAlertBelowCents` | The balance and the limit |
| The hourly ledger check found a difference ([09](09-money-flow.md#treasury-a115)) | Which account and by how much |

Admin emails can't be turned off. Use the email provider's delivery logs to
check they arrived; a failed send never undoes the change that caused it.

## Checking your work

1. Change the transaction fee to 3% from tomorrow: today's investments still
   pay 2.5%; one started tomorrow pays 3%.
2. Turn on `pauseInvestments` with a notice: Invest answers
   `409 campaign_paused`, every investor screen shows the notice, all admins
   are emailed. Turn it off: both go.
3. Send a message with `dryRun: true`: the count matches the product's
   investors. Send it: they get a `platform_message`.
4. Pause a product as a company: the admin inbox shows it first as an alert,
   and the dashboard's `companyPauses` is 1.
