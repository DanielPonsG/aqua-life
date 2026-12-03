/**
 * Orquestador único del ciclo de vida de Astro `<ClientRouter />` + GSAP + Lenis.
 *
 * Responsabilidades:
 * 1. Transición híbrida fluida entre rutas:
 *    - Crossfade editorial rápido (~240 ms) entre páginas claras (Productos ↔ Proceso ↔ Reparto).
 *    - Cortina GPU `#061D2F` (~380 ms) al cruzar hacia o desde el Hero oscuro (`/`).
 *    - Micro-barra `#2BB3E6` si una navegación en red lenta excede 200 ms.
 * 2. Limpieza determinista en `astro:before-swap` (ScrollTriggers, matchMedia, observers,
 *    canvas, timelines y menú móvil) para certificar 0 fugas de memoria.
 * 3. Arranque code-split en `astro:page-load` (solo carga `hero.ts`, `purification.ts`,
 *    `coverage-map.ts` u `order-form.ts` cuando el módulo existe en la página actual).
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  bindFaqRefresh,
  clearAllScrollLocks,
  initMotionCore,
  lockScroll,
  prefersReducedMotion,
  refreshMotion,
  resetScrollForNavigation,
  unlockScroll,
} from './core';
import { initSectionMotion } from './sections';
import { initThemeToggle } from '../theme';

type CleanupFn = () => void;

let routerBound = false;
let isFirstLoad = true;
let navigationSeq = 0;
let activeTransitionMode: 'none' | 'crossfade' | 'curtain' = 'none';
let isHistoryTraversal = false;
let progressDelayTimer = 0;
let progressTween: gsap.core.Tween | null = null;
const pageCleanups: CleanupFn[] = [];

export function registerPageCleanup(fn: CleanupFn): void {
  pageCleanups.push(fn);
}

function runPageCleanups(): void {
  while (pageCleanups.length > 0) {
    const fn = pageCleanups.pop();
    try {
      fn?.();
    } catch {
      // Continuar limpiando el resto de recursos aunque un teardown falle.
    }
  }
  ScrollTrigger.getAll().forEach((st) => st.kill());
}

function normalizePath(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/';
}

function isHomePath(pathname: string): boolean {
  const base = normalizePath(import.meta.env.BASE_URL || '/');
  const norm = normalizePath(pathname);
  return norm === base || norm === '/';
}

function startSlowProgressBar(): void {
  const track = document.querySelector<HTMLElement>('[data-nav-progress-track]');
  const bar = document.querySelector<HTMLElement>('[data-nav-progress-bar]');
  if (!track || !bar) return;

  window.clearTimeout(progressDelayTimer);
  progressTween?.kill();

  progressDelayTimer = window.setTimeout(() => {
    track.style.opacity = '1';
    gsap.set(bar, { scaleX: 0.08, force3D: true });
    progressTween = gsap.to(bar, {
      scaleX: 0.82,
      duration: 1.6,
      ease: 'power2.out',
      force3D: true,
    });
  }, 190);
}

function finishSlowProgressBar(): void {
  const track = document.querySelector<HTMLElement>('[data-nav-progress-track]');
  const bar = document.querySelector<HTMLElement>('[data-nav-progress-bar]');
  window.clearTimeout(progressDelayTimer);
  progressTween?.kill();
  progressTween = null;

  if (!track || !bar) return;
  if (track.style.opacity === '1') {
    gsap.to(bar, {
      scaleX: 1,
      duration: 0.18,
      ease: 'power2.out',
      force3D: true,
      onComplete: () => {
        track.style.opacity = '0';
        window.setTimeout(() => gsap.set(bar, { scaleX: 0 }), 160);
      },
    });
  } else {
    gsap.set(bar, { scaleX: 0 });
  }
}

function animateCurtainIn(): Promise<void> {
  const curtain = document.querySelector<HTMLElement>('[data-nav-curtain]');
  const mark = document.querySelector<HTMLElement>('[data-nav-curtain-mark]');
  if (!curtain) return Promise.resolve();

  gsap.killTweensOf([curtain, mark].filter(Boolean));
  gsap.set(curtain, { visibility: 'visible', clipPath: 'inset(100% 0% 0% 0%)' });
  if (mark) gsap.set(mark, { opacity: 0, y: 12, force3D: true });

  return new Promise((resolve) => {
    const tl = gsap.timeline({ onComplete: resolve });
    tl.to(curtain, {
      clipPath: 'inset(0% 0% 0% 0%)',
      duration: 0.34,
      ease: 'expo.inOut',
    });
    if (mark) {
      tl.to(
        mark,
        {
          opacity: 1,
          y: 0,
          duration: 0.22,
          ease: 'power3.out',
          force3D: true,
        },
        '-=0.14',
      );
    }
  });
}

function animateCurtainOut(): void {
  const curtain = document.querySelector<HTMLElement>('[data-nav-curtain]');
  const mark = document.querySelector<HTMLElement>('[data-nav-curtain-mark]');
  if (!curtain) return;

  gsap.killTweensOf([curtain, mark].filter(Boolean));
  const tl = gsap.timeline({
    onComplete: () => {
      gsap.set(curtain, { visibility: 'hidden', clipPath: 'inset(100% 0% 0% 0%)' });
      if (mark) gsap.set(mark, { opacity: 0, y: 0 });
    },
  });

  if (mark) {
    tl.to(mark, {
      opacity: 0,
      y: -10,
      duration: 0.16,
      ease: 'power2.in',
      force3D: true,
    });
  }

  tl.to(
    curtain,
    {
      clipPath: 'inset(0% 0% 100% 0%)',
      duration: 0.44,
      ease: 'expo.out',
    },
    mark ? '-=0.06' : 0,
  );
}

function animateMainOut(): Promise<void> {
  const main = document.getElementById('contenido');
  if (!main) return Promise.resolve();
  gsap.killTweensOf(main);
  return new Promise((resolve) => {
    gsap.to(main, {
      opacity: 0,
      y: -10,
      duration: 0.16,
      ease: 'power2.in',
      force3D: true,
      onComplete: resolve,
    });
  });
}

function animateMainIn(): void {
  const main = document.getElementById('contenido');
  if (!main) return;
  gsap.killTweensOf(main);
  gsap.fromTo(
    main,
    { opacity: 0, y: 14, force3D: true },
    {
      opacity: 1,
      y: 0,
      duration: 0.34,
      ease: 'expo.out',
      force3D: true,
      clearProps: 'transform,opacity',
    },
  );
}

function bindMobileMenu(): CleanupFn {
  const menu = document.getElementById('menu-movil');
  if (!menu) return () => undefined;

  const popoverMenu = menu as HTMLElement & { hidePopover?: () => void };
  const supportsPopover = 'popover' in HTMLElement.prototype;
  const openers = Array.from(document.querySelectorAll<HTMLButtonElement>('[popovertarget="menu-movil"]'));
  const mainOpener = openers.find((btn) => !btn.hasAttribute('popovertargetaction'));
  let open = false;

  const setInert = (on: boolean) => {
    for (const el of document.body.children) {
      if (el !== menu && el.tagName !== 'SCRIPT') (el as HTMLElement).inert = on;
    }
  };
  const onOpened = () => {
    open = true;
    setInert(true);
    lockScroll('menu');
    menu.querySelector<HTMLElement>('a[href]')?.focus();
  };
  // Se quita `inert` antes de cerrar para que el foco pueda volver al botón del menú.
  const onClosing = () => {
    open = false;
    setInert(false);
    unlockScroll('menu');
  };

  // Respaldo sin Popover API (p. ej. Safari de iOS 16): la clase `is-open` muestra el menú.
  const setFallbackOpen = (next: boolean) => {
    if (next === open) return;
    if (next) {
      menu.classList.add('is-open');
      onOpened();
    } else {
      onClosing();
      menu.classList.remove('is-open');
      mainOpener?.focus();
    }
  };

  const close = () => {
    if (!open) return;
    if (supportsPopover) {
      try {
        popoverMenu.hidePopover?.();
      } catch {
        // Ignorar si el navegador ya desmontó el popover.
      }
    } else {
      setFallbackOpen(false);
    }
  };

  const onBeforeToggle = (event: Event) => {
    if ((event as ToggleEvent).newState === 'closed') onClosing();
  };
  const onToggle = (event: Event) => {
    if ((event as ToggleEvent).newState === 'open') onOpened();
  };
  const onOpenerClick = (event: Event) => {
    const action = (event.currentTarget as HTMLElement).getAttribute('popovertargetaction');
    setFallbackOpen(action === 'hide' ? false : action === 'show' ? true : !open);
  };
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && open) setFallbackOpen(false);
  };

  // Si el menú queda abierto al pasar a tablet/desktop (rotación), se cierra: ahí está oculto.
  const desktopQuery = window.matchMedia('(min-width: 768px)');
  const onBreakpoint = (event: MediaQueryListEvent) => {
    if (event.matches) close();
  };

  if (supportsPopover) {
    menu.addEventListener('beforetoggle', onBeforeToggle);
    menu.addEventListener('toggle', onToggle);
  } else {
    openers.forEach((btn) => btn.addEventListener('click', onOpenerClick));
    document.addEventListener('keydown', onKeydown);
  }
  desktopQuery.addEventListener('change', onBreakpoint);

  return () => {
    menu.removeEventListener('beforetoggle', onBeforeToggle);
    menu.removeEventListener('toggle', onToggle);
    openers.forEach((btn) => btn.removeEventListener('click', onOpenerClick));
    document.removeEventListener('keydown', onKeydown);
    desktopQuery.removeEventListener('change', onBreakpoint);
    if (supportsPopover && menu.matches(':popover-open')) {
      try {
        popoverMenu.hidePopover?.();
      } catch {
        // Ignorar si el navegador ya desmontó el popover.
      }
    }
    menu.classList.remove('is-open');
    setInert(false);
    unlockScroll('menu');
  };
}

/** Cierra el menú móvil si está abierto (Popover API o respaldo con `is-open`). */
function closeMobileMenu(): void {
  const menu = document.getElementById('menu-movil') as (HTMLElement & { hidePopover?: () => void }) | null;
  if (!menu) return;
  try {
    if (menu.matches(':popover-open')) menu.hidePopover?.();
  } catch {
    // Navegador sin Popover API: se usa el respaldo de abajo.
  }
  if (menu.classList.contains('is-open')) {
    menu.classList.remove('is-open');
    for (const el of document.body.children) (el as HTMLElement).inert = false;
    unlockScroll('menu');
  }
}

function hidePreloaderOverlay(): void {
  delete document.documentElement.dataset.preloader;
  const overlay = document.querySelector<HTMLElement>('[data-preloader-overlay]');
  if (overlay) {
    overlay.hidden = true;
    overlay.setAttribute('aria-hidden', 'true');
  }
}

/**
 * Monta un módulo aislado: si su import o su init fallan (red, bloqueador, despliegue nuevo),
 * se registra el error y los módulos siguientes igual se montan.
 */
async function mountStep(name: string, step: () => Promise<void> | void): Promise<void> {
  try {
    await step();
  } catch (error) {
    console.error(`[AquaLife] No se pudo iniciar «${name}».`, error);
  }
}

async function mountCurrentPage(seq: number, coldInitialLoad: boolean): Promise<void> {
  const stale = () => seq !== navigationSeq;

  await mountStep('motion-core', () => {
    initMotionCore();
    registerPageCleanup(initThemeToggle());
    registerPageCleanup(bindMobileMenu());
    registerPageCleanup(bindFaqRefresh());
  });

  // 1. Hero + Preloader (solo en portada `/`)
  if (document.querySelector('[data-hero-scrub]')) {
    await mountStep('hero', async () => {
      try {
        const [{ initHeroMotion, playHeroIntro, prepareHeroForPreloader }, { initPreloader }] = await Promise.all([
          import('./hero'),
          import('./preloader'),
        ]);
        if (stale()) return;

        registerPageCleanup(initHeroMotion());

        if (coldInitialLoad && document.documentElement.dataset.preloader === 'active') {
          initPreloader({
            onPrepareHero: prepareHeroForPreloader,
            onRevealHero: playHeroIntro,
          });
        } else {
          // Asegurar que el preloader nunca aparezca en navegaciones internas de ClientRouter.
          hidePreloaderOverlay();
        }
      } catch (error) {
        // Sin el módulo del Hero no hay quien cierre el preloader: se oculta aquí.
        hidePreloaderOverlay();
        throw error;
      }
    });
  }
  if (stale()) return;

  // 2. Coreografía de secciones, Header adaptativo y barra WhatsApp móvil
  await mountStep('sections', () => {
    registerPageCleanup(initSectionMotion());
  });

  // 3. Probetas del proceso de purificación (code-split)
  if (document.querySelector('[data-purification-tubes]')) {
    await mountStep('purification-tubes', async () => {
      const { initPurificationTubes } = await import('./purification-tubes');
      if (!stale()) registerPageCleanup(initPurificationTubes());
    });
  }
  if (stale()) return;

  // 4. Mapa esquemático interactivo de cobertura (code-split)
  if (document.querySelector('[data-coverage-map]')) {
    await mountStep('coverage-map', async () => {
      const { initCoverageMap } = await import('./coverage-map');
      if (!stale()) registerPageCleanup(initCoverageMap());
    });
  }
  if (stale()) return;

  // 5. Formulario «Arma tu pedido» y calculadora de consumo (code-split)
  if (document.querySelector('[data-order-form], [data-water-calc]')) {
    await mountStep('order-form', async () => {
      const { initOrderFormsOnPage } = await import('../order-form');
      if (!stale()) registerPageCleanup(initOrderFormsOnPage());
    });
  }
  if (stale()) return;

  // 5b. Formulario «Solicitar convenio» de /empresas/ (code-split)
  if (document.querySelector('[data-company-form]')) {
    await mountStep('company-form', async () => {
      const { initCompanyForms } = await import('../company-form');
      if (!stale()) registerPageCleanup(initCompanyForms());
    });
  }
  if (stale()) return;

  // 6. Indicador vivo de hora de corte en horario de Chile (code-split)
  if (document.querySelector('[data-cutoff-live]')) {
    await mountStep('cutoff-badge', async () => {
      const { initCutoffBadges } = await import('../cutoff-badge');
      if (!stale()) registerPageCleanup(initCutoffBadges());
    });
  }

  if (stale()) return;
  requestAnimationFrame(() => {
    if (seq !== navigationSeq) return;
    // Carga directa con ancla (p. ej. /productos/?producto=…#pedido abierto en otra pestaña):
    // el salto nativo es suave (`scroll-behavior: smooth`) y Lenis lo corta al iniciarse,
    // así que se repite aquí, ya con el contenido montado.
    if (coldInitialLoad && window.location.hash) resetScrollForNavigation(true);
    refreshMotion();
  });
}

export function initClientMotionRouter(): void {
  if (routerBound) return;
  routerBound = true;

  // 1. Antes de buscar la nueva página: dispara transición de salida híbrida.
  document.addEventListener('astro:before-preparation', (rawEvent) => {
    const event = rawEvent as Event & {
      from: URL;
      to: URL;
      navigationType?: string;
      loader: () => Promise<void>;
    };

    // Si solo cambia el hash dentro de la misma página, dejar fluir el ancla sin cortina.
    if (
      event.from &&
      event.to &&
      normalizePath(event.from.pathname) === normalizePath(event.to.pathname)
    ) {
      activeTransitionMode = 'none';
      return;
    }

    isHistoryTraversal = event.navigationType === 'traverse';
    // El menú móvil vive en la capa superior: si sigue abierto taparía la cortina de transición.
    closeMobileMenu();
    startSlowProgressBar();

    if (prefersReducedMotion()) {
      activeTransitionMode = 'none';
      return;
    }

    const crossesHero = isHomePath(event.from.pathname) !== isHomePath(event.to.pathname);
    activeTransitionMode = crossesHero ? 'curtain' : 'crossfade';
    lockScroll('nav');

    const originalLoader = event.loader;
    event.loader = async () => {
      const exitAnim = activeTransitionMode === 'curtain' ? animateCurtainIn() : animateMainOut();
      await Promise.all([originalLoader(), exitAnim]);
    };
  });

  // 2. Justo antes de intercambiar el DOM: destruir todos los ScrollTriggers y listeners.
  document.addEventListener('astro:before-swap', () => {
    navigationSeq++;
    runPageCleanups();
  });

  // 3. Inmediatamente después de insertar el nuevo DOM: ajustar scroll y revelar entrada.
  document.addEventListener('astro:after-swap', () => {
    finishSlowProgressBar();
    clearAllScrollLocks();

    if (!isHistoryTraversal) {
      resetScrollForNavigation(true);
    }

    if (!prefersReducedMotion()) {
      if (activeTransitionMode === 'curtain') {
        animateCurtainOut();
      } else if (activeTransitionMode === 'crossfade') {
        animateMainIn();
      }
    }
    activeTransitionMode = 'none';
  });

  // 4. Al terminar la carga (tanto carga inicial fría como cada navegación cliente).
  document.addEventListener('astro:page-load', () => {
    const seq = ++navigationSeq;
    const cold = isFirstLoad;
    isFirstLoad = false;
    void mountCurrentPage(seq, cold);
  });
}
