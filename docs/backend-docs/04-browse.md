# Browse: products, companies, watchlist, Home

| | |
| --- | --- |
| Status | **Needed now** · frontend built (Step 3) |
| Screens | Explore, product page, company profile, Watchlist, Home |
| Checked by | `src/lib/api/schemas/browse.ts` |
| Rules | Every endpoint here follows [00-rules.md](00-rules.md) |

| # | Endpoint | Answers |
| --- | --- | --- |
| 24 | `GET /products?q=&category=&country=&plan=&sort=&cursor=&limit=` | `{ data: ProductSummary[], nextCursor, facets }` |
| 25 | `GET /products/{slug}` | `ProductDetail` |
| 25a | `GET /products/{slug}/documents/{id}` | `{ url, expiresAt }`, a short-lived download link |
| 26 | `GET /products/{slug}/unit-value?range=1D\|7D\|1M\|6M\|ALL` | Candles for the chart |
| 27 | `GET /products/{slug}/sales?range=30D\|6M\|12M` | Sales, revenue and profit over time |
| 28 | `GET /products/{slug}/estimate` | The invest sheet's three cases: see [06-invest.md](06-invest.md) |
| 29 | `GET /products/{slug}/updates?cursor=` | `{ data: Update[], nextCursor }` |
| 30 | `GET /products/{slug}/questions?cursor=` | `{ data: Question[], nextCursor }` |
| 30a | `POST /products/{slug}/questions` `{ body }` | The new `Question`, `201` |
| 31 | `GET /companies/{slug}` | `CompanyDetail` |
| 32 | `PUT /watchlist/{slug}` · `DELETE /watchlist/{slug}` | `204`. Saving twice or removing twice is not an error |
| 32a | `GET /watchlist?cursor=` | `{ data: ProductSummary[], nextCursor }`. The app shows Load more while `nextCursor` isn't null: see [09-speed-accessibility.md](09-speed-accessibility.md#4-watchlist-load-more) |
| 33 | `GET /home` | `{ returningSoon: Investment[], suggested: ProductSummary[] }` |

A product or company that doesn't exist answers `404` with code `not_found`.

### 24. `GET /products`

Query, all optional:

| Param | Values |
| --- | --- |
| `q` | Free text: product, company or category name |
| `category` | A category `id` from `facets.categories` |
| `country` | ISO 3166-1 alpha-2 |
| `plan` | `high_risk` · `low_risk` |
| `sort` | `ending_soon` (default) · `highest_estimate` · `most_funded` · `newest` |
| `cursor`, `limit` | [Rule 7](00-rules.md) |

Only campaigns with status `live`, `paused` or `fully_funded` are listed. A product the investor can't invest in right now still shows, with its status.

```json
{
  "data": [ /* ProductSummary */ ],
  "nextCursor": "eyJpZCI6MTJ9",
  "facets": {
    "categories": [{ "id": "food_and_drink", "label": "Food and drink", "count": 12 }],
    "countries": [{ "code": "BD", "count": 9 }]
  }
}
```

`facets` lists the filter choices that have products, so the app never offers
a filter with no results. Each count is worked out with every filter applied
**except its own kind**: with `category=food_and_drink&country=BD`, the
category counts use only `country=BD` (and `q`, `plan`), and the country
counts use only `category=food_and_drink`. That way the investor sees how
many results each other choice would give.

`ProductSummary` is in [01-shared-objects.md](01-shared-objects.md). `imageUrl` and `company.logoUrl` may be
null. `estimate` may be null when there is no history and no forecast yet.
`watched` is whether this investor saved it.

### 25. `ProductDetail`

Everything in `ProductSummary`, plus:

```json
{
  "description": "A black tea blend grown in Sylhet and sold in 340 shops.",
  "metrics": {
    "currency": "USD",
    "unitsSold30d": 8420,
    "revenue30dCents": 4210000,
    "stockInMarket": 3150,
    "marginPercent": 18.0,
    "priceCents": 500
  },
  "investorSharePercent": 40,
  "limits": { "minInvestmentCents": 5000, "maxInvestmentCents": 500000, "spaceLeftCents": 1800000 },
  "risks": ["Tea prices rose 12% last year."],
  "documents": [{ "id": "doc_1", "title": "2025 accounts", "type": "pdf", "sizeBytes": 482113 }],
  "dataUpdatedAt": "2026-11-29T15:00:00Z",
  "live": true
}
```

| Field | Notes |
| --- | --- |
| `metrics.*` | Any metric may be `null` when the company doesn't report it; the app shows "Not reported" |
| `investorSharePercent` | Share of the product's net profit that goes to investors |
| `limits.spaceLeftCents` | `targetCapCents − poolCents`, never below 0 |
| `risks` | Written by the company, shown as a list. `[]` if none |
| `live` | `false` when the hourly data is late; the chart then says "Last updated 2h ago" |

### 26. Unit value candles

```json
{
  "range": "1M",
  "interval": "1d",
  "candles": [{ "t": "2026-11-29T00:00:00Z", "o": 121.1, "h": 121.6, "l": 121.0, "c": 121.38 }],
  "updatedAt": "2026-11-29T15:00:00Z"
}
```

`interval` is `"1h"` for 1D and 7D, `"1d"` for longer. Candles are oldest
first, one per interval, no duplicate `t`. `o h l c` are unit values
([rule 12](00-rules.md)). `candles` may be `[]` for a new product.

### 27. Sales

```json
{
  "range": "30D",
  "currency": "USD",
  "interval": "1d",
  "points": [{ "period": "2026-11-28", "unitsSold": 281, "revenueCents": 140500, "profitCents": 25290, "paidToInvestorsCents": 10116 }]
}
```

`interval` is `"1d"` for 30D (`period` is `"YYYY-MM-DD"`) and `"1mo"` for 6M
and 12M (`period` is `"YYYY-MM"`). Oldest first. `profitCents` may be negative.

### 29. Update

```json
{ "id": "upd_1", "title": "New shop in Chattogram", "body": "We opened…", "postedAt": "2026-11-20T10:00:00Z", "editedAt": null }
```

`body` is plain text; line breaks are kept. `editedAt` (new) is set when the
company edited it after posting. Updates an admin hid are left out.

### 30. Question

```json
{
  "id": "q_1",
  "body": "Where is the tea packed?",
  "askedBy": "Amina R.",
  "askedAt": "2026-11-21T09:00:00Z",
  "answer": { "body": "In our Sylhet factory.", "answeredAt": "2026-11-21T15:00:00Z", "editedAt": null }
}
```

`answer` is null until the company answers. `answer.editedAt` (new) is set
when the answer was changed; the app shows "Edited". Questions and answers an
admin hid are left out. `askedBy` never shows a full name: send the first name
and initial when the account has a name, otherwise the username. `POST` rules: `body` 10 to 1,000 characters, else `422` with
`fields.body`; asking needs approved KYC, else `403` `kyc_required`.

### 31. `CompanyDetail`

```json
{
  "slug": "dhaka-tea-co",
  "name": "Dhaka Tea Co",
  "logoUrl": null,
  "verified": true,
  "category": "food_and_drink",
  "countries": ["BD", "GB"],
  "foundedYear": 2018,
  "employees": 85,
  "about": "We grow, pack and sell black tea.",
  "salesChannels": ["Retail shops", "Online"],
  "currency": "USD",
  "valuationCents": 420000000,
  "dailyRevenueCents": 148000,
  "paidToInvestorsCents": 18600000,
  "investorCount": 1940,
  "revenue12m": [{ "month": "2025-12", "revenueCents": 3900000 }],
  "liveCampaigns": [ /* ProductSummary */ ],
  "trackRecord": [
    { "productName": "Premium tea blend", "round": 2, "raisedCents": 6000000, "estimatedPercent": 6.0, "actualPercent": 6.8, "closedAt": "2026-08-01T00:00:00Z" }
  ],
  "documents": [{ "id": "doc_9", "title": "Company registration", "type": "pdf", "sizeBytes": 120334 }],
  "following": false
}
```

`foundedYear`, `employees`, `valuationCents` and `dailyRevenueCents` may be
null. `revenue12m` is oldest first, one entry per month, no month twice. `trackRecord` is newest first and `[]` for
a company with no finished rounds. `actualPercent` is what investors were
paid, after fees.

### 33. `GET /home`

```json
{
  "returningSoon": [ /* Investment, at most 2, soonest maturesAt first */ ],
  "suggested": [ /* ProductSummary, at most 6 */ ]
}
```

`returningSoon` holds only `active` and `calculating` investments.

`suggested`: up to 6 products that are `live` with space left, that the
investor has no `active` or `calculating` investment in, closing soonest
first. Fewer than 6 is fine; `[]` when there are none.
