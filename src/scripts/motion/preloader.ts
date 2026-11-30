/**
 * Controlador funcional del Preloader «Etiqueta de planta» de AquaLife.
 *
 * - Solo corre si el micro-script inline en <head> marcó `html[data-preloader="active"]`
 *   (primera visita de la sesión en `/`, con scroll arriba y sin `prefers-reduced-motion`).
 * - Precarga recursos críticos reales: `document.fonts.ready` + decodificación de la
 *   imagen LCP del Hero (`[data-hero-poster] img`), con un timeout de seguridad de 2000 ms.
 * - Salida coreografiada por GPU (`clip-path` + `transform` + `opacity`) encadenada
 *   en solapamiento con la aparición del Bloque 1 del Hero.
 */
import gsap from 'gsap';
import { lockScroll, prefersReducedMotion, refreshMotion, unlockScroll } from './core';

const STORAGE_KEY = 'aqualife:preloaded';
const SAFETY_TIMEOUT_MS = 2000;
const MIN_VISUAL_BEAT_MS = 320;

export interface PreloaderCallbacks {
  onPrepareHero?: () => void;
  onRevealHero?: () => gsap.core.Timeline | void;
}

function waitForHeroPoster(): Promise<void> {
  const img = document.querySelector<HTMLImageElement>('[data-hero-poster] img');
  if (!img) return Promise.resolve();

  const tryDecode = (): Promise<void> =>
    typeof img.decode === 'function' ? img.decode().catch(() => undefined) : Promise.resolve();

  if (img.complete && img.naturalWidth > 0) {
    return tryDecode();
  }

  return new Promise((resolve) => {
    const finish = () => {
      void tryDecode().finally(resolve);
    };
    img.addEventListener('load', finish, { once: true });
    img.addEventListener('error', () => resolve(), { once: true });
  });
}

export function initPreloader(callbacks: PreloaderCallbacks = {}): void {
  const overlay = document.querySelector<HTMLElement>('[data-preloader-overlay]');
  const root = document.documentElement;

  if (!overlay) return;

  if (root.dataset.preloader !== 'active' || prefersReducedMotion()) {
    delete root.dataset.preloader;
    overlay.hidden = true;
    overlay.setAttribute('aria-hidden', 'true');
    return;
  }

  const lockup = overlay.querySelector<HTMLElement>('[data-preloader-lockup]');
  const fillLayer = overlay.querySelector<HTMLElement>('[data-preloader-fill]');
  const progressBar = overlay.querySelector<HTMLElement>('[data-preloader-bar]');
  const percentEl = overlay.querySelector<HTMLElement>('[data-preloader-percent]');

  // Marca que el módulo tomó el control: el respaldo inline de <head> ya no debe ocultarlo.
  root.dataset.preloaderState = 'running';
  lockScroll('preloader');
  callbacks.onPrepareHero?.();

  const state = { progress: 0 };
  const paintProgress = (): void => {
    const p = Math.min(1, Math.max(0, state.progress));
    const pct = Math.round(p * 100);
    if (fillLayer) {
      fillLayer.style.clipPath = `inset(${(100 - p * 100).toFixed(2)}% 0% 0% 0%)`;
    }
    if (progressBar) {
      progressBar.style.transform = `scaleX(${Math.max(0.02, p).toFixed(4)})`;
    }
    if (percentEl) {
      percentEl.textContent = `${String(pct).padStart(2, '0')}%`;
    }
  };
  paintProgress();

  // Avance suave mientras los recursos reales se resuelven.
  const pendingTween = gsap.to(state, {
    progress: 0.78,
    duration: 0.9,
    ease: 'power2.out',
    onUpdate: paintProgress,
  });

  const fontsReady = document.fonts?.ready
    ? document.fonts.ready.then(() => undefined).catch(() => undefined)
    : Promise.resolve();
  const posterReady = waitForHeroPoster();
  const minBeat = new Promise<void>((resolve) => window.setTimeout(resolve, MIN_VISUAL_BEAT_MS));
  const safetyTimeout = new Promise<void>((resolve) => window.setTimeout(resolve, SAFETY_TIMEOUT_MS));

  void Promise.race([Promise.all([fontsReady, posterReady, minBeat]), safetyTimeout]).then(() => {
    pendingTween.kill();

    let heroTriggered = false;
    const triggerHero = () => {
      if (heroTriggered) return;
      heroTriggered = true;
      callbacks.onRevealHero?.();
    };

    const exitTl = gsap.timeline({
      onComplete: () => {
        try {
          sessionStorage.setItem(STORAGE_KEY, '1');
        } catch {
          // Navegación privada o storage deshabilitado: continuar sin error.
        }
        delete root.dataset.preloader;
        delete root.dataset.preloaderState;
        overlay.hidden = true;
        overlay.setAttribute('aria-hidden', 'true');
        unlockScroll('preloader');
        refreshMotion();
      },
    });

    exitTl.to(state, {
      progress: 1,
      duration: 0.28,
      ease: 'power2.out',
      onUpdate: paintProgress,
    });

    if (lockup) {
      exitTl.to(
        lockup,
        {
          y: -16,
          opacity: 0,
          duration: 0.32,
          ease: 'power3.in',
          force3D: true,
        },
        '+=0.06',
      );
    }

    exitTl.to(
      overlay,
      {
        clipPath: 'inset(0% 0% 100% 0%)',
        duration: 0.72,
        ease: 'expo.inOut',
      },
      '-=0.14',
    );

    // Encadenamiento fluido: el Hero entra mientras la cortina termina de despejar el viewport.
    exitTl.add(triggerHero, '-=0.42');
    exitTl.add(() => unlockScroll('preloader'), '-=0.2');
  });
}
