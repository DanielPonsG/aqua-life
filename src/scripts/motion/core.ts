/**
 * Núcleo compartido de animación y scroll suave de AquaLife.
 *
 * - Registra GSAP ScrollTrigger una sola vez y configura `ignoreMobileResize: true`
 *   para evitar saltos cuando la barra del navegador móvil se oculta o reaparece.
 * - Instancia Lenis como singleton global SOLO en desktop con puntero fino
 *   (`(min-width: 1024px) and (pointer: fine)`), sincronizado con `gsap.ticker` y
 *   `lagSmoothing(0)`. En móvil/touch se conserva 100 % el scroll táctil nativo sin
 *   descargar ni ejecutar Lenis.
 * - Compatible con Astro `<ClientRouter />`: mantiene Lenis vivo entre rutas, ofrece
 *   `resetScrollForNavigation()`, `lockScroll()` / `unlockScroll()` y refresco limpio
 *   de `ScrollTrigger` al cambiar de página o abrir acordeones FAQ.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({
  ignoreMobileResize: true,
});

const DESKTOP_SMOOTH_QUERY = '(min-width: 1024px) and (pointer: fine)';

let coreInitialized = false;
let activeLenis: Lenis | null = null;
const scrollLocks = new Set<string>();

export const prefersReducedMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function lockScroll(reason: string): void {
  scrollLocks.add(reason);
  document.documentElement.classList.add('is-scroll-locked');
  activeLenis?.stop();
}

export function unlockScroll(reason: string): void {
  scrollLocks.delete(reason);
  if (scrollLocks.size === 0) {
    document.documentElement.classList.remove('is-scroll-locked');
    activeLenis?.start();
  }
}

export function clearAllScrollLocks(): void {
  scrollLocks.clear();
  document.documentElement.classList.remove('is-scroll-locked');
  activeLenis?.start();
}

export function scrollToPosition(top: number, immediate = false): void {
  const reduced = prefersReducedMotion();
  if (activeLenis) {
    activeLenis.scrollTo(top, {
      immediate: immediate || reduced,
      duration: immediate || reduced ? 0 : 1.05,
    });
    return;
  }
  window.scrollTo({
    top,
    behavior: immediate || reduced ? 'auto' : 'smooth',
  });
}

export function scrollToElement(el: Element, offset = -80): void {
  const reduced = prefersReducedMotion();
  // Posición numérica para ambos caminos: si se le pasa el elemento, Lenis resta además
  // `scroll-padding-top` (global.css) y el header quedaría compensado dos veces.
  const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY + offset);
  if (activeLenis) {
    activeLenis.scrollTo(top, {
      immediate: reduced,
      duration: reduced ? 0 : 1.0,
    });
    return;
  }
  window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
}

export function resetScrollForNavigation(preserveHash = true): void {
  if (preserveHash && window.location.hash) {
    const target = document.getElementById(window.location.hash.slice(1));
    if (target) {
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 80);
      if (activeLenis) activeLenis.scrollTo(top, { immediate: true, force: true });
      else window.scrollTo({ top, behavior: 'instant' });
      return;
    }
  }
  if (activeLenis) {
    activeLenis.scrollTo(0, { immediate: true, force: true });
  } else {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

export function refreshMotion(): void {
  activeLenis?.resize();
  ScrollTrigger.refresh();
}

/** Enlaza listeners de acordeones FAQ en la página actual y devuelve su función de limpieza. */
export function bindFaqRefresh(): () => void {
  let faqRefreshTimer = 0;
  const faqItems = Array.from(document.querySelectorAll<HTMLDetailsElement>('details.faq-item'));
  const onToggle = () => {
    window.clearTimeout(faqRefreshTimer);
    faqRefreshTimer = window.setTimeout(() => refreshMotion(), 300);
  };
  faqItems.forEach((details) => details.addEventListener('toggle', onToggle));
  return () => {
    window.clearTimeout(faqRefreshTimer);
    faqItems.forEach((details) => details.removeEventListener('toggle', onToggle));
  };
}

export function initMotionCore(): void {
  if (coreInitialized) return;
  coreInitialized = true;

  if (prefersReducedMotion()) return;

  const mm = gsap.matchMedia();

  // Lenis exclusivamente en desktop con mouse/trackpad; móvil conserva scroll táctil nativo.
  mm.add(DESKTOP_SMOOTH_QUERY, () => {
    let disposed = false;
    let instance: Lenis | null = null;
    let onTick: ((time: number) => void) | null = null;

    void import('lenis').then(({ default: LenisCtor }) => {
      if (disposed || prefersReducedMotion()) return;

      instance = new LenisCtor({
        lerp: 0.095,
        smoothWheel: true,
        syncTouch: false,
        autoRaf: false,
        // Las anclas las resuelve el salto nativo con `scroll-padding-top`; si Lenis también las
        // intercepta, compite con <ClientRouter /> y resta el header dos veces.
        anchors: false,
        stopInertiaOnNavigate: true,
        respectReducedMotion: true,
      });

      activeLenis = instance;
      instance.on('scroll', ScrollTrigger.update);

      onTick = (time: number) => {
        instance?.raf(time * 1000);
      };
      gsap.ticker.add(onTick);
      gsap.ticker.lagSmoothing(0);

      if (scrollLocks.size > 0) {
        instance.stop();
      }
    });

    return () => {
      disposed = true;
      if (onTick) {
        gsap.ticker.remove(onTick);
        onTick = null;
      }
      gsap.ticker.lagSmoothing(500, 33);
      if (instance) {
        instance.destroy();
        if (activeLenis === instance) activeLenis = null;
        instance = null;
      }
    };
  });

  if (document.fonts?.ready) {
    void document.fonts.ready.then(() => {
      requestAnimationFrame(() => refreshMotion());
    });
  }
}
