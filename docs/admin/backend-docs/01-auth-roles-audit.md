# Sign-in, staff users, admins and the audit log

| | |
| --- | --- |
| Status | Draft · plan Step 1 (flows F1, F3, F17) |
| Screens | Login on `adminzx.` and `company.`, the invite page, two-step code, Admins, Audit log, every company's Activity |
| Rules | [00-rules.md](00-rules.md) |

| # | Endpoint | Who | Answers |
| --- | --- | --- | --- |
| A1 | `POST /staff/auth/login` | anyone | A two-step challenge |
| A2 | `POST /staff/auth/2fa` | anyone with a challenge | A session |
| A3 | `POST /staff/auth/refresh` | signed in | A new session |
| A4 | `POST /staff/auth/logout` | signed in | `204` |
| A5 | `GET /staff/me` | signed in | `StaffUser` |
| A6 | `POST /staff/auth/step-up` | signed in | A step-up token |
| A7 | `GET /staff/invites/{token}` | anyone | The invite |
| A8 | `POST /staff/invites/{token}/accept` | anyone | A two-step setup challenge |
| A9 | `POST /staff/auth/password-reset` · `/password-reset/confirm` | anyone | `204` |
| A10 | `GET /admin/admins` | admin | `StaffUser[]` |
| A11 | `POST /admin/admins/invites` | admin | The invite, `201` |
| A12 | `PATCH /admin/admins/{id}` | admin | `StaffUser` |
| A13 | `POST /admin/admins/{id}/reset-2fa` | admin | `204` |
| A14 | `GET /admin/audit-log` | admin | `AuditEntry[]` |
| A15 | `GET /company/audit-log` | company owner, admin acting as the company | `AuditEntry[]` for that company |

## Before you start

- **Nobody signs up.** Admins are invited by an admin (A11). Company users are
  invited when an application is approved, or by their owner ([02](02-companies.md)).
- **Two-step sign-in is always on** and uses an authenticator app (TOTP,
  6 digits, 30 seconds), not SMS. It can't be turned off.
- **Sessions:** an access token for 15 minutes and a one-time refresh token,
  like the investor API. The session ends after **30 minutes without a
  request** and after **12 hours** in all.
- **Portal:** A1 says which portal the person signs in on. An admin can't
  sign in on `company.` and a company user can't sign in on `adminzx.`.
- **No IP limit:** staff can sign in from anywhere. A sign-in from a new
  device or a new country emails every admin.

## The first admin

Nobody can sign up, so the very first admin is made on the server:

- Provide a **one-off server command** (for example
  `npm run admin:create-first -- --email arif@example.com --name Arif`). It
  works **only while there are no admins at all**; otherwise it stops with an
  error and changes nothing.
- It creates the admin as `"invited"` and prints an invite link (A7, A8)
  valid for **24 hours**. Nothing is emailed; the person who ran it passes the
  link on.
- The audit log records it with the `system` actor and action
  `admin.bootstrap`.
- Every later admin is invited by an admin (A11). There is no HTTP endpoint
  that makes an admin without a signed-in admin.

Run it once per environment (test and production each get their own first
admin).

## A1. `POST /staff/auth/login`

```json
{ "portal": "admin", "email": "arif@example.com", "password": "…" }
```

Answers `200`:

```json
{ "challengeToken": "chl_8d2…", "method": "totp", "expiresAt": "2026-12-01T15:22:00Z" }
```

| Error `code` | Status | When |
| --- | --- | --- |
| `invalid_credentials` | 401 | Wrong email or password. **Same answer** whether the email exists or not |
| `too_many_attempts` | 429 | 5 wrong tries: locked 15 minutes, with `retryAfterSeconds` |
| `wrong_portal` | 403 | Right account, wrong subdomain: "This account can't sign in here." |
| `account_suspended` | 403 | The staff user is suspended |

A company user whose company is suspended **can** sign in; every write then
answers `403 company_suspended` ([02](02-companies.md)).

## A2. `POST /staff/auth/2fa`

```json
{ "challengeToken": "chl_8d2…", "code": "492013" }
```

Answers `200` with the session and the `StaffUser` (A5):

```json
{
  "accessToken": "…",
  "refreshToken": "…",
  "accessExpiresAt": "2026-12-01T15:32:00Z",
  "user": { /* StaffUser */ }
}
```

`401 invalid_code` with `attemptsLeft` for a wrong code; after 5, the
challenge ends and the person signs in again.

## A3, A4. Refresh and sign out

A3 takes `{ "refreshToken" }` and answers like A2. A refresh token works once;
using it twice ends every session of that user (reuse detection). A4 ends the
current session.

## A5. `GET /staff/me` and `StaffUser`

```json
{
  "id": "stf_1",
  "kind": "admin",
  "name": "Arif",
  "email": "arif@example.com",
  "status": "active",
  "companyRole": null,
  "company": null,
  "permissions": ["*"],
  "lastSignInAt": "2026-12-01T09:00:00Z",
  "createdAt": "2026-11-01T09:00:00Z",
  "environment": "test"
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `kind` | `"admin"` · `"company_user"` | |
| `status` | `"active"` · `"suspended"` · `"invited"` | |
| `companyRole` | `"owner"` · `"member"` · null | `null` for admins |
| `company` | `{ id, slug, name, status }` or null | The user's one company. `null` for admins |
| `permissions` | string[] | `["*"]` for admins today. Company users get the list below |
| `environment` | `"production"` · `"test"` | The app shows the yellow "Test environment" bar and the test controls only for `"test"` |

### Permissions

The app shows or hides actions by this list. The backend checks it again on
every call (S4).

| Permission | Company member | Company owner | Admin |
| --- | --- | --- | --- |
| `company.profile.edit` | | ✅ | ✅ |
| `company.team.manage` | | ✅ | ✅ |
| `product.create`, `product.edit_draft` | ✅ | ✅ | ✅ |
| `product.submit` | | ✅ | ✅ |
| `campaign.pause` | | ✅ | ✅ |
| `campaign.request` (resume, change terms, close, remove a risk, correction) | | ✅ | ✅ |
| `sales.write` | ✅ | ✅ | ✅ |
| `content.write` (updates, answers) | ✅ | ✅ | ✅ |
| `company.audit.read` | | ✅ | ✅ |
| everything under `/admin/*` | | | ✅ |

Admin-only permissions. Today every admin has all of them (`"*"`); later,
roles can be made from this list without changing endpoints.

| Permission | Endpoints |
| --- | --- |
| `admin.manage` | A10 to A13 |
| `audit.read` | A14, and `format=csv` exports anywhere |
| `application.review` | A16 to A21 |
| `company.manage` | A22 to A27, and acting as a company (`Act-As-Company`, rule S8) |
| `product.review` | A39 to A41 |
| `request.decide` | A46 to A48, A56 |
| `campaign.manage` | A42, A43 and A49 applied directly by an admin |
| `sales.release` | A54 |
| `unit_value.edit` | A58, A59, A61, A62 |
| `content.moderate` | A66 |
| `investor.read` | A67, A68, A73 (read), A74 (read) |
| `investor.edit` | A69, A72, A73 (delete), A74 (write), A96 |
| `investor.freeze` | A70, A71 |
| `kyc.review` | A75 to A79 |
| `investor.act_as` | A80, A82 |
| `deposit.manage` | A83 to A86 |
| `withdrawal.approve` | A87 to A92 |
| `investor.adjust_balance` | A93 |
| `settings.networks` | A94, A95 |
| `investment.read` | A97 to A99 |
| `payout.run` | A100 |
| `investment.cancel` | A101, A102 |
| `test.controls` | A103 to A107 (test environments only) |
| `settings.fees` | A108 |
| `settings.rules` | A109 |
| `emergency.switch` | A110 |
| `message.send` | A111 |
| `dashboard.read` | A112, A113 |
| `treasury.read` | A115, A116, A120 |
| `treasury.manage` | A117 to A119, A123 |
| `company.funding` | A121, A122 |

## A6. `POST /staff/auth/step-up`

```json
{ "code": "118204" }
```

```json
{ "stepUpToken": "stp_6c1e…", "expiresAt": "2026-12-01T15:22:00Z" }
```

Valid for **5 minutes**, for this session only, for any number of step-up
endpoints. Wrong code: `401 invalid_code` with `attemptsLeft`.

## A7, A8. Invites

A7 (no session) answers what the invite page shows:

```json
{ "email": "rahim@dhakatea.example", "name": "Rahim Uddin", "kind": "company_user", "companyRole": "owner", "companyName": "Dhaka Tea Co", "invitedBy": "Arif", "expiresAt": "2026-12-08T15:17:00Z" }
```

`invitedBy` is `null` for the first admin's invite, which the server
command makes (no person invited them).

`404 invite_not_found` for an unknown or used token, `410 invite_expired`
after 7 days.

A8 takes `{ "password" }` (at least 12 characters, not in a breached-password
list: `422 fields.password`). It answers the authenticator setup:

```json
{ "challengeToken": "chl_…", "totpSecret": "JBSW…", "otpauthUrl": "otpauth://totp/Vestora:rahim@…?secret=…&issuer=Vestora" }
```

The app shows the QR code and asks for the first code, sent to A2. The account
is `"active"` only after that first code.

## A9. Forgotten password

`POST /staff/auth/password-reset` `{ "email", "portal" }` always answers `204`
and, if the account exists, emails a link valid for 1 hour.
`POST /staff/auth/password-reset/confirm`
`{ "token", "password", "code" }` needs the authenticator code too. A person
who lost their authenticator asks an admin for A13.

## A10 to A13. Admins

| # | Endpoint | Body | Notes |
| --- | --- | --- | --- |
| A10 | `GET /admin/admins?status=` | | `StaffUser[]`, paged. Permission `admin.manage` |
| A11 | `POST /admin/admins/invites` | `{ email, name }` | Emails an invite valid 7 days. Step-up: yes |
| A12 | `PATCH /admin/admins/{id}` | `{ status: "active" \| "suspended", reason }` | Suspending ends every session of that admin at once. An admin can't suspend themself (`422 cannot_suspend_self`), and the last active admin can't be suspended (`422 last_admin`). Step-up: yes |
| A13 | `POST /admin/admins/{id}/reset-2fa` | `{ reason }` | For admins **and company users**. Ends their sessions; next sign-in sets up a new authenticator. Step-up: yes |

## A14. `GET /admin/audit-log`

Query, all optional: `actorId`, `actorKind`, `onBehalfOfId`, `companyId`,
`action` (prefix match, e.g. `campaign.`), `entityType`, `entityId`, `from`,
`to`, `cursor`, `limit`, `format=csv`. Newest first.

### AuditEntry

```json
{
  "id": "aud_91",
  "at": "2026-12-01T15:17:04Z",
  "actor": { "kind": "admin", "id": "stf_1", "name": "Arif", "onBehalfOf": { "kind": "company", "id": "co_1", "name": "Dhaka Tea Co" } },
  "action": "campaign.pause",
  "entity": { "type": "product", "id": "prd_1", "label": "Premium tea blend" },
  "companyId": "co_1",
  "changes": [{ "field": "campaign.status", "before": "live", "after": "paused" }],
  "reason": "Fire at the factory.",
  "ip": "203.0.113.7",
  "device": "Chrome on Windows",
  "requestId": "req_4f1"
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `action` | string | `<area>.<verb>`, lower case. The full list grows with each file; every endpoint names its action |
| `entity` | `{ type, id, label }` | `label` is a readable name at the time, kept even if the thing is renamed later |
| `companyId` | string or null | Set when the change concerns a company's data, so A15 can show it |
| `changes` | array | One entry per changed field. `before` and `after` are any JSON value. `[]` for actions with nothing to compare (sign-in, viewing). Secrets (passwords, tokens, document images) are never stored here |
| `reason` | string or null | From S6 |

Reads that are audited (S7): viewing an investor's full phone, email or
address, opening identity-check photos, starting an act-as session, and every
export.

## A15. `GET /company/audit-log`

The same entries, only those with this company's `companyId`, newest first.
Company owners see admin entries too (with `onBehalfOf`), so they can tell
their own changes from the admin's. `ip` and `device` are `null` for entries
made by admins.

## Checking your work

1. Invite an admin, accept, set up the authenticator, sign in on `adminzx.`.
   The same account on `company.` answers `wrong_portal`.
2. Five wrong passwords: the sixth try answers `429` with `retryAfterSeconds`.
3. Call a step-up endpoint without the header: `403 step_up_required`. Get a
   token from A6 and repeat: it works for 5 minutes.
4. Suspend an admin: their next request answers `401`.
5. Every action above shows in A14 with the right actor.
