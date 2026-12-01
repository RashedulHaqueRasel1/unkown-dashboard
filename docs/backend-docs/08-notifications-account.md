# Notifications and account

| | |
| --- | --- |
| Status | **Needed now** · frontend built (Step 7) |
| Screens | Notifications (`/app/notifications`), the bell, Account (`/app/account`), Security (`/app/account/security`), Statements (`/app/account/statements`), Email notifications (`/app/account/notifications`), and the code step on sign-in (`/login`) |
| Checked by | `src/lib/api/schemas/notifications.ts` (and `account.ts` for `GET /me`) |
| Rules | Every endpoint here follows [00-rules.md](00-rules.md) |

| # | Endpoint | Body | Answers |
| --- | --- | --- | --- |
| 17 | `GET /notifications/unread-count` | | `{ count }`: in [02-app-shell.md](02-app-shell.md) |
| 51 | `GET /notifications?cursor=` | | `{ data: Notification[], nextCursor }` |
| 52 | `POST /notifications/read` | JSON `{ ids: [...] }` or `{ all: true }` | `204` |
| 53 | `GET /me/notification-settings` and `PUT` | `PUT`: JSON `NotificationSettings` | `NotificationSettings` |
| 54 | `GET /statements` | | `Statement[]` |
| 55 | `GET /statements/{id}/download` | | `{ url, expiresAt }` |
| 56 | `GET /me/devices` · `DELETE /me/devices/{id}` | | `Device[]` · `204` |
| 57 | `POST /me/2fa/setup` · `POST /me/2fa/disable` · `POST /me/2fa/confirm` | `confirm`: JSON `{ id, code }` | `{ id }` · `{ id }` · `{ twoFactorEnabled }` |
| 58 | `PUT /me/password` | JSON `{ currentPassword, newPassword }` | `204` |
| 59 | `POST /auth/login` (changed) · `POST /auth/login/2fa` | `2fa`: JSON `{ challengeId, code }` | A challenge when two-step sign-in is on · the usual token response |

Also changed elsewhere for this step:

- `GET /me` gains `twoFactorEnabled` ([02-app-shell.md](02-app-shell.md)).
- `POST /kyc/submit` can carry `returnProductSlug`, for the approval
  notification's link ([03-identity-check.md](03-identity-check.md)).

## Before you start

- **Notifications are the way back into the app** (flow F11). Each one names
  the screen that explains it in `link`, and the app opens that screen, never
  Home. Getting `link` right matters more than the wording.
- **`title` and `body` are shown as you send them.** Write them for the
  investor, with amounts in dollars and two decimals ("$1,019.90"), profit and
  loss in words ("Profit $20.00", "Loss $15.00"), and no HTML.
- **Paged lists** follow [rule 7](00-rules.md): newest first, 20 a page,
  `nextCursor: null` on the last page.
- **The bell's count (17) must match** the unread notifications in 51. The app
  reads it again after marking anything read.
- **Every code by text message is 6 digits**, as for withdrawals. A wrong code
  answers `422` `invalid_otp`; an expired one `422` `otp_expired`.
- **Error codes** can be `UPPER_CASE` or `lower_case`; the app compares them in
  lower case.

| Enum | Values | Unknown value in the app |
| --- | --- | --- |
| Notification `type` | `kyc_approved` · `kyc_rejected` · `deposit_received` · `payout` · `renewed` · `unlocked` · `withdrawal_sent` · `withdrawal_rejected` · `closing_soon` · `company_update` · `new_device` · new: **`campaign_resumed`** · **`renew_skipped`** · **`platform_message`** | Shown with a bell icon, and it still opens its `link` |
| `link.kind` | `product` · `investment` · `transaction` · `kyc` · `security` · `none` | Read as `none`: the notification shows but doesn't open anything |
| Statement `kind` | `monthly` · `yearly` | The statement is left out and logged |

## Endpoints

### 51. `GET /notifications?cursor=`

```json
{
  "data": [
    {
      "id": "ntf_1",
      "type": "payout",
      "title": "Premium tea blend paid out $1,019.50",
      "body": "Profit $20.00, fee $0.50.",
      "createdAt": "2026-11-30T15:17:05Z",
      "readAt": null,
      "link": { "kind": "investment", "id": "inv_8f2c" }
    }
  ],
  "nextCursor": "eyJpZCI6Im50Zl8xIn0"
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Letters, numbers, `_` and `-`, up to 64: it goes back in endpoint 52 |
| `type` | string | See the enum above. Picks the icon |
| `title` | string | **Required.** Bold while unread |
| `body` | string | One or two short sentences. `""` when there is nothing to add |
| `createdAt` | date-time | **Required.** The list is grouped by the investor's day: Today, Yesterday, then "28 Nov" |
| `readAt` | date-time or null | `null` while unread: bold title and a dot |
| `link` | object | Where tapping goes (below). `{ "kind": "none" }` when nowhere |

Where each `link` opens, and what to send for each type:

| `type` | Send `link` | The app opens |
| --- | --- | --- |
| `kyc_approved` | `product` with the `returnProductSlug` from `POST /kyc/submit`, or `none` | That product, or Explore |
| `kyc_rejected` | `kyc` | The identity check, which shows the step to redo |
| `deposit_received` | `transaction` with the deposit's id | That transaction in History |
| `payout`, `renewed`, `unlocked` | `investment` with the investment's id (the new one for `renewed`) | The investment page ([07-portfolio.md](07-portfolio.md)) |
| `withdrawal_sent`, `withdrawal_rejected` | `transaction` with the withdrawal's id | That transaction in History |
| `closing_soon` | `product` with the slug | The product page |
| `company_update` | `product` with the slug | The product page, **on its Updates tab** |
| `new_device` | `security` | Account, Security, with the devices list |
| `campaign_resumed` (new) | `product` with the slug | The product page. Sent to people watching a product when it opens again after a pause |
| `renew_skipped` (new) | `investment` with the investment's id | The investment page. Auto-renew didn't happen because the product was paused, closed or full, so the payout stayed in Available |
| `platform_message` (new) | Whatever the admin chose, often `none` | A message from the platform's admins |

When each is sent: `closing_soon` once, 24 hours before `endsAt`, to people
watching the product with no active investment in it; `company_update` to
investors and watchers when a company posts an update; the rest at the moment
they describe. Nothing is sent for actions an admin takes while using the app
as the investor (act-as).

A `link.id` must be letters, numbers, `_`, `-` or `.`, up to 100 characters;
anything else reads as `none`. If the session has expired, the app signs the
investor in first, then opens the same screen.

Notification wording from flow F8, for reference:

| Moment | `title` | `body` |
| --- | --- | --- |
| Profit | "Premium tea blend paid out $1,019.50" | "Profit $20.00, fee $0.50." |
| Loss | "Premium tea blend paid out $985.00" | "Loss $15.00. No fee." |
| Renewed | "Premium tea blend renewed" | "$1,019.50 is working again until 3:17 pm tomorrow." |
| Unlocked | "$4,000.00 unlocked" | "Profit $62.00." |

Give a profit and a loss the same weight and position.

### 52. `POST /notifications/read`

```json
{ "ids": ["ntf_1"] }
```

or `{ "all": true }`. Answers `204`. Marking something already read is not an
error. In an act-as session it answers `403 not_allowed_while_acting`, so the
investor keeps their unread notifications. The app marks one as read when the investor taps it (it opens the
screen without waiting for the answer), and all of them with "Mark all as
read". Up to 100 ids at a time.

### 53. `GET /me/notification-settings` and `PUT`

Which **emails** the investor wants. In-app notifications always show, and
security emails (a new sign-in, a password change, two-step sign-in turned on
or off) always go out, so neither has a switch.

```json
{
  "email": {
    "investments": true,
    "wallet": true,
    "watchlist": false,
    "companyUpdates": true
  }
}
```

| Group | Covers these types | Switch on screen |
| --- | --- | --- |
| `investments` | `payout`, `renewed`, `unlocked` | "Payouts, renewals and unlocks" |
| `wallet` | `deposit_received`, `withdrawal_sent`, `withdrawal_rejected` | "Deposits and withdrawals" |
| `watchlist` | `closing_soon` | "Products you watch" |
| `companyUpdates` | `company_update` | "Company updates" |

`kyc_approved`, `kyc_rejected` and `new_device` emails always go out.

`PUT` sends all four and answers what was saved. Each switch saves on its own
as soon as it is flipped, so expect several `PUT`s in a row. A group missing
from `GET` reads as `true`; start every new investor with all four on.

### 54. `GET /statements`

```json
[
  { "id": "st_2026_11", "period": "2026-11", "kind": "monthly", "readyAt": "2026-12-01T06:00:00Z" },
  { "id": "st_2025", "period": "2025", "kind": "yearly", "readyAt": "2026-01-02T06:00:00Z" }
]
```

`{ "data": [...] }` is accepted too. Newest first. `period` is `"YYYY-MM"` for
`monthly` ("November 2026") and `"YYYY"` for `yearly` ("2025, whole year",
labelled "for your tax return"). Only list statements that are ready. An
investor with none gets `[]`, and the screen says "Your first statement is
ready at the start of the month after your first investment."

What a statement holds (for the PDF): every investment, cancel, payout,
transaction fee, deposit, withdrawal and network fee in the period, with the
opening and closing balance in USD.

### 55. `GET /statements/{id}/download`

```json
{ "url": "https://files.vestora.example/st_2026_11.pdf?sig=…", "expiresAt": "2026-12-01T15:05:00Z" }
```

A short-lived signed link to the PDF, which the app opens straight away. **Only
`https://` links are followed**; anything else shows the "didn't load"
message. Five minutes is plenty for `expiresAt`. Another investor's statement
answers `404` `not_found`.

### 56. `GET /me/devices` and `DELETE /me/devices/{id}`

```json
[
  { "id": "dev_1", "name": "Chrome on Windows", "location": "Dhaka, Bangladesh", "lastActiveAt": "2026-12-01T15:00:00Z", "current": true },
  { "id": "dev_2", "name": "Safari on iPhone", "location": null, "lastActiveAt": "2026-11-22T14:28:00Z", "current": false }
]
```

`{ "data": [...] }` is accepted too. One entry per signed-in session (refresh
token).

| Field | Notes |
| --- | --- |
| `name` | Browser and system, from the user agent: "Safari on iPhone". Missing reads as "Unknown device" |
| `location` | City and country from the IP, or `null` |
| `lastActiveAt` | The last request or refresh. Within 5 minutes it shows "Active now", otherwise "Last used 22 Nov, 2:28 pm" |
| `current` | `true` for the device making this request. It shows "This device" and has no Sign out button |

`DELETE` ends that session (its refresh token stops working) and answers
`204`. Deleting the current device answers `409` `current_device`; one that is
already gone answers `404` `not_found`, which the app treats as done.

### 57. Two-step sign-in: `POST /me/2fa/setup`, `/disable`, `/confirm`

Two-step sign-in sends a 6-digit code by text message to the account's phone
after the password. Turning it on **or off** asks for a fresh code (flow F12),
the same way as withdrawals:

1. `POST /me/2fa/setup` (to turn it on) or `POST /me/2fa/disable` (to turn it
   off), no body. Send the code and answer `{ "id": "tfa_1" }`.
2. `POST /me/2fa/confirm` with `{ "id": "tfa_1", "code": "123456" }`. Answer
   `{ "twoFactorEnabled": true }` (or `false`); from then on `GET /me` says the
   same.

| Error `code` | Status | When |
| --- | --- | --- |
| `invalid_otp` | 422 | Wrong code. The boxes clear and the investor tries again |
| `otp_expired` | 422 | Too late. The investor starts again |
| `rate_limited` | 429 | Too many codes asked for. Your `message` is shown |
| `not_found` | 404 | `id` unknown or already used |

Send a security email when it changes. In an act-as session, setup and
disable send no SMS and add `"codeChannel": "admin_authenticator"`; confirm
takes the admin's authenticator code, and no email is sent.

### 58. `PUT /me/password`

```json
{ "currentPassword": "…", "newPassword": "…" }
```

The app checks the new password first: at least 8 characters, with a letter
and a number, and not the same as the current one. Answers `204`. Keep this
device signed in. Whether to end the other sessions is still to agree (below).

| Error `code` | Status | What the investor sees |
| --- | --- | --- |
| `wrong_password` | 422 | "That isn't your current password." under the field |
| `validation_failed` | 422 | Your `fields.newPassword` under the new password |

### 59. Signing in with two-step sign-in

`POST /auth/login` is unchanged for an investor without two-step sign-in.
With it on, after a correct password, send the code and answer `200` with:

```json
{ "twoFactor": { "challengeId": "ch_7f1c", "phoneHint": "+880 •••• ••78" } }
```

No tokens yet. The app shows "Enter your code. We sent a 6-digit code by text
message to +880 •••• ••78", then sends:

```http
POST /auth/login/2fa

{ "challengeId": "ch_7f1c", "code": "123456" }
```

That answers exactly like a normal `POST /auth/login`: the access token,
refresh token, `expiresIn` and `user`. The app applies "Keep me signed in"
from the first step.

| Error `code` | Status | What the investor sees |
| --- | --- | --- |
| `invalid_otp` | 422 | "That code isn't right. Check the text message and try again." |
| `otp_expired` | 422 | "That code has expired. Go back and sign in again to get a new one." |
| `challenge_expired` | 410 | "That took too long. Go back and sign in again to get a new code." |
| `rate_limited` | 429 | Your `message` |

`phoneHint` shows only the first 4 and last 2 digits. A challenge should last
about 5 minutes and allow 5 tries.

## Checking your work with the app

1. Set `API_BASE_URL` in the website's `.env.local` to your server and sign
   in as an investor with a few notifications of different types.
2. The bell shows the unread count. Open **Notifications**: grouped by day,
   unread in bold with a dot. Tap each one and check it opens the screen in
   the table under endpoint 51; a company update opens the product's Updates
   tab. Come back: it is no longer bold, and the bell count went down.
3. **Mark all as read**: the bell clears. With more than 20, **Show more**
   adds the next page.
4. **Account → Notifications**: flip a switch, reload, and it stays.
5. **Account → Statements**: Download opens the PDF.
6. **Account → Security**: sign out another device; it leaves the list and its
   next request answers `401`. Change the password with a wrong current one,
   then the right one.
7. Turn two-step sign-in on with the code, sign out, and sign in again: the
   code step appears after the password. Turn it off the same way.
8. Start the identity check from a product's "Verify your identity to invest",
   send it and approve it: the `kyc_approved` notification opens that product.
9. A shape that doesn't match shows the screen's "didn't load" state, and the
   website server log names the endpoint and field, for example
   `[api contract] GET /notifications $.data[0].createdAt: expected ISO 8601 date-time, got missing`.

## Still to agree

1. **Push notifications** depend on whether the app becomes installable (PWA),
   an open question in the plan. Until then there is no push switch: email and
   in-app only.
2. **Other sessions after a password change**: the app keeps this device
   signed in. Ending every other session is safer; tell the frontend which you
   choose, so the success message can say so.
3. **An authenticator app** (TOTP) instead of, or as well as, text messages.
   The app has no QR code library yet, so text messages come first.
4. **Forgotten password** (flow F12) still points to Help. The live API has no
   email on accounts and no reset endpoints; see
   [10-auth-public.md](10-auth-public.md#still-to-agree), item 4.
