# DESIGN.md — Vestora Design System Specification

> Structured according to the [VoltAgent/awesome-design-md](https://github.com/voltagent/awesome-design-md) standard.
> Plain-text design system documentation for AI agents and frontend developers.
>
> **v4 — White, two colours, live.** A white canvas with exactly two brand colours: deep pine green and electric lime. Benchmarked against investment platforms (StartEngine, Republic, Crowdcube, OurCrowd, Wealthfront, Freetrade): a short risk line beside every main call to action, live platform activity in the hero, deal cards with minimum, investors and days left, and real product UI instead of decoration.

## 1. Visual Theme & Atmosphere

- **Brand**: Vestora (Vestora Capital Ltd.). "Vest" from *invest*; the mark is a "V" whose right stroke climbs higher, like a rising line.
- **Aesthetic**: Clean, high-contrast fintech on white. Pine green says money and trust; lime says growth, action and "live".
- **Two-colour rule**: the only hues are **pine** and **lime**. Everything else is white or a neutral grey. The one exception is the risk scale (caution amber, danger red), because a risk rating must not rely on shade alone.
- **Rhythm (home)**: white hero with the live panel → white content → light grey band (`sand-50`) → dark pine proof section → **one lime band** → white → dark pine CTA → darkest footer.
- **Signature moves**:
  1. Heavy, semi-condensed headlines (`.display`) in `ink-900`, one key word in `pine-500`.
  2. Small uppercase monospace labels for metadata (`.label-mono`).
  3. Hairline rules instead of shadows; cards only where content is a real object (deals, panels, forms).
  4. The hero shows the platform working: the live activity panel (chart, countdown, latest commitments), then the deal room.
  5. Lime marks what is live or what to do next: the live dot, the bar still filling, the newest event, CTAs on dark.
- **Rule of Thumb**: **No pure black (`#000000`), no gradients, no glows.** The darkest tone is `pine-950`.

---

## 2. Color Palette & Roles

### Brand (the only two colours)
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `pine-950` | `#0a271d` | Inner-page heroes, diligence band, footer. |
| `pine-900` | `#0f3326` | Primary button, header CTA, CTA band, company marks, progress fills, chart line. |
| `pine-500` | `#2d7258` | Headline accent word on light; eyebrow square. |
| `pine-200` | `#aecbbb` | Past bars in charts, quiet dots. Never text on light. |
| `pine-100 … 300` | — | Text and rules on dark. |
| `lime-400` | `#c8f169` | Live/current bar, CTAs on dark, fee band background, selection. |
| `lime-500` | `#a6d63f` | Live dot, newest-event dot, focus ring. |
| `lime-300` | `#d6f38d` | Accent hover. |
| `lime-700` | `#4b6b0f` | The only lime allowed as text on white (6.2:1). |

### Surfaces & ink (neutral)
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `canvas` | `#ffffff` | Page background. |
| `surface` | `#ffffff` | Cards, panels, inputs. |
| `sand-50` | `#f5f7f6` | Alternate band, countdown tiles, input fill. |
| `sand-100 … 300` | `#edf0ee` / `#dfe3e1` / `#c7cdca` | Tracks, borders, chips. |
| `ink-900` | `#11241c` | Headings and figures. 16:1 on white. |
| `ink-700` | `#2b3b34` | Body text. 11.8:1. |
| `ink-500` | `#46544e` | Secondary text. 8:1. |
| `ink-400` | `#59665f` | Muted text and mono labels. 6:1 on white, 5.2:1 on `sand-100`. |

**Contrast floor**: all text meets WCAG AA (4.5:1) on every surface it sits on. Never put text in `pine-200`, `sand-*` or lime on white; never fade text below `/70` opacity.

### Semantic
| State | 50 | 500 | 700 |
| :--- | :--- | :--- | :--- |
| Success / returns (pine) | `#ecf3ef` | `#2d7258` | `#174b39` |
| Caution / risk | `#f8ecd6` | — | `#8c5200` |
| Danger / loss | `#f8e5e1` | — | `#a52a1c` |

Caution and danger appear only in risk badges and closing-soon notes. The one other use is money in the signed-in app: a loss is `danger-700` with a minus sign and the word "loss", a gain is `success-700` with a plus sign. Colour is never the only signal.

---

## 3. Typography Rules

- **Families**: `Noto Sans` (variable weight **and width**, `--font-noto`); `Noto Sans Mono` (`--font-noto-mono`) for labels only.
- **`.display`** — weight 640, `font-stretch: 88%`, letter-spacing `-0.035em`, line-height `0.98`. Every h1/h2 and hero figure.
  - Home h1 (half-width, beside the live panel): `text-[2.9rem] sm:text-6xl xl:text-[5rem]`
  - Page h1: `text-[2.75rem] sm:text-6xl lg:text-[5.25rem]`
  - Section h2: `text-[2.15rem] sm:text-5xl lg:text-[3.5rem]`
  - Hero figures (`6%`, `2.5%`): up to `lg:text-[14rem]`
- **Headline accent**: key word or second phrase in `pine-500` on light, `lime-400` on dark.
- **h3**: `text-lg`/`text-xl`, `font-medium`.
- **`.label-mono`** — 11px, weight 500, `0.08em`, uppercase, `ink-400` or darker.
- **Numbers**: always `.tabular`, so live figures and countdowns don't jitter.

---

## 4. Component Stylings

- **Header**: white, `ink-900` wordmark, `ink-500` links with a `pine-900` underline on the active item, `primary` "Open an account" button. Turns `bg-white/95` with a hairline when scrolled.
- **Eyebrow**: `.label-mono` with a 6px square: `pine-500` on light, `lime-400` on dark.
- **Buttons** (pill, `font-semibold`, no shadow):
  - Primary `bg-pine-900 text-white hover:bg-pine-700`
  - Secondary `border border-ink-900/20 hover:border-ink-900`
  - Light (on dark) `border border-white/25 text-white`
  - Accent `bg-lime-400 text-pine-950 hover:bg-lime-300` (on dark only)
- **Risk line**: under every main CTA pair, 13px `ink-500`: "Free to open · Capital at risk · How we make money", linking to the risk warning and the fees page.
- **Live panel** (`LiveMarket`): white card, `shadow-lift`, hairline sections:
  1. Header: pulsing `lime-500` dot + "Live activity"; a "Sample data" pill while the feed is simulated, otherwise "Updated 3s ago".
  2. Two figures: committed today, investors today.
  3. Flow chart: one bar per 5 seconds (`pine-200`), the bar still filling in `lime-400`, running total as a `pine-900` line. **It plots money committed, never a price.** No candlesticks or up/down tickers: private shares have no market price.
  4. Countdown to the next round's closing time in `sand-50` tiles (days : hrs : min : sec) with % funded and a `pine-900` bar.
  5. Latest three commitments, newest with a lime dot, relative time on the right.
- **Live data**: `useLiveFeed` polls `NEXT_PUBLIC_LIVE_FEED_URL` every 10s. Without it the simulation runs and the "Sample data" label must stay visible. Never show simulated activity as real.
- **Deal card**: company mark, name, location and sector, summary, projected return, minimum, term, risk badge, funding bar, then "N investors · N days left" and "View details". Closing within 7 days turns the days line caution.
- **Quick views**: pill toggles ("Closing soon", "Most funded", "Lowest minimum") above featured deals; active pill is `pine-900`.
- **TextLink**: underlined with a 1px rule (`border-b`), arrow nudges on hover. `tone="light"` on dark.
- **Cards**: `rounded-2xl border border-ink-900/10 bg-surface`, hover darkens the border only (no lift).
- **Lists / steps**: rows separated by hairlines, each starting with a mono index `01`. No numbered circles.
- **Icons**: 1.4px line icons, `ink-900`, either bare or in a 40px hairline square (`IconTile`). Never in coloured tiles.
- **Badges**: `.label-mono` text with a 6px status dot; risk badges keep a tinted ring plus text.
- **FAQ**: hairline accordion rows with a bordered `+` that rotates to `×`.
- **Company mark**: `pine-900` square, mono initials in white.

### The signed-in app (`/app`)

The app uses the same tokens with a quieter layout:

- **Headings**: page title `text-2xl`, section title `text-lg`. No `.display` sizes and no lime bands.
- **Unit value chart** (`UnitValueChart`): the one candlestick allowed. It plots a product's **unit value**, worked out from real sales data, and is always labelled "Unit value", never "price". It loads only on the product page, with a text summary and a table for screen readers. Still no tickers.
- **Gains and losses**: as in Semantic colours above.
- **Fees**: two, both only on profit: the transaction fee at payout (`payoutFeePercent`) and the fee on the profit part of a withdrawal (`withdrawalFeePercent`), both in `data/site.ts`. The investor also pays the blockchain's network fee. Never write "one fee" or "our only fee", and show every fee before the investor confirms.

---

## 5. Layout Principles

- **Container**: `max-w-[84rem] px-4 sm:px-6 lg:px-10`.
- **Grid**: 12 columns on desktop. Home hero splits 6 / 6: headline and CTAs left, live panel right; the deal room preview sits full width below.
- **Section rhythm**: `py-20 sm:py-28 lg:py-32`.
- **Bands**: `canvas` (white) → `sand-50` → `pine-900/950`, separated by hairline borders. At most one lime band per public page; none in the app.
- **Home order**: hero (live panel + deal room) → trust facts and stats → how it works → open rounds → after you invest → diligence (dark) → fees (lime) → before you invest (key risks) → protections → testimonials → FAQ → CTA (dark).
- **Stats**: numbers sit directly on the canvas between hairlines, never in a card.

---

## 6. Depth & Elevation

- Depth comes from **hairlines and surface tone**, not shadow.
- `shadow-card`: effectively none (1px tint).
- `shadow-lift`: soft, for floating panels: the live panel, the deal room preview, the portfolio preview.
- `shadow-float`: reserved; not used on white.
- Radii are tight: `xl 10px`, `2xl 14px`, `3xl 20px`; buttons and chips are pills.
- Easing: `--ease-luxe: cubic-bezier(0.22, 1, 0.36, 1)`. Live bars animate height over 700ms.

---

## 7. Do's and Don'ts

### DO
- ✅ Let one big number or sentence carry each section.
- ✅ Use mono labels for every piece of metadata.
- ✅ Show the product (live panel, deal room, portfolio, fee table) instead of illustrating it.
- ✅ Put "Capital at risk" next to the main CTA, and the full warning in the footer.
- ✅ Show live activity only from real data, or label it "Sample data".
- ✅ Mark placeholder facts with brackets: `[Regulator]`, `[Custodian]`.

### DON'T
- ❌ A third brand colour, cream or beige backgrounds, or tinted greys that read as colour.
- ❌ Text below 4.5:1 contrast, or text faded below `/70`.
- ❌ Price tickers or up/down arrows for private companies, or any candlestick other than the app's "Unit value" chart.
- ❌ Counters that rise on their own without data behind them.
- ❌ Pure black, gradients, radial glows or grid textures.
- ❌ More than one lime band per page, or lime text on white (use `lime-700`).
- ❌ Icons in filled rounded tiles, numbered circles, or check-in-circle bullets.
- ❌ Hover lifts and drop shadows on cards.
- ❌ Fake partner or client logos.

---

## 8. Responsive Behavior

- **Breakpoints**: `sm 640`, `md 768`, `lg 1024`, `xl 1280` (desktop nav appears at `xl`).
- **Mobile nav**: full-height white sheet with mono indices, description per item, active square marker; locks scroll, closes on route change and `Esc`.
- **Grids**: always declare `grid-cols-1` at the base and add `min-w-0` to grid children to prevent overflow.
- **Hero**: below `lg` the live panel stacks under the CTAs at full width.
- **Product preview**: section nav hides below `lg`; KPIs fall to 2×2; invest panel stacks below.
- **Touch targets**: 44px minimum.

---

## 9. Agent Prompt Guide

> "Build this using the Vestora design system in `DESIGN.md`. White canvas, two colours only: pine (`pine-900` buttons and lines, `pine-500` accent word) and lime (live and current states, CTAs on dark). Text in `ink-900 / 700 / 500 / 400`, all at least 4.5:1. Headlines are `.display` in `ink-900`; metadata uses `.label-mono`; numbers use `.tabular`. Put 'Capital at risk' beside the main CTA. Live figures come from `useLiveFeed`, labelled 'Sample data' when simulated; charts plot money committed, never a price (the app's 'Unit value' candlestick is the one exception). One lime band per public page at most, none in the app. Two fees, both only on profit. No black, no gradients, no glows, no numbered circles."
