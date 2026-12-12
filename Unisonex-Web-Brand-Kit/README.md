# Unisonex — Web Brand Kit v1.0

Everything a developer needs to put the Unisonex brand on the website.
Open `demo/index.html` in a browser to see it all working together.

## What's inside

| Folder / file | What it is | Where it goes |
|---|---|---|
| `head-snippet.html` | Favicons, fonts, brand CSS, page title and share preview tags | Paste inside `<head>` on every page |
| `css/unisonex-brand.css` | Colors, fonts, buttons, cards, inputs, sections as CSS variables and classes | `/css/` on the site |
| `logos/` | SVG logos (sharp at any size), plus PNG backups | `/logos/` on the site |
| `favicon/` | favicon.ico, favicon.svg, phone icons, site.webmanifest | Website **root** folder |
| `social/og-image.png` | 1200 × 630 image shown when the site link is shared | Website root, then set the URL in the snippet |
| `fonts-and-tokens/tokens.json` | All brand values in one file (for designers and apps) | Reference |
| `fonts-and-tokens/tailwind.config.js` | Same values for Tailwind CSS projects | Merge into your Tailwind config |

## Setup in 4 steps (plain HTML site)

1. Copy all files from `favicon/` into the site's root folder.
2. Copy `css/` and `logos/` folders to the site.
3. Paste `head-snippet.html` (top part) into `<head>`. Replace `https://YOUR-DOMAIN` with the real domain.
4. Use the logo in the header:
   ```html
   <img src="/logos/logo-horizontal.svg" alt="Unisonex" class="ux-logo" width="155" height="40">
   ```

## WordPress

- **Site icon:** Appearance › Customize › Site Identity › Site Icon › upload `favicon/android-chrome-512x512.png`.
- **Logo:** same screen › Logo › upload `logos/logo-horizontal.svg` (if SVG uploads are blocked, use `logos/logo-horizontal-color.png`).
- **Colors and fonts:** Appearance › Customize › Additional CSS › paste the contents of `css/unisonex-brand.css`, and add the Google Fonts link from `head-snippet.html` with a header/footer plugin.
- **Share image:** in your SEO plugin (Yoast / Rank Math) set the default social image to `social/og-image.png`.

## React / Next.js

- Put `favicon/*` and `social/og-image.png` in `/public`, logos in `/public/logos`.
- Import the CSS once: `import "@/styles/unisonex-brand.css";`
- Next.js fonts: `Plus_Jakarta_Sans({ weight: ["700","800"] })` and `Inter({ weight: ["400","500","600"] })` from `next/font/google`, then set `--ux-font-heading` / `--ux-font-body` to them.

## Colors

| Name | Hex | Use |
|---|---|---|
| Navy | `#0B1F3A` | Main brand color, headings, dark sections, primary buttons |
| Green | `#10A37F` | The "capital" block, accents, large text only |
| Green 700 | `#0B7A5F` | Green buttons with white text, small green text, links |
| Slate | `#475467` | Body text on light backgrounds |
| Slate 300 | `#B8C4D6` | Body text on navy |
| Mist | `#F5F7FA` | Light section background |
| Cream | `#FAF8F3` | Warm, friendly sections |
| Mint | `#E8F5EF` | Soft green sections |
| Line | `#E4E8EE` | Borders and dividers |

**Important:** white text on the bright green `#10A37F` is too faint for normal-size text (fails accessibility). For green buttons use **Green 700** `#0B7A5F` (class `ux-btn--accent`).

## Fonts (free, Google Fonts)

- **Plus Jakarta Sans** 700/800 — headings
- **Inter** 400/500/600 — body text, buttons, forms
- **Caveat** 700 — small handwritten notes only (class `ux-hand`), never for body text

## Ready-made classes

`ux-btn ux-btn--primary` · `ux-btn ux-btn--accent` · `ux-btn ux-btn--outline` · `ux-card` · `ux-input` · `ux-badge` · `ux-hand` · `ux-muted` · `ux-section ux-section--navy | --mist | --cream | --mint` · `ux-container` · `ux-logo` (`--sm`, `--lg`) · `ux-risk`

## Logo rules

- Header logo: 40 px tall on desktop, 32 px on mobile. Minimum 120 px wide.
- Keep empty space around the logo of at least one block (about a quarter of the logo's height).
- On navy or dark backgrounds use the `-white` files.
- Never stretch, recolor, rotate, or retype the name in another font. Always use the files.

## Trust and compliance

Every page that talks about investing should show a short risk note (class `ux-risk`), e.g.
"Investing involves risk, including loss of capital." Never promise returns.
