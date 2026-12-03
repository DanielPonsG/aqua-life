/**
 * Motion graphics del proceso de purificación (`PurificationTubes.astro`).
 *
 * - Reproducción autónoma en bucle continuo al entrar en pantalla (`IntersectionObserver`),
 *   para que el visitante aprecie TODO el flujo `01 Filtros → 02 Ósmosis → 03 Luz UV →
 *   04 Ozono y sello` sin depender del scroll ni perder de vista los recipientes.
 * - Incluye pulsos luminosos por los conductos entre etapas, menisco de agua vivo,
 *   burbujas de ozono estrictamente dentro del agua, selección directa por etapa y botón
 *   Pausar / Reproducir.
 * - Se pausa automáticamente fuera de pantalla o con pestaña inactiva; respeta
 *   `prefers-reduced-motion` (deja el estado final limpio) y limpia todo para `<ClientRouter />`.
 */
import gsap from 'gsap';
import { prefersReducedMotion } from './core';

const STEP_DUR = 2.8; // duración de cada etapa en segundos
const GAP_DUR = 0.45; // pulso de tránsito por el conducto entre etapas
const HOLD_DUR = 2.1; // pausa de lectura en el bidón completo y sellado
const STEP_STRIDE = STEP_DUR + GAP_DUR;

export function initPurificationTubes(): () => void {
  if (prefersReducedMotion()) return () => undefined;
  const roots = Array.from(document.querySelectorAll<HTMLElement>('[data-purification-tubes]'));
  const cleanups = roots.map(mountTubes);
  return () => cleanups.forEach((fn) => fn());
}

function mountTubes(root: HTMLElement): () => void {
  const steps = Array.from(root.querySelectorAll<HTMLElement>('[data-tube]'));
  if (steps.length < 4) return () => undefined;

  const inStep = <T extends Element>(i: number, sel: string) => Array.from(steps[i].querySelectorAll<T>(sel));
  const bars = steps.map((s) => s.querySelector<HTMLElement>('[data-tube-bar]'));
  const selectBtns = steps.map((s) => s.querySelector<HTMLButtonElement>('[data-tube-select]'));
  const pulses = [0, 1, 2].map((i) => root.querySelector<HTMLElement>(`[data-tube-pulse="${i}"]`));
  const toggleBtn = root.querySelector<HTMLButtonElement>('[data-tubes-toggle]');
  const pauseLabel = toggleBtn?.querySelector<HTMLElement>('[data-toggle-icon-pause]');
  const playLabel = toggleBtn?.querySelector<HTMLElement>('[data-toggle-icon-play]');

  // Mostrar el botón de Pausar/Reproducir solo cuando JS está activo.
  if (toggleBtn) toggleBtn.hidden = false;

  const starts = [0, STEP_STRIDE, STEP_STRIDE * 2, STEP_STRIDE * 3];
  const at = (step: number, frac: number) => starts[step] + frac * STEP_DUR;

  const master = gsap.timeline({
    paused: true,
    repeat: -1,
    repeatDelay: 0.45,
    defaults: { ease: 'none' },
  });

  // Reset limpio al inicio de cada ciclo (todos los conductos y barras a 0).
  bars.forEach((bar) => {
    if (bar) master.set(bar, { scaleX: 0 }, 0);
  });
  pulses.forEach((pulse) => {
    if (pulse) master.set(pulse, { scaleX: 0, opacity: 0 }, 0);
  });

  // Barras de progreso por etapa.
  bars.forEach((bar, i) => {
    if (bar) master.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: STEP_DUR * 0.94 }, at(i, 0.03));
  });

  // Pulsos luminosos viajando por el conducto al terminar etapas 01, 02 y 03.
  pulses.forEach((pulse, i) => {
    if (!pulse) return;
    const tStart = starts[i] + STEP_DUR - 0.08;
    master
      .fromTo(
        pulse,
        { scaleX: 0, opacity: 0.95, transformOrigin: 'left center' },
        { scaleX: 1, opacity: 1, duration: GAP_DUR * 0.72, ease: 'power2.inOut' },
        tStart,
      )
      .to(
        pulse,
        { opacity: 0.35, duration: GAP_DUR * 0.35, ease: 'power1.out' },
        tStart + GAP_DUR * 0.72,
      );
  });

  // --- 01 · Filtros: el agua turbia se aclara y los sedimentos se depositan ---
  const murk = inStep<SVGRectElement>(0, '[data-tube-murk]');
  master.fromTo(murk, { opacity: 0.86 }, { opacity: 0, duration: STEP_DUR * 0.78, ease: 'power1.inOut' }, at(0, 0.12));
  inStep<SVGElement>(0, '[data-tube-fall]').forEach((p, k) => {
    const from = Number(p.dataset.from ?? -110);
    master.fromTo(
      p,
      { y: from, opacity: 0.9 },
      { y: 0, opacity: 1, duration: STEP_DUR * 0.65, ease: 'power2.in' },
      at(0, 0.06 + (k % 6) * 0.045),
    );
  });

  // --- 02 · Ósmosis: membrana luminosa desciende arrastrando sales ---
  const membrane = inStep<SVGGElement>(1, '[data-tube-membrane]');
  master.fromTo(membrane, { y: -158 }, { y: 0, duration: STEP_DUR * 0.82, ease: 'power1.inOut' }, at(1, 0.08));
  inStep<SVGElement>(1, '[data-tube-fall]').forEach((p) => {
    const from = Number(p.dataset.from ?? -110);
    const reach = 1 - Math.abs(from) / 172;
    master.fromTo(
      p,
      { y: from, opacity: 0.92 },
      { y: 0, opacity: 1, duration: STEP_DUR * 0.52, ease: 'power1.in' },
      at(1, 0.08 + reach * 0.4),
    );
  });

  // --- 03 · Luz UV: barrido luminoso neutraliza microorganismos ---
  const uv = inStep<SVGGElement>(2, '[data-tube-uv]');
  master
    .fromTo(uv, { y: 176, opacity: 0 }, { opacity: 1, duration: STEP_DUR * 0.1 }, at(2, 0.04))
    .to(uv, { y: 0, duration: STEP_DUR * 0.74, ease: 'power1.inOut' }, at(2, 0.1))
    .to(uv, { opacity: 0, duration: STEP_DUR * 0.12 }, at(2, 0.86));

  inStep<SVGPathElement>(2, '[data-tube-microbe]').forEach((m) => {
    const y = Number(m.getAttribute('d')?.split(' ')[2] ?? 150);
    const reach = Math.max(0, Math.min(1, (238 - y) / 176));
    master.fromTo(
      m,
      { opacity: 0.95, scale: 1, transformOrigin: '50% 50%' },
      { opacity: 0, scale: 0.35, duration: STEP_DUR * 0.14, ease: 'power2.in' },
      at(2, 0.1 + reach * 0.7),
    );
  });

  // --- 04 · Ozono y sello: chorro, llenado, tapa, pulso y «SELLADO» ---
  const stream = inStep<SVGGElement>(3, '[data-tube-stream]');
  const fill = inStep<SVGGElement>(3, '[data-tube-fill]');
  const cap = inStep<SVGGElement>(3, '[data-tube-cap]');
  const ring = inStep<SVGCircleElement>(3, '[data-tube-ring]');
  const badge = inStep<SVGGElement>(3, '[data-tube-badge]');

  master.set(ring, { opacity: 0, scale: 0.6, transformOrigin: '50% 50%' }, 0);

  master
    .fromTo(stream, { opacity: 0, scaleY: 0.2, transformOrigin: 'top center' }, { opacity: 0.95, scaleY: 1, duration: STEP_DUR * 0.12 }, at(3, 0.02))
    .fromTo(fill, { y: 176 }, { y: 0, duration: STEP_DUR * 0.56, ease: 'power1.inOut' }, at(3, 0.05))
    .to(stream, { opacity: 0, duration: STEP_DUR * 0.1 }, at(3, 0.56))
    .fromTo(cap, { y: -34, opacity: 0 }, { y: 0, opacity: 1, duration: STEP_DUR * 0.18, ease: 'back.out(1.6)' }, at(3, 0.62))
    .fromTo(
      ring,
      { scale: 0.6, opacity: 0.9, transformOrigin: '50% 50%' },
      { scale: 2.1, opacity: 0, duration: STEP_DUR * 0.24, ease: 'power2.out', immediateRender: false },
      at(3, 0.76),
    )
    .fromTo(badge, { opacity: 0, x: -6, scale: 0.92 }, { opacity: 1, x: 0, scale: 1, duration: STEP_DUR * 0.14, ease: 'power2.out' }, at(3, 0.8));

  // Pausa de lectura final sobre el bidón completo y sellado.
  const totalTime = starts[3] + STEP_DUR + HOLD_DUR;
  master.to({}, { duration: HOLD_DUR }, starts[3] + STEP_DUR);

  // Sincronización de estado visual activo y etapa en curso.
  let lastCurrent = -1;
  const syncState = (): void => {
    const t = master.time();
    let current = 3;
    if (t < starts[1]) current = 0;
    else if (t < starts[2]) current = 1;
    else if (t < starts[3]) current = 2;

    if (current === lastCurrent) return;
    lastCurrent = current;
    steps.forEach((s, i) => {
      s.dataset.active = i <= current ? 'true' : 'false';
      s.dataset.current = i === current ? 'true' : 'false';
    });
    selectBtns.forEach((btn, i) => {
      btn?.setAttribute('aria-pressed', String(i === current));
    });
  };
  master.eventCallback('onUpdate', syncState);

  // Bucles secundarios: menisco ondulado vivo y burbujas de ozono DENTRO del grupo del agua.
  const secondaryLoops: gsap.core.Animation[] = [];
  root.querySelectorAll<SVGGElement>('[data-tube-wave]').forEach((wave, i) => {
    secondaryLoops.push(
      gsap.fromTo(
        wave,
        { x: 0 },
        { x: -60, duration: 2.4 + (i % 2) * 0.4, ease: 'none', repeat: -1, paused: true },
      ),
    );
  });

  const bubbles = inStep<SVGCircleElement>(3, '[data-tube-ozone]');
  bubbles.forEach((b, i) => {
    const cy = Number(b.getAttribute('cy') ?? 200);
    const rise = Math.max(24, cy - 102);
    const duration = 2.0 + (i % 3) * 0.45;
    secondaryLoops.push(
      gsap
        .timeline({ repeat: -1, delay: i * 0.28, paused: true })
        .fromTo(b, { y: 0 }, { y: -rise, duration, ease: 'power1.in' }, 0)
        .fromTo(b, { opacity: 0 }, { opacity: 0.78, duration: duration * 0.22 }, 0)
        .to(b, { opacity: 0, duration: duration * 0.22 }, duration * 0.78),
    );
  });

  // Control de reproducción: visibilidad en viewport + pestaña activa + pausa manual del usuario.
  let inView = false;
  let userPaused = false;

  const updatePlayback = (): void => {
    const shouldRun = inView && !userPaused && !document.hidden;
    if (shouldRun) {
      master.play();
      secondaryLoops.forEach((l) => l.play());
    } else {
      master.pause();
      secondaryLoops.forEach((l) => l.pause());
    }
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(userPaused));
      pauseLabel?.classList.toggle('hidden', userPaused);
      pauseLabel?.classList.toggle('inline-flex', !userPaused);
      playLabel?.classList.toggle('hidden', !userPaused);
      playLabel?.classList.toggle('inline-flex', userPaused);
    }
  };

  const onToggleClick = () => {
    userPaused = !userPaused;
    updatePlayback();
  };
  toggleBtn?.addEventListener('click', onToggleClick);

  // Clic en cualquier etapa: salta limpiamente a esa fase (si está pausado, muestra su estado casi completo).
  const selectHandlers: Array<{ btn: HTMLButtonElement; fn: () => void }> = [];
  selectBtns.forEach((btn, i) => {
    if (!btn) return;
    const fn = () => {
      const targetTime = userPaused ? Math.min(totalTime - 0.1, starts[i] + STEP_DUR * 0.92) : starts[i] + 0.04;
      master.time(targetTime);
      syncState();
      if (!userPaused) updatePlayback();
    };
    btn.addEventListener('click', fn);
    selectHandlers.push({ btn, fn });
  });

  const onVisibility = () => updatePlayback();
  document.addEventListener('visibilitychange', onVisibility);

  const observer = new IntersectionObserver(
    (entries) => {
      inView = entries[0]?.isIntersecting ?? false;
      updatePlayback();
    },
    { threshold: 0.16 },
  );
  observer.observe(root);

  // Arrancar visualmente desde el inicio de la etapa 01 listo para fluir al entrar.
  master.time(0.01);
  syncState();

  return () => {
    observer.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    toggleBtn?.removeEventListener('click', onToggleClick);
    selectHandlers.forEach(({ btn, fn }) => btn.removeEventListener('click', fn));
    secondaryLoops.forEach((l) => l.kill());
    master.kill();
  };
}
