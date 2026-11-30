import { describe, expect, it } from 'vitest';
import { business } from '@/data/business';
import { faqLd, localBusinessLd } from './schema';

const site = new URL('https://danielponsg.github.io');

describe('localBusinessLd', () => {
  it('omite el correo cuando no está confirmado', () => {
    const ld = localBusinessLd(site, { ...business, email: '' });
    expect(ld).not.toHaveProperty('email');
  });

  it('incluye el correo cuando existe', () => {
    const ld = localBusinessLd(site, { ...business, email: 'hola@ejemplo.cl' });
    expect(ld.email).toBe('hola@ejemplo.cl');
  });

  it('omite sameAs cuando no hay redes sociales', () => {
    const ld = localBusinessLd(site, { ...business, social: { instagram: '', facebook: '' } });
    expect(ld).not.toHaveProperty('sameAs');
  });

  it('lista las redes sociales en sameAs cuando existen', () => {
    const ld = localBusinessLd(site, { ...business, social: { instagram: 'https://instagram.com/x', facebook: '' } });
    expect(ld.sameAs).toEqual(['https://instagram.com/x']);
  });

  it('genera la URL absoluta del sitio', () => {
    const ld = localBusinessLd(site);
    expect(ld.url?.startsWith('https://danielponsg.github.io/')).toBe(true);
    expect(localBusinessLd(undefined).url).toBeUndefined();
  });
});

describe('faqLd', () => {
  it('convierte cada pregunta en Question con su respuesta', () => {
    const ld = faqLd([{ question: '¿Llegan hoy?', answer: 'Sí, antes del corte.', tags: ['reparto'] }]);
    expect(ld.mainEntity).toEqual([
      { '@type': 'Question', name: '¿Llegan hoy?', acceptedAnswer: { '@type': 'Answer', text: 'Sí, antes del corte.' } },
    ]);
  });
});
