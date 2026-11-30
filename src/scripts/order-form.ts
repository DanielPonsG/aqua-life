/**
 * Formulario «Arma tu pedido» + calculadora rápida de consumo mensual.
 *
 * - Mejora progresiva: sin JS el formulario igual abre WhatsApp con un mensaje general.
 * - Con JS: arma el mensaje prellenado, anima el total referencial con GSAP, ofrece
 *   presets de cantidad (1, 2, 3, 5), recuerda la última comuna elegida en `localStorage`,
 *   acepta preselección por URL (`?producto=...&cantidad=...`) y se limpia al cambiar
 *   de página con `<ClientRouter />`.
 */
import gsap from 'gsap';
import { orderMessage } from '@/lib/whatsapp';
import { formatCLP } from '@/lib/format';
import { prefersReducedMotion, scrollToElement } from './motion/core';

interface ClientProduct {
  id: string;
  name: string;
  volume: string;
  price: number | null;
  description: string;
}

const MIN = 1;
const MAX = 50;
const COMMUNE_STORAGE_KEY = 'aqualife:commune';

export function initOrderForm(form: HTMLFormElement): () => void {
  const products: ClientProduct[] = JSON.parse(form.dataset.products ?? '[]');
  const qty = form.querySelector<HTMLInputElement>('[data-order-qty]');
  const commune = form.querySelector<HTMLSelectElement>('[data-order-commune]');
  const address = form.querySelector<HTMLInputElement>('[data-order-address]');
  const text = form.querySelector<HTMLInputElement>('[data-order-text]');
  const total = form.querySelector<HTMLOutputElement>('[data-order-total]');
  const desc = form.querySelector<HTMLElement>('[data-order-desc]');
  const minus = form.querySelector<HTMLButtonElement>('[data-step="-1"]');
  const plus = form.querySelector<HTMLButtonElement>('[data-step="1"]');
  const presetBtns = Array.from(form.querySelectorAll<HTMLButtonElement>('[data-qty-preset]'));
  const presetWrap = form.querySelector<HTMLElement>('[data-qty-presets]');
  if (!qty || !text || !products.length) return () => undefined;

  minus?.removeAttribute('hidden');
  plus?.removeAttribute('hidden');
  presetWrap?.removeAttribute('hidden');
  qty.classList.remove('rounded-label');
  if (commune) commune.required = true;

  // 1. Recuperar última comuna elegida (si existe en el <select>)
  if (commune && !commune.value) {
    try {
      const saved = localStorage.getItem(COMMUNE_STORAGE_KEY);
      if (saved && Array.from(commune.options).some((opt) => opt.value === saved || opt.text === saved)) {
        commune.value = saved;
      }
    } catch {
      // Modo privado / storage bloqueado: continuar sin error.
    }
  }

  // 2. Aplicar preselección por query string (?producto=bidon-20&cantidad=2)
  const params = new URLSearchParams(window.location.search);
  const queryProduct = params.get('producto');
  if (queryProduct) {
    const radio = form.querySelector<HTMLInputElement>(`input[name="producto"][value="${CSS.escape(queryProduct)}"]`);
    if (radio) radio.checked = true;
  }
  const queryQty = Number.parseInt(params.get('cantidad') ?? '', 10);
  if (!Number.isNaN(queryQty) && queryQty >= MIN && queryQty <= MAX) {
    qty.value = String(queryQty);
  }

  const selected = (): ClientProduct => {
    const id = form.querySelector<HTMLInputElement>('input[name="producto"]:checked')?.value;
    return products.find((p) => p.id === id) ?? products[0];
  };

  const quantity = (): number => {
    const n = Number.parseInt(qty.value, 10);
    return Number.isNaN(n) ? MIN : Math.min(MAX, Math.max(MIN, n));
  };

  let displayedPrice = selected().price !== null ? (selected().price ?? 0) * quantity() : 0;
  let priceTween: gsap.core.Tween | null = null;

  const renderTotal = (targetPrice: number | null, animate: boolean): void => {
    if (!total) return;
    priceTween?.kill();
    priceTween = null;

    if (targetPrice === null) {
      total.value = 'A consultar';
      displayedPrice = 0;
      return;
    }

    if (!animate || prefersReducedMotion() || displayedPrice === targetPrice) {
      displayedPrice = targetPrice;
      total.value = formatCLP(targetPrice);
      return;
    }

    const proxy = { val: displayedPrice };
    priceTween = gsap.to(proxy, {
      val: targetPrice,
      duration: 0.22,
      ease: 'power2.out',
      onUpdate: () => {
        total.value = formatCLP(Math.round(proxy.val));
      },
      onComplete: () => {
        displayedPrice = targetPrice;
        total.value = formatCLP(targetPrice);
      },
    });
  };

  const update = (animatePrice = true): void => {
    const product = selected();
    const n = quantity();

    if (desc) desc.textContent = product.description;
    renderTotal(product.price === null ? null : product.price * n, animatePrice);
    if (minus) minus.disabled = n <= MIN;
    if (plus) plus.disabled = n >= MAX;

    presetBtns.forEach((btn) => {
      const val = Number.parseInt(btn.dataset.qtyPreset ?? '', 10);
      const active = val === n;
      btn.dataset.active = active ? 'true' : 'false';
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (commune?.value) {
      try {
        localStorage.setItem(COMMUNE_STORAGE_KEY, commune.value);
      } catch {
        // Ignorar si localStorage no está disponible.
      }
    }

    text.value = orderMessage({
      product,
      quantity: n,
      commune: commune?.value || undefined,
      address: address?.value,
    });
  };

  const listeners: Array<{ el: EventTarget; type: string; fn: EventListener }> = [];
  const listen = (el: EventTarget | null, type: string, fn: EventListener) => {
    if (!el) return;
    el.addEventListener(type, fn);
    listeners.push({ el, type, fn });
  };

  [minus, plus].forEach((button) =>
    listen(button, 'click', () => {
      qty.value = String(Math.min(MAX, Math.max(MIN, quantity() + Number(button?.dataset.step ?? 0))));
      update(true);
    }),
  );

  presetBtns.forEach((btn) =>
    listen(btn, 'click', () => {
      const val = Number.parseInt(btn.dataset.qtyPreset ?? '1', 10);
      qty.value = String(Math.min(MAX, Math.max(MIN, val)));
      update(true);
    }),
  );

  listen(form, 'input', () => update(true));
  listen(form, 'change', () => update(true));
  listen(form, 'formdata', (event) => {
    const fd = (event as FormDataEvent).formData;
    fd.delete('producto');
    fd.set('text', text.value);
  });

  // Evento personalizado para aplicar una sugerencia desde la calculadora rápida
  listen(form, 'aqualife:prefill-order', (event) => {
    const detail = (event as CustomEvent<{ productId?: string; quantity?: number }>).detail;
    if (detail?.productId) {
      const radio = form.querySelector<HTMLInputElement>(
        `input[name="producto"][value="${CSS.escape(detail.productId)}"]`,
      );
      if (radio) radio.checked = true;
    }
    if (detail?.quantity) {
      qty.value = String(Math.min(MAX, Math.max(MIN, detail.quantity)));
    }
    update(true);
  });

  update(false);

  return () => {
    priceTween?.kill();
    listeners.forEach(({ el, type, fn }) => el.removeEventListener(type, fn));
  };
}

function initWaterCalculator(calc: HTMLElement): () => void {
  const buttons = Array.from(calc.querySelectorAll<HTMLButtonElement>('[data-calc-people]'));
  const monthlyOut = calc.querySelector<HTMLElement>('[data-calc-monthly-out]');
  const orderOut = calc.querySelector<HTMLElement>('[data-calc-order]');
  const applyBtn = calc.querySelector<HTMLButtonElement>('[data-calc-apply]');
  if (!buttons.length) return () => undefined;

  let recommendedOrder = 2;

  const selectOption = (btn: HTMLButtonElement) => {
    const monthly = btn.dataset.calcMonthly ?? '3–4 recargas / mes';
    recommendedOrder = Number.parseInt(btn.dataset.calcOrderQty ?? '2', 10) || 2;

    buttons.forEach((b) => {
      const active = b === btn;
      b.dataset.active = active ? 'true' : 'false';
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (monthlyOut) monthlyOut.textContent = monthly;
    if (orderOut) {
      orderOut.textContent = `${recommendedOrder} ${recommendedOrder === 1 ? 'recarga' : 'recargas'} de 20 L por pedido`;
    }
  };

  const listeners: Array<{ el: HTMLElement; fn: () => void }> = [];
  buttons.forEach((btn) => {
    const fn = () => selectOption(btn);
    btn.addEventListener('click', fn);
    listeners.push({ el: btn, fn });
  });

  const onApply = () => {
    const form = document.querySelector<HTMLFormElement>('[data-order-form]');
    if (!form) return;
    form.dispatchEvent(
      new CustomEvent('aqualife:prefill-order', {
        detail: { productId: 'recarga-20', quantity: recommendedOrder },
      }),
    );
    scrollToElement(form, -96);
  };
  applyBtn?.addEventListener('click', onApply);

  selectOption(buttons[1] ?? buttons[0]);

  return () => {
    listeners.forEach(({ el, fn }) => el.removeEventListener('click', fn));
    applyBtn?.removeEventListener('click', onApply);
  };
}

export function initOrderFormsOnPage(): () => void {
  const cleanups: Array<() => void> = [];
  document.querySelectorAll<HTMLFormElement>('[data-order-form]').forEach((form) => {
    cleanups.push(initOrderForm(form));
  });
  document.querySelectorAll<HTMLElement>('[data-water-calc]').forEach((calc) => {
    cleanups.push(initWaterCalculator(calc));
  });
  return () => cleanups.forEach((fn) => fn());
}
