# Wallet operations: deposits, withdrawal review, balance adjustments, networks

| | |
| --- | --- |
| Status | Draft · plan Step 6 (flows F12, F13, F15, F16) |
| Screens | Deposits, Withdrawals, a withdrawal's review, an investor's Wallet tab with Adjust balance, Settings → Coins and networks |
| Rules | [00-rules.md](00-rules.md) |

| # | Endpoint | Answers |
| --- | --- | --- |
| A83 | `GET /admin/deposits?status=&adminStatus=&asset=&network=&investorId=&q=&from=&to=&stuck=` | `DepositAdmin[]`, with `total` |
| A84 | `GET /admin/deposits/{id}` | `DepositAdmin` |
| A85 | `POST /admin/deposits/match` | `DepositAdmin`, `201` |
| A86 | `POST /admin/deposits/{id}/reverse` | `DepositAdmin` |
| A87 | `GET /admin/withdrawals?reviewStatus=&investorId=&asset=&network=&from=&to=` | `WithdrawalAdmin[]`, with `total` |
| A88 | `GET /admin/withdrawals/{id}` | `WithdrawalAdmin` |
| A89 | `POST /admin/withdrawals/{id}/approve` | `WithdrawalAdmin` |
| A90 | `POST /admin/withdrawals/approve-batch` | Per-withdrawal results |
| A91 | `POST /admin/withdrawals/{id}/reject` | `WithdrawalAdmin` |
| A92 | `POST /admin/withdrawals/{id}/hold` · `/release-hold` | `WithdrawalAdmin` |
| A93 | `POST /admin/investors/{id}/adjustments` | `Adjustment`, `201` |
| A94 | `GET /admin/settings/networks` | `NetworkSetting[]` |
| A95 | `PUT /admin/settings/networks/{asset}/{network}` | `NetworkSetting` |
| A96 | `DELETE /admin/investors/{id}/addresses/{addressId}/cooling-off` | The address |

All are admin only. Permissions: `deposit.manage`, `withdrawal.approve`,
`investor.adjust_balance`, `settings.networks`.

## Before you start

- The investor side is in
  [../../backend-docs/05-wallet.md](../../backend-docs/05-wallet.md):
  transactions (34, 35), deposit options (36), deposit address (37), the
  withdrawal quote (38), withdraw (39, 40) and addresses (41 to 43). This file
  is the staff side of the same money.
- **Decided rules:**
  - Minimum deposit and minimum withdrawal: **$20** on every coin and network.
  - A deposit **under $20** or on the **wrong coin or network** is **never
    credited and never returned**.
  - **Every withdrawal** needs an admin's approval, whatever the amount.
  - The **network fee is always the investor's**.
  - Fees: 2.5% of the profit part of a withdrawal ([08](08-settings-dashboard.md#a108-fees)).
- Every money endpoint here takes an `Idempotency-Key` (rule 11) and, where
  noted, step-up (S5).

## Deposits

### DepositAdmin

The investor `Transaction` of type `"deposit"`, plus:

```json
{
  "investor": { "id": "inv_u_7a21", "name": "Amina Rahman" },
  "adminStatus": "credited",
  "provider": { "name": "…", "paymentId": "pay_88", "receivedAt": "2026-11-30T15:17:00Z" },
  "onChainAmount": "1019.904512",
  "matchedBy": null,
  "note": null
}
```

| `adminStatus` | Means | Investor `status` |
| --- | --- | --- |
| `"confirming"` | Seen, waiting for confirmations | `"pending"` |
| `"credited"` | Added to `availableCents` | `"completed"` |
| `"below_minimum"` | Under $20: **not credited, not returned** | `"failed"` |
| `"wrong_network"` | Wrong coin or network for the address: **not credited, not returned** | `"failed"` (only when the provider can tie it to the investor) |
| `"duplicate"` | The provider reported the same transaction hash again. Ignored | not shown |
| `"reversed"` | Credited by mistake, then reversed (A86) | `"reversed"` |
| `"unmatched"` | Seen by the provider, no investor found | not shown |

- `stuck=true` lists deposits `"confirming"` for over 1 hour.
- `onChainAmount` is the exact coin amount as a string; `amountCents` is it
  rounded down to the cent.
- A deposit under the minimum is recorded, never added. The investor app's
  deposit screen says so before the address is shown (investor plan,
  section 9): "The smallest deposit is $20. Anything less is lost and can't be
  returned."

### A85. Match a deposit by hand

For coins the provider received but couldn't tie to an investor:

```json
{ "txHash": "0x9f…", "asset": "USDT", "network": "ERC20", "investorId": "inv_u_7a21", "reason": "Investor sent the hash by email." }
```

Step-up: yes. The provider must have the transaction (`404 not_found_at_provider`),
it must be the right coin and network for one of our addresses, at least $20,
and not already credited (`409 already_credited`). Credits it as a normal
deposit with a `deposit_received` notification.

### A86. Reverse a deposit

`{ "reason" }`, step-up: yes. Only for `"credited"`. Takes the amount back out
of `availableCents`. If `availableCents` is lower than the deposit,
**`409 insufficient_available`**: balances never go below zero (S10); freeze
the investor and decide separately.

## Withdrawals

Every withdrawal waits for an admin (decided). The investor sees it as
`"pending"` from request until it is sent or refused, with the wording
"We check every withdrawal. Usually within a few hours." (an investor app
change).

```mermaid
stateDiagram-v2
    [*] --> awaiting_review: Investor confirms the SMS code (40)
    awaiting_review --> on_hold: A92 hold
    on_hold --> awaiting_review: A92 release
    awaiting_review --> approved: A89 or A90
    awaiting_review --> rejected: A91
    on_hold --> rejected: A91
    approved --> sent: Provider broadcasts
    approved --> failed: Provider refuses
    sent --> completed: Confirmed on chain
    sent --> failed: Fails on chain
    rejected --> [*]
    failed --> [*]
    completed --> [*]
```

### WithdrawalAdmin

The investor `Transaction` of type `"withdrawal"`, plus:

```json
{
  "investor": { "id": "inv_u_7a21", "name": "Amina Rahman", "joinedAt": "2026-11-03T08:00:00Z", "kycStatus": "approved" },
  "reviewStatus": "awaiting_review",
  "address": { "id": "wa_1", "name": "My Trust Wallet", "asset": "USDT", "network": "TRC20", "address": "TXYZ…", "addedAt": "2026-11-05T10:00:00Z", "addedBy": "investor" },
  "quote": { "amountCents": 101990, "profitPartCents": 1990, "withdrawalFeeCents": 49, "networkFeeCents": 100, "receiveCents": 101841 },
  "flags": [{ "code": "first_withdrawal_7d", "level": "warning", "message": "First withdrawal, account 4 days old." }],
  "history": { "depositedCents": 150000, "investedCents": 100000, "withdrawnCents": 0, "lastWithdrawalAt": null },
  "decidedBy": null,
  "decidedAt": null,
  "rejectionReason": null,
  "holdNote": null
}
```

| Field | Notes |
| --- | --- |
| `reviewStatus` | `"awaiting_review"` · `"on_hold"` · `"approved"` · `"rejected"` · `"sent"` · `"completed"` · `"failed"` |
| `address.addedBy` | `"investor"` or `"support"` (added in an act-as session) |
| `quote` | The numbers the investor confirmed (endpoint 38). The fees are worked out by the backend; admins don't change them |
| `flags` | Shown at the top of the review, `level` `"warning"` (yellow) or `"alert"` (red) |

| Flag `code` | When |
| --- | --- |
| `large_amount` | Over $1,000, or over $5,000 in 24 hours |
| `first_withdrawal_7d` | First withdrawal within 7 days of joining |
| `deposit_without_invest` | Most of the amount was deposited and never invested |
| `address_added_by_support` | The address was added in an act-as session |
| `address_new` | Address added under 48 hours ago (after a lifted cooling-off) |
| `kyc_flagged` | The investor has identity-check flags |

A87 sorts oldest first. Waiting over 1 hour shows yellow, over 6 hours red.

### A89. Approve

`{ "reason"?: string }`, step-up: yes, `Idempotency-Key`. Sends it to the
provider; `reviewStatus` `"approved"`, then the provider's webhooks move it
to `"sent"` and `"completed"` as in the investor docs.
`409 not_awaiting_review` unless `"awaiting_review"`. Frozen investor:
`409 investor_frozen`.

### A90. Approve several

`{ "ids": ["wd_1", "wd_2"], "reason"?: string }`, up to 50, one step-up.
Withdrawals with an `"alert"` flag are refused here (`alert_flag`) and must be
approved one by one. Answers each result:

```json
{ "results": [{ "id": "wd_1", "ok": true }, { "id": "wd_2", "ok": false, "code": "alert_flag" }] }
```

### A91. Reject

`{ "reason" }`. **The reason is sent to the investor** in the
`withdrawal_rejected` notification: write it for them ("We couldn't confirm
this address belongs to you. Contact us to withdraw."). The whole amount goes
back to `availableCents`; no fee is taken. Investor `status` `"failed"`.

### A92. Hold

`hold` `{ "note" }` (staff only, never shown to the investor) and
`release-hold` `{}`. The investor still sees `"pending"`.

## A93. `POST /admin/investors/{id}/adjustments`

Admins can change any investor's balance (decided).

```json
{ "amountCents": -2000, "confirmAmountCents": -2000, "reason": "Duplicate bonus." }
```

Step-up: yes, `Idempotency-Key`. Permission `investor.adjust_balance`.

- Only **`availableCents`** changes. Money in investments or pending deposits
  is changed by changing the investment (A100, A101) or the deposit (A85,
  A86), so the total always equals the sum of the transactions.
- `confirmAmountCents` must equal `amountCents` (the admin types it twice):
  `422 fields.confirmAmountCents`.
- A balance can't go below zero: `422 balance_below_zero` with
  `availableCents` in the error.
- Creates an investor `Transaction` of the **new type `"adjustment"`**,
  `amountCents` signed, `feeCents: 0`, `investmentId: null`, `crypto: null`,
  `reference` like `"ADJ-2041"`, status `"completed"`. **The reason is not in
  the investor's transaction**; only admins see it (decided).

```json
{ "id": "adj_7", "investorId": "inv_u_7a21", "amountCents": -2000, "transactionId": "txn_77", "reason": "Duplicate bonus.", "by": { /* Actor */ }, "at": "2026-12-01T15:17:04Z" }
```

## A94, A95. Coin and network settings

```json
{
  "asset": "USDT",
  "network": "TRC20",
  "depositsOpen": true,
  "withdrawalsOpen": true,
  "minDepositCents": 2000,
  "minWithdrawalCents": 2000,
  "networkFeeCents": 100,
  "confirmationsRequired": null,
  "typicalMinutes": 3,
  "sortOrder": 1,
  "updatedBy": { /* Actor */ },
  "updatedAt": "2026-12-01T09:00:00Z"
}
```

A95 takes any of the editable fields and `reason`. Step-up: yes when closing
a pair. The investor endpoint 36 reflects it at once.

Changes to investor endpoint 36 (added field, agree with the frontend):

- `minDepositCents` and `minWithdrawalCents` are `2000` on every pair.
- **`networkFeeCents`** (new): the blockchain fee the investor pays on a
  withdrawal on that pair. Endpoint 38's quote always charges it, as a
  `"network_fee"` transaction, and the "We pay it" wording is no longer used.

## A96. Lift an address's cooling-off

`{ "reason" }`. The address becomes `"ready"` at once instead of after 24
hours. The withdrawal review then flags `address_new`.

## Checking your work

1. Send $15 of USDT to a test address: it shows as `below_minimum`, the
   investor's history shows a failed deposit, the balance doesn't change.
2. Withdraw as an investor: the investor sees `"pending"`; the admin sees it
   `awaiting_review` with flags. Approve with a step-up token: it is sent.
3. Reject one: the money is back in Available and the investor gets the
   reason.
4. Adjust a balance by −$20 when Available is $5: `422 balance_below_zero`.
   Adjust by −$5: the history shows "Adjustment −$5.00" with no reason.
5. Close withdrawals on BEP20: the Withdraw screen shows that network as
   paused.
