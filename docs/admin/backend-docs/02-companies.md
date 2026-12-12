# Companies: applications, profile, files, team

| | |
| --- | --- |
| Status | Draft · plan Step 2 (flows F2, F3, F4, F10) |
| Screens | Applications, Companies, a company's page, Company profile, Team, the invite page |
| Rules | [00-rules.md](00-rules.md) |

| # | Endpoint | Who | Answers |
| --- | --- | --- | --- |
| A16 | `GET /admin/applications?status=&q=&sort=` | admin | `Application[]`, with `total` |
| A17 | `GET /admin/applications/{id}` | admin | `Application` with `duplicates` |
| A18 | `POST /admin/applications/{id}/approve` | admin | `{ company, invite }` |
| A19 | `POST /admin/applications/{id}/request-info` | admin | `Application` |
| A20 | `POST /admin/applications/{id}/reject` | admin | `Application` |
| A21 | `POST /admin/applications/{id}/mark-duplicate` | admin | `Application` |
| A22 | `GET /admin/companies?status=&q=&sort=` | admin | `CompanyAdmin[]`, with `total` |
| A23 | `POST /admin/companies` | admin | `{ company, invite }`, `201` |
| A24 | `GET /admin/companies/{id}` | admin | `CompanyAdmin` |
| A25 | `PATCH /admin/companies/{id}` | admin | `CompanyAdmin` |
| A26 | `POST /admin/companies/{id}/suspend` · `/reactivate` | admin | `CompanyAdmin` |
| A27 | `POST /admin/companies/{id}/owner` | admin | The invite, `201` |
| A28 | `GET /company/profile` · `PATCH /company/profile` | company, admin acting | `CompanyProfile` |
| A29 | `POST /company/files` | company, admin acting | `StoredFile`, `201` |
| A30 | `GET /company/team` | company, admin acting | `TeamMember[]` |
| A31 | `POST /company/team/invites` | owner, admin acting | `TeamMember`, `201` |
| A32 | `PATCH /company/team/{userId}` | owner, admin acting | `TeamMember` |
| A33 | `DELETE /company/team/{userId}` | owner, admin acting | `204` |

## Before you start

- The public site already sends applications to investor endpoint 15,
  `POST /companies/applications`, and shows the answer
  `{ applicationId, reference, status: "received" }`. That doesn't change.
- **One person, one company.** An email can be on one company's team only.
- **Company status** is `"active"` or `"suspended"`. While suspended, its
  users can sign in and read, every `/company/*` write answers
  `403 company_suspended`, and its products can't be submitted. Running
  campaigns are not touched by a suspension: pause them separately.
- Admins act as a company with the `Act-As-Company` header (rule S8).

## Application

```json
{
  "id": "app_12",
  "reference": "APP-1042",
  "status": "received",
  "company": {
    "name": "SunHarvest Ltd",
    "country": "BD",
    "registrationNumber": "C-118220",
    "website": "https://sunharvest.example",
    "sector": "energy",
    "annualRevenueBand": "1m_5m",
    "raiseBand": "250k_1m"
  },
  "contact": { "fullName": "Nadia Karim", "jobTitle": "CEO", "email": "nadia@sunharvest.example", "phone": "+8801712345678" },
  "receivedAt": "2026-11-28T10:00:00Z",
  "decidedAt": null,
  "decidedBy": null,
  "infoRequest": null,
  "rejectionReason": null,
  "companyId": null,
  "duplicateOfId": null
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `status` | `"received"` · `"waiting_for_company"` · `"approved"` · `"rejected"` · `"duplicate"` | |
| `company`, `contact` | object | Exactly what endpoint 15 received |
| `decidedBy` | `Actor` or null | |
| `infoRequest` | `{ message, askedAt, answeredAt }` or null | The latest "more information" request |
| `rejectionReason` | string or null | Emailed to the contact |
| `companyId` | string or null | Set once approved |

A16 sorts by `receivedAt` (default oldest first). `q` matches company name,
registration number, contact name and email.

A17 adds `"duplicates"`: other applications or companies with the same
registration number, website domain or contact email, as
`[{ "kind": "application" | "company", "id", "name", "status", "matchedOn": ["registrationNumber"] }]`.

## A18. Approve

```json
{ "ownerEmail": "nadia@sunharvest.example", "ownerName": "Nadia Karim", "reason": null }
```

Creates the company from the application (name, country, registration number,
website, sector), status `"active"`, and invites the owner
([01](01-auth-roles-audit.md#a7-a8-invites)). Answers
`{ "company": CompanyAdmin, "invite": { "email", "expiresAt" } }`.
Audit action `application.approve`.

| Error `code` | Status | When |
| --- | --- | --- |
| `already_decided` | 409 | Status is `approved`, `rejected` or `duplicate` |
| `email_in_use` | 409 | The owner's email is already a staff user |

## A19 to A21. Ask for more, reject, mark duplicate

| # | Body | Effect |
| --- | --- | --- |
| A19 | `{ message }` (10 to 2,000 characters) | Status `waiting_for_company`; emails the contact the message. A later application from the same email moves this one back to `received` with the new details |
| A20 | `{ reason }` | Status `rejected`; emails the contact the reason. **The reason is sent to the company**, so write it for them |
| A21 | `{ duplicateOfId }` | Status `duplicate`; no email |

## CompanyAdmin and CompanyProfile

`CompanyProfile` is what the company edits and what the investor app shows as
`CompanyDetail` (investor endpoint 31). `CompanyAdmin` adds the admin's
fields.

```json
{
  "id": "co_1",
  "slug": "dhaka-tea-co",
  "status": "active",
  "verified": true,
  "name": "Dhaka Tea Co",
  "logoFileId": "fil_3",
  "logoUrl": "https://cdn.example/c/dhaka.png",
  "category": "food_and_drink",
  "countries": ["BD", "GB"],
  "foundedYear": 2018,
  "employees": 85,
  "about": "We grow, pack and sell black tea.",
  "salesChannels": ["Retail shops", "Online"],
  "valuationCents": 420000000,
  "documents": [{ "fileId": "fil_9", "title": "Company registration" }],
  "registrationNumber": "C-118220",
  "website": "https://dhakatea.example",
  "applicationId": "app_3",
  "productCount": 3,
  "raisedCents": 6000000,
  "createdAt": "2026-11-01T09:00:00Z",
  "suspendedAt": null,
  "suspensionReason": null
}
```

`GET /company/profile` answers the same object **without** `status`,
`applicationId`, `suspendedAt` and `suspensionReason`.

| Field | Who can change it |
| --- | --- |
| `verified` | Admin only (A25). A company sending it in A28 gets `403 forbidden` |
| `slug` | Admin only. It is in investor page addresses, so changing it breaks shared links |
| `registrationNumber` | Admin only |
| Everything else in `CompanyProfile` | Owner (A28) and admin |

`PATCH` takes any subset of the editable fields. Changes show in the investor
app at once; there is no review for profile edits. Audit action
`company.profile.edit` with every changed field.

`dailyRevenueCents`, `paidToInvestorsCents`, `investorCount`, `revenue12m`,
`liveCampaigns` and `trackRecord` in the investor `CompanyDetail` are worked
out from products and sales; nobody edits them.

### Trust profile (migration 0014)

`CompanyProfile` also carries what a real company profile has, so investors
can see the company exists, who runs it and what was checked:

```json
{
  "legalName": "Dhaka Tea Company Limited",
  "tagline": "Black tea, grown and packed in Sylhet.",
  "legalStructure": "private_limited",
  "tradeLicenseNumber": "TRAD/DNCC/012345",
  "taxId": "123456789012",
  "address": { "line": "House 12, Road 5", "city": "Dhaka", "postalCode": "1212", "country": "BD" },
  "contactEmail": "investors@dhakatea.example",
  "contactPhone": "+8801712345678",
  "socialLinks": { "linkedin": "https://linkedin.com/company/dhakatea" },
  "leaders": [{ "name": "Nadia Rahman", "role": "Managing Director", "linkedinUrl": null }],
  "certifications": ["BSTI"],
  "annualRevenueCents": 125000000,
  "auditor": "Rahman Rahman Huq",
  "bankName": "BRAC Bank",
  "trustChecks": ["registration", "tax"]
}
```

- `legalStructure`: `private_limited`, `public_limited`, `partnership`,
  `sole_proprietorship`, `llp` or `other`.
- `socialLinks` keys: `linkedin`, `facebook`, `instagram`, `youtube`, `x`
  (full `https://` addresses). Up to 12 `leaders`, 20 `certifications`.
- `trustChecks` is **admin only** (A23, A25): `registration`, `tax`, `address`,
  `owner_identity`, `bank_account`, `financials`, `site_visit`. A company
  sending it in A28 gets `403 forbidden`.
- `taxId` is seen by the company and admins only. The investor
  `CompanyDetail` gets every other trust field (plus `registrationNumber` and
  `website`), never `taxId`; investors see the `tax` check instead.
- Every trust field is optional; apps decode a missing one as empty.

## A23. Create a company without an application

Admin only. Body: the `CompanyProfile` fields (with the trust profile),
`registrationNumber`, optionally `verified` and `trustChecks`, and
`{ ownerEmail, ownerName, reason }`. `name` and `category` are required.
Same answer as A18, `201`.

## A26. Suspend and reactivate

`{ "reason" }`. Suspending signs out every user of the company. Audit actions
`company.suspend` and `company.reactivate`.

## A27. Set a new owner

`{ "email", "name", "reason" }`. Invites a new owner, or makes an existing
team member owner. Used when the only owner has left.

## A29. `POST /company/files`

`multipart/form-data` with `file` and `purpose`:

| `purpose` | Types | Largest |
| --- | --- | --- |
| `logo` | PNG, WebP, SVG | 1 MB; the backend makes the 256 × 256 version ([../../backend-docs/09-speed-accessibility.md](../../backend-docs/09-speed-accessibility.md#5-images)) |
| `product_image` | JPEG, PNG, WebP | 5 MB; the backend makes the 1200 px version |
| `document` | PDF | 10 MB |

```json
{ "id": "fil_9", "purpose": "document", "name": "registration.pdf", "sizeBytes": 120334, "contentType": "application/pdf", "url": "https://…", "createdAt": "…" }
```

A file is only used once it is put in a profile or product. Files nobody uses
after 24 hours may be deleted.

## A30 to A33. Team

### TeamMember

```json
{ "userId": "stf_7", "name": "Rahim Uddin", "email": "rahim@dhakatea.example", "role": "owner", "status": "active", "lastSignInAt": "2026-12-01T08:00:00Z", "invitedAt": "2026-11-02T09:00:00Z" }
```

`role` is `"owner"` or `"member"`; `status` is `"invited"`, `"active"` or
`"suspended"`.

| # | Body | Rules |
| --- | --- | --- |
| A31 | `{ email, name, role }` | `409 email_in_use` when the email is any staff user, in this company or another |
| A32 | `{ role }` | `422 last_owner` when it would leave no owner |
| A33 | | Ends the user's sessions at once. `422 last_owner` for the last owner. A user can't remove themself (`422 cannot_remove_self`) |

## Checking your work

1. Send an application from the public site (`/companies/apply`). It shows in
   A16 as `received`.
2. Approve it: the owner gets an invite, accepts it, signs in on `company.`.
3. As the owner, invite a member, then try to remove yourself: `422`.
4. As the member, call A31: `403 forbidden`.
5. As the company, ask for another company's file or member: `404`.
6. Suspend the company: the owner can read but `PATCH /company/profile`
   answers `403 company_suspended`.
