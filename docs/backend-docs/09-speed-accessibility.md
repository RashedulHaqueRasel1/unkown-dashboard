# Speed, accessibility and wording

| | |
| --- | --- |
| Status | **Needed now** · frontend built (Step 8) |
| Screens | Every screen under `/app`, most of all Home, Portfolio, Wallet, Watchlist, the product page and Statements |
| Checked by | No new decoders: every response is still checked by its feature file's decoder |
| Rules | Every endpoint here follows [00-rules.md](00-rules.md) |

This file adds **no new endpoints and changes no shapes.** It says what the API
must do so the app keeps the plan's speed budget (plan section 7) and its
accessibility and wording rules (plan section 8). Nothing here is a breaking
change.

| # | Endpoint | What changes for Step 8 |
| --- | --- | --- |
| 6, 16, 17 | `GET /me`, `GET /wallet/summary`, `GET /notifications/unread-count` | Called on every screen: the fastest answers in the API ([section 1](#1-response-times)) |
| 32a | `GET /watchlist?cursor=` | The app now shows **Load more** and asks for the next page ([section 4](#4-watchlist-load-more)) |
| 26 | `GET /products/{slug}/unit-value` | Candle counts per range are capped ([section 2](#2-response-size-and-compression)) |
| 33, 47, 48, 16, 34 | Home, Portfolio and Wallet reads | Asked again when the investor pulls the screen down ([section 3](#3-pull-to-refresh-and-caching)) |
| 55 | `GET /statements/{id}/download` | The PDF behind the link must be accessible ([section 7](#7-statement-pdfs)) |
| all | Every text field and error `message` | Written for the investor ([section 6](#6-words-the-api-sends)) |

## Before you start

- **The website renders each screen on its server before sending it.** It
  calls the API first, so every millisecond the API takes is a millisecond
  before the investor sees anything. The budget is the Largest Contentful
  Paint under 2.5 s on a mid-range Android phone on 4G; the API's share of
  that is small.
- **Every `/app` screen asks for `GET /me`**, and the top bar asks for
  `GET /wallet/summary` and `GET /notifications/unread-count`. Those three run
  on every screen and every pull to refresh. Keep them cheap: no joins over
  the whole history.
- **The website waits 10 seconds**, then tells the investor the server took
  too long and that the request may still have gone through. A money-moving POST is retried with the same `Idempotency-Key`
  ([rule 11](00-rules.md)).

## 1. Response times

Measured at the API, without the network, over a normal day.

| Endpoints | 95th percentile | Why |
| --- | --- | --- |
| `GET /me`, `/wallet/summary`, `/notifications/unread-count` | **under 150 ms** | On every screen, before anything shows |
| The first read of a screen: `/home`, `/products`, `/products/{slug}`, `/companies/{slug}`, `/watchlist`, `/portfolio/summary`, `/investments`, `/investments/{id}`, `/wallet/transactions`, `/withdrawal-addresses`, `/notifications`, `/kyc` | **under 300 ms** | Blocks the screen's first paint |
| Loaded after the screen shows: `/unit-value`, `/sales`, `/updates`, `/questions`, `/investments/{id}/events`, next pages of any list | under 500 ms | Fills a tab or a chart; a skeleton shows meanwhile |
| `GET /products/{slug}/estimate` | under 300 ms | Asked while the investor types an amount |
| Money-moving POSTs (invest, cancel, withdraw, add an address) | under 1 s | The button says "Investing…" until the answer |

**The API must not sleep when idle.** A host that stops the API after a quiet
spell answers the next request after tens of seconds. The website gives up
after 10 seconds, so the first investor after a quiet hour sees an error.

## 2. Response size and compression

- **Compress JSON**: answer `Content-Encoding: br` or `gzip` when the request
  says it accepts it. The website's server sends `Accept-Encoding` and
  unpacks both.
- **Lists are 20 a page** unless the app asks for another `limit`
  ([rule 7](00-rules.md)). Don't send a longer first page to save a request.
- **Candles per range** (endpoint 26). The app draws every candle and also
  lists every candle in a table for screen readers, so the count matters:

  | `range` | `interval` | At most |
  | --- | --- | --- |
  | `1D` | `1h` | 24 |
  | `7D` | `1h` | 168 |
  | `1M` | `1d` | 31 |
  | `6M` | `1d` | 183 |
  | `ALL` | `1d` | 400 |

  For `ALL` on a product older than 400 days, send the latest 400 days and
  tell the frontend: a weekly interval (`1w`) would be a new enum value
  ([rule 5](00-rules.md)).
- **Don't add what the screen doesn't show** to list items. `ProductSummary`
  in a list never carries the product's description, risks or documents.

## 3. Pull to refresh and caching

On a phone, the investor can pull **Home**, **Portfolio** and **Wallet** down
to load them again. The website then asks again for everything that screen
shows:

| Screen | Asked again |
| --- | --- |
| Home | `GET /me`, `/wallet/summary`, `/notifications/unread-count`, `/home` |
| Portfolio | the same three, then `/portfolio/summary` and `/investments?status=` (the first page of the open tab) |
| Wallet | the same three, then `/wallet/transactions?limit=5` (Recent activity) |

- **Signed-in answers must never be cached by anyone else.** Send
  `Cache-Control: private, no-store` on every endpoint that needs the
  session. A cached answer would show yesterday's balance after a pull.
- **Rate limits**: someone may pull three or four times in a minute. Allow at
  least **60 reads a minute per investor** on the endpoints above. Over the
  limit, answer `429` with `retryAfterSeconds` ([rule 9](00-rules.md)); the
  screen shows its "didn't load" state with Try again.
- **The first page must reflect the latest state.** A pull after a payout
  shows the investment under Completed, the new balance and the payout in
  Recent activity, all from the same moment. If those reads can disagree for
  a few seconds (for example a read replica that lags), tell the frontend.
- Public endpoints (`/opportunities`, `/stats`, `/live`, `/platform`) are
  cached by the website for a few minutes; they may send
  `Cache-Control: public, max-age=60`.

## 4. Watchlist Load more

Endpoint 32a was already paged ([04-browse.md](04-browse.md)); the app now
uses `nextCursor`.

- `GET /watchlist` answers the first 20, newest saved first, with
  `nextCursor`. While `nextCursor` isn't `null`, the app shows **Load more**,
  which asks `GET /watchlist?cursor=<nextCursor>`.
- A product never appears on two pages, even when the investor saves or
  removes one between pages.
- `nextCursor: null` on the last page: the button goes away.
- An expired or broken cursor answers `400` with code `invalid_cursor` and a
  `message` such as "This list changed. Reload the page to see it." The app
  shows that message above the button and keeps what it already shows.

## 5. Images

`imageUrl` (products) and `logoUrl` (companies) are shown in fixed boxes, so
a late image never moves the page. They still count towards the speed budget.

| | Product image | Company logo |
| --- | --- | --- |
| Shown at | up to 600 × 340 px on a phone (1200 × 680 for sharp screens) | 32 to 64 px square |
| Send | at most 1200 px wide, under 200 kB | at most 256 × 256 px, under 30 kB |
| Format | WebP or AVIF; JPEG is fine | WebP, PNG or SVG |

- Serve them over `https` from a CDN with
  `Cache-Control: public, max-age=31536000, immutable`. A changed image gets
  a new URL.
- **No alt text is needed from the API.** The product or company name is
  always written next to the picture, so the app marks pictures as
  decorative.

## 6. Words the API sends

The app shows these exactly as sent. Screen readers read them aloud.

| Field | Where it shows | Longest |
| --- | --- | --- |
| Error `message` and each entry in `fields` | Under the button or the field | 140 characters |
| Notification `title` | Notifications, in bold when unread | 60 |
| Notification `body` | Under the title | 140 |
| Identity check `rejection.reason` | The identity check screen | 200 |
| Product `description`, `risks`, updates, answers to questions | The product page | no limit, but short paragraphs |
| Device `name` and `location` | Security | 40 each |

Write them by these rules (plan section 8):

| Rule | Write | Not |
| --- | --- | --- |
| Plain English, sentence case, full stops | "That code has expired. Ask for a new one." | "OTP_EXPIRED", "Validation failed" |
| Say what happened and what to do | "Nothing was taken. Try again in a minute." | "Error 500", "Something went wrong" |
| Money with `$` and two decimals | "$1,019.90" | "1019.9", "USD 1019.90", "$1k" |
| Profit and loss with the word | "Profit $20.00, fee $0.50." · "Loss $15.00. No fee." | "+20", "-15.00 USD" |
| Never promise | "Estimated. Not guaranteed." | "guaranteed", "risk-free", "safe returns" |
| Coins and networks by name | "USDT on Tron (TRC-20)" | "TRC20 USDT" |
| No dates or times in text when a field carries them | `"title": "Sylhet Gold Tea paid out $1,019.90"` with `createdAt` | "...paid out at 15:17 UTC" (the app shows the investor's own time) |
| Plain text only | "Your ID photo is blurry." | `<b>blurry</b>`, Markdown, emoji |

`message` stays safe to show ([rule 9](00-rules.md)): no stack traces, SQL,
internal ids or other people's data.

## 7. Statement PDFs

The PDF behind endpoint 55 is opened in the phone's own viewer and read by
screen readers.

- **Tagged PDF** (PDF/UA if your library supports it), with the document
  title set ("Vestora statement, November 2026") and the language set to
  English.
- Real text, never a picture of text. Tables have a header row.
- Amounts as on screen: "$1,019.90", profit and loss with the word.
- File name: `vestora-statement-2026-11.pdf` (monthly) or
  `vestora-statement-2026.pdf` (yearly).
- Under 1 MB for a monthly statement.

## Checking it

1. **Timing**: with a test investor's token, call each endpoint in
   [section 1](#1-response-times) 100 times and look at the 95th percentile:

   ```
   curl -s -o /dev/null -w "%{time_total}\n" -H "Authorization: Bearer $TOKEN" "$API/wallet/summary"
   ```

2. **Headers**: `curl -sI -H "Accept-Encoding: br, gzip" -H "Authorization: Bearer $TOKEN" "$API/home"`
   shows `content-encoding: br` (or `gzip`) and `cache-control: private, no-store`.
3. **Pull to refresh**: run the website against the backend (`API_BASE_URL`
   in `.env.local`), open Home on a phone, change the balance in the backend,
   and pull the screen down: the new balance shows without a reload. Do the
   same on Portfolio after a payout and on Wallet after a deposit.
4. **Watchlist**: save 25 products. Watchlist shows 20 and **Load more**; it
   adds 5 and goes away.
5. **Chart**: open a product, choose All. The chart draws and the website
   server log has no `[api contract]` line for endpoint 26.
6. **Words**: read 20 recent notifications and a sample of error messages
   against [section 6](#6-words-the-api-sends).
7. **Statement**: download one and open it in a PDF checker (for example
   PAC or Acrobat's accessibility check): tagged, title and language set.

## Still to agree

1. **Live unit value**. The plan wants new candles to slide in while the
   product page is open. Today the app reads the chart again when the range
   changes. A stream (Server-Sent Events or WebSocket) is a later step; say
   which you prefer.
2. **The rate limits** in [section 3](#3-pull-to-refresh-and-caching): tell
   the frontend the real numbers once you set them.
3. **Hosting**: whether production can run without sleeping when idle
   ([section 1](#1-response-times)).
