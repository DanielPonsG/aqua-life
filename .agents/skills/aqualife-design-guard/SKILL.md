---
name: aqualife-design-guard
description: >-
  Use when designing, modifying, or reviewing UI components, sections, styles, or copy
  in the AquaLife Astro project to enforce the «Etiqueta de planta» design system,
  WCAG 2.2 AA accessibility, progressive enhancement, and Astro base-path conventions.
---

# AquaLife Design & Conventions Guard

Follow this checklist whenever editing components, styles, or data in AquaLife.

## 1. Color & Visual System («Etiqueta de planta» · Light & Dark)
- Use semantic palette tokens defined in `src/styles/global.css` (`@theme` + `html[data-theme='dark']`): adaptive `bg`, `surface`, `elevated`, `line`, `line-strong`, `fg`, `fg-muted`, `brand`, `accent`, `wa`, `wa-text`, `chip-active-bg`, `chip-active-fg`; fixed dark bands `hero` (`#061d2f`), `ink` (`#0a1f2e`), `ink-soft` (`#1d3647`), `fg-inverse-muted` (`#a9bccb`), `cap` (`#2bb3e6`).
- Never hardcode `bg-white` or `text-ink` on adaptive light/dark sections; use `bg-elevated`/`bg-bg`, `text-fg`, and `text-accent`.
- **Green (`wa` / `wa-text`) is strictly reserved for WhatsApp actions.** Never use it for generic badges, status tags, or decorative accents.
- **Cap cyan (`cap` / `#2bb3e6`) is only allowed on dark surfaces (`ink` / `hero`) or as decorative fills**, never as body text on light white/surface (fails WCAG contrast).
- Keep surfaces clinical and crisp: `rounded-label` (6 px) for controls, `rounded-card` (10 px) with `.photo-frame` / `.product-card` / `.surface-card` for cards and photos (1 px crisp borders + subtle layered optical shadows, never heavy drop shadows).
- Type: Funnel Display (headings, weight 600) + Funnel Sans (text). No uppercase eyebrow/kicker above headings; `.water-light` + `.water-caustics` (dual-layer seamless loop) and `<WaterSeam />` are reserved for the dark aquatic bands (Hero, process, footer). See `DESIGN.md`.

## 2. Routing, Data & Copy Invariants
- Wrap every internal route and `/public` asset path with `url()` from `src/lib/url.ts` (site lives under `/aqua-life/`).
- Keep trailing slashes (`url('/productos/')`, `trailingSlash: 'always'`).
- Read all business data (prices, hours, cutoff, communes, steps) from `src/data/` — never hardcode prices or phone numbers in components.
- Generate all WhatsApp URLs exclusively through `src/lib/whatsapp.ts` (`waLink`, `orderMessage`, `productInquiryWaLink`, `otherCommuneWaLink`, `companyInquiryMessage`); links to the order form via `orderFormHref()` in `src/lib/order.ts`.
- Never claim certifications, sanitary resolutions, or customer counts not backed by `PRODUCT.md`.

## 3. Accessibility, Motion & Performance
- Touch targets >= 48 px (`min-h-12` or `min-h-11` for secondary controls).
- Animate GPU properties only (`transform`, `opacity`, `clip-path`, SVG `stroke-dashoffset`); avoid CSS/SVG blur filters on animated nodes.
- Respect `prefers-reduced-motion: reduce` and keep all core content/forms usable with zero JS.
- Use `<Photo>` (`avif` + `webp`, fallback `webp`) with `priority` only on the page LCP image.

## 4. Verification Gate
Run before finishing any change:
```sh
npx astro check && npm test && npm run build
```
Then visually verify `390 px`, `768 px`, and `1440 px` with zero horizontal overflow and zero console errors.
