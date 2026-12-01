# App shell: who is signed in, balance chip, bell

| | |
| --- | --- |
| Status | **Needed now** · frontend built (Step 1) |
| Screens | Top bar on every screen, Home, Wallet, Account |
| Checked by | `src/lib/api/schemas/account.ts` |
| Rules | Every endpoint here follows [00-rules.md](00-rules.md) |

### 6. `GET /me`

Who is signed in. The same `user` object that sign-in returns
([10-auth-public.md](10-auth-public.md#tokenresponse-and-user)). The body can
be the user or `{ "user": { ... } }`.

```json
{
  "id": "6f1c…",
  "publicId": "1048203915",
  "username": "amina90",
  "mobile": "+8801712345678",
  "role": "USER",
  "status": "ACTIVE",
  "createdAt": "2026-11-03T08:00:00Z",
  "kycStatus": "not_started",
  "twoFactorEnabled": false,
  "accountStatus": "active",
  "platformNotice": null,
  "actingAs": null
}
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id`, `username` | string | **yes** | `username` is shown as "Hello, amina90" |
| `publicId` | string | send it | The 10-digit account number |
| `mobile` | string, E.164 | send it | |
| `role` | `"USER"` · `"COMPANY"` · `"MODERATOR"` · `"ADMIN"` | **yes** | The investor app only works for `"USER"` |
| `status` | `"PENDING_OTP"` · `"ACTIVE"` · `"SUSPENDED"` | **yes** | Unknown reads as `"SUSPENDED"` |
| `kycStatus` | `"not_started"` · `"pending"` · `"approved"` · `"rejected"` | send it | Missing reads as `"not_started"`; unknown as `"pending"`, so nothing unlocks by mistake. **Deposits and investing need `"approved"`** |
| `twoFactorEnabled` | boolean | send it | Two-step sign-in ([08](08-notifications-account.md), endpoint 57). Missing reads as `false` |
| **`accountStatus`** (new) | `"active"` · `"frozen"` | send it | `"frozen"` when an admin put the account on hold: the app shows "Your account is on hold. Contact us." Missing reads as `"active"` |
| **`platformNotice`** (new) | string or null | send it | A message from admins shown at the top of every screen, for example during an emergency pause ([../admin/backend-docs/08-settings-dashboard.md](../admin/backend-docs/08-settings-dashboard.md#a110-emergency-switches)) |
| **`actingAs`** (new) | `{ adminName, endsAt }` or null | send it | Set only when an admin is using the app as this investor ([../admin/backend-docs/05-investors-kyc.md](../admin/backend-docs/05-investors-kyc.md#acting-as-an-investor-f15a)). The app shows a red "Acting as … · Stop" bar |

**Frozen accounts.** While `accountStatus` is `"frozen"`, new investments
(44), deposit addresses (37), withdrawals (39, 40) and new withdrawal
addresses (42) answer **`403 account_frozen`**, message "Your account is on
hold. Contact us." Everything else works: reading, cancelling within 15
minutes, auto-renew, and running investments still pay out.

The new fields need an app update before the app shows them; until then the
app ignores them (rule 8).

### 16. `GET /wallet/summary`

The four parts of the balance. Used by the balance chip in the top bar (every
screen), Home and the Wallet tab. **Every field is required**: the app would
rather show an error than a guessed balance.

```json
{
  "currency": "USD",
  "totalCents": 648240,
  "availableCents": 65000,
  "lockedLowRiskCents": 400000,
  "inHighRiskCents": 163240,
  "pendingCents": 20000,
  "unwithdrawnProfitCents": 1990,
  "nextUnlockAt": "2026-12-14T15:17:00Z",
  "nextPayoutAt": "2026-11-30T15:17:00Z"
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `currency` | string, ISO 4217 | Currency of every amount in this response |
| `totalCents` | integer | `available + lockedLowRisk + inHighRisk + pending` |
| `availableCents` | integer | Can be withdrawn or invested now |
| `lockedLowRiskCents` | integer | In Low risk investments until they unlock |
| `inHighRiskCents` | integer | In High risk investments until payout |
| `pendingCents` | integer | Deposits not yet confirmed plus withdrawals not yet sent |
| `unwithdrawnProfitCents` | integer, never below 0 | Profit not yet withdrawn. The 2.5% withdrawal fee applies to this part. Rules below |
| `nextUnlockAt` | date-time or null | Earliest Low risk unlock |
| `nextPayoutAt` | date-time or null | Earliest High risk payout |

### 17. `GET /notifications/unread-count`

The number on the bell.

```json
{ "count": 3 }
```

`count` is an integer, `0` when there is nothing unread.

### How `unwithdrawnProfitCents` moves

It starts at 0 and changes only at these moments. After each change it is
never below 0.

| Moment | Change |
| --- | --- |
| A payout (including one that auto-renews) | `+ (payoutCents − amountCents)`: up by the profit after fee, **down by a loss** |
| A `"payout_adjustment"` | `+ amountCents` of the adjustment (up or down) |
| A withdrawal is requested (39) | `− profitPartCents` of its quote |
| A withdrawal is refused or fails | `+ profitPartCents` back |
| Deposits, investing, cancelling, `"adjustment"` | No change |

Example: deposit $1,000, invest, paid out $1,019.50 (+$19.50). Reinvest all of
it, paid out $1,040.30 (+$20.80): $40.30. Withdraw $1,040.30: the profit part
is $40.30 and the fee $1.00. A loss of $15 on the first round instead would
have left it at $0.
