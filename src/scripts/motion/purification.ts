/**
 * Motor GSAP del Motion Graphics interactivo de purificación de AquaLife.
 *
 * Usa los plugins profesionales incluidos en GSAP 3.15 (`DrawSVGPlugin`,
 * `MotionPathPlugin`, `MorphSVGPlugin`) sobre un esquema técnico SVG ligero:
 * - 01 Filtros: partículas de sedimento retenidas + cambio de flujo a agua clara.
 * - 02 Osmosis inversa: membrana semipermeable separando agua pura y rechazo de sales.
 * - 03 Luz ultravioleta: pulsos UV-C limpios (GPU scale/opacity) sin filtros blur pesados.
 * - 04 Ozono y sellado: llenado del bidón 20 L con onda `MorphSVG`, microburbujas O₃
 *   y descenso hermético del sello azul `#2BB3E6`.
 *
 * Pausa automáticamente fuera del viewport (`IntersectionObserver`), respeta
 * `prefers-reduced-motion: reduce` y devuelve limpieza completa para `<ClientRouter />`.
 */
import gsap from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { prefersReducedMotion } from './core';

gsap.registerPlugin(DrawSVGPlugin, MotionPathPlugin, MorphSVGPlugin);

interface StageCopy {
  number: string;
  title: string;
  detail: string;
  tag: string;
}

export function initPurificationMotion(): () => void {
  const roots = Array.from(document.querySelectorAll<HTMLElement>('[data-purification-stage]'));
  if (!roots.length) return () => undefined;

  const cleanups: Array<() => void> = [];

  roots.forEach((root) => {
    const stages: StageCopy[] = JSON.parse(root.dataset.stages ?? '[]');
    const stageBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-pmg-tab]'));
    const allBtn = root.querySelector<HTMLButtonElement>('[data-pmg-all]');
    const toggleBtn = root.querySelector<HTMLButtonElement>('[data-pmg-toggle]');
    const toggleLabel = root.querySelector<HTMLElement>('[data-pmg-toggle-label]');
    const stageGroups = Array.from(root.querySelectorAll<SVGGElement>('[data-pmg-chamber]'));
    const statusDot = root.querySelector<HTMLElement>('[data-pmg-live-dot]');
    const statusText = root.querySelector<HTMLElement>('[data-pmg-live-text]');

    // Panel de lectura sincronizado
    const readoutNum = root.querySelector<HTMLElement>('[data-pmg-num]');
    const readoutTitle = root.querySelector<HTMLElement>('[data-pmg-title]');
    const readoutDetail = root.querySelector<HTMLElement>('[data-pmg-detail]');
    const readoutTag = root.querySelector<HTMLElement>('[data-pmg-tag]');
    const readout = root.querySelector<HTMLElement>('[data-pmg-readout]');
    // El panel se anuncia solo cuando la persona elige una etapa, no en cada avance automático.
    const setAnnounce = (on: boolean) => readout?.setAttribute('aria-live', on ? 'polite' : 'off');

    let activeStage = 0; // 0..3
    let autoCycle = true;
    let isPaused = false;
    let inView = true;
    let cycleTimer = 0;

    const applyStageUI = (index: number, highlightSingle: boolean): void => {
      activeStage = index;
      const copy = stages[index];

      stageBtns.forEach((btn, i) => {
        const selected = i === index;
        btn.dataset.active = selected ? 'true' : 'false';
        btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
      });

      if (allBtn) {
        allBtn.dataset.active = !highlightSingle ? 'true' : 'false';
        allBtn.setAttribute('aria-pressed', !highlightSingle ? 'true' : 'false');
      }

      stageGroups.forEach((group, i) => {
        const isTarget = !highlightSingle || i === index;
        const isFocused = i === index;
        group.dataset.focused = isFocused ? 'true' : 'false';
        gsap.to(group, {
          opacity: isTarget ? 1 : 0.3,
          duration: 0.35,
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
    };

    const reduced = prefersReducedMotion();
    if (reduced) {
      applyStageUI(0, false);
      if (toggleBtn) toggleBtn.hidden = true;
      if (statusText) statusText.textContent = 'Vista estática';

      const handlers: Array<{ el: HTMLButtonElement; fn: () => void }> = [];
      stageBtns.forEach((btn, idx) => {
        const fn = () => {
          setAnnounce(true);
          applyStageUI(idx, true);
        };
        btn.addEventListener('click', fn);
        handlers.push({ el: btn, fn });
      });
      const allFn = () => applyStageUI(activeStage, false);
      allBtn?.addEventListener('click', allFn);

      cleanups.push(() => {
        handlers.forEach(({ el, fn }) => el.removeEventListener('click', fn));
        allBtn?.removeEventListener('click', allFn);
      });
      return;
    }

    const animations: gsap.core.Animation[] = [];
    const track = <T extends gsap.core.Animation>(anim: T): T => {
      animations.push(anim);
      return anim;
    };

    const ctx = gsap.context(() => {
      // 1. Trazado inicial limpio de tuberías sanitarias con DrawSVGPlugin
      track(
        gsap.from('[data-pmg-pipe-reveal]', {
          drawSVG: '0%',
          duration: 1.15,
          stagger: 0.14,
          ease: 'power2.inOut',
        }),
      );

      // 2. Corriente animada continua en todas las tuberías conectoras
      track(
        gsap.to('[data-pmg-stream]', {
          strokeDashoffset: -36,
          duration: 1.1,
          repeat: -1,
          ease: 'none',
        }),
      );

      // 3. ETAPA 01 · Partículas de sedimentos que viajan por entrada y quedan atrapadas en el filtro
      const inletPath = root.querySelector<SVGPathElement>('[data-pmg-path="inlet"]');
      const rawParticles = gsap.utils.toArray<SVGElement>('[data-pmg-raw-particle]', root);
      if (inletPath) {
        rawParticles.forEach((particle, i) => {
          const tl = track(gsap.timeline({ repeat: -1, delay: i * 0.42 }));
          tl.set(particle, { opacity: 0, scale: 0.85 })
            .to(particle, { opacity: 0.95, duration: 0.18 })
            .to(
              particle,
              {
                motionPath: {
                  path: inletPath,
                  align: inletPath,
                  alignOrigin: [0.5, 0.5],
                },
                duration: 1.35,
                ease: 'power1.in',
              },
              0,
            )
            // Al llegar a la malla de sedimentos, frena y se desvanece retenida
            .to(particle, { opacity: 0, scale: 0.35, duration: 0.3 }, '-=0.22');
        });
      }

      // Flujo limpio saliendo del lecho de carbón activado
      const cleanDrops1 = gsap.utils.toArray<SVGElement>('[data-pmg-clean-s1]', root);
      const pathS1Out = root.querySelector<SVGPathElement>('[data-pmg-path="s1-out"]');
      if (pathS1Out) {
        cleanDrops1.forEach((drop, i) => {
          track(
            gsap.fromTo(
              drop,
              { opacity: 0.9 },
              {
                motionPath: {
                  path: pathS1Out,
                  align: pathS1Out,
                  alignOrigin: [0.5, 0.5],
                },
                duration: 1.4,
                repeat: -1,
                delay: i * 0.46,
                ease: 'none',
              },
            ),
          );
        });
      }

      // 4. ETAPA 02 · Osmosis inversa: agua pura atraviesa membrana; sales rebotan a rechazo
      const pureOsmosis = gsap.utils.toArray<SVGElement>('[data-pmg-osmosis-pure]', root);
      const pathOsmPure = root.querySelector<SVGPathElement>('[data-pmg-path="osmosis-pure"]');
      if (pathOsmPure) {
        pureOsmosis.forEach((drop, i) => {
          track(
            gsap.to(drop, {
              motionPath: {
                path: pathOsmPure,
                align: pathOsmPure,
                alignOrigin: [0.5, 0.5],
              },
              duration: 1.8,
              repeat: -1,
              delay: i * 0.45,
              ease: 'none',
            }),
          );
        });
      }

      const rejectIons = gsap.utils.toArray<SVGElement>('[data-pmg-osmosis-reject]', root);
      const pathOsmReject = root.querySelector<SVGPathElement>('[data-pmg-path="osmosis-reject"]');
      if (pathOsmReject) {
        rejectIons.forEach((ion, i) => {
          const tl = track(gsap.timeline({ repeat: -1, delay: i * 0.65 }));
          tl.set(ion, { opacity: 0 })
            .to(ion, { opacity: 0.9, duration: 0.15 })
            .to(
              ion,
              {
                motionPath: {
                  path: pathOsmReject,
                  align: pathOsmReject,
                  alignOrigin: [0.5, 0.5],
                },
                duration: 1.75,
                ease: 'power1.inOut',
              },
              0,
            )
            .to(ion, { opacity: 0, duration: 0.25 }, '-=0.25');
        });
      }

      // Aguja del manómetro de presión en cámara de ósmosis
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

      // 5. ETAPA 03 · Luz Ultravioleta (ondas limpias + flujo cristalino)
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

      const uvDrops = gsap.utils.toArray<SVGElement>('[data-pmg-uv-drop]', root);
      const pathUv = root.querySelector<SVGPathElement>('[data-pmg-path="uv-flow"]');
      if (pathUv) {
        uvDrops.forEach((drop, i) => {
          track(
            gsap.to(drop, {
              motionPath: {
                path: pathUv,
                align: pathUv,
                alignOrigin: [0.5, 0.5],
              },
              duration: 1.5,
              repeat: -1,
              delay: i * 0.38,
              ease: 'none',
            }),
          );
        });
      }

      // 6. ETAPA 04 · Ozono (O₃), llenado de bidón con MorphSVG y sellado hermético
      const wavePath = root.querySelector<SVGPathElement>('[data-pmg-wave-path]');
      const waveAlt = root.querySelector<SVGPathElement>('[data-pmg-wave-alt]');
      if (wavePath && waveAlt) {
        track(
          gsap.to(wavePath, {
            morphSVG: waveAlt,
            duration: 1.25,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          }),
        );
      }

      // Microburbujas de ozono ascendentes dentro del bidón
      gsap.utils.toArray<SVGElement>('[data-pmg-o3-bubble]', root).forEach((bubble, i) => {
        track(
          gsap.fromTo(
            bubble,
            { y: 18, opacity: 0 },
            {
              y: -48,
              opacity: 0.85,
              duration: 1.45 + (i % 3) * 0.25,
              repeat: -1,
              delay: i * 0.28,
              ease: 'power1.out',
              keyframes: [{ opacity: 0.85, offset: 0.3 }, { opacity: 0, offset: 1 }],
            },
          ),
        );
      });

      // Ciclo coreografiado de llenado del bidón + cierre del sello azul #2BB3E6
      const fillGroup = root.querySelector<SVGGElement>('[data-pmg-liquid-level]');
      const sealCap = root.querySelector<SVGGElement>('[data-pmg-seal-cap]');
      const sealRing = root.querySelector<SVGCircleElement>('[data-pmg-seal-ring]');
      const sealBadge = root.querySelector<SVGGElement>('[data-pmg-seal-badge]');

      if (fillGroup && sealCap) {
        const bottleTl = track(gsap.timeline({ repeat: -1, repeatDelay: 0.8 }));
        bottleTl
          .set(fillGroup, { y: 102 })
          .set(sealCap, { y: -24, opacity: 0 })
          .set(sealRing, { scale: 0.65, opacity: 0, transformOrigin: '50% 50%' })
          .set(sealBadge, { opacity: 0, y: 6 })
          // Llenado suave del bidón de 20 L
          .to(fillGroup, { y: 0, duration: 2.35, ease: 'power1.inOut' })
          // Descenso y acople hermético de la tapa/sello #2BB3E6
          .to(sealCap, { y: 0, opacity: 1, duration: 0.45, ease: 'back.out(1.6)' }, '-=0.15')
          .to(sealRing, { scale: 1.55, opacity: 0.85, duration: 0.28, ease: 'power2.out' }, '-=0.05')
          .to(sealRing, { opacity: 0, duration: 0.32, ease: 'power1.out' })
          .to(sealBadge, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, '-=0.45')
          .to({}, { duration: 1.35 });
      }
    }, root);

    const setPlaybackState = (shouldPlay: boolean): void => {
      animations.forEach((anim) => {
        if (shouldPlay) anim.resume();
        else anim.pause();
      });
      if (statusDot) statusDot.dataset.running = shouldPlay ? 'true' : 'false';
    };

    const syncRunning = (): void => {
      const running = !isPaused && inView;
      setPlaybackState(running);
      if (toggleBtn) toggleBtn.setAttribute('aria-pressed', isPaused ? 'true' : 'false');
      if (toggleLabel) toggleLabel.textContent = isPaused ? 'Reanudar' : 'Pausar';
      if (statusText) statusText.textContent = isPaused ? 'En pausa' : 'Reproduciendo';
    };

    const stopCycleTimer = (): void => {
      window.clearInterval(cycleTimer);
      cycleTimer = 0;
    };

    const startCycleTimer = (): void => {
      stopCycleTimer();
      if (!autoCycle || stages.length < 2) return;
      cycleTimer = window.setInterval(() => {
        if (isPaused || !inView) return;
        applyStageUI((activeStage + 1) % stages.length, false);
      }, 3600);
    };

    // Controles interactivos
    const tabHandlers: Array<{ el: HTMLButtonElement; fn: () => void }> = [];
    stageBtns.forEach((btn, idx) => {
      const fn = () => {
        autoCycle = false;
        stopCycleTimer();
        setAnnounce(true);
        applyStageUI(idx, true);
      };
      btn.addEventListener('click', fn);
      tabHandlers.push({ el: btn, fn });
    });

    const onAllClick = () => {
      autoCycle = true;
      setAnnounce(false);
      applyStageUI(activeStage, false);
      startCycleTimer();
    };
    allBtn?.addEventListener('click', onAllClick);

    const onToggleClick = () => {
      isPaused = !isPaused;
      syncRunning();
    };
    toggleBtn?.addEventListener('click', onToggleClick);

    // Pausa automática fuera del viewport para 0 % CPU en segundo plano
    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        syncRunning();
      },
      { rootMargin: '80px 0px 80px 0px' },
    );
    observer.observe(root);

    applyStageUI(0, false);
    syncRunning();
    startCycleTimer();

    cleanups.push(() => {
      stopCycleTimer();
      observer.disconnect();
      tabHandlers.forEach(({ el, fn }) => el.removeEventListener('click', fn));
      allBtn?.removeEventListener('click', onAllClick);
      toggleBtn?.removeEventListener('click', onToggleClick);
      ctx.revert();
    });
  });

  return () => {
    cleanups.forEach((fn) => fn());
  };
}
