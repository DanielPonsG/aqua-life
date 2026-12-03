/**
 * Formulario «Solicitar convenio» de /empresas/ (`CompanyForm.astro`).
 *
 * - Sin JS el GET a wa.me envía el saludo fijo del campo oculto `text`.
 * - Con JS: arma el mensaje con `companyInquiryMessage()` a cada cambio, lo muestra en la vista
 *   previa, pide la comuna escrita si es «Otra comuna», valida el nombre de la empresa con la
 *   validación nativa y abre WhatsApp con `waLink()`.
 * - Devuelve limpieza para `<ClientRouter />`.
 */
import { companyInquiryMessage, waLink } from '@/lib/whatsapp';

export function initCompanyForms(): () => void {
  const forms = Array.from(document.querySelectorAll<HTMLFormElement>('[data-company-form]'));
  const cleanups = forms.map(initCompanyForm);
  return () => cleanups.forEach((fn) => fn());
}

function initCompanyForm(form: HTMLFormElement): () => void {
  const otherValue = form.dataset.otherCommuneValue ?? '';
  const field = (name: string) => form.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(`[data-company-field="${name}"]`);
  const commune = form.querySelector<HTMLSelectElement>('[data-company-commune]');
  const otherWrap = form.querySelector<HTMLElement>('[data-company-other]');
  const otherInput = form.querySelector<HTMLInputElement>('[data-company-other-input]');
  const text = form.querySelector<HTMLInputElement>('[data-company-text]');
  const preview = form.querySelector<HTMLDetailsElement>('[data-company-preview]');
  const previewText = form.querySelector<HTMLElement>('[data-company-preview-text]');
  if (!text) return () => undefined;

  const selectedCommune = (): string => {
    if (!commune?.value) return '';
    return commune.value === otherValue ? (otherInput?.value ?? '') : commune.value;
  };

  const message = (): string =>
    companyInquiryMessage({
      company: field('company')?.value ?? '',
      sector: field('sector')?.value,
      commune: selectedCommune(),
      volume: form.querySelector<HTMLInputElement>('[data-company-volume]:checked')?.value,
      contact: field('contact')?.value,
      comment: field('comment')?.value,
    });

  const update = (): void => {
    const isOther = commune?.value === otherValue && otherValue !== '';
    if (otherWrap) otherWrap.hidden = !isOther;
    const current = message();
    text.value = current;
    if (previewText) previewText.textContent = current;
  };

  const onSubmit = (event: SubmitEvent): void => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    update();
    const link = document.createElement('a');
    link.href = waLink(text.value);
    link.target = '_blank';
    link.rel = 'noopener';
    document.body.append(link);
    link.click();
    link.remove();
  };

  if (preview) preview.hidden = false;
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', onSubmit);
  update();

  return () => {
    form.removeEventListener('input', update);
    form.removeEventListener('change', update);
    form.removeEventListener('submit', onSubmit);
  };
}
