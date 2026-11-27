/**
 * Entradas suaves al hacer scroll para los elementos con [data-reveal].
 * - El contenido es visible por defecto (sin JS o con movimiento reducido no pasa nada).
 * - Solo se ocultan los elementos que NO están en pantalla en la primera lectura del
 *   observer: nada parpadea arriba y no se fuerza un recálculo de layout al cargar.
 * - Los que entran juntos se escalonan 90 ms.
 */
const ANIMATION = ['animate-fade-in-up', 'animate-duration-500', 'animate-ease-out'];
const STAGGER_MS = 90;

export function initReveal(): void {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const targets = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (!targets.length) return;

  const seen = new WeakSet<Element>();

  const observer = new IntersectionObserver(
    (entries) => {
      let stagger = 0;
      for (const entry of entries) {
        const el = entry.target as HTMLElement;

        // Primera lectura: lo visible se queda como está; lo demás espera oculto.
        if (!seen.has(el)) {
          seen.add(el);
          if (entry.isIntersecting) observer.unobserve(el);
          else el.classList.add('reveal-pending');
          continue;
        }

        if (!entry.isIntersecting) continue;
        el.style.animationDelay = `${stagger++ * STAGGER_MS}ms`;
        el.classList.remove('reveal-pending');
        el.classList.add(...ANIMATION);
        observer.unobserve(el);
      }
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.1 },
  );

  targets.forEach((el) => observer.observe(el));
}
