---
name: aqualife-design-guard
description: >-
  Use when designing, modifying, or reviewing UI components, sections, styles, or copy
  in the AquaLife Astro project to enforce the «Etiqueta de planta» design system,
  WCAG 2.2 AA accessibility, progressive enhancement, and Astro base-path conventions.
---

# AquaLife Design & Conventions Guard

Follow this checklist whenever editing components, styles, or data in AquaLife.

## 1. Color & Visual System («Etiqueta de planta»)
- Use only palette tokens defined in `src/styles/global.css` (`@theme`): `bg` (`#ffffff`), `surface` (`#eef6fb`), `line` (`#d3e3ee`), `hero` (`#061d2f`), `ink` (`#0a1f2e`), `ink-soft` (`#1d3647`), `fg-muted` (`#4a5b68`), `fg-inverse-muted` (`#a9bccb`), `brand` (`#0757a8`), `cap` (`#2bb3e6`), `wa` (`#0e7a5f`).
- **Green (`wa` / `#0e7a5f`) is strictly reserved for WhatsApp actions.** Never use it for generic badges, status tags, or decorative accents.
- **Cap cyan (`cap` / `#2bb3e6`) is only allowed on dark surfaces (`ink` / `hero`) or as decorative fills**, never as body text on white/surface (fails WCAG contrast).
- Keep surfaces clinical and crisp: `rounded-label` (6 px), 1 px `line` dividers, `rule-perforated`, no glassmorphism, no heavy drop shadows.

## 2. Routing, Data & Copy Invariants
- Wrap every internal route and `/public` asset path with `url()` from `src/lib/url.ts` (site lives under `/aqua-life/`).
- Keep trailing slashes (`url('/productos/')`, `trailingSlash: 'always'`).
- Read all business data (prices, hours, cutoff, communes, steps) from `src/data/` — never hardcode prices or phone numbers in components.
- Generate all WhatsApp URLs exclusively through `src/lib/whatsapp.ts` (`waLink`, `orderMessage`, `productInquiryWaLink`, `otherCommuneWaLink`); links to the order form via `orderFormHref()` in `src/lib/order.ts`.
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
