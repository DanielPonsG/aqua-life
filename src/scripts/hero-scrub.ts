/**
 * Motor cinematográfico de scroll-scrubbing en <canvas> 2D para el Hero de AquaLife.
 *
 * Dos modos automáticos (sin cambiar código al sumar el video de Google Veo):
 * 1. Modo secuencia (hasSequence = true): precarga progresiva en 2 pasadas de los ~90
 *    fotogramas .webp generados por `npm run video:frames` (desktop o móvil según viewport).
 * 2. Modo cinematográfico procedural (hasSequence = false): usa la imagen LCP ya cargada
 *    para animar un dolly-in continuo hacia el sello azul #2BB3E6, desplazamiento orbital
 *    sutil y destellos/burbujas acuáticas controladas por el scroll a 60 fps.
 *
 * Respeta `prefers-reduced-motion: reduce` y `navigator.connection.saveData`, y pausa el
 * bucle de animación cuando el Hero sale del viewport.
 */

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
  x: number; // offset relativo al centro del bidón (-0.5..0.5)
  y: number; // fase vertical (0..1)
  r: number; // radio base en px
  speed: number;
  alpha: number;
}

// Microburbujas deterministas (sin parpadeo aleatorio) confinadas dentro del cuerpo del bidón.
const BUBBLES: Bubble[] = Array.from({ length: 18 }, (_, i) => ({
  x: Math.sin(i * 2.37) * 0.36,
  y: (i * 0.173) % 1,
  r: 1.2 + (i % 4) * 0.65,
  speed: 0.45 + (i % 5) * 0.14,
  alpha: 0.14 + (i % 3) * 0.08,
}));

export function initHeroScrub(): void {
  const section = document.querySelector<HTMLElement>('[data-hero-scrub]');
  if (!section) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = section.querySelector<HTMLCanvasElement>('[data-hero-canvas]');
  const posterImg = section.querySelector<HTMLImageElement>('[data-hero-poster] img');
  const beatEls = Array.from(section.querySelectorAll<HTMLElement>('[data-hero-beat]'));
  const stepButtons = Array.from(section.querySelectorAll<HTMLButtonElement>('[data-hero-step]'));
  const progressBar = section.querySelector<HTMLElement>('[data-hero-progress]');
  const scrollHint = section.querySelector<HTMLElement>('[data-hero-hint]');

  if (!canvas || !posterImg || beatEls.length < 3) return;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  const config: FrameConfig = {
    hasSequence: section.dataset.hasSequence === 'true',
    count: Number(section.dataset.frameCount || '0'),
    desktopBase: section.dataset.desktopDir || '',
    mobileBase: section.dataset.mobileDir || '',
  };

  // Respetar ahorro de datos en conexiones móviles limitadas.
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const useSequence = config.hasSequence && config.count > 1 && !conn?.saveData;

  const frames: Array<HTMLImageElement | null> = useSequence ? new Array(config.count).fill(null) : [];
  let sequenceReadyCount = 0;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let targetProgress = 0;
  let smoothProgress = 0;
  let inView = true;
  let rafId = 0;
  let lastActiveBeat = 0;

  const resize = (): void => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    render(smoothProgress);
  };

  const computeScrollProgress = (): number => {
    const rect = section.getBoundingClientRect();
    const scrollable = section.offsetHeight - window.innerHeight;
    if (scrollable <= 1) return 0;
    return clamp01(-rect.top / scrollable);
  };

  /**
   * Calcula encuadre inteligente del fotograma 16:9:
   * - En desktop: llena el lienzo centrando el bidón a la derecha (x ≈ 72%) con dolly-in hacia el sello.
   * - En móvil: ubica el bidón centrado en la zona inferior bajo los textos sin recortarlo lateralmente.
   */
  const drawFrameImage = (
    img: HTMLImageElement,
    progress: number,
    isProcedural: boolean,
  ): { jugCx: number; jugCy: number; jugW: number; jugH: number } => {
    const iw = img.naturalWidth || 1376;
    const ih = img.naturalHeight || 768;

    ctx.fillStyle = '#061d2f';
    ctx.fillRect(0, 0, width, height);

    const isDesktop = width >= 1024;
    const isTablet = width >= 640 && width < 1024;

    // En modo procedural aplicamos dolly-in suave y enfoque gradual hacia el cuello/sello superior.
    const zoom = isProcedural ? 1 + smoothstep(0, 1, progress) * (isDesktop ? 0.44 : 0.34) : 1;
    const panUp = isProcedural ? smoothstep(0.15, 1, progress) * (isDesktop ? 0.14 : 0.11) : 0;
    const driftX = isProcedural ? Math.sin(progress * Math.PI) * (isDesktop ? -14 : 0) : 0;
    const tiltRad = isProcedural ? -0.028 * smoothstep(0.1, 1, progress) : 0;

    let drawW: number;
    let drawH: number;
    let drawX: number;
    let drawY: number;

    if (isDesktop) {
      const baseScale = Math.max(width / iw, height / ih) * zoom;
      drawW = iw * baseScale;
      drawH = ih * baseScale;
      // Ancla en el centro del bidón (72.3%, 50%) para que el dolly-in mantenga espacio limpio a la izquierda.
      const anchorImgX = 0.723;
      const anchorImgY = 0.5 - panUp;
      const targetScreenX = width * 0.73 + driftX;
      const targetScreenY = height * 0.52;
      drawX = targetScreenX - drawW * anchorImgX;
      drawY = targetScreenY - drawH * anchorImgY;
    } else {
      // En móvil y tablet: ajustamos el alto del bidón para que brille debajo del bloque de texto sin cortes.
      const jugTargetHeight = height * (isTablet ? 0.58 : 0.49) * zoom;
      const baseScale = jugTargetHeight / (ih * 0.84);
      drawW = iw * baseScale;
      drawH = ih * baseScale;
      const anchorImgX = 0.723;
      const anchorImgY = 0.5 - panUp;
      const targetScreenX = width * (isTablet ? 0.7 : 0.52);
      const targetScreenY = height * (isTablet ? 0.56 : 0.73);
      drawX = targetScreenX - drawW * anchorImgX;
      drawY = targetScreenY - drawH * anchorImgY;
    }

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

  /** Destellos acuáticos y microburbujas discretas confinadas al volumen del bidón (modo procedural). */
  const drawCausticAccents = (
    geom: { jugCx: number; jugCy: number; jugW: number; jugH: number },
    progress: number,
  ): void => {
    const { jugCx, jugCy, jugW, jugH } = geom;
    const midPulse = Math.sin(progress * Math.PI); // máximo cerca del 50 % (etapa de purificación)
    const sealPulse = smoothstep(0.55, 0.96, progress); // realce sutil en el sello azul al final

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // 1. Halo de luz de contorno celeste #2BB3E6 alrededor del bidón
    const rimGrad = ctx.createRadialGradient(jugCx, jugCy, jugW * 0.2, jugCx, jugCy, Math.max(jugW, jugH) * 0.75);
    rimGrad.addColorStop(0, `rgba(43, 179, 230, ${(0.07 + midPulse * 0.08).toFixed(3)})`);
    rimGrad.addColorStop(0.55, `rgba(43, 179, 230, ${(0.03 + midPulse * 0.04).toFixed(3)})`);
    rimGrad.addColorStop(1, 'rgba(6, 29, 47, 0)');
    ctx.fillStyle = rimGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Barrido luminoso diagonal tipo cáustica sobre el agua interior
    const sweepY = jugCy + (0.35 - progress * 0.75) * jugH;
    const sweepGrad = ctx.createRadialGradient(jugCx, sweepY, 2, jugCx, sweepY, jugW * 0.72);
    sweepGrad.addColorStop(0, `rgba(130, 226, 255, ${(0.1 + midPulse * 0.14).toFixed(3)})`);
    sweepGrad.addColorStop(1, 'rgba(43, 179, 230, 0)');
    ctx.fillStyle = sweepGrad;
    ctx.beginPath();
    ctx.ellipse(jugCx, jugCy + jugH * 0.04, jugW * 0.44, jugH * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Microburbujas ascendentes sutiles dentro de la columna de agua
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

    // 4. Brillo limpio sobre la zona del sello termoencogible azul (#2BB3E6) al llegar al bloque 3
    if (sealPulse > 0.01) {
      const capY = jugCy - jugH * 0.42;
      const capGrad = ctx.createRadialGradient(jugCx, capY, 2, jugCx, capY, jugW * 0.52);
      capGrad.addColorStop(0, `rgba(90, 215, 255, ${(sealPulse * 0.22).toFixed(3)})`);
      capGrad.addColorStop(1, 'rgba(43, 179, 230, 0)');
      ctx.fillStyle = capGrad;
      ctx.fillRect(jugCx - jugW, capY - jugW, jugW * 2, jugW * 2);
    }

    ctx.restore();
  };

  const getSequenceFrame = (progress: number): HTMLImageElement | null => {
    if (!sequenceReadyCount) return null;
    const ideal = Math.min(config.count - 1, Math.max(0, Math.round(progress * (config.count - 1))));
    if (frames[ideal]) return frames[ideal];
    for (let offset = 1; offset < config.count; offset++) {
      if (ideal - offset >= 0 && frames[ideal - offset]) return frames[ideal - offset];
      if (ideal + offset < config.count && frames[ideal + offset]) return frames[ideal + offset];
    }
    return null;
  };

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
        translateY = (1 - t) * 24;
      } else if (progress > r.outStart) {
        const t = smoothstep(r.outStart, r.outEnd, progress);
        opacity = 1 - t;
        translateY = -t * 20;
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

  const render = (progress: number): void => {
    if (!width || !height) return;
    const seqFrame = useSequence ? getSequenceFrame(progress) : null;
    if (seqFrame) {
      drawFrameImage(seqFrame, progress, false);
    } else if (posterImg.complete && posterImg.naturalWidth > 0) {
      const geom = drawFrameImage(posterImg, progress, true);
      drawCausticAccents(geom, progress);
    }
    updateBeats(progress);
  };

  const tick = (): void => {
    rafId = 0;
    const diff = targetProgress - smoothProgress;
    if (Math.abs(diff) > 0.0004) {
      smoothProgress += diff * 0.14;
      render(smoothProgress);
      if (inView) rafId = requestAnimationFrame(tick);
    } else {
      smoothProgress = targetProgress;
      render(smoothProgress);
    }
  };

  const scheduleTick = (): void => {
    if (!inView) return;
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  const onScroll = (): void => {
    targetProgress = computeScrollProgress();
    scheduleTick();
  };

  // Navegación directa desde el indicador 01 / 02 / 03
  const stepTargets = [0, 0.5, 0.96];
  stepButtons.forEach((btn, i) => {
    btn.addEventListener('click', () => {
      const scrollable = section.offsetHeight - window.innerHeight;
      const top = section.offsetTop + scrollable * stepTargets[i];
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });

  // Precarga en 2 pasadas de la secuencia WebP (solo cuando existe y tras el primer pintado)
  const preloadSequence = (): void => {
    if (!useSequence) return;
    const base = window.innerWidth >= 768 ? config.desktopBase : config.mobileBase;
    if (!base) return;

    const loadIndex = (index: number): Promise<void> =>
      new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          frames[index] = img;
          sequenceReadyCount++;
          if (sequenceReadyCount === 1) render(smoothProgress);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = `${base}/frame-${String(index + 1).padStart(3, '0')}.webp`;
      });

    const firstPass: number[] = [];
    const secondPass: number[] = [];
    for (let i = 0; i < config.count; i++) {
      if (i % 4 === 0 || i === config.count - 1) firstPass.push(i);
      else secondPass.push(i);
    }

    const runBatches = async (indices: number[], batchSize: number): Promise<void> => {
      for (let i = 0; i < indices.length; i += batchSize) {
        await Promise.all(indices.slice(i, i + batchSize).map(loadIndex));
      }
    };

    void runBatches(firstPass, 6).then(() => runBatches(secondPass, 6));
  };

  const start = (): void => {
    canvas.dataset.ready = 'true';
    targetProgress = computeScrollProgress();
    smoothProgress = targetProgress;
    resize();

    const startPreload = () => {
      if ('requestIdleCallback' in window) {
        window.requestIdleCallback(preloadSequence, { timeout: 1200 });
      } else {
        setTimeout(preloadSequence, 250);
      }
    };
    if (document.readyState === 'complete') startPreload();
    else window.addEventListener('load', startPreload, { once: true });
  };

  const observer = new IntersectionObserver(
    (entries) => {
      inView = entries[0]?.isIntersecting ?? true;
      if (inView) {
        targetProgress = computeScrollProgress();
        scheduleTick();
      }
    },
    { rootMargin: '120px 0px 120px 0px' },
  );
  observer.observe(section);

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', resize, { passive: true });

  if (posterImg.complete && posterImg.naturalWidth > 0) {
    start();
  } else {
    posterImg.addEventListener('load', start, { once: true });
  }
}
