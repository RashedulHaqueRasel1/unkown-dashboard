# Backend docs: what the investor app needs from the API

The investor website (the public site and the signed-in app at `/app`) reads
and writes everything through the API. These files say exactly what each
endpoint must answer. **Every endpoint the website calls is in this folder**:
sign-up, sign-in and the public site (1 to 15) in
[10-auth-public.md](10-auth-public.md), the signed-in app (16 to 59) in the
feature files.

The admin and company app has its own files, with endpoints A1 to A124:
[../admin/backend-docs/](../admin/backend-docs/README.md). Several of its
features change what investors see; those changes are already written into
the files here, marked "new".

**Start with [00-rules.md](00-rules.md).** The rules there apply to every
endpoint in every file.

## Files and status

| File | Feature | Endpoints | Status |
| --- | --- | --- | --- |
| [00-rules.md](00-rules.md) | Rules for every endpoint, and how to check a change | | Read first |
| [01-shared-objects.md](01-shared-objects.md) | Enums, `ProductSummary`, `Investment` | | **Needed now** |
| [02-app-shell.md](02-app-shell.md) | Who is signed in, balance chip, bell | 6 (changed), 16, 17 | **Needed now** · frontend built |
| [03-identity-check.md](03-identity-check.md) | Identity check (KYC) | 18 to 23 | **Needed now** · frontend built |
| [04-browse.md](04-browse.md) | Products, companies, watchlist, Home | 24 to 33 | **Needed now** · frontend built |
| [05-wallet.md](05-wallet.md) | Crypto deposits (USDT, USDC), withdrawals, withdrawal addresses, history | 34 to 43 | **Needed now** · frontend built |
| [06-invest.md](06-invest.md) | Estimate, start, cancel, auto-renew | 28, 44 to 46 | **Needed now** · frontend built |
| [07-portfolio.md](07-portfolio.md) | Investments, payouts, timeline | 47 to 50 | **Needed now** · frontend built |
| [08-notifications-account.md](08-notifications-account.md) | Notifications, settings, statements, security, two-step sign-in | 51 to 59 | **Needed now** · frontend built |
| [09-speed-accessibility.md](09-speed-accessibility.md) | Response times, compression, caching, pull to refresh, Watchlist Load more, images, wording, statement PDFs | No new ones (6, 16, 17, 26, 32a, 55 and every text field) | **Needed now** · frontend built |
| [10-auth-public.md](10-auth-public.md) | Register, phone code, sign-in, refresh, sign-out, password reset, public listings, live panel, stats, platform, company applications | 1 to 15 | **In use now** · frontend built |

"Needed now" means the screens are built and waiting for these endpoints.
"Later" files are drafts: the shapes may still change before that step is
built, and this table will say when they are final.

## How the app uses these files

The frontend checks every response against these shapes before it uses it
(the decoders in `src/lib/api/schemas`, named at the top of each file). A
response that doesn't match never reaches the screen: the investor sees a
"didn't load, try again" message, and the website server logs the endpoint
and the exact field, for example:

```
[api contract] GET /wallet/summary $.availableCents: expected integer, got string
```

In a list, one broken item is dropped and logged on its own, and the rest of
the list still shows:

```
[api contract] dropped product: $.data[3].campaign.endsAt: expected ISO 8601 date-time, got missing
```

There is no sample or mock data in the app. What the screen shows is what the
API sent.

## Changing an endpoint

1. Adding a field is always safe ([rule 8](00-rules.md)).
2. Renaming, removing or changing the type of a field: change the feature
   file here first, tell the frontend, and ship both sides together.
3. A new enum value: add it to the feature file and tell the frontend before
   sending it.

## Decided since these files were first written

| Decision | Where |
| --- | --- |
| Fees: 2.5% of profit at payout; 2.5% of the profit part of a withdrawal; amounts rounded down | [01](01-shared-objects.md), [05](05-wallet.md), [06](06-invest.md#decided-were-still-to-agree) |
| Minimum deposit and withdrawal $20 on every coin and network | [05](05-wallet.md) |
| A deposit under $20 or on the wrong network is lost: not credited, not returned | [05](05-wallet.md#decided-were-still-to-agree) |
| The investor always pays the network fee | [05](05-wallet.md) |
| Every withdrawal is approved by an admin before it is sent | [05](05-wallet.md) |
| Campaigns can be paused; paused products still list | [01](01-shared-objects.md), [04](04-browse.md), [06](06-invest.md) |
| Admins can freeze an account, change a balance, correct a payout and use the app as the investor; investors aren't told about the last one | [02](02-app-shell.md), [05](05-wallet.md), [07](07-portfolio.md), [08](08-notifications-account.md) |
