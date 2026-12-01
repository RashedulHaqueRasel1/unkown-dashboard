---
name: awesome-design-md
description: >-
  Audits, extracts, generates, and validates UI designs using the DESIGN.md standard
  popularized by VoltAgent's awesome-design-md repository. Use this skill whenever
  auditing design systems, evaluating UI/UX consistency, creating DESIGN.md files,
  or aligning user interfaces with major brand design systems.
---

# Awesome DESIGN.md Skill & Audit System

Based on the [VoltAgent/awesome-design-md](https://github.com/voltagent/awesome-design-md) open-source standard for AI coding agents.

This skill equips the agent to perform comprehensive design audits and author structured, plain-text `DESIGN.md` design system specifications.

---

## 1. The Canonical 9-Section DESIGN.md Standard

Every compliant `DESIGN.md` must encompass these 9 pillars:

1. **Visual Theme & Atmosphere**: Overall mood, aesthetic philosophy, visual density, and brand identity.
2. **Color Palette & Functional Roles**: Explicit token mappings (canvas, surface, borders, ink/typography, primary brand accent, functional semantic feedback colors for success/caution/danger).
3. **Typography Rules**: Typeface selection, typographic scale, font weights, line-heights, letter spacing, and tabular numeral settings.
4. **Component Stylings**: Visual guidelines for foundational atoms (buttons, cards, inputs, badges, navigation, data metrics) across normal, hover, focus, active, and disabled states.
5. **Layout Principles**: Spacing scale (4px / 8px grid), container max-widths, whitespace philosophy, and padding density.
6. **Depth & Elevation**: Elevation layering, surface hierarchy, shadow scales, and border-based separation.
7. **Do's and Don'ts**: Concrete guardrails, design anti-patterns, and brand compliance rules.
8. **Responsive Behavior**: Breakpoints, mobile-first adaptations, touch targets, and layout collapsing.
9. **Agent Prompt Guide**: Token references and prescriptive instructions for LLM frontend generators.

---

## 2. Design System Audit Framework

When auditing a codebase or user interface against `awesome-design-md` benchmarks, evaluate across 8 critical dimensions:

| Dimension | Audit Criteria |
| :--- | :--- |
| **1. Visual Hierarchy & Cohesion** | Clear focal point, balanced contrast, distinct surface tiers, disciplined color accents without saturation overload. |
| **2. Color System & Accessibility** | WCAG 2.1 AA/AAA contrast ratios for text and UI controls (minimum 4.5:1 for normal text, 3:1 for large text / UI borders), dark/light mode balance, absence of un-semantic pure black (`#000000`). |
| **3. Typography & Micro-copy** | Strict scale adherence, optical balance with `text-wrap: balance` or `text-pretty`, tabular numerals (`font-variant-numeric: tabular-nums`) for currency and percentages, clear headings-to-body contrast. |
| **4. Spatial Rhythm & Layout** | Uniform padding and margins adhering to standard grid steps (e.g. 4px / 8px / 16px / 24px), responsive container constraints (`max-w-7xl`, etc.), and breathability without sparse emptiness. |
| **5. Component States & Polish** | Complete state handling (idle, hover, focus-visible, active, disabled), micro-interactions (e.g. custom transition easing curves like `cubic-bezier(0.22, 1, 0.36, 1)`), smooth shadow transitions (`shadow-card` to `shadow-lift`). |
| **6. Information Architecture & Density** | Clear grouping, scannable data layouts, effective use of cards, badges, and progress meters for complex data. |
| **7. Responsive & Adaptive UX** | Graceful breakpoint transitions (`sm`, `md`, `lg`, `xl`), mobile navigation drawers with body scroll locking, minimum 44px touch targets on mobile. |
| **8. Accessibility & Compliance** | Keyboard navigation (`:focus-visible`), ARIA landmarks and attributes (`role="progressbar"`, `aria-labelledby`), reduced motion queries (`@media (prefers-reduced-motion: reduce)`), semantic HTML structure. |

---

## 3. How to Audit a Project

1. **Extract Existing Tokens & Styles**: Inspect `globals.css`, Tailwind theme definitions, and base layout styles.
2. **Review Core UI Components**: Analyze primitives (buttons, inputs, cards, headings) and page layouts.
3. **Score & Categorize Findings**:
   - 🟢 **Strengths**: Exceeds standards or establishes high craftsmanship.
   - 🟡 **Opportunities / Moderate Issues**: Inconsistencies, missed micro-interactions, or minor spacing drift.
   - 🔴 **Critical Flaws**: Accessibility failures, illegible text, broken layouts, or jarring contrast problems.
4. **Deliver Structured Audit Report**:
   - Provide executive summary and design score.
   - Deliver section-by-section audit based on the 9 pillars.
   - Provide concrete, copy-pasteable Tailwind / CSS / TSX improvements.
   - Generate a canonical `DESIGN.md` file for the workspace root.
