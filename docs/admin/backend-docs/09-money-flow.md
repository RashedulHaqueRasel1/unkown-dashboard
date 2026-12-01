# Money flow: frozen investor money, the reserve fund, company payments, the ledger

| | |
| --- | --- |
| Status | Draft · plan Step 7 (flow F19) |
| Screens | Money → Treasury (balances and ledger), a company's Funding tab, the company's own Funding page |
| Rules | [00-rules.md](00-rules.md) |

| # | Endpoint | Who | Answers |
| --- | --- | --- | --- |
| A115 | `GET /admin/treasury` | admin | `Treasury` |
| A116 | `GET /admin/treasury/ledger?account=&companyId=&productId=&type=&from=&to=` | admin | `LedgerEntry[]` |
| A117 | `POST /admin/treasury/reserve/top-up` | admin | `LedgerEntry`, `201` |
| A118 | `POST /admin/treasury/reserve/withdraw` | admin | `LedgerEntry`, `201` |
| A119 | `POST /admin/treasury/revenue/transfer` | admin | `LedgerEntry`, `201` |
| A120 | `GET /admin/companies/{id}/funding` | admin | `CompanyFunding` |
| A121 | `POST /admin/companies/{id}/funding/sent` | admin | `LedgerEntry`, `201` |
| A122 | `POST /admin/companies/{id}/funding/received` | admin | `LedgerEntry`, `201` |
| A123 | `POST /admin/treasury/entries/{id}/reverse` | admin | `LedgerEntry`, `201` |
| A124 | `GET /company/funding` | company owner, admin acting | `CompanyFunding` |

Permissions: `treasury.read` (A115, A116, A120), `treasury.manage` (A117 to
A119, A123), `company.funding` (A121, A122).

## How money moves (decided)

1. **Investor money is frozen under the product.** When an investor invests,
   the amount leaves their `availableCents` and is held in that product's
   pool, in the product's name. It stays there, frozen, until the investment
   is cancelled or paid out. It is **not** sent to the company.
2. **Companies are paid from the platform's reserve fund**, a separate pot of
   the platform's own money. An admin sends the company money from the
   reserve and records it here (A121).
3. **Companies send the investors' share of profit to the platform.** An
   admin records each payment by hand when it arrives (A122). It goes into the
   reserve fund.
4. **At payout**, the investor's amount is unfrozen from the product's pool,
   and the profit is paid from the reserve fund. On a loss, the part the
   investor doesn't get back goes from the pool to the reserve fund.
5. **The platform bears** the Low risk protection (a loss is never paid below
   the amount in) and any overpayment that couldn't be taken back
   ("Not recovered", [07](07-investments-payouts.md#settling-a-correction)).
   Both come out of the reserve fund.
6. **Fees** (the 2.5% transaction fee and the 2.5% withdrawal fee) go to
   platform revenue.

```mermaid
flowchart LR
    INV["Investor<br/>Available"] -->|invest| POOL["Product pool<br/>frozen, in the product's name"]
    POOL -->|cancel, or payout of the amount| INV
    RES["Reserve fund<br/>platform's own money"] -->|A121 sent to company| CO["Company"]
    CO -->|A122 profit share received| RES
    RES -->|profit at payout, low risk protection,<br/>underpaid corrections, not recovered| INV
    POOL -->|investor's loss at payout| RES
    INV -->|transaction and withdrawal fees| REV["Platform revenue"]
    REV -->|A119 transfer| RES
    OWN["Platform owner"] -->|A117 top-up| RES
    RES -->|A118 withdraw| OWN
```

Investors see none of this; their screens don't change. The public site's
terms should describe it accurately.

## Accounts

Every amount of money is in exactly one account. Each movement is a
`LedgerEntry` that takes from one account and adds to another, so the totals
always balance.

| Account | Holds | Matches |
| --- | --- | --- |
| `investor_available` | All investors' Available money | The sum of every investor's `availableCents` |
| `investor_pending` | Deposits not yet confirmed, withdrawals held | The sum of `pendingCents` |
| `product_pool:{productId}` | Investor money frozen in that product | The sum of `amountCents` of its `"active"` and `"calculating"` investments |
| `reserve_fund` | The platform's own money | |
| `platform_revenue` | Fees taken | |
| `company:{companyId}` | What the company has been sent minus what it has paid back. Can be negative when it paid more than it was sent | |
| `outside` | Money entering or leaving the platform (deposits, withdrawals, top-ups, payments to and from companies) | |

## How each event moves money

| Event | From | To | Amount |
| --- | --- | --- | --- |
| Deposit confirmed | `outside` | `investor_available` | The deposit |
| Investment started (44) | `investor_available` | `product_pool:{id}` | `amountCents` |
| Cancelled (45, A101) | `product_pool:{id}` | `investor_available` | `amountCents` |
| Payout, profit | `product_pool:{id}` → `investor_available` `amountCents`, and `reserve_fund` → `investor_available` `profitCents` | | |
| Payout, transaction fee | `investor_available` | `platform_revenue` | `transactionFeeCents` |
| Payout, loss (High risk) | `product_pool:{id}` → `investor_available` `amountCents + profitCents`, and `product_pool:{id}` → `reserve_fund` `−profitCents` | | |
| Payout, Low risk floor used | `product_pool:{id}` | `investor_available` | `amountCents`, in full. A `low_risk_protection` entry of `0` cents records the loss the floor absorbed in `note` (the reserve would otherwise have received it) |
| Auto-renew | As a payout, then as an investment started | | |
| Settlement, underpaid | `reserve_fund` | `investor_available` | The difference |
| Settlement, overpaid, taken | `investor_available` | `reserve_fund` | What was taken |
| Settlement, not recovered | | | Nothing moves; a `not_recovered` entry of `0` cents records the amount the reserve already paid |
| Withdrawal requested | `investor_available` | `investor_pending` | The amount |
| Withdrawal sent | `investor_pending` | `outside` | What the investor receives |
| Withdrawal fee, network fee | `investor_pending` | `platform_revenue` | The fees (the network fee is then paid out of revenue to the chain: `platform_revenue` → `outside`) |
| Withdrawal refused or failed | `investor_pending` | `investor_available` | The amount |
| Balance adjustment (A93) | `reserve_fund` ↔ `investor_available` | | The adjustment |
| Deposit reversed (A86) | `investor_available` | `outside` | The deposit |
| A117 top-up | `outside` | `reserve_fund` | |
| A118 withdraw | `reserve_fund` | `outside` | |
| A119 revenue transfer | `platform_revenue` | `reserve_fund` or `outside` | |
| A121 sent to a company | `reserve_fund` | `company:{id}` | |
| A122 received from a company | `company:{id}` | `reserve_fund` | |

**Why the Low risk floor and "not recovered" cost the reserve:** in both, the
investor got more than the unit value earned. For the floor, the shortfall is
the profit the reserve doesn't get back from the pool (the pool returns the
full amount instead of a smaller one). For "not recovered", the reserve paid
the profit at payout and can't take it back. The entries of `0` cents with a
`note` make these costs visible in the ledger and in `Treasury.platformCosts`.

## Treasury (A115)

```json
{
  "currency": "USD",
  "balances": {
    "reserveFundCents": 25000000,
    "platformRevenueCents": 1840000,
    "investorAvailableCents": 98200000,
    "investorPendingCents": 2100000,
    "frozenInProductsCents": 124050000,
    "netSentToCompaniesCents": 61000000
  },
  "products": [{ "productId": "prd_1", "name": "Premium tea blend", "companyName": "Dhaka Tea Co", "frozenCents": 3200000 }],
  "platformCosts": { "lowRiskProtectionCents": 41000, "notRecoveredCents": 2300, "underpaidSettlementsCents": 4210 },
  "companiesBehind": [{ "companyId": "co_1", "name": "Dhaka Tea Co", "outstandingCents": 18600, "oldestDueAt": "2026-11-24T00:00:00Z" }],
  "reserveLow": false,
  "checks": { "balanced": true, "differenceCents": 0, "checkedAt": "2026-12-01T15:00:00Z" }
}
```

| Field | Notes |
| --- | --- |
| `frozenInProductsCents` | All `product_pool:*` accounts |
| `netSentToCompaniesCents` | All `company:*` accounts |
| `companiesBehind` | Companies whose profit share is due (below) and not fully received |
| `reserveLow` | `true` when `reserveFundCents` is under `reserveAlertBelowCents` ([08](08-settings-dashboard.md#a109-rules)). Every admin gets an email when it turns `true` |
| `checks` | Every hour the backend checks that each account matches what it should (the "Matches" column above). `balanced: false` emails every admin with the difference |

A116 lists entries newest first:

```json
{
  "id": "led_501",
  "at": "2026-12-01T15:17:04Z",
  "type": "payout_profit",
  "from": "reserve_fund",
  "to": "investor_available",
  "amountCents": 2000,
  "investorId": "inv_u_7a21",
  "investmentId": "inv_8f2c",
  "productId": "prd_1",
  "companyId": "co_1",
  "reference": null,
  "note": null,
  "by": { "kind": "system", "id": "payout", "name": "System", "onBehalfOf": null },
  "reversesId": null
}
```

`type`: `deposit`, `invest`, `invest_cancel`, `payout_amount`, `payout_profit`,
`payout_loss`, `transaction_fee`, `low_risk_protection`, `settlement`,
`not_recovered`, `withdrawal_hold`, `withdrawal_sent`, `withdrawal_fee`,
`network_fee`, `withdrawal_release`, `adjustment`, `deposit_reversal`,
`reserve_top_up`, `reserve_withdrawal`, `revenue_transfer`, `company_sent`,
`company_received`, `reversal`.

## A117 to A119. Reserve and revenue

All take `Idempotency-Key`, step-up: yes, and:

```json
{ "amountCents": 5000000, "reference": "Owner transfer, TRC20 0x9f…", "reason": "Top up before the December campaigns." }
```

A119 adds `"to": "reserve_fund" | "outside"`. A118 and A119 can't take an
account below zero: `422 insufficient_balance`.

## Company funding

### CompanyFunding (A120, A124)

```json
{
  "currency": "USD",
  "companyId": "co_1",
  "sentCents": 6000000,
  "profitShareDueCents": 1860000,
  "receivedCents": 1841400,
  "outstandingCents": 18600,
  "byProduct": [{ "productId": "prd_1", "name": "Premium tea blend", "sentCents": 3000000, "profitShareDueCents": 1012000, "receivedCents": 993400, "outstandingCents": 18600, "dueThrough": "2026-11-24T00:00:00Z" }],
  "entries": [ /* LedgerEntry: company_sent and company_received only */ ]
}
```

| Field | Notes |
| --- | --- |
| `sentCents` | All A121 entries |
| `profitShareDueCents` | The investors' share of profit the company owes: the sum of `paidToInvestorsCents` ([04](04-sales-content.md#what-the-investor-app-reads-from-sales-rows)) for every period that is **due**: ended more than `companyPaymentDueDays` ago ([08](08-settings-dashboard.md#a109-rules), default 7) |
| `receivedCents` | All A122 entries |
| `outstandingCents` | `profitShareDueCents − receivedCents`, never below 0 |
| `dueThrough` | The last period end that is due |

A124 shows the company the same object for itself, so it knows what to pay.
Companies can't record anything; only admins do (decided).

### A121. Money sent to a company

The transfer itself is made from the reserve fund's wallet outside this
system; this records it.

```json
{
  "productId": "prd_1",
  "amountCents": 3000000,
  "asset": "USDT",
  "network": "TRC20",
  "address": "TXYZ…",
  "txHash": "9f2c…",
  "sentAt": "2026-11-21T10:00:00Z",
  "reason": "First funding for Premium tea blend."
}
```

Step-up: yes, `Idempotency-Key`. `productId` may be `null` for money not tied
to one product. `422 insufficient_balance` when the reserve fund is short.

### A122. Profit share received from a company

Entered by an admin by hand when the company pays (decided):

```json
{
  "productId": "prd_1",
  "amountCents": 18600,
  "periodFrom": "2026-11-17T00:00:00Z",
  "periodTo": "2026-11-24T00:00:00Z",
  "asset": "USDT",
  "network": "TRC20",
  "txHash": "4b1e…",
  "receivedAt": "2026-12-01T09:00:00Z",
  "reason": null
}
```

Step-up: yes, `Idempotency-Key`. `txHash` may be `null` for a payment made
another way; then `reference` is required.

**If a company doesn't pay**, payouts to investors still happen on time from
the reserve fund. The company shows in `companiesBehind` and in the admin
dashboard; admins decide what to do (talk to them, pause the campaign).

## A123. Reverse an entry

`{ "reason" }`, step-up: yes. Only for entries made by hand (`reserve_*`,
`revenue_transfer`, `company_*`). Creates an opposite entry with `reversesId`;
nothing is deleted. Automatic entries are fixed through their own feature
(a deposit reversal, a correction).

## Checking your work

1. Invest $1,000 as an investor: `frozenInProductsCents` goes up by $1,000 and
   `investorAvailableCents` down by $1,000.
2. Pay it out with $20 profit: the pool goes down $1,000, the reserve down $20,
   revenue up $0.50, Available up $1,019.50.
3. Pay out a Low risk investment whose unit value fell: Available gets the
   full amount back, and `lowRiskProtectionCents` shows the cost.
4. Record $30,000 sent to a company, then $186 received: `CompanyFunding`
   shows both and the outstanding amount.
5. `checks.balanced` stays `true` after all of this.
