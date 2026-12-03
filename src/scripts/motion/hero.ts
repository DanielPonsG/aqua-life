/**
 * Motor del Hero de AquaLife: el bidón se llena y se sella con el scroll.
 *
 * - Una sola línea de tiempo GSAP (duración 1 = progreso del recorrido) controlada por
 *   ScrollTrigger con `scrub`. Texto, agua, chorro, etapas, tapa y pose del bidón viven en ella,
 *   así que todo queda sincronizado y GSAP suaviza el avance.
 *   - 0,00–0,28 · Bloque 1: bidón limpio con poca agua y sin tapa.
 *   - 0,30–0,66 · Bloque 2: entra el chorro, sube el agua y se encienden las 4 etapas.
 *   - 0,70–0,84 · Bloque 3: baja la tapa, pulso y etiqueta «SELLADO».
 * - Pose por bloque: en móvil se mide el espacio libre bajo el texto de cada bloque y el bidón se
 *   escala para no taparse nunca con él (crece a medida que el texto se acorta). Se recalcula en
 *   cada `refresh` (rotación, cambio de fuente).
 * - Ambiente independiente del scroll (ola, burbujas, flotación): solo `transform`/`opacity` y en
 *   pausa cuando el Hero no está en pantalla.
 * - Entrada encadenada al Preloader (`prepareHeroForPreloader` / `playHeroIntro`).
 * - Bidón 3D (three.js) cargado bajo demanda: la misma línea de tiempo anima el objeto `fx`
 *   (llenado, chorro, tapa, sello y giro) que se le pasa al 3D. Si no hay WebGL2, con ahorro de
 *   datos o poca memoria, queda el póster SVG animado de siempre.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion, scrollToPosition } from './core';
import type { Bottle3D, BottleState } from './hero-bottle-3d';

/** Tramos de cada bloque de texto en el progreso del recorrido (entrada y salida). */
const BEATS = [
  { inStart: 0, inEnd: 0, outStart: 0.21, outEnd: 0.29 },
  { inStart: 0.34, inEnd: 0.43, outStart: 0.57, outEnd: 0.66 },
  { inStart: 0.72, inEnd: 0.82, outStart: 1.1, outEnd: 1.2 },
] as const;

/** A dónde saltan los botones 01 / 02 / 03 (progreso con cada bloque ya asentado). */
const STEP_TARGETS = [0, 0.5, 0.96];

const DESKTOP_QUERY = '(min-width: 1024px)';
/** Espacio mínimo entre el final del texto y la tapa del bidón (px). */
const TEXT_GAP = 18;

const clamp = (v: number, min: number, max: number): number => (v < min ? min : v > max ? max : v);
const smoothstep = (edge0: number, edge1: number, x: number): number => {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Opacidad aproximada de un bloque según el progreso (para accesibilidad y el indicador). */
const beatOpacity = (i: number, progress: number): number => {
  const r = BEATS[i];
  if (r.inEnd > r.inStart && progress < r.inEnd) return smoothstep(r.inStart, r.inEnd, progress);
  if (progress > r.outStart) return 1 - smoothstep(r.outStart, r.outEnd, progress);
  return 1;
};

interface Pose {
  x: number;
  scale: number;
  opacity: number;
}

/** Bajo esta fracción del tamaño completo el bidón ya no se lee: mejor que entre en el bloque siguiente. */
const MIN_BOTTLE_SCALE = 0.32;

/** Giro del bidón 3D a lo largo del recorrido: empieza en 3/4 y termina con la etiqueta de frente. */
const SPIN_START = -0.55;
const SPIN_END = Math.PI * 2 - 0.3;

/**
 * ¿Conviene el bidón 3D? Se decide sin descargar three.js. `?no3d` fuerza el póster (para probar).
 */
export function canUse3D(): boolean {
  if (new URLSearchParams(window.location.search).has('no3d')) return false;
  if (prefersReducedMotion()) return false;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return false;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4) return false;
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

let heroPreparedForIntro = false;

/** Oculta temporalmente los elementos del Bloque 1 cuando el preloader está activo. */
export function prepareHeroForPreloader(): void {
  if (prefersReducedMotion()) return;
  const section = document.querySelector<HTMLElement>('[data-hero-scrub]');
  if (!section) return;

  const introItems = section.querySelectorAll<HTMLElement>('[data-hero-intro]');
  const dock = section.querySelector<HTMLElement>('[data-hero-dock]');
  const stage = section.querySelector<HTMLElement>('[data-hero-stage]');

  heroPreparedForIntro = true;
  if (introItems.length) gsap.set(introItems, { y: 26, opacity: 0, force3D: true });
  if (dock) gsap.set(dock, { y: 14, opacity: 0, force3D: true });
  if (stage) gsap.set(stage, { y: 40, opacity: 0, force3D: true });
}

/** Dispara la entrada encadenada del Hero justo al despejarse la cortina del preloader. */
export function playHeroIntro(): gsap.core.Timeline | void {
  if (!heroPreparedForIntro) return;
  heroPreparedForIntro = false;

  const section = document.querySelector<HTMLElement>('[data-hero-scrub]');
  if (!section) return;

  const introItems = section.querySelectorAll<HTMLElement>('[data-hero-intro]');
  const dock = section.querySelector<HTMLElement>('[data-hero-dock]');
  const stage = section.querySelector<HTMLElement>('[data-hero-stage]');

  const tl = gsap.timeline();
  if (stage) {
    tl.to(
      stage,
      { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', force3D: true, clearProps: 'transform,opacity' },
      0.12,
    );
  }
  if (introItems.length) {
    tl.to(
      introItems,
      {
        y: 0,
        opacity: 1,
        duration: 0.78,
        stagger: 0.075,
        ease: 'power3.out',
        force3D: true,
        clearProps: 'transform,opacity',
      },
      0.06,
    );
  }
  if (dock) {
    tl.to(
      dock,
      { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out', force3D: true, clearProps: 'transform,opacity' },
      0.24,
    );
  }
  return tl;
}

export function initHeroMotion(): () => void {
  const section = document.querySelector<HTMLElement>('[data-hero-scrub]');
  if (!section) return () => undefined;
  if (prefersReducedMotion()) return () => undefined;

  const q = <T extends Element>(sel: string) => section.querySelector<T>(sel);
  const qa = <T extends Element>(sel: string) => Array.from(section.querySelectorAll<T>(sel));

  const stickyEl = q<HTMLElement>('[data-hero-sticky]');
  const anchor = q<HTMLElement>('[data-hero-bottle-anchor]');
  const bottle = q<HTMLElement>('[data-hero-bottle]');
  const floatEl = q<HTMLElement>('[data-bottle-float]');
  const glow = q<HTMLElement>('[data-bottle-glow]');
  const water = q<SVGGElement>('[data-bottle-water]');
  const wave = q<SVGGElement>('[data-bottle-wave]');
  const waveBack = q<SVGGElement>('[data-bottle-wave-back]');
  const stream = q<SVGGElement>('[data-bottle-stream]');
  const cap = q<SVGGElement>('[data-bottle-cap]');
  const ring = q<SVGCircleElement>('[data-bottle-ring]');
  const badge = q<SVGGElement>('[data-bottle-badge]');
  const bubbles = qa<SVGCircleElement>('[data-bottle-bubble]');
  const gaugeMarker = q<SVGGElement>('[data-bottle-gauge-marker]');
  const gaugeValue = q<SVGTextElement>('[data-bottle-gauge-value]');
  const beatsWrap = q<HTMLElement>('[data-hero-beats]');
  const beatEls = qa<HTMLElement>('[data-hero-beat]');
  const pills = qa<HTMLElement>('[data-hero-pill]');
  const pillBars = qa<HTMLElement>('[data-hero-pill-bar]');
  const stepButtons = qa<HTMLButtonElement>('[data-hero-step]');
  const progressBar = q<HTMLElement>('[data-hero-progress]');
  const scrollHint = q<HTMLElement>('[data-hero-hint]');
  const host3d = q<HTMLElement>('[data-bottle-3d]');
  const poster = q<SVGSVGElement>('[data-bottle-svg]');

  if (!anchor || !bottle || !water || !cap || !beatsWrap || beatEls.length < 3) return () => undefined;

  const levelLow = Number(bottle.dataset.levelLow ?? 338);
  const levelFull = Number(bottle.dataset.levelFull ?? 98);
  const gaugeBottom = Number(bottle.dataset.gaugeBottom ?? 362);
  const litersFormat = new Intl.NumberFormat('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  let lastLiters = '';

  // ---------------------------------------------------------------------------
  // Pose del bidón por bloque (se recalcula en cada refresh)
  // ---------------------------------------------------------------------------
  const poses: Pose[] = [
    { x: 0, scale: 1, opacity: 1 },
    { x: 0, scale: 1, opacity: 1 },
    { x: 0, scale: 1, opacity: 1 },
  ];

  const measurePoses = (): void => {
    if (window.matchMedia(DESKTOP_QUERY).matches) {
      // Escritorio: texto a la izquierda y bidón a la derecha; solo un leve acercamiento.
      poses[0] = { x: 0, scale: 0.9, opacity: 1 };
      poses[1] = { x: 0, scale: 1, opacity: 1 };
      poses[2] = { x: 0, scale: 1, opacity: 1 };
      return;
    }

    const box = anchor.getBoundingClientRect();
    const stickyBox = (stickyEl ?? section).getBoundingClientRect();
    const textTop = beatsWrap.getBoundingClientRect().top;
    if (!box.height) return;

    const pad = window.innerWidth >= 640 ? 24 : 14;
    beatEls.forEach((beat, i) => {
      const textBottom = textTop + beat.offsetHeight + TEXT_GAP;
      const fit = (box.bottom - textBottom) / box.height;
      // Pantallas bajas: en el bloque 1 no cabe; aparece (creciendo) en el bloque 2.
      const hidden = i === 0 && fit < MIN_BOTTLE_SCALE;
      const scale = hidden ? 0.6 : clamp(fit, MIN_BOTTLE_SCALE, 1);
      let x = 0;
      if (i === 0 && !hidden) {
        // Bloque 1 (el más largo): el bidón se apoya a la derecha.
        const half = (box.width * scale) / 2;
        const targetCenter = stickyBox.right - pad - half;
        x = Math.max(0, targetCenter - (box.left + box.width / 2));
      }
      poses[i] = { x, scale, opacity: hidden ? 0 : 1 };
    });
  };
  measurePoses();

  // ---------------------------------------------------------------------------
  // Línea de tiempo maestra (duración 1 = progreso del recorrido)
  // ---------------------------------------------------------------------------
  // Estado del bidón 3D: lo anima la misma línea de tiempo y se le entrega en cada actualización.
  const fx: BottleState = { fill: 0.09, stream: 0, cap: 0, seal: 0, spin: SPIN_START };
  let bottle3d: Bottle3D | null = null;

  let lastActiveBeat = 0;
  const syncUi = (progress: number): void => {
    bottle3d?.setState(fx);
    let activeIndex = 0;
    let best = -1;
    beatEls.forEach((el, i) => {
      const opacity = beatOpacity(i, progress);
      el.style.pointerEvents = opacity > 0.35 ? 'auto' : 'none';
      el.setAttribute('aria-hidden', opacity > 0.02 ? 'false' : 'true');
      el.inert = opacity <= 0.35;
      if (opacity > best) {
        best = opacity;
        activeIndex = i;
      }
    });

    // Lectura del medidor (escritorio): litros según la altura real del agua.
    if (gaugeValue) {
      const y = Number(gsap.getProperty(water, 'y'));
      const liters = clamp((20 * (gaugeBottom - y)) / (gaugeBottom - levelFull), 0, 20);
      const label = `${litersFormat.format(liters)} L`;
      if (label !== lastLiters) {
        lastLiters = label;
        gaugeValue.textContent = label;
      }
    }

    if (progressBar) progressBar.style.transform = `scaleX(${Math.max(0.06, progress).toFixed(4)})`;
    if (scrollHint) scrollHint.style.opacity = (1 - smoothstep(0.02, 0.14, progress)).toFixed(3);

    if (activeIndex !== lastActiveBeat) {
      lastActiveBeat = activeIndex;
      stepButtons.forEach((btn, i) => {
        btn.dataset.active = i === activeIndex ? 'true' : 'false';
        btn.setAttribute('aria-current', i === activeIndex ? 'step' : 'false');
      });
    }
  };

  const tl = gsap.timeline({
    paused: true,
    defaults: { ease: 'none' },
    onUpdate: () => syncUi(tl.progress()),
  });

  // Bloques de texto
  const [beat0, beat1, beat2] = beatEls;
  tl.to(beat0, { opacity: 0, y: -22, duration: 0.08, ease: 'power1.inOut' }, 0.21)
    .fromTo(beat1, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.09, ease: 'power1.inOut' }, 0.34)
    .to(beat1, { opacity: 0, y: -22, duration: 0.09, ease: 'power1.inOut' }, 0.57)
    .fromTo(
      beat2,
      { opacity: 0, y: 26 },
      { opacity: 1, y: 0, duration: 0.1, ease: 'power1.inOut', immediateRender: false },
      0.72,
    );

  // Pose del bidón: crece y se centra a medida que el texto se acorta
  tl.fromTo(
    bottle,
    {
      x: () => poses[0].x,
      scale: () => poses[0].scale,
      opacity: () => poses[0].opacity,
      transformOrigin: '50% 100%',
      force3D: true,
    },
    {
      x: () => poses[1].x,
      scale: () => poses[1].scale,
      opacity: () => poses[1].opacity,
      duration: 0.16,
      ease: 'power2.inOut',
    },
    0.22,
  ).fromTo(
    bottle,
    { x: () => poses[1].x, scale: () => poses[1].scale },
    { x: () => poses[2].x, scale: () => poses[2].scale, duration: 0.14, ease: 'power2.inOut', immediateRender: false },
    0.6,
  );

  // Llenado: chorro → nivel del agua → etapas encendidas
  if (stream) {
    tl.fromTo(stream, { opacity: 0, scaleY: 0, transformOrigin: '50% 0%' }, { opacity: 1, scaleY: 1, duration: 0.05 }, 0.28)
      .to(stream, { opacity: 0, duration: 0.04 }, 0.65);
  }
  tl.fromTo(water, { y: levelLow }, { y: levelFull, duration: 0.36, ease: 'power1.inOut' }, 0.3);
  if (gaugeMarker) {
    tl.fromTo(gaugeMarker, { y: levelLow }, { y: levelFull, duration: 0.36, ease: 'power1.inOut' }, 0.3);
  }
  pillBars.forEach((bar, i) => {
    const at = 0.34 + i * 0.075;
    tl.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 0.07 }, at);
    if (pills[i]) {
      tl.fromTo(
        pills[i],
        { borderColor: 'rgba(255, 255, 255, 0.15)' },
        { borderColor: 'rgba(43, 179, 230, 0.7)', duration: 0.02 },
        at + 0.05,
      );
    }
  });
  if (glow) {
    tl.fromTo(glow, { opacity: 0.45 }, { opacity: 0.75, duration: 0.36 }, 0.3).to(
      glow,
      { opacity: 1, scale: 1.06, duration: 0.1, ease: 'power2.out' },
      0.76,
    );
  }

  // Sellado: tapa → pulso → etiqueta
  tl.fromTo(cap, { y: -84 }, { y: 0, duration: 0.08, ease: 'back.out(1.6)' }, 0.7).fromTo(
    cap,
    { opacity: 0 },
    { opacity: 1, duration: 0.03 },
    0.7,
  );
  if (ring) {
    tl.fromTo(
      ring,
      { scale: 0.6, opacity: 0, transformOrigin: '50% 50%' },
      { scale: 1.7, opacity: 0.9, duration: 0.035, ease: 'power2.out' },
      0.775,
    ).to(ring, { opacity: 0, duration: 0.04 }, 0.81);
  }
  if (badge) {
    tl.fromTo(badge, { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.05, ease: 'power2.out' }, 0.79);
  }
  // Bidón 3D: mismos tramos que el póster SVG, más el giro que muestra la etiqueta.
  tl.fromTo(fx, { fill: 0.09 }, { fill: 1, duration: 0.36, ease: 'power1.inOut' }, 0.3)
    .fromTo(fx, { stream: 0 }, { stream: 1, duration: 0.05 }, 0.28)
    .to(fx, { stream: 0, duration: 0.04 }, 0.65)
    .fromTo(fx, { cap: 0 }, { cap: 1, duration: 0.08, ease: 'back.out(1.3)' }, 0.7)
    .fromTo(fx, { seal: 0 }, { seal: 1, duration: 0.08, ease: 'power2.out' }, 0.775)
    .fromTo(fx, { spin: SPIN_START }, { spin: SPIN_END, duration: 0.66, ease: 'power1.inOut' }, 0.18);

  // Fija la duración en 1 para que el progreso del scroll y las posiciones coincidan.
  tl.add(() => undefined, 1);

  const isDesktop = window.matchMedia(DESKTOP_QUERY).matches;
  const trigger = ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: 'bottom bottom',
    animation: tl,
    scrub: isDesktop ? 0.6 : 0.4,
    invalidateOnRefresh: true,
    onRefreshInit: measurePoses,
  });
  syncUi(trigger.progress);

  // Salida suave hacia FactsStrip (solo GPU).
  const exitTween = stickyEl
    ? gsap.to(stickyEl, {
        scale: 0.985,
        opacity: 0.84,
        ease: 'none',
        force3D: true,
        scrollTrigger: { trigger: section, start: 'bottom bottom', end: 'bottom top', scrub: 0.6 },
      })
    : null;

  // ---------------------------------------------------------------------------
  // Ambiente (independiente del scroll)
  // ---------------------------------------------------------------------------
  const ambient: gsap.core.Animation[] = [];
  if (wave) ambient.push(gsap.fromTo(wave, { x: 0 }, { x: 120, duration: 3.4, repeat: -1, ease: 'none' }));
  if (waveBack) ambient.push(gsap.fromTo(waveBack, { x: 0 }, { x: -120, duration: 5, repeat: -1, ease: 'none' }));
  if (floatEl) {
    ambient.push(gsap.to(floatEl, { y: -6, duration: 2.6, repeat: -1, yoyo: true, ease: 'sine.inOut', force3D: true }));
  }
  bubbles.forEach((bubble, i) => {
    const rise = Math.max(20, Number(bubble.getAttribute('cy') ?? 100) - 10);
    const duration = 2.2 + (i % 3) * 0.6;
    const bubbleTl = gsap.timeline({ repeat: -1, delay: i * 0.45 });
    bubbleTl
      .fromTo(bubble, { y: 0 }, { y: -rise, duration, ease: 'power1.in' }, 0)
      .fromTo(bubble, { opacity: 0 }, { opacity: 0.75, duration: duration * 0.2 }, 0)
      .to(bubble, { opacity: 0, duration: duration * 0.2 }, duration * 0.8);
    ambient.push(bubbleTl);
  });

  let heroVisible = true;
  const syncActivity = (): void => {
    const running = heroVisible && !document.hidden;
    ambient.forEach((anim) => (running ? anim.resume() : anim.pause()));
    bottle3d?.setActive(running);
  };
  const observer = new IntersectionObserver((entries) => {
    heroVisible = entries[0]?.isIntersecting ?? true;
    syncActivity();
  });
  observer.observe(section);
  document.addEventListener('visibilitychange', syncActivity);

  // ---------------------------------------------------------------------------
  // Bidón 3D bajo demanda (después del primer pintado; el LCP sigue siendo el <h1>)
  // ---------------------------------------------------------------------------
  let cancelled = false;
  const start3D = async (): Promise<void> => {
    if (!host3d || !poster || !canUse3D()) return;
    const { createBottle3D } = await import('./hero-bottle-3d');
    if (cancelled) return;
    const desktop = window.matchMedia(`${DESKTOP_QUERY} and (pointer: fine)`).matches;
    const instance = createBottle3D(host3d, { desktop });
    bottle3d = instance;
    instance.setState(fx);
    await instance.ready;
    if (cancelled) return;
    syncActivity();
    section.dataset.bottle3d = 'on';
    gsap.to(host3d, { opacity: 1, duration: 0.9, ease: 'power2.out' });
    gsap.to(poster, { opacity: 0, duration: 0.7, ease: 'power2.out' });
  };
  const idle =
    window.requestIdleCallback?.bind(window) ??
    ((cb: () => void) => window.setTimeout(cb, 300) as unknown as number);
  const cancelIdle = window.cancelIdleCallback?.bind(window) ?? window.clearTimeout.bind(window);
  const idleHandle = idle(
    () => {
      start3D().catch((error: unknown) => {
        console.error('[AquaLife] No se pudo iniciar el bidón 3D; queda el póster SVG.', error);
        bottle3d?.dispose();
        bottle3d = null;
      });
    },
    { timeout: 1800 },
  );

  // ---------------------------------------------------------------------------
  // Botones 01 / 02 / 03
  // ---------------------------------------------------------------------------
  const stepHandlers = stepButtons.map((btn, i) => {
    const handler = () => {
      const y = trigger.start + (trigger.end - trigger.start) * STEP_TARGETS[i];
      scrollToPosition(y);
    };
    btn.addEventListener('click', handler);
    return { btn, handler };
  });

  return () => {
    heroPreparedForIntro = false;
    cancelled = true;
    cancelIdle(idleHandle);
    bottle3d?.dispose();
    bottle3d = null;
    document.removeEventListener('visibilitychange', syncActivity);
    stepHandlers.forEach(({ btn, handler }) => btn.removeEventListener('click', handler));
    observer.disconnect();
    ambient.forEach((anim) => anim.kill());
    trigger.kill();
    tl.kill();
    exitTween?.scrollTrigger?.kill();
    exitTween?.kill();
    if (stickyEl) gsap.set(stickyEl, { clearProps: 'transform,opacity' });
  };
}
