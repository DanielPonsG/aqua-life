/**
 * Motor del Hero cinematográfico de AquaLife conducido por GSAP + ScrollTrigger.
 *
 * Estrategia diferenciada con `gsap.matchMedia()` para garantizar 60 fps reales:
 * 1. Modo secuencia (`hasSequence = true` y sin `saveData`):
 *    - Renderiza fotogramas `.webp` en `<canvas>` 2D en desktop (dpr <= 2) y móvil
 *      (dpr <= 1.5, ignorando cambios verticales menores por barra de direcciones).
 *    - Decodifica fuera del hilo principal (`createImageBitmap` cuando está disponible).
 * 2. Modo procedural (`hasSequence = false`, activo hoy):
 *    - Desktop (`>= 1024 px`): `<canvas>` 2D optimizado con sprites radiales cacheados
 *      (sin crear gradientes por frame) + microburbujas confinadas al bidón.
 *    - Móvil (`< 1024 px`): desactiva el `<canvas>` 2D y anima únicamente el `<Picture>`
 *      LCP ya decodificado + un halo radial ligero mediante GPU (`transform` + `opacity`),
 *      evitando redibujos costosos y saltos al ocultarse la barra del navegador.
 *
 * Amortiguación temporal consistente en cualquier tasa de refresco (`scrub: 1.0` desktop,
 * `scrub: 0.85` móvil) y entrada encadenada al Preloader (`prepareHeroForPreloader` /
 * `playHeroIntro`).
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion, scrollToPosition } from './core';

interface FrameConfig {
  hasSequence: boolean;
  count: number;
  desktopBase: string;
  mobileBase: string;
}

interface BeatRange {
  inStart: number;
  inEnd: number;
  outStart: number;
  outEnd: number;
}

const BEATS: BeatRange[] = [
  { inStart: 0, inEnd: 0, outStart: 0.21, outEnd: 0.29 },
  { inStart: 0.34, inEnd: 0.43, outStart: 0.57, outEnd: 0.66 },
  { inStart: 0.72, inEnd: 0.82, outStart: 1.1, outEnd: 1.2 },
];

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (edge0: number, edge1: number, x: number): number => {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

interface Bubble {
  x: number;
  y: number;
  r: number;
  speed: number;
  alpha: number;
}

const BUBBLES: Bubble[] = Array.from({ length: 18 }, (_, i) => ({
  x: Math.sin(i * 2.37) * 0.36,
  y: (i * 0.173) % 1,
  r: 1.2 + (i % 4) * 0.65,
  speed: 0.45 + (i % 5) * 0.14,
  alpha: 0.14 + (i % 3) * 0.08,
}));

type FrameSource = HTMLImageElement | ImageBitmap;

/** Crea un sprite radial reutilizable una sola vez para no alojar gradientes en cada frame. */
function createRadialSprite(size: number, innerColor: string, midColor?: string): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const sctx = sprite.getContext('2d');
  if (!sctx) return sprite;

  const half = size / 2;
  const grad = sctx.createRadialGradient(half, half, size * 0.04, half, half, half);
  grad.addColorStop(0, innerColor);
  if (midColor) grad.addColorStop(0.55, midColor);
  grad.addColorStop(1, 'rgba(6, 29, 47, 0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, size, size);
  return sprite;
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
  if (introItems.length) {
    gsap.set(introItems, { y: 26, opacity: 0, force3D: true });
  }
  if (dock) {
    gsap.set(dock, { y: 14, opacity: 0, force3D: true });
  }
  if (stage) {
    gsap.set(stage, { scale: 1.05, force3D: true });
  }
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
      {
        scale: 1,
        duration: 1.05,
        ease: 'expo.out',
        force3D: true,
        clearProps: 'transform',
      },
      0,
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
      {
        y: 0,
        opacity: 1,
        duration: 0.55,
        ease: 'power3.out',
        force3D: true,
        clearProps: 'transform,opacity',
      },
      0.24,
    );
  }

  return tl;
}

export function initHeroMotion(): () => void {
  const section = document.querySelector<HTMLElement>('[data-hero-scrub]');
  if (!section) return () => undefined;
  if (prefersReducedMotion()) return () => undefined;

  const stickyEl = section.querySelector<HTMLElement>('[data-hero-sticky]');
  const canvas = section.querySelector<HTMLCanvasElement>('[data-hero-canvas]');
  const posterWrap = section.querySelector<HTMLElement>('[data-hero-poster]');
  const posterImg = section.querySelector<HTMLImageElement>('[data-hero-poster] img');
  const mobileGlow = section.querySelector<HTMLElement>('[data-hero-glow]');
  const beatEls = Array.from(section.querySelectorAll<HTMLElement>('[data-hero-beat]'));
  const stepButtons = Array.from(section.querySelectorAll<HTMLButtonElement>('[data-hero-step]'));
  const progressBar = section.querySelector<HTMLElement>('[data-hero-progress]');
  const scrollHint = section.querySelector<HTMLElement>('[data-hero-hint]');

  if (!canvas || !posterImg || !posterWrap || beatEls.length < 3) return () => undefined;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return () => undefined;

  let disposed = false;

  const config: FrameConfig = {
    hasSequence: section.dataset.hasSequence === 'true',
    count: Number(section.dataset.frameCount || '0'),
    desktopBase: section.dataset.desktopDir || '',
    mobileBase: section.dataset.mobileDir || '',
  };

  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const useSequence = config.hasSequence && config.count > 1 && !conn?.saveData;

  const frames: Array<FrameSource | null> = useSequence ? new Array(config.count).fill(null) : [];
  let sequenceReadyCount = 0;
  let sequencePreloadStarted = false;

  // Sprites radiales cacheados para modo procedural en desktop (cero allocs por frame).
  const rimSprite = createRadialSprite(256, 'rgba(43, 179, 230, 0.24)', 'rgba(43, 179, 230, 0.08)');
  const sweepSprite = createRadialSprite(256, 'rgba(130, 226, 255, 0.34)', 'rgba(43, 179, 230, 0.08)');
  const capSprite = createRadialSprite(192, 'rgba(90, 215, 255, 0.36)');

  let activeTrigger: ScrollTrigger | null = null;
  let lastActiveBeat = 0;

  const updateBeats = (progress: number): void => {
    let activeIndex = 0;
    let bestOpacity = -1;

    beatEls.forEach((el, i) => {
      const r = BEATS[i];
      let opacity = 1;
      let translateY = 0;

      if (r.inEnd > r.inStart && progress < r.inEnd) {
        const t = smoothstep(r.inStart, r.inEnd, progress);
        opacity = t;
        translateY = (1 - t) * 26;
      } else if (progress > r.outStart) {
        const t = smoothstep(r.outStart, r.outEnd, progress);
        opacity = 1 - t;
        translateY = -t * 22;
      }

      const visible = opacity > 0.02;
      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate3d(0, ${translateY.toFixed(1)}px, 0)`;
      el.style.pointerEvents = opacity > 0.35 ? 'auto' : 'none';
      el.setAttribute('aria-hidden', visible ? 'false' : 'true');
      el.inert = opacity <= 0.35;

      if (opacity > bestOpacity) {
        bestOpacity = opacity;
        activeIndex = i;
      }
    });

    if (progressBar) {
      progressBar.style.transform = `scaleX(${Math.max(0.06, progress).toFixed(4)})`;
    }
    if (scrollHint) {
      scrollHint.style.opacity = (1 - smoothstep(0.02, 0.14, progress)).toFixed(3);
    }

    if (activeIndex !== lastActiveBeat) {
      lastActiveBeat = activeIndex;
      stepButtons.forEach((btn, i) => {
        btn.dataset.active = i === activeIndex ? 'true' : 'false';
        btn.setAttribute('aria-current', i === activeIndex ? 'step' : 'false');
      });
    }
  };

  const getSequenceFrame = (progress: number): FrameSource | null => {
    if (!sequenceReadyCount) return null;
    const ideal = Math.min(config.count - 1, Math.max(0, Math.round(progress * (config.count - 1))));
    if (frames[ideal]) return frames[ideal];
    for (let offset = 1; offset < config.count; offset++) {
      if (ideal - offset >= 0 && frames[ideal - offset]) return frames[ideal - offset];
      if (ideal + offset < config.count && frames[ideal + offset]) return frames[ideal + offset];
    }
    return null;
  };

  const preloadSequence = (isDesktop: boolean, onFirstFrame: () => void): void => {
    if (!useSequence || sequencePreloadStarted) return;
    sequencePreloadStarted = true;
    const base = isDesktop ? config.desktopBase : config.mobileBase;
    if (!base) return;

    const loadIndex = (index: number): Promise<void> =>
      new Promise((resolve) => {
        const src = `${base}/frame-${String(index + 1).padStart(3, '0')}.webp`;
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          const finalize = (source: FrameSource) => {
            frames[index] = source;
            sequenceReadyCount++;
            if (sequenceReadyCount === 1) onFirstFrame();
            resolve();
          };
          if ('createImageBitmap' in window) {
            void createImageBitmap(img)
              .then(finalize)
              .catch(() => finalize(img));
          } else {
            finalize(img);
          }
        };
        img.onerror = () => resolve();
        img.src = src;
      });

    const firstPass: number[] = [];
    const secondPass: number[] = [];
    for (let i = 0; i < config.count; i++) {
      if (i % 4 === 0 || i === config.count - 1) firstPass.push(i);
      else secondPass.push(i);
    }

    const batchSize = isDesktop ? 6 : 4;
    const runBatches = async (indices: number[]): Promise<void> => {
      for (let i = 0; i < indices.length; i += batchSize) {
        if (disposed) return;
        await Promise.all(indices.slice(i, i + batchSize).map(loadIndex));
      }
    };

    const launch = () => {
      if (disposed) return;
      void runBatches(firstPass).then(() => runBatches(secondPass));
    };

    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(launch, { timeout: 1200 });
    } else {
      setTimeout(launch, 250);
    }
  };

  // Navegación directa desde los botones 01 / 02 / 03 usando el rango real de ScrollTrigger.
  const stepTargets = [0, 0.5, 0.96];
  const stepHandlers: Array<{ btn: HTMLButtonElement; handler: () => void }> = [];
  stepButtons.forEach((btn, i) => {
    const handler = () => {
      if (activeTrigger) {
        const y = activeTrigger.start + (activeTrigger.end - activeTrigger.start) * stepTargets[i];
        scrollToPosition(y);
      } else {
        const scrollable = Math.max(0, section.offsetHeight - window.innerHeight);
        scrollToPosition(section.offsetTop + scrollable * stepTargets[i]);
      }
    };
    btn.addEventListener('click', handler);
    stepHandlers.push({ btn, handler });
  });

  const mm = gsap.matchMedia();

  // =========================================================================
  // 1. DESKTOP (>= 1024 px): Canvas 2D optimizado + Scrub 1.0 amortiguado
  // =========================================================================
  mm.add('(min-width: 1024px)', () => {
    let width = 0;
    let height = 0;
    const state = { progress: 0 };

    if (mobileGlow) mobileGlow.style.opacity = '0';
    gsap.set(posterWrap, { clearProps: 'transform' });

    const drawFrame = (img: FrameSource, progress: number, isProcedural: boolean) => {
      const iw = 'naturalWidth' in img ? img.naturalWidth || 1376 : img.width || 1376;
      const ih = 'naturalHeight' in img ? img.naturalHeight || 768 : img.height || 768;

      ctx.fillStyle = '#061d2f';
      ctx.fillRect(0, 0, width, height);

      const zoom = isProcedural ? 1 + smoothstep(0, 1, progress) * 0.44 : 1;
      const panUp = isProcedural ? smoothstep(0.15, 1, progress) * 0.14 : 0;
      const driftX = isProcedural ? Math.sin(progress * Math.PI) * -14 : 0;
      const tiltRad = isProcedural ? -0.028 * smoothstep(0.1, 1, progress) : 0;

      const baseScale = Math.max(width / iw, height / ih) * zoom;
      const drawW = iw * baseScale;
      const drawH = ih * baseScale;
      const anchorImgX = 0.723;
      const anchorImgY = 0.5 - panUp;
      const targetScreenX = width * 0.73 + driftX;
      const targetScreenY = height * 0.52;
      const drawX = targetScreenX - drawW * anchorImgX;
      const drawY = targetScreenY - drawH * anchorImgY;

      const jugCx = drawX + drawW * 0.723;
      const jugCy = drawY + drawH * 0.5;
      const jugW = drawW * 0.25;
      const jugH = drawH * 0.82;

      ctx.save();
      if (tiltRad !== 0) {
        ctx.translate(jugCx, jugCy);
        ctx.rotate(tiltRad);
        ctx.translate(-jugCx, -jugCy);
      }
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      ctx.restore();

      return { jugCx, jugCy, jugW, jugH };
    };

    const drawCachedCaustics = (
      geom: { jugCx: number; jugCy: number; jugW: number; jugH: number },
      progress: number,
    ) => {
      const { jugCx, jugCy, jugW, jugH } = geom;
      const midPulse = Math.sin(progress * Math.PI);
      const sealPulse = smoothstep(0.55, 0.96, progress);

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      // Halo de contorno celeste usando sprite pre-renderizado
      const rimRadius = Math.max(jugW, jugH) * 0.75;
      ctx.globalAlpha = 0.35 + midPulse * 0.4;
      ctx.drawImage(rimSprite, jugCx - rimRadius, jugCy - rimRadius, rimRadius * 2, rimRadius * 2);

      // Barrido luminoso sobre el volumen del bidón
      const sweepY = jugCy + (0.35 - progress * 0.75) * jugH;
      const sweepRadius = jugW * 0.78;
      ctx.globalAlpha = 0.38 + midPulse * 0.48;
      ctx.drawImage(sweepSprite, jugCx - sweepRadius, sweepY - sweepRadius, sweepRadius * 2, sweepRadius * 2);

      // Microburbujas ascendentes sutiles
      ctx.globalAlpha = 1;
      for (const b of BUBBLES) {
        const yFrac = (b.y - progress * b.speed + 2) % 1;
        const bx = jugCx + b.x * jugW + Math.sin(progress * 8 + b.y * 10) * 3;
        const by = jugCy - jugH * 0.28 + yFrac * jugH * 0.62;
        const edgeFade = Math.sin(yFrac * Math.PI);
        ctx.fillStyle = `rgba(186, 238, 255, ${(b.alpha * edgeFade * (0.45 + midPulse * 0.55)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Realce limpio sobre el sello azul en el bloque 3
      if (sealPulse > 0.01) {
        const capY = jugCy - jugH * 0.42;
        const capRadius = jugW * 0.56;
        ctx.globalAlpha = sealPulse * 0.68;
        ctx.drawImage(capSprite, jugCx - capRadius, capY - capRadius, capRadius * 2, capRadius * 2);
      }

      ctx.restore();
    };

    const renderDesktop = (progress: number): void => {
      if (width > 0 && height > 0) {
        const seqFrame = useSequence ? getSequenceFrame(progress) : null;
        if (seqFrame) {
          drawFrame(seqFrame, progress, false);
        } else if (posterImg.complete && posterImg.naturalWidth > 0) {
          const geom = drawFrame(posterImg, progress, true);
          drawCachedCaustics(geom, progress);
        }
      }
      updateBeats(progress);
    };

    const resize = (): void => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderDesktop(state.progress);
    };

    const startCanvas = (): void => {
      canvas.dataset.ready = 'true';
      resize();
      preloadSequence(true, () => renderDesktop(state.progress));
    };

    if (posterImg.complete && posterImg.naturalWidth > 0) {
      startCanvas();
    } else {
      posterImg.addEventListener('load', startCanvas, { once: true });
    }

    const scrubTween = gsap.to(state, {
      progress: 1,
      ease: 'none',
      onUpdate: () => renderDesktop(state.progress),
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.0,
        invalidateOnRefresh: true,
      },
    });
    activeTrigger = scrubTween.scrollTrigger ?? null;
    if (activeTrigger) {
      state.progress = activeTrigger.progress;
      renderDesktop(state.progress);
    }

    // Handoff suave al salir del Hero hacia FactsStrip (solo GPU).
    let exitTween: gsap.core.Tween | null = null;
    if (stickyEl) {
      exitTween = gsap.to(stickyEl, {
        scale: 0.985,
        opacity: 0.84,
        ease: 'none',
        force3D: true,
        scrollTrigger: {
          trigger: section,
          start: 'bottom bottom',
          end: 'bottom top',
          scrub: 0.9,
        },
      });
    }

    window.addEventListener('resize', resize, { passive: true });

    return () => {
      window.removeEventListener('resize', resize);
      scrubTween.kill();
      exitTween?.kill();
      if (stickyEl) gsap.set(stickyEl, { clearProps: 'transform,opacity' });
      activeTrigger = null;
    };
  });

  // =========================================================================
  // 2. MÓVIL Y TABLET (< 1024 px): GPU puro en procedural o Canvas dpr <= 1.5
  // =========================================================================
  mm.add('(max-width: 1023px)', () => {
    const state = { progress: 0 };

    if (!useSequence) {
      // Modo procedural móvil: CERO bucle de canvas 2D -> 60 fps reales con <Picture> GPU.
      canvas.dataset.ready = 'false';

      const renderMobileGpu = (progress: number): void => {
        const zoom = 1 + smoothstep(0, 1, progress) * 0.24;
        const shiftY = -smoothstep(0.12, 1, progress) * 4.5;
        const tilt = -1.2 * smoothstep(0.1, 1, progress);

        posterWrap.style.transformOrigin = '70% 54%';
        posterWrap.style.transform = `translate3d(0, ${shiftY.toFixed(2)}%, 0) scale(${zoom.toFixed(4)}) rotate(${tilt.toFixed(2)}deg)`;

        if (mobileGlow) {
          const midPulse = Math.sin(progress * Math.PI);
          const sealPulse = smoothstep(0.55, 0.95, progress);
          const glowOpacity = 0.14 + midPulse * 0.28 + sealPulse * 0.18;
          const glowY = 12 - progress * 24;
          const glowScale = 0.92 + midPulse * 0.18;
          mobileGlow.style.opacity = glowOpacity.toFixed(3);
          mobileGlow.style.transform = `translate3d(0, ${glowY.toFixed(1)}%, 0) scale(${glowScale.toFixed(3)})`;
        }

        updateBeats(progress);
      };

      const scrubTween = gsap.to(state, {
        progress: 1,
        ease: 'none',
        onUpdate: () => renderMobileGpu(state.progress),
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.85,
        },
      });
      activeTrigger = scrubTween.scrollTrigger ?? null;
      if (activeTrigger) {
        state.progress = activeTrigger.progress;
        renderMobileGpu(state.progress);
      }

      return () => {
        scrubTween.kill();
        posterWrap.style.transform = '';
        posterWrap.style.transformOrigin = '';
        if (mobileGlow) {
          mobileGlow.style.opacity = '0';
          mobileGlow.style.transform = '';
        }
        activeTrigger = null;
      };
    }

    // Modo secuencia móvil (cuando se hayan generado los frames 720×405 de Google Veo).
    let width = 0;
    let height = 0;
    let lastResizeWidth = 0;
    let lastResizeHeight = 0;

    if (mobileGlow) mobileGlow.style.opacity = '0';

    const drawMobileSequence = (img: FrameSource): void => {
      const iw = 'naturalWidth' in img ? img.naturalWidth || 720 : img.width || 720;
      const ih = 'naturalHeight' in img ? img.naturalHeight || 405 : img.height || 405;

      ctx.fillStyle = '#061d2f';
      ctx.fillRect(0, 0, width, height);

      const isTablet = width >= 640;
      const jugTargetHeight = height * (isTablet ? 0.58 : 0.49);
      const baseScale = jugTargetHeight / (ih * 0.84);
      const drawW = iw * baseScale;
      const drawH = ih * baseScale;
      const drawX = width * (isTablet ? 0.7 : 0.52) - drawW * 0.723;
      const drawY = height * (isTablet ? 0.56 : 0.73) - drawH * 0.5;
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    };

    const renderMobileCanvas = (progress: number): void => {
      if (width > 0 && height > 0) {
        const frame = getSequenceFrame(progress) ?? (posterImg.complete && posterImg.naturalWidth > 0 ? posterImg : null);
        if (frame) drawMobileSequence(frame);
      }
      updateBeats(progress);
    };

    const resize = (force = false): void => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      // Ignorar cambios menores de alto producidos al ocultarse la barra de direcciones móvil.
      if (!force && rect.width === lastResizeWidth && Math.abs(rect.height - lastResizeHeight) < 180) {
        return;
      }
      lastResizeWidth = rect.width;
      lastResizeHeight = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderMobileCanvas(state.progress);
    };

    canvas.dataset.ready = 'true';
    resize(true);
    preloadSequence(false, () => renderMobileCanvas(state.progress));

    const scrubTween = gsap.to(state, {
      progress: 1,
      ease: 'none',
      onUpdate: () => renderMobileCanvas(state.progress),
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.85,
      },
    });
    activeTrigger = scrubTween.scrollTrigger ?? null;
    if (activeTrigger) {
      state.progress = activeTrigger.progress;
      renderMobileCanvas(state.progress);
    }

    const onResize = () => resize(false);
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      window.removeEventListener('resize', onResize);
      scrubTween.kill();
      activeTrigger = null;
    };
  });

  return () => {
    disposed = true;
    heroPreparedForIntro = false;
    stepHandlers.forEach(({ btn, handler }) => btn.removeEventListener('click', handler));
    mm.revert();
    frames.forEach((f) => {
      if (f && 'close' in f && typeof f.close === 'function') {
        try {
          f.close();
        } catch {
          // Ignorar si ya estaba liberado.
        }
      }
    });
  };
}
