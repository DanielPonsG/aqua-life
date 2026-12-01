/**
 * Motor GSAP del diagrama interactivo de purificación de AquaLife.
 *
 * - Ambiente continuo en cada cámara (sedimentos retenidos, membrana, ondas UV, ola y burbujas de
 *   ozono) con `DrawSVGPlugin`, `MotionPathPlugin` y `MorphSVGPlugin` (incluidos en GSAP 3.15).
 * - Línea de tiempo maestra de 4 tramos (`STAGE_SECONDS` cada uno): un pulso de agua recorre la
 *   planta en orden, la etapa donde está queda destacada, su pestaña se va llenando y, en la
 *   etapa 04, el bidón se llena y se sella. Al elegir una etapa, el tramo se repite solo.
 * - Móvil (< 640 px): una «cámara» (`viewBox` animado) encuadra la etapa activa y se desliza a la
 *   siguiente; también se cambia de etapa deslizando el dedo.
 * - Pausa fuera del viewport (`IntersectionObserver`), respeta `prefers-reduced-motion: reduce`
 *   y devuelve limpieza completa para `<ClientRouter />`.
 */
import gsap from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { prefersReducedMotion } from './core';
import { chamberViewBox, toViewBox, type Rect } from '@/lib/diagram-camera';

gsap.registerPlugin(DrawSVGPlugin, MotionPathPlugin, MorphSVGPlugin);

interface StageCopy {
  number: string;
  title: string;
  detail: string;
  tag: string;
}

const STAGE_SECONDS = 3.6;
const CAMERA_QUERY = '(max-width: 639px)';
/** Proporción del encuadre en móvil (coincide con `aspect-ratio: 22 / 25` del componente). */
const CAMERA_ASPECT = 22 / 25;
const FULL_VIEWBOX = '0 0 960 365';
const DIAGRAM_BOUNDS: Rect = { x: 0, y: 0, width: 960, height: 365 };
const SWIPE_MIN_PX = 40;

export function initPurificationMotion(): () => void {
  const roots = Array.from(document.querySelectorAll<HTMLElement>('[data-purification-stage]'));
  if (!roots.length) return () => undefined;

  const cleanups: Array<() => void> = [];
  roots.forEach((root) => cleanups.push(mountDiagram(root)));
  return () => cleanups.forEach((fn) => fn());
}

function mountDiagram(root: HTMLElement): () => void {
  const stages: StageCopy[] = JSON.parse(root.dataset.stages ?? '[]');
  const svg = root.querySelector<SVGSVGElement>('[data-pmg-svg]');
  const viewport = root.querySelector<HTMLElement>('[data-pmg-viewport]');
  const stageBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-pmg-tab]'));
  const tabBars = Array.from(root.querySelectorAll<HTMLElement>('[data-pmg-tab-bar]'));
  const allBtn = root.querySelector<HTMLButtonElement>('[data-pmg-all]');
  const toggleBtn = root.querySelector<HTMLButtonElement>('[data-pmg-toggle]');
  const toggleLabel = root.querySelector<HTMLElement>('[data-pmg-toggle-label]');
  const stageGroups = Array.from(root.querySelectorAll<SVGGElement>('[data-pmg-chamber]'));
  const statusDot = root.querySelector<HTMLElement>('[data-pmg-live-dot]');
  const statusText = root.querySelector<HTMLElement>('[data-pmg-live-text]');

  const readoutNum = root.querySelector<HTMLElement>('[data-pmg-num]');
  const readoutTitle = root.querySelector<HTMLElement>('[data-pmg-title]');
  const readoutDetail = root.querySelector<HTMLElement>('[data-pmg-detail]');
  const readoutTag = root.querySelector<HTMLElement>('[data-pmg-tag]');
  const readout = root.querySelector<HTMLElement>('[data-pmg-readout]');
  // El panel se anuncia solo cuando la persona elige una etapa, no en cada avance automático.
  const setAnnounce = (on: boolean) => readout?.setAttribute('aria-live', on ? 'polite' : 'off');

  const reduced = prefersReducedMotion();
  const stageCount = Math.min(stages.length, stageGroups.length);
  let activeStage = 0;
  let autoCycle = true;
  let isPaused = false;
  let inView = true;

  // ---------------------------------------------------------------------------
  // Cámara (móvil)
  // ---------------------------------------------------------------------------
  const cameraQuery = window.matchMedia(CAMERA_QUERY);
  const chamberRects: Rect[] = stageGroups.map((group) => {
    const frame = group.querySelector('rect');
    const num = (attr: string) => Number(frame?.getAttribute(attr) ?? 0);
    return { x: num('x'), y: num('y'), width: num('width'), height: num('height') };
  });
  let cameraTween: gsap.core.Tween | null = null;

  const moveCamera = (index: number, instant = false): void => {
    if (!svg) return;
    cameraTween?.kill();
    if (!cameraQuery.matches) {
      root.dataset.camera = 'off';
      svg.setAttribute('viewBox', FULL_VIEWBOX);
      return;
    }
    root.dataset.camera = 'on';
    const rect = chamberRects[index];
    if (!rect) return;
    const target = toViewBox(chamberViewBox(rect, CAMERA_ASPECT, 16, DIAGRAM_BOUNDS));
    if (instant || reduced) {
      svg.setAttribute('viewBox', target);
      return;
    }
    cameraTween = gsap.to(svg, { attr: { viewBox: target }, duration: 0.75, ease: 'power3.inOut' });
  };
  const onCameraBreakpoint = () => moveCamera(activeStage, true);
  cameraQuery.addEventListener('change', onCameraBreakpoint);

  // ---------------------------------------------------------------------------
  // Estado visual de la etapa activa
  // ---------------------------------------------------------------------------
  const applyStageUI = (index: number, highlightSingle: boolean): void => {
    const changed = index !== activeStage;
    activeStage = index;
    const copy = stages[index];

    stageBtns.forEach((btn, i) => {
      const selected = i === index;
      btn.dataset.active = selected ? 'true' : 'false';
      btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
    if (allBtn) {
      allBtn.dataset.active = highlightSingle ? 'false' : 'true';
      allBtn.setAttribute('aria-pressed', highlightSingle ? 'false' : 'true');
    }

    stageGroups.forEach((group, i) => {
      const isActive = i === index;
      group.dataset.focused = isActive ? 'true' : 'false';
      gsap.to(group, {
        opacity: isActive ? 1 : highlightSingle ? 0.3 : 0.55,
        duration: reduced ? 0 : 0.35,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    });

    if (copy) {
      if (readoutNum) readoutNum.textContent = copy.number;
      if (readoutTitle) readoutTitle.textContent = copy.title;
      if (readoutDetail) readoutDetail.textContent = copy.detail;
      if (readoutTag) readoutTag.textContent = copy.tag;
    }

    if (changed || root.dataset.camera !== (cameraQuery.matches ? 'on' : 'off')) moveCamera(index);
  };

  // ---------------------------------------------------------------------------
  // Movimiento reducido: diagrama estático, navegable por pestañas y con cámara instantánea
  // ---------------------------------------------------------------------------
  if (reduced) {
    applyStageUI(0, false);
    moveCamera(0, true);
    tabBars.forEach((bar) => (bar.style.transform = 'scaleX(0)'));
    if (toggleBtn) toggleBtn.hidden = true;
    if (statusText) statusText.textContent = 'Vista estática';

    const handlers = stageBtns.map((btn, idx) => {
      const fn = () => {
        setAnnounce(true);
        applyStageUI(idx, true);
      };
      btn.addEventListener('click', fn);
      return { el: btn, fn };
    });
    const allFn = () => applyStageUI(activeStage, false);
    allBtn?.addEventListener('click', allFn);

    return () => {
      cameraQuery.removeEventListener('change', onCameraBreakpoint);
      handlers.forEach(({ el, fn }) => el.removeEventListener('click', fn));
      allBtn?.removeEventListener('click', allFn);
    };
  }

  // ---------------------------------------------------------------------------
  // Animaciones
  // ---------------------------------------------------------------------------
  const animations: gsap.core.Animation[] = [];
  const track = <T extends gsap.core.Animation>(anim: T): T => {
    animations.push(anim);
    return anim;
  };
  let master: gsap.core.Timeline | null = null;

  const ctx = gsap.context(() => {
    const path = (sel: string) => root.querySelector<SVGPathElement>(sel);
    const along = (p: SVGPathElement) => ({ path: p, align: p, alignOrigin: [0.5, 0.5] as [number, number] });

    // 1. Trazado inicial de tuberías
    track(gsap.from('[data-pmg-pipe-reveal]', { drawSVG: '0%', duration: 1.15, stagger: 0.14, ease: 'power2.inOut' }));

    // 2. Corriente continua en las tuberías
    track(gsap.to('[data-pmg-stream]', { strokeDashoffset: -36, duration: 1.1, repeat: -1, ease: 'none' }));

    // 3. Etapa 01: sedimentos que entran y quedan retenidos; agua clara que sale
    const inletPath = path('[data-pmg-path="inlet"]');
    if (inletPath) {
      gsap.utils.toArray<SVGElement>('[data-pmg-raw-particle]', root).forEach((particle, i) => {
        track(gsap.timeline({ repeat: -1, delay: i * 0.42 }))
          .set(particle, { opacity: 0, scale: 0.85 })
          .to(particle, { opacity: 0.95, duration: 0.18 })
          .to(particle, { motionPath: along(inletPath), duration: 1.35, ease: 'power1.in' }, 0)
          .to(particle, { opacity: 0, scale: 0.35, duration: 0.3 }, '-=0.22');
      });
    }
    const pathS1Out = path('[data-pmg-path="s1-out"]');
    if (pathS1Out) {
      gsap.utils.toArray<SVGElement>('[data-pmg-clean-s1]', root).forEach((drop, i) => {
        track(
          gsap.fromTo(
            drop,
            { opacity: 0.9 },
            { motionPath: along(pathS1Out), duration: 1.4, repeat: -1, delay: i * 0.46, ease: 'none' },
          ),
        );
      });
    }

    // 4. Etapa 02: el agua cruza la membrana; las sales se desvían
    const pathOsmPure = path('[data-pmg-path="osmosis-pure"]');
    if (pathOsmPure) {
      gsap.utils.toArray<SVGElement>('[data-pmg-osmosis-pure]', root).forEach((drop, i) => {
        track(gsap.to(drop, { motionPath: along(pathOsmPure), duration: 1.8, repeat: -1, delay: i * 0.45, ease: 'none' }));
      });
    }
    const pathOsmReject = path('[data-pmg-path="osmosis-reject"]');
    if (pathOsmReject) {
      gsap.utils.toArray<SVGElement>('[data-pmg-osmosis-reject]', root).forEach((ion, i) => {
        track(gsap.timeline({ repeat: -1, delay: i * 0.65 }))
          .set(ion, { opacity: 0 })
          .to(ion, { opacity: 0.9, duration: 0.15 })
          .to(ion, { motionPath: along(pathOsmReject), duration: 1.75, ease: 'power1.inOut' }, 0)
          .to(ion, { opacity: 0, duration: 0.25 }, '-=0.25');
      });
    }
    track(
      gsap.to('[data-pmg-gauge-needle]', {
        rotation: 26,
        transformOrigin: '50% 85%',
        duration: 1.8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      }),
    );

    // 5. Etapa 03: ondas UV y flujo cristalino
    track(
      gsap.to('[data-pmg-uv-wave]', {
        scaleY: 1.28,
        opacity: 0.72,
        transformOrigin: '50% 50%',
        duration: 1.05,
        stagger: { each: 0.18, yoyo: true, repeat: -1 },
        ease: 'sine.inOut',
      }),
    );
    const pathUv = path('[data-pmg-path="uv-flow"]');
    if (pathUv) {
      gsap.utils.toArray<SVGElement>('[data-pmg-uv-drop]', root).forEach((drop, i) => {
        track(gsap.to(drop, { motionPath: along(pathUv), duration: 1.5, repeat: -1, delay: i * 0.38, ease: 'none' }));
      });
    }

    // 6. Etapa 04: ola (MorphSVG) y burbujas de ozono
    const wavePath = root.querySelector<SVGPathElement>('[data-pmg-wave-path]');
    const waveAlt = root.querySelector<SVGPathElement>('[data-pmg-wave-alt]');
    if (wavePath && waveAlt) {
      track(gsap.to(wavePath, { morphSVG: waveAlt, duration: 1.25, repeat: -1, yoyo: true, ease: 'sine.inOut' }));
    }
    gsap.utils.toArray<SVGElement>('[data-pmg-o3-bubble]', root).forEach((bubble, i) => {
      track(
        gsap.fromTo(
          bubble,
          { y: 18, opacity: 0 },
          {
            y: -48,
            duration: 1.45 + (i % 3) * 0.25,
            repeat: -1,
            delay: i * 0.28,
            ease: 'power1.out',
            keyframes: [{ opacity: 0.85, offset: 0.3 }, { opacity: 0, offset: 1 }],
          },
        ),
      );
    });

    // 7. Línea de tiempo maestra: pulso por tramos, pestaña que se llena y bidón en la etapa 04
    const pulse = root.querySelector<SVGGElement>('[data-pmg-pulse]');
    const routes = Array.from(root.querySelectorAll<SVGPathElement>('[data-pmg-route]'));
    const fillGroup = root.querySelector<SVGGElement>('[data-pmg-liquid-level]');
    const sealCap = root.querySelector<SVGGElement>('[data-pmg-seal-cap]');
    const sealRing = root.querySelector<SVGCircleElement>('[data-pmg-seal-ring]');
    const sealBadge = root.querySelector<SVGGElement>('[data-pmg-seal-badge]');

    const tl = track(gsap.timeline({ repeat: -1 }));
    master = tl;

    // Al empezar cada vuelta: pestañas vacías y bidón vacío, sin tapa.
    tl.set(tabBars, { scaleX: 0 }, 0);
    if (fillGroup) tl.set(fillGroup, { y: 102 }, 0);
    if (sealCap) tl.set(sealCap, { y: -24, opacity: 0 }, 0);
    if (sealRing) tl.set(sealRing, { scale: 0.65, opacity: 0, transformOrigin: '50% 50%' }, 0);
    if (sealBadge) tl.set(sealBadge, { opacity: 0, y: 6 }, 0);

    for (let i = 0; i < stageCount; i++) {
      const start = i * STAGE_SECONDS;
      tl.addLabel(`s${i}`, start);
      tl.call(() => onStageEnter(i), undefined, start);
      if (tabBars[i]) {
        tl.fromTo(tabBars[i], { scaleX: 0 }, { scaleX: 1, duration: STAGE_SECONDS, ease: 'none', immediateRender: false }, start);
      }
      const route = routes[i];
      if (pulse && route) {
        tl.set(pulse, { opacity: 1 }, start)
          .fromTo(
            pulse,
            { motionPath: { path: route, align: route, alignOrigin: [0.5, 0.5], start: 0, end: 0 } },
            {
              motionPath: { path: route, align: route, alignOrigin: [0.5, 0.5], start: 0, end: 1 },
              duration: STAGE_SECONDS * 0.72,
              ease: 'power1.inOut',
              immediateRender: false,
            },
            start,
          )
          .to(pulse, { opacity: 0, duration: 0.3 }, start + STAGE_SECONDS * 0.72);
      }
      // Fin del tramo: si la persona eligió esta etapa, se repite en vez de avanzar.
      tl.call(() => onStageEnd(i), undefined, start + STAGE_SECONDS - 0.01);
    }

    const s3 = (stageCount - 1) * STAGE_SECONDS;
    if (fillGroup && sealCap) {
      tl.set(fillGroup, { y: 102 }, s3).set(sealCap, { y: -24, opacity: 0 }, s3);
      if (sealBadge) tl.set(sealBadge, { opacity: 0, y: 6 }, s3);
      tl.to(fillGroup, { y: 0, duration: 2.1, ease: 'power1.inOut' }, s3 + 0.35)
        .to(sealCap, { y: 0, opacity: 1, duration: 0.45, ease: 'back.out(1.6)' }, s3 + 2.35);
      if (sealRing) {
        tl.to(sealRing, { scale: 1.55, opacity: 0.85, duration: 0.28, ease: 'power2.out' }, s3 + 2.7).to(
          sealRing,
          { opacity: 0, duration: 0.32, ease: 'power1.out' },
          s3 + 2.98,
        );
      }
      if (sealBadge) tl.to(sealBadge, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, s3 + 2.75);
    }
  }, root);

  function onStageEnter(i: number): void {
    if (!autoCycle && i !== activeStage) return;
    applyStageUI(i, !autoCycle);
  }

  function onStageEnd(i: number): void {
    if (!autoCycle && i === activeStage) master?.seek(`s${i}`, false);
  }

  // ---------------------------------------------------------------------------
  // Controles
  // ---------------------------------------------------------------------------
  const setPlaybackState = (shouldPlay: boolean): void => {
    animations.forEach((anim) => (shouldPlay ? anim.resume() : anim.pause()));
    if (statusDot) statusDot.dataset.running = shouldPlay ? 'true' : 'false';
  };

  const syncRunning = (): void => {
    setPlaybackState(!isPaused && inView);
    if (toggleBtn) toggleBtn.setAttribute('aria-pressed', isPaused ? 'true' : 'false');
    if (toggleLabel) toggleLabel.textContent = isPaused ? 'Reanudar' : 'Pausar';
    if (statusText) statusText.textContent = isPaused ? 'En pausa' : 'Reproduciendo';
  };

  const selectStage = (idx: number): void => {
    autoCycle = false;
    setAnnounce(true);
    applyStageUI(idx, true);
    master?.seek(`s${idx}`, false);
  };

  const tabHandlers = stageBtns.map((btn, idx) => {
    const fn = () => selectStage(idx);
    btn.addEventListener('click', fn);
    return { el: btn, fn };
  });

  const onAllClick = () => {
    autoCycle = true;
    setAnnounce(false);
    applyStageUI(activeStage, false);
  };
  allBtn?.addEventListener('click', onAllClick);

  const onToggleClick = () => {
    isPaused = !isPaused;
    syncRunning();
  };
  toggleBtn?.addEventListener('click', onToggleClick);

  // Deslizar el dedo sobre el diagrama (solo con cámara) cambia de etapa.
  let swipeStart: { x: number; y: number } | null = null;
  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' || !cameraQuery.matches) return;
    swipeStart = { x: event.clientX, y: event.clientY };
  };
  const onPointerUp = (event: PointerEvent) => {
    if (!swipeStart) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    const next = (activeStage + (dx < 0 ? 1 : -1) + stageCount) % stageCount;
    selectStage(next);
  };
  const onPointerCancel = () => (swipeStart = null);
  viewport?.addEventListener('pointerdown', onPointerDown);
  viewport?.addEventListener('pointerup', onPointerUp);
  viewport?.addEventListener('pointercancel', onPointerCancel);

  // Pausa automática fuera del viewport.
  const observer = new IntersectionObserver(
    (entries) => {
      inView = entries[0]?.isIntersecting ?? true;
      syncRunning();
    },
    { rootMargin: '80px 0px 80px 0px' },
  );
  observer.observe(root);

  applyStageUI(0, false);
  moveCamera(0, true);
  syncRunning();

  return () => {
    observer.disconnect();
    cameraQuery.removeEventListener('change', onCameraBreakpoint);
    tabHandlers.forEach(({ el, fn }) => el.removeEventListener('click', fn));
    allBtn?.removeEventListener('click', onAllClick);
    toggleBtn?.removeEventListener('click', onToggleClick);
    viewport?.removeEventListener('pointerdown', onPointerDown);
    viewport?.removeEventListener('pointerup', onPointerUp);
    viewport?.removeEventListener('pointercancel', onPointerCancel);
    cameraTween?.kill();
    ctx.revert();
  };
}
