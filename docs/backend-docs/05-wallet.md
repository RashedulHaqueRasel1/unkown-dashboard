# Wallet: crypto deposits, withdrawals, withdrawal addresses, history

| | |
| --- | --- |
| Status | **Needed now** · frontend built (Step 4) |
| Screens | Wallet, Deposit, Withdraw, History, a page per transaction, Withdrawal addresses, Add a withdrawal address |
| Checked by | `src/lib/api/schemas/wallet.ts` (and `account.ts` for the summary) |
| Rules | Every endpoint here follows [00-rules.md](00-rules.md) |

| # | Endpoint | Body | Answers |
| --- | --- | --- | --- |
| 16 | `GET /wallet/summary` | | The four balance parts: in [02-app-shell.md](02-app-shell.md) |
| 34 | `GET /wallet/transactions?type=&cursor=&limit=` | | `{ data: Transaction[], nextCursor }` |
| 35 | `GET /wallet/transactions/{id}` | | `Transaction` |
| 36 | `GET /wallet/deposit-options` | | `{ currency, options: DepositOption[] }` |
| 37 | `GET /wallet/deposit-address?asset=&network=` | | `DepositAddress` |
| 38 | `GET /wallet/withdrawals/quote?amountCents=&addressId=` | | `WithdrawalQuote` |
| 39 | `POST /wallet/withdrawals` + `Idempotency-Key` | JSON `{ amountCents, addressId, quoteId }` | `{ id }`, `201`, and an SMS code is sent |
| 40 | `POST /wallet/withdrawals/{id}/confirm` | JSON `{ code }` | The withdrawal as a `Transaction`, status `"pending"` |
| 41 | `GET /withdrawal-addresses` | | `{ data: WithdrawalAddress[] }` |
| 42 | `POST /withdrawal-addresses` + `Idempotency-Key` | JSON `{ label, asset, network, address }` | `{ id }`, `201`, and an SMS code is sent |
| 42a | `POST /withdrawal-addresses/{id}/confirm` | JSON `{ code }` | The saved `WithdrawalAddress`, status `"cooling_off"` |
| 43 | `DELETE /withdrawal-addresses/{id}` | | `204` |

A transaction or address that doesn't exist, or belongs to another investor,
answers `404` with code `not_found`.

## Before you start

- **Balances are in US dollars.** Every amount is integer cents with
  `"currency": "USD"` ([rules 1 and 2](00-rules.md)).
- **Money comes in and goes out as stablecoins only: USDT or USDC.** No cards,
  no bank transfers, no bank accounts.
- **1 coin = $1.00.** A deposit of 1,019.90 USDT adds $1,019.90 to the
  balance. Coin amounts with more than two decimals are rounded down to the
  cent; keep the exact on-chain amount on your side.
- **Networks:** `"TRC20"` (Tron), `"ERC20"` (Ethereum), `"BEP20"` (BNB Smart
  Chain). Endpoint 36 decides which coin and network pairs are open; the app
  never hard-codes the list.
- **Deposits need an approved identity check.** The app reads `kycStatus`
  from `GET /me` ([02-app-shell.md](02-app-shell.md)) and shows the Deposit
  screen only when it is `"approved"`. Until `/me` sends it, every investor
  reads as `"not_started"` and can't deposit. Endpoint 37 should still refuse
  with `403` `kyc_required` on its own.
- **Money actions need a fresh SMS code**, even when signed in: withdrawing
  (39, 40) and adding an address (42, 42a).
- **Money-moving POSTs carry an `Idempotency-Key`** header, a UUID the app
  makes once per attempt ([rule 11](00-rules.md)). The app sends the same key
  again when it retries the same attempt, so the same key twice must return the
  first answer and move nothing twice. A new quote or changed details get a new
  key.
- **Error codes** can be `UPPER_CASE` or `lower_case`; the app compares them
  in lower case. Per-field messages can be in `details` (`{ field: [messages] }`)
  or `fields` (`{ field: message }`); the app shows the first message under the
  field, so write them for the investor.

| Enum | Values | Unknown value in the app |
| --- | --- | --- |
| `asset` | `"USDT"` · `"USDC"` | Hidden as an option. In history, shown as the code you sent |
| `network` | `"TRC20"` · `"ERC20"` · `"BEP20"` | Hidden as an option. In history, shown as the code you sent |
| Transaction `type` | `"deposit"` · `"withdrawal"` · `"invest"` · `"invest_cancel"` · `"payout"` · `"transaction_fee"` · `"withdrawal_fee"` · `"network_fee"` · `"adjustment"` · `"payout_adjustment"` | Shown as "Other" with its reference until the app knows the last two |
| Transaction `status` | `"pending"` · `"completed"` · `"failed"` · `"reversed"` | Read as `"pending"`: the app never says money arrived when it can't tell |
| Address `status` | `"cooling_off"` · `"ready"` | Read as `"cooling_off"`: nothing is sent to it by mistake |

## Who does what

**Deposits and withdrawals are settled by webhooks from the crypto payment
provider. You design and own that side**: which provider, the webhook
endpoints, signature checks, retries, matching a payment to an investor, and
when a deposit counts as confirmed. Nothing in this file asks for a particular
webhook design.

The app never talks to the provider and never receives a webhook. It only
reads the result through the endpoints in this file:

| When your webhook says… | The app must see |
| --- | --- |
| Coins seen for a deposit | A `"deposit"` transaction, status `"pending"`, and `pendingCents` in the summary goes up |
| Deposit confirmed | That transaction becomes `"completed"` with `completedAt`, `availableCents` goes up, and a `deposit_received` notification |
| Withdrawal broadcast | The `"withdrawal"` transaction gets its `crypto.txHash` and `crypto.explorerUrl` |
| Withdrawal confirmed | Status `"completed"` with `completedAt`, and a `withdrawal_sent` notification |
| Withdrawal failed | Status `"failed"`, the money back in `availableCents`, and a `withdrawal_rejected` notification with the reason |

There is no "create deposit" call. A deposit starts when coins arrive at the
address from endpoint 37.

While the Deposit screen shows an address, the app asks for
`GET /wallet/summary` and `GET /wallet/transactions?limit=5` every 15 seconds
(skipping turns while the tab is in the background), and stops when the screen
closes. It shows "on its way" for any `"pending"` deposit in those five, and
"Deposit received" for a deposit that became `"completed"` after the address
was shown. Everywhere else the app relies on notifications.

Wallet notifications (endpoint 51, [08-notifications-account.md](08-notifications-account.md))
should carry the transaction `id`: the app opens `/app/wallet/history/{id}`
for them.

## Endpoints

### 34. `GET /wallet/transactions`

Newest first. Query, all optional:

| Param | Values |
| --- | --- |
| `type` | One transaction type. The app sends `deposit`, `withdrawal`, `invest` or `payout` (the History filters); without it, everything, fees included |
| `cursor`, `limit` | [Rule 7](00-rules.md). The app sends `limit=5` for the Wallet's recent activity and the Deposit screen's check, and no limit (20) for History |

```json
{ "data": [ /* Transaction */ ], "nextCursor": "eyJpZCI6MTJ9" }
```

In this list, one item that doesn't match is left out (and logged); the rest
still show.

### 35. Transaction

```json
{
  "id": "txn_1",
  "type": "deposit",
  "status": "pending",
  "currency": "USD",
  "amountCents": 101990,
  "feeCents": 0,
  "reference": "DEP-10482",
  "investmentId": null,
  "createdAt": "2026-11-30T15:17:04Z",
  "completedAt": null,
  "crypto": {
    "asset": "USDT",
    "network": "TRC20",
    "address": "TXYZ1234abcd5678efgh9112ijkm3456mn",
    "txHash": null,
    "explorerUrl": null,
    "confirmations": 12,
    "confirmationsRequired": 20
  }
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Letters, numbers, `_` and `-`, up to 64 characters: it goes in the page address |
| `amountCents` | integer | Positive for money in, negative for money out. A withdrawal of $1,019.90 is `-101990` |
| `feeCents` | integer | Fee taken on this movement; `0` when none. Shown as its own line |
| `reference` | string | Shown to the investor and quoted to support, e.g. `"DEP-10482"` |
| `investmentId` | string or null | Set for `invest`, `invest_cancel`, `payout` and `transaction_fee` |
| `createdAt` | date-time | When it started |
| `completedAt` | date-time or null | When it completed or failed; `null` while `"pending"` |
| `crypto` | object or null | Set for `"deposit"`, `"withdrawal"` and `"network_fee"`; `null` for the rest |
| `crypto.address` | string | Deposit: our address it was sent to. Withdrawal: the investor's address it went to |
| `crypto.txHash` | string or null | `null` until the withdrawal is broadcast |
| `crypto.explorerUrl` | `https://` link or null | Shown as "View on blockchain". Anything that isn't `https://` is ignored |
| `crypto.confirmations`, `crypto.confirmationsRequired` | integer or null | With both, the app shows "12 of 20 confirmations" while pending. Send `null` when the provider doesn't count them; the app then says "Waiting for the blockchain" |

**Every field is required**, `crypto` included (as `null` where it doesn't
apply). A transaction that doesn't match fails the page that asked for it.

### Which transactions each money movement makes

The app adds nothing up itself, so each movement must appear exactly once.

| Movement | Transactions | Notes |
| --- | --- | --- |
| Deposit | One `"deposit"`, `amountCents` positive | `"failed"` when it is **under $20 or on the wrong coin or network**: it is never credited and never returned (decided). `amountCents` is then what arrived, and no balance changes |
| Withdrawal of $1,019.90 with $0.49 fee and $1.00 network fee | `"withdrawal"` `−101841` (the coins sent), `"withdrawal_fee"` `−49`, `"network_fee"` `−100` | **Three transactions, together the amount asked for.** All three share the same `reference`. `feeCents` is `0` on each: the fees are their own rows. `crypto` is set on `"withdrawal"` and `"network_fee"` |
| Investment | One `"invest"`, negative | |
| Cancel within 15 minutes | One `"invest_cancel"`, positive | |
| Payout | `"payout"` of `amountCents + profitCents`, and `"transaction_fee"` of `−transactionFeeCents` when there is a fee | As in [07-portfolio.md](07-portfolio.md) |
| An admin changes the balance | One `"adjustment"`, positive or negative, status `"completed"` | The admin's reason is **not** sent |
| A payout corrected later | One `"payout_adjustment"`, positive or negative, with `investmentId` | The app calls it "Payout correction" |

The network fee is **always paid by the investor** (decided).

### 36. `GET /wallet/deposit-options`

The coin and network pairs, used by Deposit, Withdraw and Add a withdrawal
address.

```json
{
  "currency": "USD",
  "options": [
    {
      "asset": "USDT",
      "network": "TRC20",
      "depositsOpen": true,
      "withdrawalsOpen": true,
      "minDepositCents": 2000,
      "minWithdrawalCents": 2000,
      "networkFeeCents": 100,
      "confirmationsRequired": null,
      "typicalMinutes": 3
    }
  ]
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `depositsOpen` | boolean | `false` shows the pair as "Paused" on the Deposit screen. When every pair is closed, the screen says "Deposits are paused" |
| `withdrawalsOpen` | boolean | `false`: saved addresses on this pair can't be picked ("Withdrawals on this network are paused"), and new addresses can't be added for it |
| `minDepositCents` | integer | **`2000` ($20) on every pair** (decided). "The smallest deposit is $20. Anything less is lost and can't be returned." |
| `minWithdrawalCents` | integer | **`2000` ($20) on every pair** (decided). "The smallest withdrawal is $20.00" |
| `networkFeeCents` (new) | integer | The blockchain fee the investor pays on a withdrawal on this pair. The same figure as in the quote (38) |
| `confirmationsRequired` | integer or null | `null` when the provider decides |
| `typicalMinutes` | integer | "Usually arrives in about 3 minutes" |

List each pair once, in the order to show them. A pair with a coin or network
the app doesn't know is quietly hidden.

### 37. `GET /wallet/deposit-address?asset=USDT&network=TRC20`

The investor's own address for that pair: created on the first request, the
same address every time after that. How you get it from the provider is your
design.

```json
{
  "asset": "USDT",
  "network": "TRC20",
  "address": "TXYZ1234abcd5678efgh9112ijkm3456mn",
  "memo": null,
  "minDepositCents": 2000,
  "confirmationsRequired": null
}
```

| Field | Notes |
| --- | --- |
| `asset`, `network` | Must be the pair asked for, and one the app knows |
| `memo` | For networks that need a tag. None of today's three do, so `null` for now; the app shows it with its own Copy button when set |

| Error `code` | Status | When |
| --- | --- | --- |
| `kyc_required` | 403 | Identity check not approved |
| `deposits_paused` | 409 | The pair is closed for deposits, or admins paused all deposits. The app shows your `message` |
| `account_frozen` | 403 | The account is on hold ([02](02-app-shell.md#6-get-me)) |

### 38. `GET /wallet/withdrawals/quote?amountCents=101990&addressId=wa_1`

Fees and what arrives, before the investor confirms.

```json
{
  "quoteId": "q_1",
  "currency": "USD",
  "amountCents": 101990,
  "profitPartCents": 1990,
  "feeCents": 49,
  "networkFeeCents": 100,
  "receiveCents": 101841,
  "asset": "USDT",
  "network": "TRC20",
  "arrivesBy": "2026-11-30T16:17:00Z",
  "expiresAt": "2026-11-30T15:32:00Z"
}
```

| Field | Notes |
| --- | --- |
| `profitPartCents` | How much of `amountCents` is profit. **Withdrawals take the profit part first**, up to `unwithdrawnProfitCents` in the summary |
| `feeCents` | 2.5% of `profitPartCents`, **rounded down** ([rule 15](00-rules.md)). `0` when there is no profit part: the app then says "Fee $0.00. You only pay on profit" |
| `networkFeeCents` | The blockchain fee, **always paid by the investor**, never `0` unless the chain charges nothing |
| `receiveCents` | `amountCents − feeCents − networkFeeCents`. The investor receives that many coins |
| `asset`, `network` | Those of the address |
| `arrivesBy` | **Every withdrawal is checked by an admin first** (decided), so allow for that: a few hours, not the chain's minutes. The app will say "We check every withdrawal. Usually within a few hours." |
| `expiresAt` | After this, the app asks for a new quote before sending |

Every field is required. The quote uses the same errors as endpoint 39.

### 39, 40. Withdraw

```http
POST /wallet/withdrawals
Idempotency-Key: 7f1c9a52-3d4e-4b8a-9c11-2f6e5d4c3b2a

{ "amountCents": 101990, "addressId": "wa_1", "quoteId": "q_1" }
```

Checks everything again, holds the money (it moves from `availableCents` to
`pendingCents`), sends a 6-digit SMS code to the investor's phone, and answers
`201`:

```json
{ "id": "wd_1" }
```

More fields are fine; the app reads only `id` (same rules as a transaction
`id`). Then:

```http
POST /wallet/withdrawals/wd_1/confirm

{ "code": "123456" }
```

answers the withdrawal as a Transaction (35): `"type": "withdrawal"`,
`"status": "pending"`, negative `amountCents`, `crypto.txHash: null`. The app
shows "Withdrawal requested" and a link to that transaction. If the code is
never confirmed, release the hold when the code expires.

**Then an admin checks it.** Every withdrawal waits for an admin's approval
(decided, [../admin/backend-docs/06-wallet-ops.md](../admin/backend-docs/06-wallet-ops.md#withdrawals)).
While it waits, and while it is sent, the investor sees `"pending"`. If an
admin refuses it, it becomes `"failed"`, the whole amount goes back to
`availableCents` with no fee, and the investor gets `withdrawal_rejected` with
the admin's reason.

**In an act-as session** (an admin using the app as the investor), 39 sends no
SMS and adds `"codeChannel": "admin_authenticator"` to its answer; 40 then
takes the admin's authenticator code
([../admin/backend-docs/05-investors-kyc.md](../admin/backend-docs/05-investors-kyc.md#code-steps-in-an-act-as-session)).

| Error `code` | Status | When | What the investor sees |
| --- | --- | --- | --- |
| `quote_expired` | 409 | Past the quote's `expiresAt` | "The fees changed. Check the new amount." The app gets a new quote by itself |
| `address_cooling_off` | 409 | Address added less than 24 hours ago | "You can't withdraw to this address yet. New addresses are ready 24 hours after you add them. This keeps your money safe." |
| `below_minimum` | 422 | Under `minWithdrawalCents` | **Your `message`**, so name the amount: "The smallest withdrawal is $20.00". Put it in `fields.amount` to show it under the amount |
| `insufficient_funds` | 422 | More than `availableCents` | "That's more than your Available balance." |
| `withdrawals_paused` | 409 | The pair is closed for withdrawals, or admins paused all withdrawals | Your `message` |
| `account_frozen` | 403 | The account is on hold | "Your account is on hold. Contact us." |
| `invalid_otp` (or `otp_invalid`) | 422 | Wrong code. Send `attemptsLeft` | "That code isn't right. Check the text message and try again. 2 tries left." |
| `otp_expired` | 422 | Code too old | "That code has expired. Go back and start again to get a new one." |

The app checks the amount, address and code format itself before sending, but
the backend is the one that decides.

### 41 to 43. Withdrawal addresses

```json
{
  "id": "wa_1",
  "label": "My Trust Wallet",
  "asset": "USDT",
  "network": "TRC20",
  "address": "TXYZ1234abcd5678efgh9112ijkm3456mn",
  "status": "cooling_off",
  "readyAt": "2026-12-01T15:17:00Z",
  "createdAt": "2026-11-30T15:17:00Z"
}
```

| Field | Notes |
| --- | --- |
| `id` | Same rules as a transaction `id` |
| `label` | The investor's name for it, 1 to 40 characters |
| `asset`, `network` | Must be ones the app knows; an address on an unknown pair is left out of the list |
| `status` | `"cooling_off"` for 24 hours after it is confirmed, then `"ready"`. Only `"ready"` addresses can receive money |
| `readyAt` | When it becomes `"ready"`. Shown as "Ready from 3:17 pm tomorrow" |

**41.** `GET /withdrawal-addresses` answers `{ "data": [ /* WithdrawalAddress */ ] }`
(a bare list is accepted too). Confirmed addresses only, newest first. One
item that doesn't match is left out; the rest still show.

**42.** `POST /withdrawal-addresses` with an `Idempotency-Key` and
`{ "label": "My Trust Wallet", "asset": "USDT", "network": "TRC20", "address": "T…" }`
checks the address for that network, sends a 6-digit SMS code and answers
`201` with `{ "id": "wa_1" }`. The address isn't in the list until it is
confirmed.

**42a.** `POST /withdrawal-addresses/{id}/confirm` with `{ "code": "123456" }`
answers the saved address with `status: "cooling_off"` and `readyAt` 24 hours
later. Wrong and expired codes use the same errors as endpoint 40.

**43.** `DELETE /withdrawal-addresses/{id}` answers `204`. Withdrawals already
on their way to it still complete. Adding it again later starts a new 24 hours.

| Error `code` | Status | When |
| --- | --- | --- |
| `invalid_address` | 422 | Not a valid address for that network. Put the message in `fields.address`; without one the app says "This isn't a valid address for that network." |
| `duplicate_address` | 409 | Already saved for this coin and network. The app says "You've already saved this address for this coin and network." |
| `withdrawals_paused` | 409 | Can't add addresses on a closed pair |

Other per-field problems answer `422` with `fields.label`, `fields.asset`,
`fields.network` or `fields.address`.

The app checks the format first, but please check it too: TRC20 is `T` and 33
more base58 characters (34 in all, no `0`, `O`, `I` or `l`); ERC20 and BEP20
are `0x` and 40 hex characters.

## Checking your work with the app

1. Set `API_BASE_URL` in the website's `.env.local` to your server and sign in.
2. Open `/app/wallet`, `/app/wallet/deposit`, `/app/wallet/withdraw`,
   `/app/wallet/history` and `/app/wallet/addresses`.
3. A shape that doesn't match shows the screen's "didn't load" state, and the
   website server log names the endpoint and field, for example
   `[api contract] GET /wallet/withdrawals/quote $.feeCents: expected integer, got string`.
4. Send test coins on a test network, and check the deposit moves from "on its
   way" to "Deposit received" on the Deposit screen without a refresh.

## Decided (were "still to agree")

1. **Network fee on withdrawals:** always the investor's. `networkFeeCents`
   above 0, and a `"network_fee"` transaction.
2. **A deposit under $20** (`minDepositCents`): never credited and never
   returned. The transaction shows as `"failed"`.
3. **Coins on the wrong network or a coin we don't take:** not recovered. The
   Deposit screen will say "Coins sent on another network are lost and can't
   be recovered."
4. **Every withdrawal is approved by an admin** before it is sent.

## Still to agree

1. Who holds client money (the custodian), for the `[Custodian]` placeholder
   on the public site. Investor money stays on the platform, frozen under each
   product ([../admin/backend-docs/09-money-flow.md](../admin/backend-docs/09-money-flow.md)).
2. Whether `GET /me` will send `kycStatus`, so approved investors can deposit.
   The live API doesn't yet.
