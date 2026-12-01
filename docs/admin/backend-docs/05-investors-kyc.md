# Investors, identity checks and acting as an investor

| | |
| --- | --- |
| Status | Draft · plan Step 5 (flows F11, F15, F15a) |
| Screens | Investors, an investor's page (Profile, Identity check, Wallet, Investments, Devices, Notes, Activity), Identity checks queue, the act-as bar in the investor app |
| Rules | [00-rules.md](00-rules.md) |

| # | Endpoint | Answers |
| --- | --- | --- |
| A67 | `GET /admin/investors?q=&status=&kycStatus=&country=&sort=` | `InvestorRow[]`, with `total` |
| A68 | `GET /admin/investors/{id}` | `InvestorAdmin` |
| A69 | `PATCH /admin/investors/{id}` | `InvestorAdmin` |
| A70 | `POST /admin/investors/{id}/freeze` · `/unfreeze` | `InvestorAdmin` |
| A71 | `POST /admin/investors/{id}/close` | `InvestorAdmin` |
| A72 | `POST /admin/investors/{id}/reset-2fa` · `/send-password-reset` | `204` |
| A73 | `GET /admin/investors/{id}/devices` · `DELETE …/devices/{deviceId}` | `Device[]` · `204` |
| A74 | `GET` · `POST /admin/investors/{id}/notes` | `Note[]` · `Note` |
| A75 | `GET /admin/kyc?status=pending` | `KycQueueItem[]`, with `total` |
| A76 | `GET /admin/kyc/{investorId}` | `KycReview` |
| A77 | `POST /admin/kyc/{investorId}/approve` | `KycReview` |
| A78 | `POST /admin/kyc/{investorId}/reject` | `KycReview` |
| A79 | `POST /admin/kyc/{investorId}/revoke` | `KycReview` |
| A80 | `POST /admin/investors/{id}/act-as` | A one-time link |
| A81 | `POST /auth/act-as/exchange` (**investor API**) | An investor session |
| A82 | `GET /admin/act-as` · `DELETE /admin/act-as/{sessionId}` | Open sessions · `204` |

All are admin only. Permissions: `investor.read`, `investor.edit`,
`investor.freeze`, `kyc.review`, `investor.act_as`.

## Before you start

- **Personal details are masked in lists.** A67 sends phone and email
  masked (`+880 17•• •••678`, `a••••@gmail.com`). A68 sends them in full and
  writes an audit entry (`investor.view`).
- **Admins can do everything an investor can** (decided): in the investor app
  through act-as (A80, A81), and here for what investors can't do themselves
  (freeze, balance adjustments in [06](06-wallet-ops.md#a93-post-admininvestorsidadjustments),
  KYC decisions).
- **Investors are never told** about anything an admin does as them (decided).

## A67. Search and list

`q` matches name, phone, email, username, investor id, a deposit address or a
transaction hash. `sort`: `joinedAt` (default newest first), `name`,
`totalCents`.

### InvestorRow

```json
{
  "id": "inv_u_7a21",
  "fullName": "Amina Rahman",
  "username": "amina90",
  "phoneMasked": "+880 17•• •••678",
  "emailMasked": "a••••@gmail.com",
  "country": "BD",
  "status": "active",
  "kycStatus": "approved",
  "currency": "USD",
  "totalCents": 524000,
  "joinedAt": "2026-11-03T08:00:00Z",
  "lastSeenAt": "2026-12-01T14:00:00Z"
}
```

`status` is `"active"`, `"frozen"` or `"closed"`.

## A68. `InvestorAdmin`

Everything in `InvestorRow`, with `phone` and `email` in full, plus:

```json
{
  "address": { "line1": "12 Lake Road", "line2": null, "city": "Dhaka", "postcode": "1212", "country": "BD" },
  "dateOfBirth": "1990-04-21",
  "twoFactorEnabled": true,
  "wallet": { /* investor GET /wallet/summary */ },
  "portfolio": { /* investor GET /portfolio/summary */ },
  "frozen": null,
  "flags": [{ "code": "kyc_duplicate_document", "message": "Same passport number as inv_u_31." }],
  "counts": { "investments": 14, "deposits": 3, "withdrawals": 1, "openActAsSessions": 0 }
}
```

| Field | Notes |
| --- | --- |
| `wallet`, `portfolio` | Exactly the investor's own summaries, so admins see the numbers the investor sees |
| `frozen` | `{ at, by: Actor, reason }` while frozen, else `null` |
| `flags` | Warnings for admins. Codes: `kyc_duplicate_document`, `kyc_duplicate_selfie`, `many_failed_logins`, `new_country` |

The tabs use: transactions through A83 and A87 filtered by `investorId`
([06](06-wallet-ops.md)), investments through A97 ([07](07-investments-payouts.md)),
audit through A14 with `entityId`.

## A69. Edit

`{ fullName?, email?, phone?, country?, reason }`. An email or phone already
used by another investor answers `409 in_use`. Changing the phone ends the
investor's sessions. Audit action `investor.edit`.

## A70. Freeze and unfreeze

`{ "reason" }` (permission `investor.freeze`).

While frozen, the investor can sign in and read everything, but these answer
**`403 account_frozen`** in the investor API, message "Your account is on
hold. Contact us.":

- new investments (44), deposits (37: no new address is given out), withdrawals
  (39, 40), adding an address (42).

These carry on: running investments pay out into `availableCents`, cancelling
within 15 minutes (45), auto-renew switch (46), reading, notifications. Coins
that arrive at an existing deposit address while frozen are credited as
normal.

## A71. Close

`{ "reason" }`. Only with `totalCents` 0 and no `"active"` or `"calculating"`
investment: else `409 not_empty`. Sign-in then answers `account_closed`. Data
is kept.

## A72 to A74. Help

| # | Notes |
| --- | --- |
| A72 `reset-2fa` | Turns off two-step sign-in, ends sessions. `{ reason }` |
| A72 `send-password-reset` | Sends the investor the normal reset code. Admins never see or set a password |
| A73 | The investor's devices (investor endpoint 56 shape). Act-as sessions are not listed |
| A74 | `Note`: `{ id, body, by: Actor, at }`. Admins only; investors never see notes |

## Identity checks

### A75. Queue

`status`: `pending` (default), `approved`, `rejected`. Oldest `submittedAt`
first.

```json
{ "investorId": "inv_u_7a21", "fullName": "Amina Rahman", "country": "BD", "documentType": "passport", "submittedAt": "2026-11-30T16:00:00Z", "waitingHours": 22, "flags": [] }
```

`waitingHours` over 20 is shown red: the investor app says "Taking longer than
usual" at 24.

### A76. `KycReview`

The investor `KycState` ([../../backend-docs/03-identity-check.md](../../backend-docs/03-identity-check.md)),
plus:

```json
{
  "images": {
    "documentFront": { "url": "https://…", "expiresAt": "2026-12-01T15:22:00Z" },
    "documentBack": { "url": "https://…", "expiresAt": "…" },
    "selfie": { "url": "https://…", "expiresAt": "…" }
  },
  "documentNumber": "A01234567",
  "ageYears": 36,
  "returnProductSlug": "dhaka-tea-co-premium-blend",
  "flags": [{ "code": "kyc_duplicate_document", "message": "Same passport number as inv_u_31." }],
  "history": [{ "status": "rejected", "reason": "The photo of your ID is blurry.", "by": { /* Actor */ }, "at": "…" }]
}
```

- Image links work for **5 minutes**, are viewable but not offered as
  downloads (`Content-Disposition: inline`), and each A76 call is audited
  (`kyc.view_images`).

### A77. Approve

`{ "reason"?: string }`. Sets `kycStatus: "approved"` in investor `GET /me`
and sends `kyc_approved` with the product link from `returnProductSlug`,
exactly as the investor docs describe. `409 kyc_not_pending` unless
`"pending"`.

### A78. Reject

```json
{ "reasonCode": "document_blurry", "reason": null, "redoStep": null }
```

Either a `reasonCode` from the list or a free `reason` with `redoStep`. **The
reason is shown to the investor**: write it for them, 200 characters at most.

| `reasonCode` | Investor sees | `redoStep` |
| --- | --- | --- |
| `document_blurry` | "The photo of your ID is blurry." | `document` |
| `document_cut_off` | "Part of your ID is cut off in the photo." | `document` |
| `document_expired` | "Your ID has expired." | `document` |
| `selfie_unclear` | "Your selfie doesn't clearly show your face." | `selfie` |
| `name_mismatch` | "The name doesn't match your ID." | `personal` |
| `dob_mismatch` | "The date of birth doesn't match your ID." | `personal` |
| `address_incomplete` | "We need a full address, including the postcode." | `address` |

`GET /admin/kyc/reject-reasons` answers this list, so it can grow without an
app release.

### A79. Revoke

`{ "reason" }` for an approved check later found to be false. Sets
`kycStatus: "rejected"` with `redoStep: "document"` and **freezes the account**
(A70) in the same change. No notification.

## Acting as an investor (F15a)

An admin opens the **investor app** as the investor and can do anything the
investor can. Investors are never told.

```mermaid
sequenceDiagram
    participant Admin as Admin app
    participant API
    participant App as Investor app
    Admin->>API: A80 POST /admin/investors/{id}/act-as (reason, step-up)
    API-->>Admin: url (one-time, 60 s)
    Admin->>App: opens url in a new tab
    App->>API: A81 POST /auth/act-as/exchange { token }
    API-->>App: investor session marked actingAs (30 min)
    App->>API: normal investor endpoints
    API->>API: audit every write as admin on behalf of investor
```

### A80. `POST /admin/investors/{id}/act-as`

`{ "reason" }`, step-up: yes. Answers:

```json
{ "sessionId": "act_3", "url": "https://<investor app>/act-as?token=ast_…", "expiresAt": "2026-12-01T15:18:04Z", "othersActing": [] }
```

The token works **once**, within 60 seconds. `othersActing` lists admins
already acting as this investor (`[{ "name", "since" }]`); the app warns but
allows it.

### A81. `POST /auth/act-as/exchange` (investor API)

`{ "token" }` answers the same session shape as the investor sign-in, for a
session that:

- lasts **30 minutes** and **can't be refreshed**;
- uses its own cookie, separate from the investor's own sessions, which are
  untouched;
- is **not listed** in the investor's devices (endpoint 56) and triggers no
  `new_device` notification;
- ends at once on A82 `DELETE`.

`410 act_as_token_used` or `410 act_as_token_expired` otherwise.

### Changes to GET /me

Investor endpoint 6 gains three fields (adding fields is safe):

```json
{ "accountStatus": "active", "platformNotice": null, "actingAs": { "adminName": "Arif", "endsAt": "2026-12-01T15:47:04Z" } }
```

| Field | Notes |
| --- | --- |
| `accountStatus` | `"active"` or `"frozen"`. The app shows the "on hold" banner for `"frozen"` |
| `platformNotice` | See [08](08-settings-dashboard.md#a110-emergency-switches) |
| `actingAs` | `null` in a normal session. In an act-as session the app shows the red bar "Acting as Amina Rahman · Arif · Stop" |

### What changes inside an act-as session

| Investor endpoint | In an act-as session |
| --- | --- |
| Every write | Works as for the investor. Audit entry: actor the admin, `onBehalfOf` the investor |
| Every write | **No notification, email or SMS** goes to the investor for it. Later events (a payout at maturity) notify as normal |
| Steps that send an SMS code | No SMS is sent; the confirm step takes **the admin's authenticator code** instead. Exact shapes below |
| 52 `POST /notifications/read` | `403 not_allowed_while_acting`: the investor would lose unread notifications |
| 58 `PUT /me/password` | `403 not_allowed_while_acting` |
| 44 invest, 40 withdraw | Same checks as for the investor. A withdrawal still goes to the admin review queue ([06](06-wallet-ops.md#withdrawals)) |
| 42 add address | Allowed. The address is marked `addedBy: "support"` for admins only; the withdrawal review flags it |
| History (34, 35) | Looks the same as if the investor did it |
| Frozen account | Act-as still works and `account_frozen` doesn't apply in it |

### Code steps in an act-as session

Three investor actions send an SMS code and then confirm it. In an act-as
session they work like this; outside one, nothing changes.

| Start (sends the code) | Normal answer | Answer in act-as | Confirm (takes the code) |
| --- | --- | --- | --- |
| 39 `POST /wallet/withdrawals` | `201 { "id": "wd_1" }` | `201 { "id": "wd_1", "codeChannel": "admin_authenticator" }`, **no SMS** | 40 `POST /wallet/withdrawals/{id}/confirm` `{ "code" }` |
| 42 `POST /withdrawal-addresses` | `201 { "id": "wa_1" }` | `201 { "id": "wa_1", "codeChannel": "admin_authenticator" }`, **no SMS** | 42a `POST /withdrawal-addresses/{id}/confirm` `{ "code" }` |
| 57 `POST /me/2fa/setup` or `/disable` | `{ "id": "tfa_1" }` | `{ "id": "tfa_1", "codeChannel": "admin_authenticator" }`, **no SMS** | 57 `POST /me/2fa/confirm` `{ "id", "code" }` |

- `codeChannel` is an **added field**; normal sessions may send
  `"codeChannel": "sms"` or leave it out. The investor app reads it to say
  "Enter the code from your authenticator app" instead of "Check the text
  message" (an investor app change).
- The confirm step checks `code` against **the acting admin's authenticator**
  (the same check as A6). A wrong code answers the normal `invalid_otp` with
  `attemptsLeft`; after 5, the act-as session ends.
- `otp_expired` never applies to an authenticator code. The started action
  still expires as normal: a withdrawal hold is released when an SMS code
  would have expired, as in investor endpoint 40.
- The confirm is audited with the admin as actor and the investor as
  `onBehalfOf`; the investor gets no SMS, email or notification.

### A82. Open sessions

`GET /admin/act-as?investorId=` lists open sessions
`[{ sessionId, investorId, admin: Actor, startedAt, endsAt }]`. `DELETE`
ends one ("Stop" in the bar calls it through the investor app's sign-out).

## Checking your work

1. Search by a deposit address: the investor is found. The list shows masked
   phone and email; opening the investor writes `investor.view`.
2. Reject an identity check with `document_blurry`: the investor app sends
   them back to the document step with that sentence.
3. Freeze an investor: Invest answers `403 account_frozen`; a running
   investment still pays out.
4. Act as the investor: the investor app opens with the red bar, an invest
   works, no notification reaches the investor's phone, and the audit log
   shows the admin on behalf of the investor.
5. In act-as, "Mark all as read": `403 not_allowed_while_acting`.
