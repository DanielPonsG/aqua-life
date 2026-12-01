/* Proceso de purificación. ⚠️ Etapas de ejemplo: confirmar con el dueño. */
import type { ProcessStep } from './types';
import grifoTuberia from '@/assets/images/proceso/grifo-tuberia.webp';
import grifoLaboratorio from '@/assets/images/proceso/grifo-laboratorio.webp';
import vasoAgua from '@/assets/images/proceso/vaso-agua.webp';
import selladoTapa from '@/assets/images/proceso/sellado-tapa.webp';

export const processSteps: ProcessStep[] = [
  {
    number: '01',
    title: 'Filtros de sedimentos y carbón',
    shortLabel: 'Filtros',
    tag: 'Retiene: arena, óxido, cloro y olores',
    summary: 'Retienen arena, óxido, cloro y olores del agua de la red.',
    detail:
      'El agua de la red pasa primero por filtros de sedimentos, que retienen arena y óxido, y luego por carbón activado, que quita el cloro, los olores y el sabor a cañería.',
    photo: { src: grifoTuberia, alt: 'Carcasas de acero inoxidable de filtros de sedimentos y carbón con manómetros sanitarios' },
  },
  {
    number: '02',
    title: 'Osmosis inversa',
    shortLabel: 'Osmosis',
    tag: 'Separa: sales y metales disueltos',
    summary: 'Una membrana muy fina separa las sales y los metales disueltos.',
    detail:
      'Una membrana muy fina deja pasar el agua y separa las sales, los metales y las partículas disueltas que los filtros no alcanzan a retener.',
    photo: { src: grifoLaboratorio, alt: 'Vasos de presión de acero inoxidable para membranas de osmosis inversa y caudalímetros' },
  },
  {
    number: '03',
    title: 'Luz ultravioleta',
    shortLabel: 'Luz UV',
    tag: 'Desinfección: sin químicos ni sabor',
    summary: 'Desinfecta el agua sin agregarle químicos ni sabor.',
    detail:
      'El agua circula frente a una lámpara de luz ultravioleta que desinfecta sin agregar químicos, sin cambiar el sabor y sin dejar residuos.',
    photo: { src: vasoAgua, alt: 'Cámara sanitaria de desinfección por luz ultravioleta con agua cristalina iluminada en azul' },
  },
  {
    number: '04',
    title: 'Ozono y sellado',
    shortLabel: 'Ozono y sello',
    tag: 'Cierre: ozono + bidón higienizado y sellado',
    summary: 'El bidón lavado se llena con agua ozonizada y se sella en la planta.',
    detail:
      'Cada bidón se revisa, se lava por dentro y por fuera y se sanitiza. Se llena con agua ozonizada y se sella en la planta antes de subir a la camioneta.',
    photo: { src: selladoTapa, alt: 'Acercamiento del cuello de un bidón de 20 litros con sello de seguridad azul recién aplicado' },
  },
];

/** La frase de garantía (banda de calidad). `highlight` se destaca en azul tapa. */
export const guarantee = {
  before: 'Cada bidón que sale de la planta se revisa, se lava por dentro y por fuera, se sanitiza, se llena con agua purificada y',
  highlight: 'se sella',
  after: 'antes de subir a la camioneta.',
  sequence: ['Revisa', 'Lava', 'Sanitiza', 'Llena', 'Sella'],
};

/** Qué incluye una recarga (de la frase de garantía). */
export const rechargeIncludes = [
  'Revisión del bidón',
  'Lavado por dentro y por fuera',
  'Sanitizado',
  'Llenado con agua purificada',
  'Sellado en la planta',
];

/** Consejos de conservación (de la FAQ original). */
export const storageTips = [
  'Consume el bidón dentro de 30 días desde que lo abres.',
  'Guárdalo a la sombra, lejos del sol directo y de productos de limpieza.',
  'Limpia el dispensador cada vez que cambies el bidón.',
];
