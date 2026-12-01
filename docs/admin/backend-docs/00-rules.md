# Rules for every admin and company endpoint

**All 13 investor API rules apply here too**
([../../backend-docs/00-rules.md](../../backend-docs/00-rules.md)): money in
integer cents with `"currency": "USD"`, ISO 8601 UTC dates, every field always
sent (`null` when empty), listed enum values only, lists never `null`, paged
lists as `{ data, nextCursor }`, safe additions, the error shape, 401 only for
a missing or expired session, `Idempotency-Key` on money-moving POSTs, unit
values as numbers, string IDs.

The rules below are added for staff.

| # | Rule | Example |
| --- | --- | --- |
| S1 | **Three path groups.** `/staff/*` is sign-in and the signed-in staff user, for both portals. `/admin/*` is admins only. `/company/*` is a company team's own data, and admins acting as a company. Paths are relative to the API base, like the investor API (on the live server, under `/api`). | `POST /staff/auth/login`, `GET /admin/investors`, `GET /company/products` |
| S2 | **Staff sessions are separate from investor sessions.** A staff token never works on the investor API, and an investor token never works here. Admin and company tokens say which portal they belong to. | An investor token on `/admin/*` answers `401` |
| S3 | **A company only ever sees its own company.** `/company/*` endpoints never take a company id from the request; it comes from the session. Another company's product, request or question answers **`404 not_found`**, not 403, so nobody learns it exists. | `GET /company/products/prd_other` → `404` |
| S4 | **Permissions are by action, not by "is admin".** Every endpoint names its permission (for example `withdrawal.approve`). Today every admin has every permission, and company owners and members have the ones listed in [01](01-auth-roles-audit.md#permissions). Missing permission: **`403 forbidden`**. | A company member calling `POST /company/team/invites` → `403` |
| S5 | **Step-up for money and anything that can't be undone.** These endpoints need a fresh authenticator code: send header `Step-Up-Token` from A6. Missing or expired: **`403 step_up_required`**; the app asks for the code and sends again. Each endpoint says "Step-up: yes". | Approving a withdrawal, adjusting a balance, running a payout |
| S6 | **A reason on every change investors can feel.** Those endpoints take `reason` (1 to 500 characters) in the body. Missing: `422` with `fields.reason`. The reason goes to the audit log; it is never shown to investors unless the endpoint says so. | Pausing a campaign, freezing an investor, editing a candle |
| S7 | **Every write is audited.** Every successful POST, PUT, PATCH and DELETE adds one audit entry ([01](01-auth-roles-audit.md#auditentry)) in the same database transaction as the change. If the audit entry can't be written, the change fails. Some reads are audited too (each endpoint says so). Audit entries are never changed or deleted, by anyone. | |
| S8 | **Acting as a company.** An admin calls `/company/*` endpoints with header `Act-As-Company: <companyId>`. The backend runs the endpoint as that company, records the admin as the actor and the company as "on behalf of", and **applies directly what would be a request for the company** (each endpoint says which). Without the header, an admin calling `/company/*` answers `422 act_as_company_required`. | `POST /company/products/prd_1/campaign/resume` with the header resumes at once |
| S9 | **Acting as an investor** happens in the investor app, not here: see [05](05-investors-kyc.md#acting-as-an-investor-f15a). Investors are never told. | |
| S10 | **Money records are never deleted or overwritten.** A mistake is fixed with a new transaction (`reversed`, `adjustment`, `payout_adjustment`). A balance never goes below zero. Investors never owe the platform anything. | |
| S11 | **Test controls exist only in test environments.** In production the `/admin/test/*` endpoints answer `404 not_found`, whoever calls them. Hiding the buttons is not enough. | [07](07-investments-payouts.md#test-controls-f18) |
| S12 | **Errors for staff are written for staff.** `message` still has no stack traces, SQL or secrets. Where a field is shown to an investor (a rejection reason, a message), the endpoint says so and the investor API's wording rules apply ([../../backend-docs/09-speed-accessibility.md](../../backend-docs/09-speed-accessibility.md#6-words-the-api-sends)). | |
| S13 | **Lists for tables.** Admin lists take `?cursor=&limit=` (default 25, max 100), `sort=` (named per endpoint, `-` for descending) and filters. Totals come as `total` next to `data` when the endpoint says so, because tables show "1–25 of 312". | `GET /admin/investors?status=frozen&sort=-joinedAt` |
| S14 | **Exports** of a list use the same query with `format=csv` and answer `text/csv`. Exports are audited. | `GET /admin/audit-log?format=csv&from=…` |
| S15 | **Error codes** may be `UPPER_CASE` or `lower_case`, as in the investor API; the app compares them in lower case. Field errors may be in `details` (`{ field: [messages] }`) or `fields` (`{ field: message }`). | |

## Common shapes

### Actor

Who did something. Used in audit entries, requests, sales rows and notes.

```json
{ "kind": "admin", "id": "stf_1", "name": "Arif", "onBehalfOf": { "kind": "company", "id": "co_1", "name": "Dhaka Tea Co" } }
```

| Field | Type | Notes |
| --- | --- | --- |
| `kind` | `"admin"` · `"company_user"` · `"investor"` · `"system"` | `"system"` for scheduled jobs (payouts, closing campaigns) and webhooks |
| `id`, `name` | string | For `"system"`, `id` is the job name and `name` is "System" |
| `onBehalfOf` | object or null | Set when an admin acts as a company (S8) or an investor (S9): `kind` is `"company"` or `"investor"` |

### Reason and step-up in a request

```http
POST /admin/withdrawals/wd_9/approve
Step-Up-Token: stp_6c1e…
Idempotency-Key: 2a9b0c4e-…

{ "reason": "Checked the address with the investor by phone." }
```

### Preview before a big change (`dryRun`)

Endpoints that move money for many investors take `"dryRun": true`. They then
answer what would happen, change nothing and write no audit entry. The app
always shows the preview first and sends the same body with
`"dryRun": false` to apply. Step-up is needed only for the real call.

## Checking a change before it ships

1. Compare the response with the feature file, field by field.
2. Sign in on both portals with test accounts and open the screen.
3. For every `/company/*` endpoint, try another company's id: it must answer
   `404`.
4. For every endpoint with "Step-up: yes", call it without `Step-Up-Token`:
   it must answer `403 step_up_required`.
5. Check the audit log shows one entry with the right actor, before and after.
