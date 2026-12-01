# Sign-up, sign-in and the public site (endpoints 1 to 15)

| | |
| --- | --- |
| Status | **In use now** · frontend built. Sign-up and sign-in already run against the live API |
| Screens | `/register`, `/register/verify`, `/login`, the public site (home, `/opportunities`, `/opportunities/{slug}`, `/companies`, `/companies/apply`, `/fees`, `/security`) |
| Checked by | `src/lib/api/schemas/account.ts` (user and tokens); the public reads in `src/lib/api/public-data.ts` |
| Rules | Every endpoint here follows [00-rules.md](00-rules.md) |

These endpoints were first written in a separate document ("Vestora — API
specification for the backend") that isn't in this repository. This file
writes them down from what the website sends and expects today, so every
endpoint the website calls is now in this folder. **The numbers 1 to 5 are
given here**; the separate document's own numbering for them wasn't kept.

| # | Endpoint | Auth | Answers |
| --- | --- | --- | --- |
| 1 | `POST /auth/register` | none | The pending registration, and an SMS code is sent |
| 2 | `POST /auth/otp/verify` | none | `TokenResponse`: the account is active and signed in |
| 3 | `POST /auth/otp/resend` | none | New code timings |
| 4 | `POST /auth/login` | none | `TokenResponse`, or a two-step challenge ([08](08-notifications-account.md#59-signing-in-with-two-step-sign-in)) |
| 5 | `POST /auth/refresh` | none | `TokenResponse` |
| 5a | `POST /auth/logout` | Bearer | `204` |
| 6 | `GET /me` | Bearer | `User`: in [02-app-shell.md](02-app-shell.md) |
| 7 | `POST /auth/password/forgot` | none | `204` (pages not built) |
| 8 | `POST /auth/password/reset` | none | `204` (pages not built) |
| 9 | `GET /opportunities?status=&sort=&limit=&cursor=` | none | `OpportunityList` |
| 10 | `GET /opportunities/{slug}` | none | `OpportunityDetail` |
| 11 | `GET /opportunities/{slug}/documents/{id}` | Bearer, approved KYC | `{ url, expiresAt }` |
| 12 | `GET /live` | none | `LiveResponse` |
| 13 | `GET /stats` | none | `StatsResponse` |
| 14 | `GET /platform` | none | `PlatformResponse` |
| 15 | `POST /companies/applications` | none | `{ applicationId, reference, status }`, `201` |

## Before you start

- **Accounts sign in with a username and password**, not an email. A new
  account is a Bangladesh mobile number plus an SMS code.
- **Roles.** Every account has a `role`: `"USER"` (investor), `"COMPANY"`,
  `"MODERATOR"`, `"ADMIN"`. The investor website sends `"role": "USER"` on
  register and sign-in and only lets `USER` accounts in. Staff sign in through
  the admin app instead ([../admin/backend-docs/01-auth-roles-audit.md](../admin/backend-docs/01-auth-roles-audit.md)).
- **Tokens:** an access token (15 minutes, sent as `Authorization: Bearer`)
  and a one-time refresh token. The website keeps both in HttpOnly cookies on
  its own domain; browser scripts never see them.
- **Public reads** (9, 10, 12, 13, 14) are cached by the website: the
  opportunity list and detail for a minute, `/live` for a few seconds, `/stats`
  for an hour, `/platform` for a day. They send no token and no client IP.
- **Signed-in calls** forward the visitor's IP as `X-Forwarded-For`, so rate
  limits can be per person rather than per website server.

## TokenResponse and User

Endpoints 2, 4, 5 and 59 answer:

```json
{
  "accessToken": "eyJ…",
  "refreshToken": "rt_…",
  "expiresIn": 900,
  "user": {
    "id": "6f1c…",
    "publicId": "1048203915",
    "username": "amina90",
    "mobile": "+8801712345678",
    "role": "USER",
    "status": "ACTIVE",
    "createdAt": "2026-11-03T08:00:00Z",
    "kycStatus": "not_started",
    "twoFactorEnabled": false
  }
}
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `accessToken`, `refreshToken` | string | **yes** | |
| `expiresIn` | integer, seconds | send it | The access token's life. Missing reads as `900` |
| `user.id` | string | **yes** | Internal id |
| `user.publicId` | string | send it | The 10-digit account number shown to the investor |
| `user.username` | string | **yes** | Shown in the app ("Hello, amina90") |
| `user.mobile` | string, E.164 | send it | |
| `user.role` | `"USER"` · `"COMPANY"` · `"MODERATOR"` · `"ADMIN"` | **yes** | Unknown reads as `"USER"` |
| `user.status` | `"PENDING_OTP"` · `"ACTIVE"` · `"SUSPENDED"` | **yes** | Unknown reads as `"SUSPENDED"`, so nothing unlocks by mistake |
| `user.kycStatus` | as in [02](02-app-shell.md) | send it | Missing reads as `"not_started"`: deposits and investing stay locked until it is sent |
| `user.twoFactorEnabled` | boolean | send it | Missing reads as `false` |

`GET /me` (6) answers the same `user` object, alone or as `{ "user": … }`
([02](02-app-shell.md)).

## 1. `POST /auth/register`

```json
{ "username": "amina90", "password": "…", "confirmPassword": "…", "mobile": "+8801712345678", "role": "USER" }
```

The website checks first: `username` 3 to 30 letters, numbers, `.` or `_`,
sent in lower case; `mobile` a Bangladesh number in E.164; the password rules
on the form. Creates the account as `"PENDING_OTP"`, sends a 6-digit SMS code,
and answers `201`:

```json
{ "publicId": "1048203915", "mobile": "+880*******678", "otpExpiresInSec": 300, "resendAfterSec": 60, "devOtp": null }
```

| Field | Notes |
| --- | --- |
| `publicId` | **Required** |
| `mobile` | The number **masked** for the screen ("We texted +880*******678") |
| `otpExpiresInSec`, `resendAfterSec` | Missing read as 300 and 60 |
| `devOtp` | The code itself, **only while the API runs in development mode** without an SMS provider. Never in production |

| Error `code` | Status | The website says |
| --- | --- | --- |
| `username_taken` | 409 | "That username is taken. Try another one." under the username |
| `mobile_taken` | 409 | "That mobile number already has an account. Sign in instead." |
| `validation_failed` | 422 | Your messages under each field (`details` or `fields`) |

Registering again with the same username and mobile while still
`"PENDING_OTP"` should send a new code rather than fail: the sign-in page
tells unconfirmed accounts to do that.

## 2. `POST /auth/otp/verify`

`{ "mobile": "+8801712345678", "code": "123456" }`. The website keeps the full
mobile in an HttpOnly cookie between the two steps. A right code makes the
account `"ACTIVE"` and answers `TokenResponse`; the investor is signed in.

| Error `code` | Status |
| --- | --- |
| `invalid_otp` (or `otp_invalid`) | 422, with `attemptsLeft` |
| `otp_expired` | 422 |
| `registration_not_found` | 404: no pending registration for that mobile |
| `rate_limited` | 429, with `retryAfterSeconds` |

## 3. `POST /auth/otp/resend`

`{ "mobile": "+8801712345678" }`. Sends a new code and answers
`{ "otpExpiresInSec": 300, "resendAfterSec": 60, "devOtp": null }`. Too soon:
`429` with `retryAfterSeconds`.

## 4. `POST /auth/login`

```json
{ "username": "amina90", "password": "…", "role": "USER" }
```

Answers `TokenResponse`, or, when two-step sign-in is on, the challenge in
[08-notifications-account.md](08-notifications-account.md#59-signing-in-with-two-step-sign-in).

| Error `code` | Status | The website says |
| --- | --- | --- |
| `invalid_credentials` | 401 | "That username and password don't match." **The same answer** whether the username exists or not |
| `otp_required` | 403 | "This account's phone number isn't confirmed yet. Register again with the same username and number to get a new code." |
| `account_suspended` | 403 | "This account is suspended. Please contact support." |
| `rate_limited` | 429 | Your `message` |

A sign-in with `"role": "USER"` for a staff account answers
`invalid_credentials`.

## 5. `POST /auth/refresh`

`{ "refreshToken": "rt_…" }` answers a new `TokenResponse` (a new pair). A
refresh token works **once**. A second use of the same token is treated as
theft: end every session of that account.

The website shares one refresh between requests that arrive together (a page
and its prefetches) and reuses the answer for 30 seconds, so it never sends
the same token twice on purpose. Any `400`, `401` or `403` here ends the
session on the website; a `5xx` or timeout is retried on the next request.

## 5a. `POST /auth/logout`

`{ "refreshToken": "rt_…" }` ends that session. The website clears its
cookies whatever the answer.

## 7, 8. Password reset

`POST /auth/password/forgot` `{ "email" }` and `POST /auth/password/reset`
`{ "token", "password" }`, both `204`. **The pages aren't built**
("Forgot password?" points to Help), and the live API has no email on
accounts and no reset endpoints yet. See "Still to agree".

## 9, 10. Opportunities (public site)

The public site's listings. These use an **older listing shape** than the
signed-in app's products ([04-browse.md](04-browse.md)); see "Still to agree".

`GET /opportunities?status=open&sort=closing&limit=50&cursor=` (the website
follows `nextCursor` for up to 10 pages):

```json
{
  "summary": { "openCount": 6, "targetTotalCents": 1200000000, "raisedTotalCents": 640000000, "investorCount": 1940 },
  "data": [{
    "slug": "northwind-agritech",
    "name": "Northwind Agritech",
    "initials": "NA",
    "logoUrl": null,
    "sector": "agriculture",
    "city": "Dhaka",
    "country": "BD",
    "summary": "Cold storage for smallholder farmers.",
    "instrument": "revenue_share_note",
    "projectedReturn": { "minPercent": 9.0, "maxPercent": 14.0 },
    "termMonths": 24,
    "minInvestmentCents": 50000,
    "targetRaiseCents": 200000000,
    "raisedCents": 120000000,
    "investorCount": 312,
    "risk": "moderate",
    "status": "open",
    "opensAt": "2026-11-01T00:00:00Z",
    "closesAt": "2026-12-15T00:00:00Z"
  }],
  "nextCursor": null
}
```

| Enum | Values |
| --- | --- |
| `sector` | `agriculture` · `education` · `energy` · `healthcare` · `logistics` · `manufacturing` · `technology` · `other` |
| `instrument` | `revenue_share_note` · `equity` · `asset_backed_note` · `project_bond` · `convertible_note` · `profit_share` |
| `risk` | `moderate` · `elevated` · `high` |
| `status` | `open` · `funded` · `closed` |
| `sort` | `closing` (soonest `closesAt` first) |

`GET /opportunities/{slug}` adds:

```json
{
  "founded": 2019,
  "employees": 64,
  "overview": "…",
  "highlights": ["…"],
  "risks": ["…"],
  "useOfFunds": [{ "label": "Equipment", "percent": 60 }],
  "financials": [{ "label": "Revenue 2025", "value": "$1.2M" }],
  "quarterlyRevenue": [{ "period": "2026-Q3", "revenueCents": 31000000, "audited": true }],
  "diligence": [{ "stage": "financial_review", "result": "passed", "completedAt": "2026-10-01T00:00:00Z" }],
  "documents": [{ "id": "doc_1", "title": "2025 accounts", "type": "pdf", "sizeBytes": 482113, "locked": true }]
}
```

Unknown slug: `404` (the page shows "not found"). Any other failure makes the
page show an error: **the public site never falls back to sample data** once
`API_BASE_URL` is set.

## 11. `GET /opportunities/{slug}/documents/{id}`

Signed in, approved identity check. Answers `{ "url", "expiresAt" }`, a
short-lived link. `403 kyc_required` otherwise: "Complete your identity check
to open the data room."

## 12. `GET /live`

The home page's live panel, asked every 10 seconds.

```json
{
  "updatedAt": "2026-12-01T15:17:00Z",
  "committedTodayCents": 4820000,
  "investorsToday": 41,
  "flow": { "intervalSeconds": 300, "pointsCents": [12000, 30500, 8000] },
  "nextClosing": { "slug": "northwind-agritech", "name": "Northwind Agritech", "closesAt": "2026-12-15T00:00:00Z", "fundedPercent": 60 },
  "events": [{ "id": "ev_1", "type": "commitment", "at": "2026-12-01T15:16:00Z", "investorCity": "Sylhet", "amountCents": 50000, "text": null, "opportunity": { "slug": "northwind-agritech", "name": "Northwind Agritech" } }]
}
```

`flow.pointsCents` is oldest first; the last point is still filling. `type`
is `commitment`, `milestone` or `update`. Never send an investor's name.

## 13. `GET /stats`

```json
{
  "asOf": "2026-12-01T00:00:00Z",
  "raisedTotalCents": 640000000,
  "companiesFunded": 18,
  "verifiedInvestors": 3214,
  "countries": 4,
  "medianDaysOpen": 21,
  "diligence": {
    "periodMonths": 12,
    "funnel": [{ "stage": "document_verification", "title": "Document verification", "count": 120, "duration": "2 days" }],
    "declineReasons": [{ "reason": "Weak unit economics", "percent": 38 }]
  }
}
```

`funnel` stages, in order: `document_verification`, `business_kyb`,
`financial_review`, `legal_governance`, `investment_committee`.

## 14. `GET /platform`

```json
{
  "feePercentOfProfit": 2.5,
  "currency": "USD",
  "legalName": "…",
  "regulator": "…",
  "licenceNumber": "…",
  "escrowBank": "…",
  "auditor": "…",
  "supportEmail": "support@…",
  "supportHours": "Sun–Thu, 9am–6pm"
}
```

`feePercentOfProfit` is the transaction fee at payout (2.5%,
[../admin/backend-docs/08-settings-dashboard.md](../admin/backend-docs/08-settings-dashboard.md#a108-fees)).

## 15. `POST /companies/applications`

The form at `/companies/apply`:

```json
{
  "company": { "name": "SunHarvest Ltd", "country": "BD", "registrationNumber": "C-118220", "website": "https://sunharvest.example", "sector": "energy", "annualRevenueBand": "1m_5m", "raiseBand": "250k_1m" },
  "contact": { "fullName": "Nadia Karim", "jobTitle": "CEO", "email": "nadia@sunharvest.example", "phone": "+8801712345678" },
  "confirmedAuthorised": true,
  "acceptedTerms": true,
  "captchaToken": "…"
}
```

`website` may be `null`. `annualRevenueBand`: `under_1m`, `1m_5m`, `5m_20m`,
`over_20m`. `raiseBand`: `250k_1m`, `1m_3m`, `3m_5m`, `over_5m`.
`captchaToken` is sent only when the form has one. Answers `201`
`{ "applicationId": "app_12", "reference": "APP-1042", "status": "received" }`.
Admins review it in the admin app ([../admin/backend-docs/02-companies.md](../admin/backend-docs/02-companies.md)).

## Still to agree

1. **Opportunities and products are two shapes for the same thing.** The
   public site lists "opportunities" (instrument, term in months, risk
   moderate to high); the app lists "products" with High risk and Low risk
   plans. Either the backend works out opportunities from products and
   campaigns, or the public site moves to the products endpoints. Until one
   is chosen, the backend has to serve both.
2. **`/stats` diligence funnel and decline reasons**: nothing in the admin
   app records these stages yet. Say where they should come from, or the
   public site will drop that section.
3. **`/platform`**: `escrowBank` doesn't fit a platform that holds no bank
   money (USD balances, USDT and USDC only); `feePercentOfProfit` names one
   fee while there are two (2.5% at payout, 2.5% on the profit part of a
   withdrawal). A `withdrawalFeePercentOfProfit` field and a `custodian` field
   in place of `escrowBank` would fix both.
4. **Password reset**: the live API has no email on accounts. A reset by SMS
   code to the mobile (like registration) fits better than 7 and 8 as
   written; agree the shape before the pages are built.
