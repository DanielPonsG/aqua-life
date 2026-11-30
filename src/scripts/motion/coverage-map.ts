/**
 * Controlador del mapa esquemático SVG de cobertura (Planta Graneros y comunas cercanas).
 *
 * - Anima el trazado de rutas de reparto desde Graneros con GSAP `DrawSVGPlugin`.
 * - Sincroniza selección interactiva entre pines del mapa y enlaces de `CoverageList`.
 * - Actualiza el CTA «Pedir aquí» (formulario con la comuna elegida) sin dependencias de mapas externos.
 */
import gsap from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { prefersReducedMotion } from './core';

gsap.registerPlugin(DrawSVGPlugin);

interface MapNodeData {
  name: string;
  note: string;
  href: string;
}

export function initCoverageMap(): () => void {
  const roots = Array.from(document.querySelectorAll<HTMLElement>('[data-coverage-map]'));
  if (!roots.length) return () => undefined;

  const cleanups: Array<() => void> = [];

  roots.forEach((root) => {
    const data: MapNodeData[] = JSON.parse(root.dataset.communes ?? '[]');
    const pinBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-map-pin]'));
    const routes = Array.from(root.querySelectorAll<SVGPathElement>('[data-map-route]'));
    const selectedName = root.querySelector<HTMLElement>('[data-map-selected-name]');
    const selectedNote = root.querySelector<HTMLElement>('[data-map-selected-note]');
    const selectedLink = root.querySelector<HTMLAnchorElement>('[data-map-selected-link]');

    const selectCommune = (name: string) => {
      const entry = data.find((d) => d.name === name) ?? data[0];
      if (!entry) return;

      pinBtns.forEach((btn) => {
        const active = btn.dataset.mapPin === entry.name;
        btn.dataset.active = active ? 'true' : 'false';
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      routes.forEach((route) => {
        const active = route.dataset.mapRoute === entry.name;
        route.dataset.active = active ? 'true' : 'false';
      });

      if (selectedName) selectedName.textContent = entry.name;
      if (selectedNote) selectedNote.textContent = entry.note;
      if (selectedLink) {
        selectedLink.href = entry.href;
        selectedLink.setAttribute('aria-label', `Pedir aquí: armar pedido con reparto en ${entry.name}`);
      }
    };

    const handlers: Array<{ el: HTMLElement; ev: string; fn: () => void }> = [];

    pinBtns.forEach((btn) => {
      const name = btn.dataset.mapPin ?? '';
      const fn = () => selectCommune(name);
      btn.addEventListener('click', fn);
      handlers.push({ el: btn, ev: 'click', fn });
    });

    // Sincronizar también al pasar el cursor o enfocar la lista de comunas cercana
    const listLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-commune-link]'));
    listLinks.forEach((link) => {
      const name = link.dataset.communeLink ?? '';
      if (!name) return;
      const fn = () => selectCommune(name);
      link.addEventListener('mouseenter', fn);
      link.addEventListener('focus', fn);
      handlers.push({ el: link, ev: 'mouseenter', fn }, { el: link, ev: 'focus', fn });
    });

    selectCommune(root.dataset.defaultCommune || data[0]?.name || 'Graneros');

    let ctx: gsap.Context | null = null;
    if (!prefersReducedMotion()) {
      ctx = gsap.context(() => {
        gsap.from('[data-map-route]', {
          drawSVG: '0%',
          duration: 0.9,
          stagger: 0.08,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: root,
            start: 'top 84%',
            once: true,
          },
        });
      }, root);
    }

    cleanups.push(() => {
      handlers.forEach(({ el, ev, fn }) => el.removeEventListener(ev, fn));
      ctx?.revert();
    });
  });

  return () => {
    cleanups.forEach((fn) => fn());
  };
}
