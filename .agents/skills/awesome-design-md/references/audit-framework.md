# DESIGN.md Audit Framework & Benchmark Criteria

This document provides granular audit rules and inspiration benchmarks derived from curated design systems in the [VoltAgent/awesome-design-md](https://github.com/voltagent/awesome-design-md) repository.

---

## Benchmark Design Philosophies

- **Fintech & Institutional Trust (e.g. Stripe, Mercury, Brex, Ramp)**:
  - Palette: Deep midnight/navy tones, warm parchment/sand neutrals, warm metallic accents (gold/brass), clean forest/emerald greens for positive yield.
  - Atmosphere: Unflinching precision, conservative yet modern, mathematical accuracy in spacing and financial tables.
- **Developer Minimalist (e.g. Linear, Vercel, Supabase)**:
  - Palette: Monochromatic canvas, high-contrast typography, sharp borders (1px solid), neon or sub-pixel accents.
  - Atmosphere: Ultra-responsive, dense information display, crisp keyboard-first interactions.
- **Editorial & Modern Luxury (e.g. Apple, Notion, Craft)**:
  - Palette: Warm ivory/off-white canvas, balanced ink greys, subtle glassmorphism and backdrop blurs.
  - Atmosphere: Editorial typography, generous whitespace, silky easing curves (`cubic-bezier(0.22, 1, 0.36, 1)`).

---

## Detailed Audit Checklist

### 1. Typography & Readability
- [ ] Are headings rendered with balanced wrapping (`text-wrap: balance`) to avoid single-word orphans?
- [ ] Is body copy capped at optimal readable line-length (45-75 characters, `max-w-xl` to `max-w-prose`)?
- [ ] Are numbers, currency amounts, and tabular data using `font-variant-numeric: tabular-nums` to prevent layout jitter when values update?
- [ ] Is there sufficient contrast between body text (`ink-700` / `ink-500`) and the canvas?

### 2. Component Micro-interactions & States
- [ ] Do interactive elements (buttons, links, cards) have explicit hover, active, and focus-visible states?
- [ ] Are elevation shifts smooth (`duration-300` to `duration-500` with custom ease)?
- [ ] Are clickable card patterns using stretched link overlays (`after:absolute after:inset-0`) so nested links/badges don't break semantic nesting?

### 3. Contrast & Accessibility (WCAG 2.1 AA)
- [ ] Normal text contrast >= 4.5:1 against its background.
- [ ] Large text (>= 18pt or 14pt bold) >= 3:1.
- [ ] UI components and graphical objects (borders, icons) >= 3:1.
- [ ] Reduced motion support implemented via `@media (prefers-reduced-motion: reduce)`.

### 4. Spacing, Rhythm & Elevation
- [ ] Are padding and margins aligned to a coherent rhythm (e.g., 4px, 8px, 12px, 16px, 24px, 32px, 48px, 64px)?
- [ ] Are surface shadows layered with multi-tier ambient + direct shadows rather than harsh single-drop shadows?
- [ ] Does dark-mode or dark-band styling maintain visual comfort without pitch-black pure contrast?
