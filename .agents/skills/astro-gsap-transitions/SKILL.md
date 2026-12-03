---
name: astro-gsap-transitions
description: >-
  Use when adding or modifying GSAP ScrollTrigger animations, Lenis smooth scroll,
  SVG motion graphics, or interactive scripts in an Astro 7 project using ClientRouter
  View Transitions so page swaps never leak ScrollTriggers, listeners, or memory.
---

# Astro 7 ClientRouter + GSAP + Lenis Lifecycle Guide

## Architecture Rules

1. **Single Global Lenis Instance:**
   - Keep `Lenis` instantiated once globally in `src/scripts/motion/core.ts` strictly inside `gsap.matchMedia()` for `(min-width: 1024px) and (pointer: fine)` via dynamic `import('lenis')` so mobile never downloads it.
   - Never destroy and recreate Lenis on route transitions; use `lockScroll` / `resetScrollForNavigation` / `refreshMotion`.

2. **Deterministic Cleanup Pattern (`() => void`):**
   - Every page-scoped initializer (`initHeroMotion`, `initSectionMotion`, `initPurificationTubes`, `initCoverageMap`, `initOrderFormsOnPage`, `initCompanyForms`, `initCutoffBadges`, and the 3D bottle's `dispose()`) MUST return a teardown callback `() => void`.
   - Wrap all GSAP tweens/timelines inside `gsap.context(...)` and `gsap.matchMedia()`, disconnect `IntersectionObserver`s, clear intervals/timers, and remove DOM listeners inside the returned teardown.
   - Register every teardown through `registerPageCleanup(fn)` in `src/scripts/motion/router.ts`.

3. **Astro Lifecycle Hooks (`src/scripts/motion/router.ts`):**
   - `astro:before-preparation`: wrap `event.loader` to play exit transition (crossfade or `#061D2F` curtain) concurrently with page fetch; show slow-network progress bar only after ~190 ms.
   - `astro:before-swap`: increment monotonic `navigationSeq`, execute all registered page teardowns, and run `ScrollTrigger.getAll().forEach(st => st.kill())`.
   - `astro:after-swap`: clear scroll locks, reset scroll to top/hash (unless history traversal), and play entry reveal.
   - `astro:page-load`: dynamically import only modules present in the active DOM (checking `seq === navigationSeq` after each `await` to prevent fast-click race conditions), then call `refreshMotion()`.

4. **ScrollTrigger Gotchas:**
   - Configure `ScrollTrigger.config({ ignoreMobileResize: true })` and avoid `limitCallbacks: true`.
   - Persistent state toggles after the Hero (`Header` dark→light, `WhatsAppFloat`) MUST set `end: 'max'` so rapid scrolling or anchor jumps never miss `onEnter`.

5. **Validation:**
   - Navigate 8–10 times across all routes (`/` → `/productos/` → `/reparto/` → `/proceso/` → `/`) and confirm `ScrollTrigger.getAll().length` stays bounded, interactive forms remain responsive, and heap memory does not grow monotonically.
