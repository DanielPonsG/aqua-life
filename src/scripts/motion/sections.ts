/**
 * Coreografía unificada entre módulos, Header adaptativo y barra móvil de WhatsApp.
 *
 * - Encapsula todos los tweens y ScrollTriggers en `gsap.context()` y `gsap.matchMedia()`
 *   devolviendo una función de limpieza determinista (`() => void`) compatible con
 *   Astro `<ClientRouter />` (0 fugas de memoria entre navegaciones).
 * - Restringe toda animación exclusivamente a propiedades GPU (`transform`, `opacity`, `clip-path`).
 * - Mantiene mejora progresiva: sin JS o con `prefers-reduced-motion: reduce` todo el
 *   contenido permanece visible y funcional (incluido el contraste del Header adaptativo).
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from './core';

/** Sincroniza el contraste del Header oscuro sobre el Hero hacia superficie clara al salir. */
function initAdaptiveHeader(): ScrollTrigger | null {
  const header = document.querySelector<HTMLElement>('[data-site-header][data-over-hero="true"]');
  const hero = document.querySelector<HTMLElement>('[data-hero-scrub]');
  if (!header || !hero) return null;

  const setSurface = (pastHero: boolean) => {
    header.dataset.surface = pastHero ? 'light' : 'dark';
  };

  const syncNow = () => {
    const headerHeight = header.offsetHeight || 72;
    setSurface(hero.getBoundingClientRect().bottom <= headerHeight + 8);
  };
  syncNow();

  return ScrollTrigger.create({
    trigger: hero,
    start: () => `bottom ${(header.offsetHeight || 72) + 8}px`,
    end: 'max',
    onEnter: () => setSurface(true),
    onLeaveBack: () => setSurface(false),
    onRefresh: (self) =>
      setSurface(self.isActive || hero.getBoundingClientRect().bottom <= (header.offsetHeight || 72) + 8),
  });
}

/** Controla la barra flotante móvil de WhatsApp con ScrollTrigger (GPU puro, cross-browser). */
function initWhatsAppFloat(mm: gsap.MatchMedia): void {
  const bar = document.querySelector<HTMLElement>('[data-wa-float]');
  if (!bar) return;

  const hero = document.querySelector<HTMLElement>('[data-hero-scrub]');

  mm.add('(max-width: 767px)', () => {
    gsap.set(bar, { yPercent: 115, autoAlpha: 0, force3D: true });

    const show = () => {
      gsap.to(bar, {
        yPercent: 0,
        autoAlpha: 1,
        duration: 0.45,
        ease: 'power3.out',
        force3D: true,
        overwrite: 'auto',
      });
    };

    const hide = () => {
      gsap.to(bar, {
        yPercent: 115,
        autoAlpha: 0,
        duration: 0.28,
        ease: 'power2.in',
        force3D: true,
        overwrite: 'auto',
      });
    };

    const trigger = hero
      ? ScrollTrigger.create({
          trigger: hero,
          start: 'bottom 88%',
          end: 'max',
          onEnter: show,
          onLeaveBack: hide,
        })
      : ScrollTrigger.create({
          start: 'top -320',
          end: 'max',
          onEnter: show,
          onLeaveBack: hide,
        });

    if (trigger.isActive) {
      gsap.set(bar, { yPercent: 0, autoAlpha: 1, force3D: true });
    }

    return () => {
      trigger.kill();
      gsap.set(bar, { clearProps: 'transform,opacity,visibility' });
    };
  });
}

/**
 * Oculta la barra fija mientras el formulario «Arma tu pedido» está en pantalla: ahí el único
 * botón de envío debe ser el del formulario. Funciona también con movimiento reducido (solo CSS).
 */
function bindFloatSuppression(): () => void {
  const bar = document.querySelector<HTMLElement>('[data-wa-float]');
  const form = document.querySelector<HTMLElement>('[data-order-form]');
  if (!bar || !form || !('IntersectionObserver' in window)) return () => undefined;

  const observer = new IntersectionObserver(
    ([entry]) => {
      bar.dataset.suppressed = entry?.isIntersecting ? 'true' : 'false';
    },
    { threshold: 0 },
  );
  observer.observe(form);

  return () => {
    observer.disconnect();
    delete bar.dataset.suppressed;
  };
}

export function initSectionMotion(): () => void {
  const headerTrigger = initAdaptiveHeader();
  const unbindFloatSuppression = bindFloatSuppression();

  if (prefersReducedMotion()) {
    return () => {
      headerTrigger?.kill();
      unbindFloatSuppression();
    };
  }

  const mm = gsap.matchMedia();
  const ctx = gsap.context(() => {
    initWhatsAppFloat(mm);

    // 1. Encabezados en cascada (eyebrow -> título -> bajada -> acción)
    document.querySelectorAll<HTMLElement>('[data-motion="header-cascade"]').forEach((header) => {
      const children = Array.from(header.children).filter(
        (child): child is HTMLElement => child instanceof HTMLElement,
      );
      if (!children.length) return;

      const rect = header.getBoundingClientRect();
      if (window.scrollY < 20 && rect.top >= 0 && rect.top < window.innerHeight * 0.65) return;

      gsap.from(children, {
        y: 22,
        opacity: 0,
        duration: 0.72,
        stagger: 0.08,
        ease: 'power3.out',
        force3D: true,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: header,
          start: 'top 88%',
          once: true,
          fastScrollEnd: true,
        },
      });
    });

    // 2. Grupos escalonados (métricas, fichas de producto, comunas, etapas, FAQ)
    document.querySelectorAll<HTMLElement>('[data-motion="stagger-group"]').forEach((group) => {
      const items = Array.from(group.querySelectorAll<HTMLElement>(':scope > [data-motion-item], [data-motion-item]')).filter(
        (item) => item.closest('[data-motion="stagger-group"]') === group,
      );
      if (!items.length) return;

      const totalStagger = Math.min(0.42, Math.max(0.14, (items.length - 1) * 0.075));

      gsap.from(items, {
        y: 24,
        opacity: 0,
        duration: 0.68,
        stagger: { amount: totalStagger, ease: 'power2.out' },
        ease: 'power3.out',
        force3D: true,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: group,
          start: 'top 86%',
          once: true,
          fastScrollEnd: true,
        },
      });
    });

    // 3. Fotografías editoriales con máscara clip-path + de-zoom sutil (+ parallax solo en desktop)
    document.querySelectorAll<HTMLElement>('[data-motion="clip-media"]').forEach((wrapper) => {
      const img = wrapper.querySelector<HTMLElement>('img');
      const wantsParallax = wrapper.dataset.parallax === 'true';

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: wrapper,
          start: 'top 86%',
          once: true,
          fastScrollEnd: true,
        },
      });

      tl.fromTo(
        wrapper,
        {
          clipPath: 'inset(10% 0% 0% 0% round 6px)',
          opacity: 0.35,
        },
        {
          clipPath: 'inset(0% 0% 0% 0% round 6px)',
          opacity: 1,
          duration: 0.92,
          ease: 'expo.out',
          clearProps: 'clipPath,opacity',
        },
        0,
      );

      if (img && !wantsParallax) {
        tl.fromTo(
          img,
          { scale: 1.07, force3D: true },
          {
            scale: 1,
            duration: 1.05,
            ease: 'power3.out',
            force3D: true,
            clearProps: 'transform',
          },
          0,
        );
      }

      if (img && wantsParallax) {
        mm.add('(max-width: 1023px)', () => {
          const zoomTween = gsap.fromTo(
            img,
            { scale: 1.06, force3D: true },
            {
              scale: 1,
              duration: 1.0,
              ease: 'power3.out',
              force3D: true,
              clearProps: 'transform',
              scrollTrigger: {
                trigger: wrapper,
                start: 'top 86%',
                once: true,
                fastScrollEnd: true,
              },
            },
          );
          return () => zoomTween.kill();
        });

        mm.add('(min-width: 1024px)', () => {
          const parallaxTween = gsap.fromTo(
            img,
            { yPercent: -5, scale: 1.1, force3D: true },
            {
              yPercent: 5,
              scale: 1.1,
              ease: 'none',
              force3D: true,
              scrollTrigger: {
                trigger: wrapper,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1.0,
              },
            },
          );
          return () => {
            parallaxTween.kill();
            gsap.set(img, { clearProps: 'transform' });
          };
        });
      }
    });

    // 4. Líneas de progreso y trazos de ruta vinculados al scroll (reemplaza animation-timeline: view())
    document.querySelectorAll<HTMLElement>('[data-motion="scrub-line"]').forEach((line) => {
      const trigger = line.closest<HTMLElement>('[data-scrub-trigger]') ?? line;
      gsap.fromTo(
        line,
        { scaleX: 0, transformOrigin: 'left center', force3D: true },
        {
          scaleX: 1,
          ease: 'none',
          force3D: true,
          scrollTrigger: {
            trigger,
            start: 'top 86%',
            end: 'top 36%',
            scrub: 0.9,
          },
        },
      );
    });

    // 5. Bloques simples [data-motion="fade-up"]
    document.querySelectorAll<HTMLElement>('[data-motion="fade-up"]').forEach((el) => {
      gsap.from(el, {
        y: 22,
        opacity: 0,
        duration: 0.72,
        ease: 'power3.out',
        force3D: true,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
          once: true,
          fastScrollEnd: true,
        },
      });
    });
  });

  return () => {
    headerTrigger?.kill();
    unbindFloatSuppression();
    mm.revert();
    ctx.revert();
  };
}
