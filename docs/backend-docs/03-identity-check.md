# Identity check (KYC)

| | |
| --- | --- |
| Status | **Needed now** · frontend built (Step 2) |
| Screens | `/app/account/identity` and its steps, KYC banner |
| Checked by | `src/lib/api/schemas/kyc.ts` |
| Rules | Every endpoint here follows [00-rules.md](00-rules.md) |

| # | Endpoint | Body | Answers |
| --- | --- | --- | --- |
| 18 | `GET /kyc` | | `KycState` |
| 19 | `PUT /kyc/personal` | JSON `{ fullName, dateOfBirth, nationality }` | `KycState` |
| 20 | `PUT /kyc/address` | JSON `{ line1, line2, city, postcode, country }` | `KycState` |
| 21 | `POST /kyc/document` | multipart: `type`, `front`, and `back` unless `type` is `"passport"` | `KycState` |
| 22 | `POST /kyc/selfie` | multipart: `selfie` | `KycState` |
| 23 | `POST /kyc/submit` | none, or JSON `{ returnProductSlug }` | `KycState` with `status: "pending"` |

**Every KYC endpoint answers with the whole `KycState`**, so the app knows
which step comes next without another call.

### KycState

```json
{
  "status": "rejected",
  "rejection": { "reason": "The photo of your ID is blurry.", "redoStep": "document" },
  "personal": { "fullName": "Amina Rahman", "dateOfBirth": "1990-04-21", "nationality": "BD" },
  "address": { "line1": "12 Lake Road", "line2": null, "city": "Dhaka", "postcode": "1212", "country": "BD" },
  "document": { "type": "passport", "uploadedAt": "2026-11-28T10:00:00Z" },
  "selfie": { "uploadedAt": "2026-11-28T10:02:00Z" },
  "submittedAt": "2026-11-28T10:05:00Z",
  "reviewedAt": "2026-11-28T16:00:00Z"
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `status` | `"not_started"` · `"pending"` · `"approved"` · `"rejected"` | `not_started` until submitted. Unknown values show as `"pending"` |
| `rejection` | object or null | Only when `status` is `"rejected"` |
| `rejection.reason` | string | Shown to the investor as written, so write it for them: "The photo of your ID is blurry." |
| `rejection.redoStep` | `"personal"` · `"address"` · `"document"` · `"selfie"` | The step the investor is sent back to. Unknown values show as `"document"` |
| `personal` | object or null | null until saved. Sent back so the form can be filled in again |
| `personal.dateOfBirth` | string `"YYYY-MM-DD"` | **A plain date, not a date-time** (the one exception to [rule 3](00-rules.md)) |
| `personal.nationality`, `address.country` | string | ISO 3166-1 alpha-2, e.g. `"BD"` |
| `address` | object or null | `line2` is null when empty |
| `document` | object or null | `type`: `"passport"` · `"national_id"` · `"driving_licence"`. Never send the photos back |
| `selfie` | object or null | |
| `submittedAt`, `reviewedAt` | date-time or null | |

A step counts as done when its object is not null. After a rejection, keep the
saved answers: the investor only redoes `redoStep`.

### Rules

- Saves are only allowed while `status` is `"not_started"` or `"rejected"`.
  Otherwise answer `409` with code `kyc_locked`.
- `POST /kyc/submit` with a step missing answers `422` with code
  `kyc_incomplete`.
- The investor must be 18 or over. A younger date of birth answers `422` with
  `fields.dateOfBirth`.
- Photos: JPEG, PNG, WebP or HEIC, up to 10 MB each. The app shrinks photos to
  about 1 MB before sending. Other files answer `422` with code
  `file_type_not_allowed` (or `413` `file_too_large`) and the field name in
  `fields`.
- Validation errors use `422` with `fields` keyed by the request field names
  above (`fullName`, `line1`, `front`, `selfie`…). The app shows each message
  under its field, so write them for the investor.
- When the review ends, update `GET /me` `kycStatus` to match, and send a
  `kyc_approved` or `kyc_rejected` notification (endpoint 51, [08-notifications-account.md](08-notifications-account.md)).
- **The way back (flow F2).** When the investor opened the identity check from
  a product ("Verify your identity to invest"), `POST /kyc/submit` carries
  `{ "returnProductSlug": "dhaka-tea-co-premium-blend" }`. Keep it with the
  check, and give the `kyc_approved` notification
  `"link": { "kind": "product", "id": "<that slug>" }`, so tapping it opens
  that product. Without one, send `"link": { "kind": "none" }`: the app then
  opens Explore. The body is empty when there is no product, so treat a
  missing body as no product.
