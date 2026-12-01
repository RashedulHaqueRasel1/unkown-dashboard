# Backend docs: what the admin and company app needs from the API

The admin and company app is one app on two subdomains: admins sign in on
`adminzx.`, company teams on `company.`. It reads and writes everything
through the API. These files say exactly what each endpoint must answer.

The product plan behind them, in Bangla, is
[../admin-dashboard-plan.md](../admin-dashboard-plan.md). Flow names in these
files (F6, F8a, F15a…) point to that plan.

**Start with [00-rules.md](00-rules.md).** It repeats the investor API's rules
and adds the ones for staff: sign-in, step-up codes, reasons, acting as a
company or an investor, and the audit log.

Endpoints are numbered **A1, A2…** so they never clash with the investor API's
numbers (1 to 59, in [../../backend-docs/](../../backend-docs/README.md)).

## Files and status

| File | Feature | Endpoints | Plan step | Status |
| --- | --- | --- | --- | --- |
| [00-rules.md](00-rules.md) | Rules for every endpoint, staff sessions, step-up, reasons, act-as, audit | | | Read first |
| [01-auth-roles-audit.md](01-auth-roles-audit.md) | The first admin, sign-in with two-step code, invites, staff users, permissions, admins, audit log | A1 to A15 | 1 | Draft |
| [02-companies.md](02-companies.md) | Applications, companies, company profile, files, team | A16 to A33 | 2 | Draft |
| [03-products-campaigns.md](03-products-campaigns.md) | Products, review, campaign pause, resume and close, requests | A34 to A49 | 3 | Draft |
| [04-sales-content.md](04-sales-content.md) | Sales data, CSV import, how investor sales figures are worked out, payout lock, corrections, unit value formula and timing, candles, estimate, updates, questions | A50 to A66 | 4 | Draft |
| [05-investors-kyc.md](05-investors-kyc.md) | Investors, freeze, identity checks, acting as an investor | A67 to A82 | 5 | Draft |
| [06-wallet-ops.md](06-wallet-ops.md) | Deposits, withdrawal review, balance adjustments, coin and network settings | A83 to A96 | 6 | Draft |
| [07-investments-payouts.md](07-investments-payouts.md) | Investments, payout rules, stuck payouts, settlement, test controls | A97 to A107 | 7 | Draft |
| [08-settings-dashboard.md](08-settings-dashboard.md) | Fees, rules, emergency switches, messages, dashboards, inbox, every staff email | A108 to A114 | 8 | Draft |
| [09-money-flow.md](09-money-flow.md) | Frozen investor money, the reserve fund, money sent to and received from companies, the ledger | A115 to A124 | 7 | Draft |

"Draft" means the admin app isn't built yet. The shapes may still change
before each step is built; this table will say when a file is final.

## Changes to the investor API

The admin work changes what investors see. These changes are **already
written into the investor API files** (marked "new" there); this table says
where each one comes from.

| Investor endpoint | Change | Why | Admin file |
| --- | --- | --- | --- |
| 24, 25, 33 (`campaign.status`) | New value **`"paused"`** | A company or admin paused the campaign | [03](03-products-campaigns.md#what-investors-see) |
| 44 `POST /investments` | New error **`campaign_paused`** (409) | Paused while the investor was on the review | [03](03-products-campaigns.md#what-investors-see) |
| 51 notifications | New types **`campaign_resumed`**, **`renew_skipped`**, **`platform_message`** | Resume for people watching; auto-renew skipped; messages from admins | [03](03-products-campaigns.md#what-investors-see), [08](08-settings-dashboard.md#a111-messages-to-investors) |
| 34, 35 transactions | New types **`"adjustment"`** and **`"payout_adjustment"`** | Balance edits and payout corrections | [06](06-wallet-ops.md#a93-post-admininvestorsidadjustments), [07](07-investments-payouts.md#settling-a-correction) |
| 35 withdrawal | Stays `"pending"` while an admin reviews it | Every withdrawal needs approval | [06](06-wallet-ops.md#withdrawals) |
| 35 deposit | `"failed"` for a deposit under the minimum or on the wrong network; never credited | Neither is credited nor returned | [06](06-wallet-ops.md#deposits) |
| 36 `GET /wallet/deposit-options` | `minDepositCents` and `minWithdrawalCents` are `2000` ($20) on every pair; new field `networkFeeCents` | Minimums and network fee set by admins | [06](06-wallet-ops.md#a94-a95-coin-and-network-settings) |
| 38 withdrawal quote | The network fee is always the investor's | Decided | [06](06-wallet-ops.md#withdrawals) |
| 6 `GET /me` | New fields **`accountStatus`**, **`platformNotice`**, **`actingAs`** | Frozen accounts, emergency notice, act-as bar | [05](05-investors-kyc.md#changes-to-get-me), [08](08-settings-dashboard.md#a110-emergency-switches) |
| every write | New error **`account_frozen`** (403) | Frozen investor | [05](05-investors-kyc.md#a70-freeze-and-unfreeze) |
| 30 `Question` | New field `answer.editedAt` | Answers can be edited | [04](04-sales-content.md#a64-a65-answer-a-question) |
| new: `POST /auth/act-as/exchange` | Starts an act-as session in the investor app | Admin acting as the investor | [05](05-investors-kyc.md#a81-post-authact-asexchange-investor-api) |
| 39, 42, 57 (code steps) | In an act-as session: no SMS, answer adds `codeChannel: "admin_authenticator"`, and 40, 42a, 57 confirm take the admin's authenticator code | No SMS goes to the investor | [05](05-investors-kyc.md#code-steps-in-an-act-as-session) |
| 28 estimate, 26 candles | Follow the product's unit value formula | Admins choose the formula | [04](04-sales-content.md#unit-value-formula) |
| payout (07-portfolio) | Uses locked data only; fee 2.5% of profit; settlement never leaves a debt | Decided | [07](07-investments-payouts.md) |

New enum values must be agreed with the frontend before they are sent
([rule 5](../../backend-docs/00-rules.md)): the investor app shows an unknown
campaign status as "closed" and an unknown transaction type as "Other" until
it is updated.

## How the app will use these files

The same way as the investor app: every response is checked against these
shapes before use, a mismatch shows the screen's error state, and the server
log names the endpoint and field. There is no sample data in the app.
