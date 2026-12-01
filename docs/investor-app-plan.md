# Investor app: product and UX plan

| | |
| --- | --- |
| Scope | The signed-in investor app: KYC, browse, invest, wallet, portfolio, account |
| Already built | Public site (home, opportunities, companies, fees, security, FAQ, legal), login, register, phone verify |
| Platform | Phone first. Desktop is the same product with more room |
| Business rules | Plans, timers, unit value and fees come from the investor site plan. This file only covers what the investor sees and does |
| Backend | What each screen needs from the API: [backend-docs/](backend-docs/README.md), one file per feature |

---

## Progress

Last updated 1 Dec 2026. **All 8 steps are built and committed** (see the
build order, section 12). After Step 8: the two fees are named everywhere
(public fees page, FAQ, terms, invest review, investment page), the deposit
address has a QR code, and DESIGN.md has the section 11 changes.

| Step | Status | What the investor can do | Backend file |
| --- | --- | --- | --- |
| 1. App shell | ✅ Done | Sign in, land on `/app`, move between the five tabs (phone) or the side nav (desktop), see their balance and unread count, sign out | [02-app-shell.md](backend-docs/02-app-shell.md) |
| 2. Identity check | ✅ Done | Start, save each of the four steps, take ID and selfie photos, check answers, send; see pending, slow, rejected (with the step to redo) and approved | [03-identity-check.md](backend-docs/03-identity-check.md) |
| 3. Browse | ✅ Done | Home by journey state, Explore with search, chips, filter sheet and Load more, product page with candlestick chart and tabs, company profile with track record, watchlist | [04-browse.md](backend-docs/04-browse.md) |
| 4. Wallet | ✅ Done | Deposit USDT or USDC (coin, network, own address with Copy, live "on its way" and "received"), withdraw (address, amount, review with every fee, SMS code), save and remove withdrawal addresses (SMS code, 24-hour cooling-off), history with filters and a page per transaction | [05-wallet.md](backend-docs/05-wallet.md) |
| 5. Invest | ✅ Done | Pick High risk or Low risk (7 or 15 days), type an amount and see the good, expected and poor case after fees with the return time, deposit the difference when the wallet is short (choices kept for the way back), review with fees, auto-renew and the risk box, invest, see the countdown, cancel within 15 minutes | [06-invest.md](backend-docs/06-invest.md) |
| 6. Portfolio | ✅ Done | See what is invested now, its value and the all-time profit; Active, Completed and Cancelled tabs with countdowns or results and Show more; open an investment to see where it is (countdown, Calculating, paid out with profit or loss and the fee, cancelled), unit value at start and now, the timeline, cancel in the first 15 minutes, and turn auto-renew on or off | [07-portfolio.md](backend-docs/07-portfolio.md) |
| 7. Notifications and account | ✅ Done | Read notifications grouped by day, each opening the screen that explains it (an investment, a transaction, a product or its Updates tab, the identity check, Security), mark all as read; Account settings list; Security with two-step sign-in by SMS (and its code step on sign-in), signed-in devices and change password; monthly and yearly statements; email switches; after the identity check, the approval links back to the product they wanted | [08-notifications-account.md](backend-docs/08-notifications-account.md) |
| 8. Speed and accessibility pass | ✅ Done | Pull Home, Portfolio or Wallet down to load it again; Load more on Watchlist; every button, chip and link at least 44 px; inputs that don't zoom on iPhone; arrow keys on segmented controls and the sales bars; the unit value chart as a summary and a table for screen readers; countdowns in lists stay quiet; clearer button words | [09-speed-accessibility.md](backend-docs/09-speed-accessibility.md) |

### Screens

| Screen | Route | Status |
| --- | --- | --- |
| Home | `/app` | ✅ Built. "Returning soon" rows open the investment page |
| Explore | `/app/explore` | ✅ Built |
| Product | `/app/products/[slug]` | ✅ Built |
| Invest | `/app/products/[slug]/invest` | ✅ Built: plan and amount with live estimate, review, success with countdown and cancel. Needs an approved identity check |
| Company | `/app/companies/[slug]` | ✅ Built |
| Watchlist | `/app/watchlist` | ✅ Built, with Load more |
| Identity check | `/app/account/identity` and `/personal`, `/address`, `/document`, `/selfie`, `/review` | ✅ Built |
| Wallet | `/app/wallet` | ✅ Built: total, Deposit and Withdraw, the four balance parts (each opens a sheet), recent activity |
| Deposit | `/app/wallet/deposit` (`?need=&product=` from Invest) | ✅ Built. Needs an approved identity check |
| Withdraw | `/app/wallet/withdraw` | ✅ Built |
| History | `/app/wallet/history` (`?type=`) and `/app/wallet/history/[id]` | ✅ Built. Wallet notifications open the `[id]` page |
| Withdrawal addresses | `/app/wallet/addresses` and `/new` | ✅ Built |
| Account | `/app/account` | ✅ Built: details, then Identity check, Withdrawal addresses, Security, Statements, Notifications, Help, Sign out |
| Security | `/app/account/security` | ✅ Built: two-step sign-in on or off (SMS code), signed-in devices with Sign out, change password |
| Statements | `/app/account/statements` | ✅ Built: monthly and yearly PDFs |
| Email notifications | `/app/account/notifications` | ✅ Built: four email switches, each saved on its own |
| Portfolio | `/app/portfolio` (`?status=completed` or `cancelled`) | ✅ Built: summary, three tabs, rows with countdown or result, Show more |
| Investment | `/app/portfolio/[id]` | ✅ Built: status, countdown or result, figures, auto-renew, timeline, cancel. Re-asks the server when the countdown ends, then every 30 seconds while calculating |
| Notifications | `/app/notifications` | ✅ Built: grouped by day, unread in bold, each opens its screen, Mark all as read, Show more |

### How it was built

- **No sample data in the app.** Every screen shows only what the API sent.
  Without an API it shows "This service isn't connected yet".
- **Every response is checked** against the backend docs before use
  (`src/lib/api/schemas`). A mismatch shows the screen's error state and logs
  the field. One bad item in a list is dropped and logged; the rest still show.
- **Checked on phone (375 px) and desktop (1280 px)** for Steps 1 to 3 against a
  temporary mock API, which was removed afterwards. Steps 1 to 5 were checked
  again together on 1 Dec 2026 against a temporary mock that followed
  `docs/backend-docs` (sign-in, register and phone code, identity check, browse,
  wallet with a live deposit, withdraw, addresses, and every invest path),
  with no `[api contract]` errors; the mock was removed afterwards. Step 6 was
  checked the same way: every tab with Show more, profit, loss, Low risk
  unlock, renewed and cancelled investments, the auto-renew switch, and a live
  investment going from its countdown to Calculating to Paid out on an open
  page without a reload. Two fixes came from it: the switch's tap area (now
  44 px) and the fee row. Step 7 was checked the same way: sign-in with the
  two-step code (wrong, then right), every notification link, Show more,
  the bell count going down, Account, Security (two-step off and on, signing
  out a device, a wrong then right current password), Statements, the email
  switches (one saved, one refused and moved back), and the identity check
  remembering the product. Three fixes came from it: the unread count that
  only counted the loaded page was removed, the code boxes now take the
  cursor when a code step opens, and the product is now read from the address
  in the browser, because it was missed on a full page load. Tests, typecheck
  and lint pass (796 tests after Step 7, 99.2% line coverage on `actions/`,
  `hooks/` and `lib/`). Step 8 was checked the same way: an automatic check
  of 23 app screens at 360, 375, 768 and 1280 px (touch targets, input font
  size, names on every control, duplicate ids, sideways scroll, text
  contrast), then by hand: pulling Wallet down on a phone sends the reads
  again without a reload and says "Refreshing" to screen readers, Watchlist
  goes from 20 to 25 with Load more, arrow keys move the chart range and the
  sales bars, and Portfolio rows no longer speak every minute. The first
  check found 49 controls under 44 px and 7 inputs at 15 px (which zoom on
  iPhone); all are fixed. Every screen's JavaScript is 149 to 159 kB gzipped,
  under the 170 kB budget (the 38 kB legacy polyfill is skipped by modern
  browsers); the chart library, 60 kB, loads only after the product page.
  809 tests pass.

### Changed from this plan while building

| Change | Why |
| --- | --- |
| The identity check, product and company pages hide the bottom tabs | Their own button bar needs the bottom of the screen; the Start button was hidden behind the tabs |
| The KYC banner is hidden on Home and inside the identity check | Home has its own "Verify your identity" card, and the banner pointed to the page it was on |
| Returning to the product after KYC moved to Step 7 | Approval arrives later, so the way back is the approval notification |
| Product cards show no picture area when there is no picture | A grey box took half a phone screen per card |
| Chart library: TradingView Lightweight Charts 5.3.0 | As planned. It loads only on the product page; other charts are small SVG |
| Server action upload limit raised to 10 MB (`next.config.ts`) | ID photos go through a server action; the browser shrinks them to about 1 MB first |
| Deposit, Withdraw and Add address are pages, not sheets, and hide the bottom tabs | Each is several steps with its own button bar; a page keeps Back and direct links working |
| The deposit address QR code sits beside the address on desktop and behind "Show QR code" on a phone; the memo isn't in it | On a phone, Copy is the main way; the QR helps when paying from a second device. Wallets read memos in the code differently, so the memo is copied by hand. Drawn as one SVG path from `uqr` (`lib/wallet/qr.ts`), dark on white |
| History filters are All, Deposits, Withdrawals, Investments, Payouts | `?type=` takes one type; fees show under All and inside each transaction |
| Invest is a page, not a sheet, and hides the bottom tabs | Same reason as Deposit and Withdraw: several steps with their own button bar, and Deposit's "Back to invest" link needs a page to return to |
| The plan and amount are kept in `sessionStorage` while the investor deposits the difference | Coming back from Deposit opens the form as they left it; the saved choice is cleared once read |
| When the pool fills during review, the amount is changed to the space left and the review shown again with a note | The investor confirms the new amount instead of starting over. Below the smallest investment it reads as full |
| A timeout or server error on Invest or Cancel says "Try again" and retries with the same Idempotency-Key | Nobody knows whether it went through; the same key means it can't happen twice |
| The auto-renew switch on the investment page is shown for both plans, not only High risk | The review already offers auto-renew for Low risk ("lock it again for 15 days"), so the investor must be able to turn it off there too |
| The investment page keeps the bottom tabs | It has no button bar of its own; Cancel sits in the page, like on the success screen |
| The investment page asks the server again by itself when the countdown ends, then every 30 seconds while calculating | The payout shows without a reload. Portfolio rows switch to "Calculating" by the phone's clock and update on the next visit (pull to refresh is in Step 8) |
| "View in portfolio" on the success screen opens that investment, not the list | The investor just made it; the investment page shows the same countdown and cancel |
| Two-step sign-in uses a code by text message, not an authenticator app | Every other code in the app is by SMS, and an authenticator needs a QR code library the app doesn't have yet |
| Settings live under Account at `/app/account/security`, `/statements` and `/notifications`; Withdrawal addresses stays at `/app/wallet/addresses` | One place for addresses, reached from both Wallet and Account |
| Notification settings are email only, with no push switch | Push depends on the open PWA question (section 13). In-app notifications always show |
| The way back after the identity check (flow F2): "Verify your identity to invest" opens `/app/account/identity?product=`, the browser remembers the product, and the identity check sends it as `returnProductSlug` | The approval notification can then link straight to that product. Started anywhere else, the approval opens Explore |
| A company update opens the product page on its Updates tab (`?tab=updates`) | Flow F11 |
| Pull to refresh moves the content with a transform and asks the server again (`router.refresh`); the browser's own pull-to-refresh is turned off on those three screens | A full reload would lose the page state; a transform moves nothing else, so no layout shift |
| Countdowns in lists (Portfolio rows) are not live regions; the investment page and success screen still announce once a minute | Twenty rows each speaking every minute drowned the screen reader |
| Segmented controls and the sales bars are one tab stop each, with arrow keys | A keyboard had to step through 30 bars to leave the chart |
| "Continue" became "Text me a code" on Register and Add address | Buttons say what they do (section 8) |

### Known gaps

- Deposit asks for an approved identity check (flow F6). The live API has no identity check yet, so every
  investor reads as "not started" and sees "Verify your identity to add money" until it does.
- The live API (onrender) may not have the wallet endpoints yet; the wallet screens follow
  [05-wallet.md](backend-docs/05-wallet.md) and show their error state until it does.
- The live API (onrender) may not have the portfolio endpoints yet; Portfolio and the investment page follow
  [07-portfolio.md](backend-docs/07-portfolio.md) and show their error state until they do.
- The live API (onrender) may not have the notification and account endpoints yet; those screens follow
  [08-notifications-account.md](backend-docs/08-notifications-account.md) and show their error state until it does.
  Signing in is unchanged until the API answers with a two-step challenge.
- "Forgot password?" on sign-in still points to Help: the reset pages aren't built. Endpoints 7 and 8 are
  written down, but the live API has neither them nor an email on accounts; a reset by SMS code fits
  better, and the shape has to be agreed first ([10-auth-public.md](backend-docs/10-auth-public.md), "Still to agree" 4).
- With `API_BASE_URL` set, the public home page answers 500 when the API has no
  `/opportunities` endpoint (it never falls back to sample data). The live API
  may not have the public-site endpoints yet.
- The live API (onrender) may not have the invest endpoints yet; the invest screen follows
  [06-invest.md](backend-docs/06-invest.md) and shows its error state until it does.
- Both fee rates are fixed in `data/site.ts` (`payoutFeePercent`, `withdrawalFeePercent`). `GET /platform`
  sends only `feePercentOfProfit` (the payout fee) and no page reads it yet; if admins can change the
  rates, the pages should read both from the API
  ([10-auth-public.md](backend-docs/10-auth-public.md), "Still to agree" 3).
- The speed budget's Largest Contentful Paint and Interaction to Next Paint
  were not measured on a real mid-range phone; only the JavaScript size was.
  The API's share is in [09-speed-accessibility.md](backend-docs/09-speed-accessibility.md).
- New unit value candles don't slide in while the product page is open; the
  chart reads again when the range changes. It needs a stream from the API
  (09, "Still to agree").

---

## 1. Product principles

Five rules for every design decision. When two options look equally good,
pick the one that follows these more closely.

1. **Show where the money is.** At any moment an investor can see every dollar
   they have: available, locked, working or on its way. No money disappears
   into a status they don't understand.
2. **Time is the product.** Every investment has a countdown. "Returns in
   14h 20m, at 3:17 pm tomorrow" beats "Active".
3. **Honest before exciting.** Charts and live numbers make the product feel
   alive, but every estimate says "not guaranteed", every loss is shown as
   clearly as every gain, and every fee is shown before the investor commits.
4. **One thumb, one decision.** Each screen asks for one decision, and the
   button for it sits at the bottom of the screen.
5. **Never a dead end.** Every empty state, error and "not enough money"
   moment offers the next step (deposit, try again, browse products).

---

## 2. Who we design for

Three kinds of investor use the app. Each flow below names the one it serves
most.

| Investor | What they want | What worries them | What the design does for them |
| --- | --- | --- | --- |
| **The first-timer** | Try with a small amount and see if it works | "Is this a scam? Can I get my money back?" | Track record and real data on every product, fees shown up front, cancel within 15 minutes, a first payout they can withdraw easily |
| **The daily investor** (High risk) | Put money to work every day and watch it move | Missing a payout, money sitting idle | Countdown to every payout, auto-renew, live unit value chart, a daily summary notification |
| **The saver** (Low risk) | Lock money for 7 or 15 days and forget it | Losing the money they put in | "Your money is protected" stated once and clearly, unlock date on Home, auto-renew |

---

## 3. The journey at a glance

```mermaid
flowchart LR
    A[Discover<br/>public site] --> B[Sign up<br/>and verify phone]
    B --> C[Look around<br/>in the app]
    C --> D[Identity check<br/>KYC]
    D --> E[First deposit]
    E --> F[First investment]
    F --> G[Wait and watch<br/>countdown, chart]
    G --> H[Payout]
    H --> I{What next?}
    I -->|Auto-renew or reinvest| F
    I -->|Withdraw| J[Coins in their<br/>own crypto wallet]
    J -.->|comes back| C
```

| Stage | Investor's question | Risk of losing them | Design answer | Measure |
| --- | --- | --- | --- | --- |
| Discover | "What is this?" | Looks too good to be true | Real products, track record, "Capital at risk" beside every main button | Visit to sign-up rate |
| Sign up | "How long will this take?" | Long forms | Name, phone, email, password only. Phone code next | Sign-up completion |
| Look around | "Is it real?" | Forced into KYC before seeing anything | Full browsing before KYC, a banner (not a wall) asks for KYC | Products viewed before KYC |
| KYC | "Why do they need my ID?" | Drop-off at the camera step | One step per screen, a line on why, progress saved after each step | KYC submit rate, approval time |
| First deposit | "Will my coins arrive?" | Wrong network, waiting with no news | One coin and network at a time, a clear warning, confirmations counted live, deposit from inside the invest flow | KYC approved to first deposit |
| First investment | "What do I get back, and when?" | Confusing terms | Plan cards in plain words, estimate with good, expected and poor case, exact return time | Deposit to first investment, time to first investment |
| Wait and watch | "Is it working?" | Silence | Countdown, live chart, "Returning soon" on Home | Weekly active investors |
| Payout | "Did I get it?" | Payout without explanation | Notification with amount, profit or loss, fee, and a link to the details | Payout to reinvest rate |
| Withdraw | "Can I get my money out?" | Hidden fees, slow transfers, a mistyped address | Fees (ours and the network's) and "You'll receive" shown before confirming, saved addresses checked by SMS, clear time to arrive | Withdrawal success, support tickets |

---

## 4. Information architecture

### Navigation

| Width | Navigation |
| --- | --- |
| Phone and tablet (below `lg`) | Top bar: page title, notification bell, balance chip. Bottom tab bar: **Home, Explore, Portfolio, Wallet, Account** |
| Desktop (`lg` and up) | Left side nav with the same five, plus Watchlist and Notifications. No bottom bar |

- Detail screens (product, company, investment, transaction) hide the bottom
  tabs and show a back arrow. The bottom of the screen belongs to that screen's
  action.
- The KYC banner sits under the top bar on every app screen until KYC is
  approved.
- The balance chip opens the Wallet from anywhere.

### Screen map

```mermaid
flowchart TD
    Home[/app Home/]
    Explore[/app/explore/]
    Portfolio[/app/portfolio/]
    Wallet[/app/wallet/]
    Account[/app/account/]

    Home --> Product
    Explore --> Product[/app/products/slug/]
    Product --> Invest[Invest sheet]
    Product --> Company[/app/companies/slug/]
    Invest --> Deposit
    Portfolio --> Investment[/app/portfolio/id/]
    Wallet --> Deposit[/app/wallet/deposit/]
    Wallet --> Withdraw[/app/wallet/withdraw/]
    Wallet --> History[/app/wallet/history/]
    Account --> Identity[/app/account/identity KYC/]
    Account --> Addresses[/app/account/withdrawal-addresses/]
    Account --> Security[/app/account/security/]
    Account --> Statements[/app/account/statements/]
    Home --> Notifications[/app/notifications/]
```

### Routes in the codebase

The root `layout.tsx` keeps only `<html>`, `<body>`, fonts and the skip link.
The public header and footer move into a `(site)` group. Both groups share the
one root layout, so moving between them is not a full page reload.

```
src/app/
  layout.tsx                  html, body, fonts only
  (site)/                     existing public pages move here, unchanged
    layout.tsx                SiteHeader + SiteFooter
  (auth)/                     login, register, verify (exists)
  (app)/app/                  signed-in investor app, URL starts with /app
    layout.tsx                AppShell
    page.tsx                  /app
    explore/  products/[slug]/  products/[slug]/invest/  companies/[slug]/
    portfolio/  portfolio/[id]/
    wallet/  wallet/deposit/  wallet/withdraw/  wallet/history/
    watchlist/  notifications/
    account/  account/identity/  account/withdrawal-addresses/  account/security/
    account/statements/  account/notifications/
src/proxy.ts                  sends signed-out users from /app/* to /login?next=<path>
```

`proxy.ts` only does the quick cookie check. Each `/app` page checks the
session on the server before reading data (Next.js guide:
`node_modules/next/dist/docs/01-app/02-guides/authentication.md`).

---

## 5. User flows

Each flow lists who it serves, where it starts, the steps, the decision
points, and what the investor sees when something goes wrong. Screen names
match section 6.

### F1. Sign up and verify phone (exists, small changes)

**Serves:** first-timer · **Starts from:** "Open an account" on the public site

```mermaid
flowchart TD
    A[Open an account] --> B[Register form<br/>name, phone, email, password]
    B --> C[Phone code]
    C -->|Correct| D[/app Home<br/>with KYC banner/]
    C -->|Wrong| C1[Code doesn't match. Try again.<br/>3 tries, then wait 60s]
    C -->|Not received| C2[Send a new code<br/>after 30s countdown]
    C1 --> C
    C2 --> C
```

Changes to the built flow:

- After verifying, go to `/app`, not to KYC. Let them look first.
- If they arrived from a product link, go back to that product
  (`/login?next=/app/products/x`).
- Email verification runs in the background: a link in a welcome email. It
  never blocks the app.

### F2. Identity check (KYC)

**Serves:** first-timer · **Starts from:** KYC banner, or any action that
needs KYC (deposit, invest)

```mermaid
flowchart TD
    S[KYC banner or<br/>Invest / Deposit tapped] --> I[Intro: why we check,<br/>what you need, about 3 minutes]
    I --> P[1. Personal details]
    P --> AD[2. Address]
    AD --> D[3. ID document<br/>type, front, back]
    D --> SE[4. Selfie]
    SE --> R[5. Check your answers]
    R --> SUB[Submitted<br/>we'll tell you in the app and by email]
    SUB --> OUT{Review}
    OUT -->|Approved| OK[Banner gone<br/>notification: You can invest now]
    OUT -->|Rejected| RJ[Reason in plain words<br/>Fix and send again]
    RJ --> D
    OK --> BACK[Back to where they started<br/>e.g. the product they wanted]
```

| Decision or edge case | What the investor sees |
| --- | --- |
| Started from "Invest" | After approval, a notification links straight back to that product |
| Photo is blurry or cut off | Check on the phone before upload: "Your photo is blurry. Take it again in good light." |
| Camera permission denied | "Allow camera access, or upload a photo from your gallery." with both options |
| Connection lost mid-way | Each step is saved. They return to the step they left |
| Under review for more than 24 hours | Status says "Taking longer than usual" with a contact link |
| Rejected | Reason, the step to redo, and the other steps kept |

### F3. Browse and evaluate a product

**Serves:** all · **Starts from:** Home, Explore, a notification, a shared link

```mermaid
flowchart TD
    A[Home or Explore] --> B[Product card<br/>estimate range, funded %, days left]
    B --> C[Product page]
    C --> D{Convinced?}
    D -->|Wants proof| E[Sales tab, Track record,<br/>Company profile, Documents]
    E --> C
    D -->|Has a question| F[Q and A tab<br/>ask the company]
    D -->|Not now| G[Save to watchlist<br/>reminder before it closes]
    D -->|Yes| H[Invest button<br/>opens F4 or F5]
```

The product page answers four questions in this order, top to bottom:

1. **What is it and who makes it?** Name, company, country, verified badge.
2. **Is it selling?** Units sold, revenue, stock in market, margin.
3. **How has it performed?** Unit value chart, then track record.
4. **What could go wrong?** The Risks tab, never hidden.

| Edge case | What the investor sees |
| --- | --- |
| Product fully funded | Invest button becomes "Fully funded. We'll tell you when space opens", with a notify switch |
| Closes in under 24 hours | Countdown turns caution colour: "Closes in 5h 12m" |
| Window closed | "Closed to new investments". The page stays readable, with results |
| Less than 30 days of data | Estimate is labelled "Company forecast", not "Based on the last 90 days" |
| Data is late | Chart shows "Last updated 2h ago" instead of "Live" |

### F4. Invest, High risk (24 hours)

**Serves:** daily investor · **Starts from:** Invest button on a product

```mermaid
flowchart TD
    A[Invest] --> K{KYC approved?}
    K -->|No| KY[Sheet: Finish your identity check first<br/>opens F2]
    K -->|Yes| P[Choose plan: High risk]
    P --> AM[Amount]
    AM --> V{Amount valid?}
    V -->|Below min / above max /<br/>more than space left| AM
    V -->|Yes| EST[Estimate updates:<br/>good, expected, poor, after fees<br/>back at 3:17 pm tomorrow]
    EST --> W{Enough in wallet?}
    W -->|No| DEP[Deposit the difference<br/>opens F6, returns here]
    DEP --> EST
    W -->|Yes| REV[Review: amount, return time,<br/>fees, auto-renew switch,<br/>I understand I can lose money]
    REV --> CON[Confirm]
    CON --> OK[Success: countdown starts<br/>Cancel within 15 min<br/>View in portfolio]
```

| Edge case | What the investor sees |
| --- | --- |
| Someone else fills the last space while they review | "Only $120 of space is left." Amount pre-filled to $120, with Change and Confirm |
| Window closes while they review | "This product just closed to new investments." Money stays in the wallet |
| Confirm tapped twice | One investment only. The button shows "Investing…" and is ignored while working |
| Network fails on confirm | "We couldn't confirm your investment. Your money is still in your wallet." with Try again. Never leave them unsure whether it went through |
| Risk box not ticked | Inline under the box: "Tick this to continue" |

### F5. Invest, Low risk (7 or 15 days)

**Serves:** saver · Same as F4, with these differences:

- Plan step adds the lock choice: 7 days or 15 days.
- The estimate's poor case is never below the amount invested, and the sheet
  says once: "Your money is protected. If the product makes a loss, you get
  back what you put in."
- Review says the unlock date: "Locked until 14 Dec, 3:17 pm. You can't
  withdraw it before then."
- No "I can lose money" box. Instead: "I understand my money is locked for
  15 days."

### F6. Deposit

**Serves:** all · **Starts from:** Wallet, Home, balance chip, or "Deposit the
difference" in F4 and F5

```mermaid
flowchart TD
    A[Deposit] --> K{KYC approved?}
    K -->|No| KY[Opens F2]
    K -->|Yes| AM[Amount<br/>pre-filled when coming from Invest]
    AM --> C[Coin: USDT or USDC]
    C --> N[Network: Tron TRC-20,<br/>Ethereum ERC-20, BNB Chain BEP-20]
    N --> AD[Your deposit address<br/>QR code, Copy button,<br/>Send only USDT on Tron TRC-20]
    AD --> P[Coins seen, backend webhook<br/>Pending · 12 of 20 confirmations<br/>or Waiting for the blockchain]
    P -->|Confirmed| OK[Deposit received<br/>Available balance updated]
    OK --> R{Came from Invest?}
    R -->|Yes| INV[Back to the invest sheet,<br/>amount kept]
    R -->|No| W[Wallet]
```

| Edge case | What the investor sees |
| --- | --- |
| Amount pre-filled from Invest | Above the address: "Send at least 350 USDT to cover the difference." Coins are not tied to an amount; whatever arrives is added |
| Nothing arrives after 30 minutes | Under the address: "Nothing has arrived yet. Check you sent it on Tron (TRC-20). Sent it? Contact us with the transaction ID." |
| Wrong coin or network | Warning on the address screen before they copy it: "Send only USDT on Tron (TRC-20) to this address. Other coins or networks may be lost." Final wording after the backend says what support can recover |
| Below minimum | Above the address: "The smallest deposit is 10 USDT ($10.00)" |
| Network paused | The network shows "Paused" and can't be picked |

### F7. Cancel within 15 minutes

**Serves:** first-timer · **Starts from:** success screen, investment page,
or the "Investment started" notification

```mermaid
flowchart TD
    A[Cancel investment<br/>shows minutes left] --> B[Sheet: You'll get back $1,000.00<br/>no fees]
    B --> C{Confirm?}
    C -->|Keep investment| X[Close sheet]
    C -->|Cancel investment| D[Cancelled. $1,000.00 is back<br/>in your Available balance]
```

After 15 minutes the Cancel button is gone, and the investment page says
"Can no longer be cancelled".

### F8. Waiting, payout and auto-renew

**Serves:** daily investor, saver · **Starts from:** the countdown on Home or
Portfolio

```mermaid
stateDiagram-v2
    [*] --> Active: Confirm
    Active --> Cancelled: Cancel within 15 min
    Active --> Calculating: Timer ends, data not in yet
    Active --> PaidOut: Timer ends
    Calculating --> PaidOut: Data arrives
    PaidOut --> Renewed: Auto-renew on and window open
    Renewed --> Active
    PaidOut --> [*]
    Cancelled --> [*]
```

| Moment | What the investor sees |
| --- | --- |
| While active | Countdown on Home ("Returning soon"), Portfolio and the investment page. Current value moves with the unit value |
| Timer ends | Push or in-app: "Product A paid out $1,019.90. Profit $20.00, fee $0.10." Tap opens the investment |
| Loss | "Product A paid out $985.00. Loss $15.00. No fee." Same weight and position as a profit message |
| Calculating | "Calculating your return. This usually takes a few minutes." After 2 hours: "Still calculating. Your money is safe and we're on it." |
| Auto-renewed | "Product A renewed. $1,019.90 is working again until 3:17 pm tomorrow." |
| Auto-renew stopped because the window closed | "Product A closed, so your money is back in your wallet." with "Find another product" |
| Low risk unlock | "$4,000 unlocked. Profit $62.00." with Reinvest and Withdraw |

### F9. Withdraw

**Serves:** all · **Starts from:** Wallet, a payout notification

```mermaid
flowchart TD
    A[Withdraw] --> B{Withdrawal address saved?}
    B -->|No| BA[Add a withdrawal address<br/>opens F10]
    BA --> AM
    B -->|Yes| AM[Amount<br/>Available $650.00 · Withdraw all]
    AM --> V{Within Available?}
    V -->|No| AM
    V -->|Yes| REV[Review:<br/>To My Trust Wallet · USDT · TRC-20<br/>Amount $1,019.90<br/>Profit part $19.90<br/>Fee 2.5% of profit −$0.50<br/>Network fee −$1.00<br/>You'll receive 1,018.40 USDT<br/>Usually within an hour]
    REV --> OTP[Code by SMS]
    OTP -->|Correct| OK[Withdrawal requested<br/>status: Processing]
    OTP -->|Wrong| OTP
    OK --> DONE{Blockchain result}
    DONE -->|Sent| S[Notification: 1,018.40 USDT sent<br/>with View on blockchain]
    DONE -->|Rejected| RJ[Notification with reason<br/>money back in Available]
```

| Edge case | What the investor sees |
| --- | --- |
| Most of the balance is locked | Under the amount: "$4,000 is locked until 14 Dec. You can withdraw $650 now." |
| No profit in the amount | The fee line still shows: "Fee $0.00. You only pay on profit." |
| Address added less than 24 hours ago | "You can withdraw to this address from 3:17 pm tomorrow. This keeps your money safe." |
| Network fee paid by the platform | The line reads "Network fee $0.00. We pay it." |

### F10. Add a withdrawal address

Fields: Name for this address (for example "My Trust Wallet"), Coin, Network,
Address, then an SMS code. The address is checked as it is typed or pasted:
Tron starts with `T` and is 34 characters; Ethereum and BNB Chain are `0x`
and 40 more characters. A wrong one says "This isn't a Tron (TRC-20)
address." The form says up front: "Use a wallet you control. We can't get
coins back from an address that isn't yours." The address shows "Ready from
3:17 pm tomorrow" for its first 24 hours.

### F11. Coming back from a notification

Every notification opens the screen that explains it, never Home.

| Notification | Opens |
| --- | --- |
| KYC approved | The product they wanted, or Explore |
| KYC rejected | The KYC step to redo |
| Deposit received | Wallet, or the invest sheet if they came from it |
| Payout, renewal, unlock | That investment |
| Withdrawal sent or rejected | That transaction |
| Watchlist product closing soon | That product |
| Company update | The Updates tab of that product |
| New device sign-in | Account, Security |

If the session has expired, sign-in comes first, then the same screen.

### F12. Signing in again

- Phone or email and password, then the 2FA code if it is on.
- "Keep me signed in on this device" is on by default on phones.
- Money actions (withdraw, add a withdrawal address, turn off 2FA) always ask for a
  fresh code, even when signed in.
- Forgotten password: code by SMS, new password, back to where they were.

---

## 6. Screens

Phone layout from top to bottom, then what changes on desktop. Wireframes are
structure only; colours follow DESIGN.md.

### Home, `/app`

```
┌──────────────────────────┐
│ Vestora        🔔  $650  │  top bar
├──────────────────────────┤
│ Finish your identity     │  KYC banner (until approved)
│ check  → Continue        │
├──────────────────────────┤
│ Total account value      │
│ $6,482.40   +$312.40     │
│ [Deposit]   [Withdraw]   │
├──────────────────────────┤
│ Returning soon           │  next 2 payouts or unlocks
│ Product A · 14h 20m      │
│ Product B · 3d 6h        │
├──────────────────────────┤
│ Live products   See all →│
│ ┌──────────────────────┐ │  product cards, one column
│ │ [img] Product name   │ │
│ │ Company · Bangladesh │ │
│ │ Est. 4.2% to 7.5%    │ │
│ │ ████████░░  64%      │ │
│ │ 6 days left          │ │
│ └──────────────────────┘ │
├──────────────────────────┤
│ Home Explore Port Wallet │  bottom tabs
└──────────────────────────┘
```

Home changes with where the investor is in the journey:

| Investor | Top of Home shows |
| --- | --- |
| Not verified | KYC banner, then "How it works in 3 steps", then products |
| Verified, no deposit | "Add money to start" with Deposit, then products |
| Money in wallet, nothing invested | Available balance, "Put it to work" with 3 suggested products |
| Has investments | Account value, Returning soon, then products |

Desktop: account value and Returning soon side by side, products in three
columns.

### Explore, `/app/explore`

- Search at the top, then a sideways row of filter chips (Category, Country,
  Plan, Ending soon). "Filters" opens a bottom sheet with every filter and the
  sort (Ending soon, Highest estimate, Most funded, Newest).
- Filters live in the URL (`?plan=low&sort=ending`), so Back works and links
  can be shared.
- Cards: one column on phones, two at `md`, three at `xl`. "Load more" button
  at the end.
- No results: "No products match these filters" with "Clear filters".

### Product, `/app/products/[slug]`

```
┌──────────────────────────┐
│ ←  Product name       ☆  │  back, watchlist
├──────────────────────────┤
│ [img]  Product name      │
│ Company · Food · BD, UK  │
│ Closes in 6d 4h          │
├──────────────────────────┤
│ Units sold │ Revenue     │  2 × 2 metric grid
│ 8,420      │ $42,100     │
│ In market  │ Margin      │
│ 3,150 pcs  │ 18%         │
├──────────────────────────┤
│ Unit value  1D 7D 1M All │  segmented control
│ [ candlestick chart   ]  │  tap a candle for its values
├──────────────────────────┤
│ Overview  Sales  Profit  │  tabs, scroll sideways
│ Risks  Docs  Updates  Q&A│
├──────────────────────────┤
│ Raised $32,000 of $50,000│
│ 214 investors            │
├──────────────────────────┤
│ [      Invest      ]     │  sticky action bar
└──────────────────────────┘
```

- One chart at a time on phones. Daily sales and revenue charts sit in the
  Sales tab.
- Tables become stacked rows below `md`.
- Desktop: two columns, the invest panel sticky on the right, no bottom bar.

### Invest sheet

```
┌──────────────────────────┐
│ Invest in Product name ✕ │
├──────────────────────────┤
│ ┌──────────┐┌──────────┐ │
│ │ Low risk ││ High risk│ │  plan cards
│ │ 7 or 15d ││ 24 hours │ │
│ └──────────┘└──────────┘ │
│ Lock for  [7 days][15 d] │  Low risk only
│ Amount                   │
│ $ [ 1,000            ]   │
│ Min $50 · Max $5,000     │
├──────────────────────────┤
│ Back on 14 Dec, 3:17 pm  │
│ Good case     $1,031     │
│ Expected      $1,022     │
│ Poor case     $1,000     │
│ After fees. Not guaranteed│
├──────────────────────────┤
│ Wallet $650              │
│ [ Deposit $350 to invest]│  or "Review investment"
└──────────────────────────┘
```

Steps inside the sheet: Plan and amount → Review → Success. The sheet grows to
full height on the review step. `/app/products/[slug]/invest` shows the same
flow as a page, for direct links and the Back button.

### Portfolio, `/app/portfolio` and `/app/portfolio/[id]`

- Summary: invested now, current value, all-time profit.
- Segmented control: Active, Completed, Cancelled.
- Rows, not cards: product, plan, invested, current value, countdown or
  result.
- Investment page: a vertical timeline (Invested, Started, Returns or
  Returned), unit value at start and now, fees, auto-renew switch (High risk),
  and Cancel during the first 15 minutes.

### Wallet, `/app/wallet`

```
┌──────────────────────────┐
│ Wallet                   │
│ $6,482.40 total          │
│ [Deposit]   [Withdraw]   │
├──────────────────────────┤
│ Available        $650.00 │
│ Locked, low risk $4,000  │  next unlock 14 Dec
│ In high risk     $1,632  │  next payout 14h 20m
│ Pending          $200.00 │  1 to 2 working days
├──────────────────────────┤
│ Recent activity   All →  │
│ 28 Nov  Deposit  +$1,000 │
│ 27 Nov  Payout   +$1,020 │
└──────────────────────────┘
```

Each balance row opens a short sheet explaining it and listing what is in it.

### Company, `/app/companies/[slug]`

Logo, name, verified badge, countries, Follow. Key figures in a 2 × 2 grid
(valuation, daily revenue, live campaigns, paid to investors). Then About,
12-month revenue chart, running campaigns as a sideways scroller, and the
track record (estimated vs actual) as stacked rows on phones.

### Notifications, Watchlist, Account

- Notifications: grouped by day (Today, Yesterday, earlier), unread in bold.
  Each opens its screen (F11).
- Watchlist: rows with days left. Empty: "Save products to watch them here"
  with "Explore products".
- Account: a settings list (Identity, Withdrawal addresses, Security, Statements,
  Notifications, Help, Sign out), each row 56 px tall.

---

## 7. Mobile-first rules

These apply to every screen. A pull request that breaks one is not ready.

| # | Rule | How |
| --- | --- | --- |
| 1 | Design at 360 px first | Base Tailwind classes are the phone layout. `sm:` `md:` `lg:` only add. Never desktop first then undo with `max-*:` |
| 2 | Test at four widths | 360, 390, 768 and 1280 px, before every PR |
| 3 | Thumb zone | The main action sits in a sticky bar at the bottom on phones |
| 4 | One main action per screen | One `primary` button per view |
| 5 | Touch targets | 44 × 44 px minimum, 8 px apart |
| 6 | Sheets, not modals | Bottom sheet on phones, centred dialog from `md` |
| 7 | Nothing depends on hover | Tooltips and chart values open on tap |
| 8 | Inputs that don't zoom | Font size at least 16 px. Money: `inputMode="decimal"`. Codes: `inputMode="numeric"` and `autoComplete="one-time-code"` |
| 9 | Safe areas | `pb-[env(safe-area-inset-bottom)]` on bottom bars, `min-h-dvh`, never `100vh` |
| 10 | No sideways page scroll | `grid-cols-1` base and `min-w-0` on grid children. Tables become stacked rows below `md` |
| 11 | Answer above the fold | Balance, countdown or button visible without scrolling |
| 12 | Every state designed | Skeleton (matching the final layout), empty with one action, error with "Try again" |
| 13 | Numbers don't jump | `.tabular` on every figure; skeletons reserve the same size |
| 14 | Server first | Pages are server components. Only sheets, forms, charts and countdowns are client components |

### Speed budget (mid-range Android phone on 4G)

| Measure | Target |
| --- | --- |
| Largest Contentful Paint | under 2.5 s |
| Interaction to Next Paint | under 200 ms |
| Cumulative Layout Shift | under 0.1 |
| JavaScript per route (gzip) | under 170 kB. The chart library loads only on product pages |

---

## 8. Interaction, motion and words

### Interaction

- Sheets open from the bottom in 250 ms and close with a downward swipe or ✕.
- Countdowns tick every second under 1 hour, every minute above.
- Live chart updates slide in; they never redraw the whole chart.
- Pull to refresh on Home, Portfolio and Wallet.
- Success moments (investment confirmed, payout received) get one short
  check animation and a light haptic on phones. Nothing else celebrates.
- Respect `prefers-reduced-motion`: no animation, same information.

### Words

| Rule | Example |
| --- | --- |
| Money always with $ and two decimals in the app | $1,019.90, not $1019.9 |
| Time as relative and exact | "Returns in 14h 20m, at 3:17 pm tomorrow" |
| Gains and losses with sign and word | "+$20.00 profit", "−$15.00 loss" |
| Never "guaranteed", "risk-free", "safe returns" | "Estimated. Not guaranteed." |
| Fees named, never hidden in a total | "Fee 2.5% of profit −$0.50" |
| Errors say what happened and what to do | "Payment didn't go through. Nothing was taken. Try again." |
| Buttons say what they do | "Invest $1,000", "Withdraw $1,019.40", not "Submit" |
| Form labels are plain nouns | "Amount", "Withdrawal address", "Date of birth" |

### Accessibility

- 4.5:1 contrast for all text (DESIGN.md already sets this).
- Gains, losses and risk never shown by colour alone: sign, word or icon too.
- Countdowns announce politely once a minute, not every second
  (`aria-live="polite"` on a minute-level value).
- Charts have a text summary ("Unit value up 2.1% this week") and the data as
  a table for screen readers.
- Sheets trap focus, close on Esc, and return focus to the button that opened
  them.

---

## 9. What we measure

| Funnel step | Event | First target |
| --- | --- | --- |
| Signed up | `signup_completed` | |
| Phone verified | `phone_verified` | 90% of sign-ups |
| KYC submitted | `kyc_submitted` | 70% of verified |
| KYC approved | `kyc_approved` | within 24 hours |
| First deposit | `deposit_completed` | 50% of approved, within 7 days |
| First investment | `investment_confirmed` | 80% of depositors |
| Reinvested after first payout | `investment_confirmed` with `is_repeat` | 60% |
| Withdrawal success | `withdrawal_sent` / `withdrawal_requested` | 98% |

Also: time from KYC approval to first investment (target under 10 minutes),
and the share of support tickets about "where is my money" (should fall).

---

## 10. Components

Folders follow `docs/structure.md`: one name per feature across
`components/`, `hooks/`, `lib/`, `types/` and `actions/`.

| Folder | Components |
| --- | --- |
| `components/ui` (new) | `Sheet`, `SegmentedControl`, `Tabs`, `StickyActionBar`, `Skeleton`, `EmptyState`, `ErrorState`, `Countdown`, `MoneyInput`, `StatusBadge`, `Toast`, `CopyButton`, `Stepper`, `Timeline` |
| `components/app-shell` | `AppShell`, `TopBar`, `BottomTabBar`, `SideNav`, `BalanceChip`, `KycBanner` |
| `components/kyc` | `KycIntro`, `KycStep`, `DocumentCapture`, `SelfieCapture`, `KycStatus` |
| `components/products` | `ProductCard`, `MetricGrid`, `UnitValueChart`, `SalesChart`, `ProductTabs`, `FundingSummary` |
| `components/invest` | `InvestSheet`, `PlanPicker`, `EstimateTable`, `InvestReview`, `InvestSuccess`, `CancelInvestment` |
| `components/wallet` | `BalanceRows`, `DepositFlow`, `WithdrawFlow`, `TransactionRow`, `TransactionSheet` |
| `components/portfolio` | `InvestmentRow`, `InvestmentTimeline`, `AutoRenewSwitch`, `ReturningSoon` |
| `components/companies` (extend) | `CompanyHeader`, `TrackRecord`, `CampaignScroller` |
| `components/notifications` | `NotificationList`, `NotificationRow` |

Hooks, built on `useServerAction`: `hooks/kyc`, `hooks/invest` (`useInvest`,
`useCancelInvestment`, `useEstimate`), `hooks/wallet` (`useDeposit`,
`useWithdraw`), `hooks/portfolio`, `hooks/products` (`useUnitValueStream`,
polling as fallback), `hooks/notifications`, `hooks/shared/useCountdown`.

Pure helpers with tests: `lib/invest/estimate.ts`, `lib/wallet/fees.ts`,
`lib/utils/countdown.ts`.

Charts: TradingView Lightweight Charts for the unit value candlestick, loaded
with `next/dynamic` on product pages only. Other charts are small SVG
components.

---

## 11. Changes to DESIGN.md

Agreed and in DESIGN.md (1 Dec 2026). The fee row is also done: `data/site.ts`
has `payoutFeePercent` and `withdrawalFeePercent`, and `lib/fees/payout.ts`
works out both.

| Current rule | Change for the app |
| --- | --- |
| "No price tickers, candlesticks or up/down arrows" | Allow one candlestick: the product's **unit value**, worked out from real sales data. Label it "Unit value", never "price". Still no tickers |
| Caution and danger colours only on risk badges | Losses use `danger-700` with a minus sign and the word "loss". Gains use `success-700` with a plus sign |
| One lime band per page, large display headings | No lime bands in the app. Page title `text-2xl`, section title `text-lg` |
| Single platform fee (`platformFeePercent` in `data/site.ts`) | Two fees: a transaction fee on profit at payout, and 2.5% on the profit part of a withdrawal. Update the fees page and `lib/fees/payout.ts` |

---

## 12. Build order

Each step is done when its screens work at all four test widths with loading,
empty and error states, and its hooks and `lib/` helpers have tests.

| Step | Status | Work | Flows | Done when |
| --- | --- | --- | --- | --- |
| 1 | ✅ Done | Route groups, `AppShell`, tabs and side nav, `proxy.ts`, KYC banner, new `ui` pieces | F1, F12 | `/app` loads for signed-in users, others go to `/login?redirect=`, public pages unchanged |
| 2 | ✅ Done | KYC | F2 | KYC can be finished with a phone camera. (Returning to where they started moved to Step 7: approval comes later, by notification) |
| 3 | ✅ Done | Home, Explore, product, company, watchlist. No sample data: real API only | F3 | Every product and company can be browsed and saved on a phone |
| 4 | ✅ Done | Wallet, crypto deposit and withdraw, withdrawal addresses, history | F6, F9, F10 | Deposits and withdrawals show in all four balance parts, with fees |
| 5 | ✅ Done | Invest sheet, review, success, cancel | F4, F5, F7 | An investment starts from the sheet, the countdown runs, cancel works for 15 minutes |
| 6 | ✅ Done | Portfolio, investment page, payouts, auto-renew | F8 | Payouts and renewals show correctly, including loss and Calculating |
| 7 | ✅ Done | Notifications, account settings, statements, KYC return path | F11 | Every notification opens its own screen |
| 8 | ✅ Done | Speed, accessibility and copy pass | all | Speed budget holds on a mid-range phone; keyboard, screen reader and wording checks pass |

Step details and what changed from the plan are in [Progress](#progress) at the
top of this file.

---

## 13. Open questions

- [ ] Does the brand stay Vestora with the pine and lime palette?
- [ ] Should the app be installable (PWA) with push notifications? Several
      flows (payout, unlock) work best with push.
- [ ] English only, or a second language later?
- [ ] Which currency is shown first?
- [ ] Minimum deposit and minimum withdrawal amounts.
