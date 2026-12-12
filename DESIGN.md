# DESIGN.md — Unisonex console design system

> Structured according to the [VoltAgent/awesome-design-md](https://github.com/voltagent/awesome-design-md) standard.
> The admin console and company portal, in the Unisonex brand (brand kit v1.0: [docs/brand/brand-kit.md](docs/brand/brand-kit.md), values in [docs/brand/tokens.json](docs/brand/tokens.json)).
> The tokens live in `src/app/globals.css`; the fonts in `src/app/layout.tsx`.

## 1. Visual Theme & Atmosphere

- **Brand**: Unisonex, "Build Future Together". An investment and growth partnership platform. The mark is seven rounded blocks, one of them capital green and set higher, like growth.
- **Aesthetic**: a calm, professional operations console. Navy says trust and control; capital green says live, current or done.
- **Layout**: a navy side menu with the white logo, a white top bar, and a mist canvas (`canvas`, `#F5F7FA`) where every table and panel is a white card with a hairline and a soft shadow.
- **Rule of thumb**: navy carries the structure, green carries the meaning. Never pure black, never gradients for decoration, never a third brand colour.

---

## 2. Color Palette & Roles

### Brand
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `navy-900` | `#0B1F3A` | The brand navy: side menu, primary buttons, headings and figures (`ink-900`), avatars. |
| `navy-800` | `#13294A` | Hover on navy, the active menu item. |
| `navy-700` | `#1E3A5F` | Borders and quiet blocks on navy. |
| `navy-50 … 300` | — | Tints: info notices, icon tiles, menu text on navy (`navy-100`/`200`/`300`). |
| `green-500` | `#10A37F` | Capital green: dots, progress fills, chart bars, the active menu marker, large shapes. **Never small text, never white text on it.** |
| `green-700` | `#0B7A5F` | Green text, links, the accent button and the "Acting as" bar (white text, 5.3:1). |
| `green-800` | `#096650` | Hover on green-700. |
| `green-50` | `#E8F5EF` | Mint: success notices, the accent icon tile, empty-state icon tiles. |

### Surfaces & ink
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `canvas` / `mist-50` | `#F5F7FA` | The page behind the cards, table heads, quiet fills. |
| `surface` | `#FFFFFF` | Cards, panels, inputs, the top bar. |
| `mist-100` | `#EEF1F5` | Hover rows and tracks. |
| `mist-200` | `#E4E8EE` | The brand "line": card borders, dividers. |
| `mist-300` | `#C5CDD8` | Input and secondary-button borders. |
| `ink-900` | `#0B1F3A` | Headings and figures. 16:1. |
| `ink-700` | `#344054` | Body text. 10:1. |
| `ink-500` | `#475467` | Secondary text (brand slate). 7.7:1. |
| `ink-400` | `#5D6B82` | Muted labels. 5.4:1 on white, 4.8:1 on `mist-100`. |

**Contrast floor**: all text meets WCAG AA (4.5:1) on the surface it sits on. On navy use white, `navy-100` or `navy-200` for text; `navy-300` only for labels 11px+ in caps.

### Semantic
| State | 50 | 500 | 700 |
| :--- | :--- | :--- | :--- |
| Success | `#E8F5EF` | `#10A37F` | `#0B7A5F` |
| Caution | `#FEF3E2` | — | `#B54708` |
| Danger | `#FDECEB` | — | `#B42318` |

Money in tables: a loss is `danger-700` with a minus sign and the word "loss", a gain `success-700` with a plus sign. Colour is never the only signal.

---

## 3. Typography Rules

- **Families**: `Inter` 400/500/600 for everything (`--font-inter`, `font-sans`); `Plus Jakarta Sans` 600/700/800 for headings and big figures (`--font-jakarta`, `font-heading`). Both load through `next/font/google`. Code, hashes and addresses use the system monospace (`font-mono`).
- **Headings** (`h1`–`h4` use `font-heading` automatically): page title `text-2xl sm:text-[28px] font-bold`; panel title `text-lg font-bold`; letter-spacing `-0.02em`.
- **Figures**: stat tiles `font-heading text-[26px] font-bold`; every number is `.tabular`.
- **`.label-caps`**: 11px, Inter 600, `0.06em`, uppercase: table heads, fact labels, menu groups.
- The handwritten Caveat face from the brand kit is for marketing only; the console doesn't use it.

---

## 4. Component Stylings

- **Logo** (`components/ui/Logo`): always from `public/brand`, never redrawn or recoloured. `tone="white"` on navy. Header height 32–40px, at least 120px wide, clear space of one block around it.
- **Side menu**: `navy-900`; the white logo with the console's name under it (`label-caps`, `navy-200`); group labels `navy-300`; items `navy-100`, hover `navy-800/60`; the active item is `navy-800`, white, semibold, with a 4px `green-500` marker on its left and a `green-400` icon. The inbox count is a `green-500` pill with `navy-950` text.
- **Top bar**: white with a `mist-200` hairline; the page title in `font-heading`; the person's name and role, a navy initials avatar (10px corners) and an outlined "Sign out".
- **Bars above the top bar**: "Acting as" in `green-700` with a white "Stop acting" button; test environment in caution; a suspended company in danger.
- **Buttons** (10px corners, 44px tall, semibold):
  - Primary `bg-navy-900 text-white hover:bg-navy-800`
  - Accent `bg-green-700 text-white hover:bg-green-800`
  - Secondary `border-mist-300 bg-white hover:border-navy-900`
  - Danger `bg-danger-700 text-white`; Quiet `hover:bg-mist-100`
- **Cards** (`.card`): white, `mist-200` hairline, 16px corners, the brand shadow. Panels, tables, stat tiles and lists all use it.
- **Stat tile**: label in `label-caps`, figure in `font-heading`, an icon in a 44px tinted block (`navy-50`, or `green-50` for the headline figure).
- **Tables** (`DataTable`): a card; head row `mist-50` with `label-caps`; rows 48px, `mist-200` dividers, hover `navy-50/60`; the first cell is the row's link and turns `green-700` on hover. Phones get one card per row.
- **Tabs**: underline tabs with a `green-500` bar under the current one; filter chips are 10px-cornered, the current one `navy-900`.
- **Badges** (`StatusBadge`): pill, 12px semibold, a 6px dot; tinted backgrounds per tone.
- **Inputs**: 48px, 10px corners, `mist-300` border, `navy-900` border and a soft green halo on focus.
- **Empty and error states**: a 48px tinted icon block (`green-50` or `danger-50`), a bold title, one line, one action.
- **Progress and charts**: fills and bars in `green-500` on `mist-100` tracks; lines in `green-700`.
- **Sign-in and invite** (`AuthShell`): a navy brand panel on the left from `lg` (white logo, "Build Future Together", the block pattern from the brand's share image, a risk line), the form card on the right. Phones get the colour logo above the card.

---

## 5. Layout Principles

- **Shell**: `lg:grid-cols-[16rem_minmax(0,1fr)]`; the menu is sticky and scrolls on its own.
- **Page**: `ConsolePage`, `max-w-[84rem] px-4 sm:px-6 lg:px-8`, `pt-6 lg:pt-8`.
- **Rhythm**: `gap-6` between blocks; stat tiles in `grid-cols-1 sm:grid-cols-2 xl:grid-cols-4`; side-by-side panels from `xl`.
- Desktop first, but every screen works at 360px with no sideways scroll (tab bars scroll on their own).

---

## 6. Depth & Elevation

- Cards: `shadow-card` (`0 1px 2px` + `0 4px 16px`, navy at 6%).
- Dialogs and sheets: `shadow-lift`, over a `navy-950/50` backdrop.
- Radii: `xl 10px` (buttons, inputs, chips, icon blocks), `2xl 16px` (cards), `3xl 24px` (large panels).
- Easing: `--ease-luxe: cubic-bezier(0.22, 1, 0.36, 1)`. Respect reduced motion.

---

## 7. Do's and Don'ts

### DO
- ✅ Keep navy for structure and green for meaning (live, current, done, the next step).
- ✅ Put every table and panel in a white card on the mist canvas.
- ✅ Use `green-700` (never `green-500`) for green text and white-text buttons.
- ✅ Use the logo files as they are; white on navy.
- ✅ Keep the console's words plain and its figures tabular.

### DON'T
- ❌ A third brand colour, pure black, decorative gradients or glows.
- ❌ White text on `green-500`, or green text smaller than 24px in `green-500`.
- ❌ Text below 4.5:1 contrast.
- ❌ Stretching, recolouring or retyping the logo.
- ❌ Price tickers for private companies; the product page's "Unit value" chart is the one candlestick.
- ❌ Sample data on signed-in screens.

---

## 8. Responsive Behavior

- **Breakpoints**: `sm 640`, `md 768`, `lg 1024` (side menu appears), `xl 1280`.
- **Phone menu**: a full-height navy sheet with the same menu, from a button in the top bar; closes on `Esc` and on navigation.
- **Tables** become cards below `md`.
- **Touch targets**: 44px minimum.

---

## 9. Agent Prompt Guide

> "Build this with the Unisonex console design system in `DESIGN.md`. Mist canvas with white `.card` panels; navy (`navy-900`) for the menu, headings and primary buttons; capital green for live and current states (`green-500` shapes, `green-700` text and accent buttons). Text in `ink-900 / 700 / 500 / 400`, all at least 4.5:1. Headings in Plus Jakarta Sans, everything else in Inter; labels use `.label-caps`; numbers use `.tabular`. Buttons and inputs have 10px corners, cards 16px. Use the `Logo` component, never a redrawn mark. No black, no decorative gradients, no third colour."
