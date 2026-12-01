/**
 * Formulario «Arma tu pedido» + calculadora rápida de consumo mensual.
 *
 * - Mejora progresiva: sin JS el formulario igual abre WhatsApp con un mensaje general.
 * - Con JS: arma el mensaje prellenado y lo muestra en una vista previa, anima el total
 *   referencial con GSAP (el lector de pantalla recibe solo el valor final), ofrece presets
 *   de cantidad, pide la comuna escrita si es «Otra comuna», recuerda la última comuna
 *   (`localStorage`) y el borrador del pedido (`sessionStorage`), acepta preselección por URL
 *   (`?producto=&cantidad=&comuna=`) y abre WhatsApp con `waLink()`.
 * - Se limpia al cambiar de página con `<ClientRouter />`.
 */
import gsap from 'gsap';
import { orderMessage, waLink } from '@/lib/whatsapp';
import { formatCLP } from '@/lib/format';
import { MAX_QTY, MIN_QTY, clampQuantity, parsePrefill, resolveCommune } from '@/lib/order';
import { prefersReducedMotion, scrollToElement } from './motion/core';

interface ClientProduct {
  id: string;
  name: string;
  volume: string;
  price: number | null;
  description: string;
}

interface OrderDraft {
  productId?: string;
  quantity?: number;
  address?: string;
  otherCommune?: string;
}

const COMMUNE_STORAGE_KEY = 'aqualife:commune';
const DRAFT_STORAGE_KEY = 'aqualife:order-draft';
const FORM_SCROLL_OFFSET = -96;

const readDraft = (): OrderDraft => {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT_STORAGE_KEY) ?? '{}') as OrderDraft;
  } catch {
    return {};
  }
};

const saveDraft = (draft: OrderDraft): void => {
  try {
    sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Modo privado / storage bloqueado: el formulario funciona igual, sin borrador.
  }
};

export function initOrderForm(form: HTMLFormElement): () => void {
  const products: ClientProduct[] = JSON.parse(form.dataset.products ?? '[]');
  const otherValue = form.dataset.otherCommuneValue ?? '';
  const qty = form.querySelector<HTMLInputElement>('[data-order-qty]');
  const commune = form.querySelector<HTMLSelectElement>('[data-order-commune]');
  const otherWrap = form.querySelector<HTMLElement>('[data-other-commune]');
  const otherCommune = form.querySelector<HTMLInputElement>('[data-order-other-commune]');
  const address = form.querySelector<HTMLInputElement>('[data-order-address]');
  const text = form.querySelector<HTMLInputElement>('[data-order-text]');
  const total = form.querySelector<HTMLElement>('[data-order-total]');
  const totalSr = form.querySelector<HTMLOutputElement>('[data-order-total-sr]');
  const desc = form.querySelector<HTMLElement>('[data-order-desc]');
  const qtyNote = form.querySelector<HTMLElement>('[data-qty-note]');
  const preview = form.querySelector<HTMLDetailsElement>('[data-order-preview]');
  const previewText = form.querySelector<HTMLElement>('[data-order-preview-text]');
  const minus = form.querySelector<HTMLButtonElement>('[data-step="-1"]');
  const plus = form.querySelector<HTMLButtonElement>('[data-step="1"]');
  const presetBtns = Array.from(form.querySelectorAll<HTMLButtonElement>('[data-qty-preset]'));
  const presetWrap = form.querySelector<HTMLElement>('[data-qty-presets]');
  if (!qty || !text || !products.length) return () => undefined;

  minus?.removeAttribute('hidden');
  plus?.removeAttribute('hidden');
  presetWrap?.removeAttribute('hidden');
  preview?.removeAttribute('hidden');
  qty.classList.remove('rounded-label');
  if (commune) commune.required = true;
  if (address) address.required = true;

  const defaultQtyNote = qtyNote?.textContent?.trim() ?? '';
  const radioFor = (id: string) =>
    form.querySelector<HTMLInputElement>(`input[name="producto"][value="${CSS.escape(id)}"]`);

  // 1. Borrador de esta sesión y última comuna elegida.
  const draft = readDraft();
  if (draft.productId) {
    const radio = radioFor(draft.productId);
    if (radio) radio.checked = true;
  }
  if (draft.quantity) qty.value = String(clampQuantity(draft.quantity));
  if (address && draft.address) address.value = draft.address;
  if (otherCommune && draft.otherCommune) otherCommune.value = draft.otherCommune;

  if (commune && !commune.value) {
    try {
      const saved = localStorage.getItem(COMMUNE_STORAGE_KEY);
      if (saved && Array.from(commune.options).some((opt) => opt.value === saved)) {
        commune.value = saved;
      }
    } catch {
      // Modo privado / storage bloqueado: continuar sin error.
    }
  }

  // 2. Preselección por URL (?producto=bidon-20&cantidad=2&comuna=Machalí): manda sobre el borrador.
  const prefill = parsePrefill(window.location.search, {
    productIds: products.map((p) => p.id),
    communes: commune ? Array.from(commune.options, (opt) => opt.value).filter(Boolean) : [],
  });
  if (prefill.productId) {
    const radio = radioFor(prefill.productId);
    if (radio) radio.checked = true;
  }
  if (prefill.quantity) qty.value = String(prefill.quantity);
  if (prefill.commune && commune) commune.value = prefill.commune;

  const selected = (): ClientProduct => {
    const id = form.querySelector<HTMLInputElement>('input[name="producto"]:checked')?.value;
    return products.find((p) => p.id === id) ?? products[0];
  };

  const quantity = (): number => clampQuantity(qty.value);

  let displayedPrice = (selected().price ?? 0) * quantity();
  let priceTween: gsap.core.Tween | null = null;

  const renderTotal = (targetPrice: number | null, animate: boolean): void => {
    if (!total) return;
    priceTween?.kill();
    priceTween = null;

    const finalText = targetPrice === null ? 'A consultar' : formatCLP(targetPrice);
    const announce = () => {
      const srText = `Total referencial: ${finalText}`;
      if (totalSr && totalSr.value !== srText) totalSr.value = srText;
    };

    if (targetPrice === null) {
      total.textContent = finalText;
      displayedPrice = 0;
      announce();
      return;
    }

    if (!animate || prefersReducedMotion() || displayedPrice === targetPrice) {
      displayedPrice = targetPrice;
      total.textContent = finalText;
      announce();
      return;
    }

    // El conteo animado es solo visual (aria-hidden); el lector de pantalla oye el total final.
    const proxy = { val: displayedPrice };
    priceTween = gsap.to(proxy, {
      val: targetPrice,
      duration: 0.22,
      ease: 'power2.out',
      onUpdate: () => {
        total.textContent = formatCLP(Math.round(proxy.val));
      },
      onComplete: () => {
        displayedPrice = targetPrice;
        total.textContent = finalText;
        announce();
      },
    });
  };

  const isOther = (): boolean => !!commune && commune.value === otherValue;

  const syncOtherCommune = (): void => {
    const other = isOther();
    if (otherWrap) otherWrap.hidden = !other;
    if (otherCommune) otherCommune.required = other;
  };

  const update = (animatePrice = true): void => {
    const product = selected();
    const n = quantity();

    if (desc && desc.textContent !== product.description) desc.textContent = product.description;
    renderTotal(product.price === null ? null : product.price * n, animatePrice);
    if (minus) minus.disabled = n <= MIN_QTY;
    if (plus) plus.disabled = n >= MAX_QTY;

    presetBtns.forEach((btn) => {
      const active = Number.parseInt(btn.dataset.qtyPreset ?? '', 10) === n;
      btn.dataset.active = active ? 'true' : 'false';
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    syncOtherCommune();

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
      commune: resolveCommune(commune?.value ?? '', otherCommune?.value ?? '', otherValue),
      address: address?.value,
    });
    if (previewText) previewText.textContent = text.value;

    saveDraft({
      productId: product.id,
      quantity: n,
      address: address?.value ?? '',
      otherCommune: otherCommune?.value ?? '',
    });
  };

  const setQtyNote = (cappedAtMax: boolean): void => {
    if (!qtyNote) return;
    qtyNote.textContent = cappedAtMax
      ? `Máximo ${MAX_QTY} por pedido; para más, escríbenos por WhatsApp.`
      : defaultQtyNote;
  };

  /**
   * Muestra en el campo el valor que realmente se usa (999 → 50) y explica el ajuste.
   * Si el valor ya es válido no toca la nota: así el aviso sigue visible al enviar.
   */
  const normalizeQuantity = (): void => {
    const raw = Number.parseInt(qty.value, 10);
    const n = quantity();
    if (String(n) === qty.value) return;
    qty.value = String(n);
    setQtyNote(!Number.isNaN(raw) && raw > MAX_QTY);
  };

  const listeners: Array<{ el: EventTarget; type: string; fn: EventListener }> = [];
  const listen = (el: EventTarget | null, type: string, fn: EventListener) => {
    if (!el) return;
    el.addEventListener(type, fn);
    listeners.push({ el, type, fn });
  };

  [minus, plus].forEach((button) =>
    listen(button, 'click', () => {
      qty.value = String(clampQuantity(quantity() + Number(button?.dataset.step ?? 0)));
      setQtyNote(false);
      update(true);
    }),
  );

  presetBtns.forEach((btn) =>
    listen(btn, 'click', () => {
      qty.value = String(clampQuantity(btn.dataset.qtyPreset ?? '1'));
      setQtyNote(false);
      update(true);
    }),
  );

  listen(form, 'input', (event) => {
    if (event.target === qty) {
      const raw = Number.parseInt(qty.value, 10);
      // Sobre el máximo se corrige al tiro: el campo y la vista previa muestran lo mismo y
      // `Enter` no dispara la validación nativa (en inglés) antes del aviso en español.
      if (!Number.isNaN(raw) && raw > MAX_QTY) normalizeQuantity();
      // Una cantidad válida escrita a mano borra el aviso de «Máximo».
      else if (String(quantity()) === qty.value) setQtyNote(false);
    }
    update(true);
  });
  listen(form, 'change', (event) => {
    if (event.target === qty) normalizeQuantity();
    update(true);
  });

  // Envío con JS: mismo enlace que fijan los tests (`waLink`), en una pestaña nueva.
  listen(form, 'submit', (event) => {
    event.preventDefault();
    normalizeQuantity();
    update(false);
    const link = document.createElement('a');
    link.href = waLink(text.value);
    link.target = '_blank';
    link.rel = 'noopener';
    document.body.append(link);
    link.click();
    link.remove();
  });

  // Evento personalizado: sugerencias de la calculadora y de las fichas de producto.
  listen(form, 'aqualife:prefill-order', (event) => {
    const detail = (event as CustomEvent<{ productId?: string; quantity?: number }>).detail;
    let focusTarget: HTMLElement | null = null;
    if (detail?.productId) {
      const radio = radioFor(detail.productId);
      if (radio) {
        radio.checked = true;
        focusTarget = radio;
      }
    }
    if (detail?.quantity) {
      qty.value = String(clampQuantity(detail.quantity));
      setQtyNote(false);
    }
    update(true);
    focusTarget?.focus({ preventScroll: true });
  });

  syncOtherCommune();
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
  const productId = calc.dataset.calcProduct;
  if (!buttons.length) return () => undefined;

  let recommendedOrder = 2;

  const selectOption = (btn: HTMLButtonElement) => {
    const monthly = btn.dataset.calcMonthly ?? '';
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
        detail: { productId, quantity: recommendedOrder },
      }),
    );
    scrollToElement(form, FORM_SCROLL_OFFSET);
  };
  applyBtn?.addEventListener('click', onApply);

  selectOption(buttons.find((b) => b.dataset.active === 'true') ?? buttons[0]);

  return () => {
    listeners.forEach(({ el, fn }) => el.removeEventListener('click', fn));
    applyBtn?.removeEventListener('click', onApply);
  };
}

/**
 * En la página del formulario, el «Pedir» de cada ficha preselecciona el producto y baja al
 * formulario sin navegar. En fase de captura, para adelantarse a `<ClientRouter />`.
 */
function bindProductShortcuts(form: HTMLFormElement): () => void {
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[data-prefill-product]');
    if (!link) return;
    event.preventDefault();
    form.dispatchEvent(
      new CustomEvent('aqualife:prefill-order', { detail: { productId: link.dataset.prefillProduct } }),
    );
    scrollToElement(form, FORM_SCROLL_OFFSET);
  };
  document.addEventListener('click', onClick, true);
  return () => document.removeEventListener('click', onClick, true);
}

export function initOrderFormsOnPage(): () => void {
  const cleanups: Array<() => void> = [];
  const forms = Array.from(document.querySelectorAll<HTMLFormElement>('[data-order-form]'));
  forms.forEach((form) => {
    cleanups.push(initOrderForm(form));
  });
  if (forms[0]) cleanups.push(bindProductShortcuts(forms[0]));
  document.querySelectorAll<HTMLElement>('[data-water-calc]').forEach((calc) => {
    cleanups.push(initWaterCalculator(calc));
  });
  return () => cleanups.forEach((fn) => fn());
}
