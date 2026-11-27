/**
 * Formulario «Arma tu pedido»: arma el mensaje de WhatsApp y el total referencial.
 * El HTML funciona sin este script (envía un mensaje general); esto lo mejora.
 */
import { orderMessage } from '@/lib/whatsapp';
import { formatCLP } from '@/lib/format';

interface ClientProduct {
  id: string;
  name: string;
  volume: string;
  price: number | null;
  description: string;
}

const MIN = 1;
const MAX = 50;

export function initOrderForm(form: HTMLFormElement): void {
  const products: ClientProduct[] = JSON.parse(form.dataset.products ?? '[]');
  const qty = form.querySelector<HTMLInputElement>('[data-order-qty]');
  const commune = form.querySelector<HTMLSelectElement>('[data-order-commune]');
  const address = form.querySelector<HTMLInputElement>('[data-order-address]');
  const text = form.querySelector<HTMLInputElement>('[data-order-text]');
  const total = form.querySelector<HTMLOutputElement>('[data-order-total]');
  const desc = form.querySelector<HTMLElement>('[data-order-desc]');
  const minus = form.querySelector<HTMLButtonElement>('[data-step="-1"]');
  const plus = form.querySelector<HTMLButtonElement>('[data-step="1"]');
  if (!qty || !text || !products.length) return;

  // Con JS, los botones − / + reemplazan a las flechas nativas.
  minus?.removeAttribute('hidden');
  plus?.removeAttribute('hidden');
  qty.classList.remove('rounded-label');
  // La comuna solo es obligatoria cuando el script puede escribirla en el mensaje.
  if (commune) commune.required = true;

  const selected = (): ClientProduct => {
    const id = form.querySelector<HTMLInputElement>('input[name="producto"]:checked')?.value;
    return products.find((p) => p.id === id) ?? products[0];
  };

  const quantity = (): number => {
    const n = Number.parseInt(qty.value, 10);
    return Number.isNaN(n) ? MIN : Math.min(MAX, Math.max(MIN, n));
  };

  const update = (): void => {
    const product = selected();
    const n = quantity();
    if (desc) desc.textContent = product.description;
    if (total) total.value = product.price === null ? 'A consultar' : formatCLP(product.price * n);
    if (minus) minus.disabled = n <= MIN;
    if (plus) plus.disabled = n >= MAX;
    text.value = orderMessage({
      product,
      quantity: n,
      commune: commune?.value || undefined,
      address: address?.value,
    });
  };

  [minus, plus].forEach((button) =>
    button?.addEventListener('click', () => {
      qty.value = String(Math.min(MAX, Math.max(MIN, quantity() + Number(button.dataset.step))));
      update();
    }),
  );

  form.addEventListener('input', update);
  form.addEventListener('change', update);

  // WhatsApp solo recibe el mensaje (text=...), no los campos sueltos.
  form.addEventListener('formdata', (event) => {
    event.formData.delete('producto');
    event.formData.set('text', text.value);
  });

  update();
}
