/* Preguntas frecuentes (también se publican como FAQPage en JSON-LD). */
import type { FaqItem, FaqTag } from './types';
import { business } from './business';
import { capitalize, joinList } from '@/lib/format';

export const faq: FaqItem[] = [
  {
    question: '¿Cómo pido agua a domicilio?',
    answer:
      'Escríbenos por WhatsApp con el producto, la cantidad y tu dirección. Te confirmamos el horario de entrega en el mismo chat.',
    tags: ['pedido'],
  },
  {
    question: '¿Cuánto demora el reparto?',
    answer: `Los pedidos que llegan antes de las ${business.cutoffTime} normalmente se entregan el mismo día. Los demás, al día hábil siguiente.`,
    tags: ['reparto', 'pedido'],
  },
  {
    question: '¿Puedo recargar mi propio bidón?',
    answer:
      'Sí. Revisamos, lavamos y sanitizamos tu bidón antes de llenarlo. Si está dañado te avisamos antes de cobrar.',
    tags: ['recarga'],
  },
  {
    question: '¿Cómo pago el agua que pido?',
    answer: `${capitalize(joinList(business.payment))} al momento de la entrega.`,
    tags: ['pago'],
  },
  {
    question: '¿Cada cuánto conviene cambiar el agua?',
    answer:
      'Recomendamos consumir el bidón dentro de 30 días desde que se abre y mantenerlo a la sombra, lejos del sol directo.',
    tags: ['agua', 'recarga'],
  },
];

export const faqByTags = (...tags: FaqTag[]): FaqItem[] =>
  faq.filter((item) => item.tags.some((t) => tags.includes(t)));
