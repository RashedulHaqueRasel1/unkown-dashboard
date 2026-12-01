# Rules for every endpoint

These rules keep the app from breaking. They apply to every endpoint in every
feature file in this folder.

| # | Rule | Example |
| --- | --- | --- |
| 1 | **Money is an integer in minor units**, in a field ending `Cents`. Never a float, never a string. | `"availableCents": 65000` is $650.00 (cents) |
| 2 | **Every money response names its currency** once, as ISO 4217, in a top-level `currency` field. **The platform uses US dollars: send `"USD"`.** | `"currency": "USD"`, and `"availableCents": 65000` is $650.00 |
| 3 | **Dates and times are ISO 8601 in UTC**, with `Z`. | `"maturesAt": "2026-12-14T15:17:00Z"` |
| 4 | **Every field in these files is always sent.** When there is no value, send `null`. Never leave a field out. | `"nextPayoutAt": null` |
| 5 | **Enums use only the values listed.** To add a value, tell the frontend first; the app maps unknown values to the safe fallback named in the feature file. | KYC status `"in_review"` would show as `"pending"` |
| 6 | **Lists are never null.** An empty list is `[]`. | `"data": []` |
| 7 | **Paged lists** use `{ "data": [...], "nextCursor": "..." }`, with `nextCursor: null` on the last page. Query: `?cursor=&limit=` (default 20, max 100). | |
| 8 | **Adding fields is always safe.** The app ignores fields it doesn't know. **Renaming, removing or changing the type of a field is a breaking change**: agree it with the frontend and ship both sides together. | |
| 9 | **Errors** use the shape `{ "error": { "code", "message", "details"?, "fields"?, "retryAfterSeconds"?, "attemptsLeft"? } }` with the right HTTP status. `code` may be `UPPER_CASE` or `lower_case`: the app compares in lower case. Per-field messages go in `details` as `{ field: [messages] }` (the live API's form) or `fields` as `{ field: message }`; the app shows the first message under the field. `message` must be safe to show to the investor. A `Retry-After` header works as well as `retryAfterSeconds`. | `{ "error": { "code": "INVALID_OTP", "message": "…", "attemptsLeft": 2 } }` |
| 10 | **401** means the session is missing or expired. The app sends the investor to sign in. Don't use 401 for anything else. | |
| 11 | **Money-moving POSTs need an `Idempotency-Key` header** (a UUID from the app). The same key twice returns the first result and moves no money twice. | invest, withdraw, cancel, add a withdrawal address |
| 12 | **Rates and unit values** are JSON numbers (not money), with up to 6 decimal places. | `"unitValue": 122.4` |
| 13 | **IDs** are strings. Products and companies also have a `slug` used in URLs. | `"id": "inv_8f2c"` |
| 14 | **Paths** in these files are relative to the API base URL, which the website reads from `API_BASE_URL`. On the live server every path is under `/api`, so `GET /me` is `GET https://<host>/api/me`. | `API_BASE_URL=https://<host>/api` |
| 15 | **Every money amount is rounded down to the cent**, fees included, so rounding never takes a cent from the investor. | 2.5% of $19.90 is $0.49 |

## Checking a change before it ships

1. Compare the response with the feature file, field by field.
2. Run the website against the backend (`API_BASE_URL` in `.env.local`) and
   open the screen. A mismatch shows the error state on screen and a
   `[api contract]` line in the website server log naming the field.
3. Breaking changes (rule 8): change the feature file first, then both sides.
