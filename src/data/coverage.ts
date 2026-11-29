/* Reparto. ⚠️ Comunas de ejemplo (Graneros y alrededores): confirmar con el dueño. */
import type { DeliveryStep } from './types';
import { business } from './business';
import repartoCarga from '@/assets/images/reparto/reparto-carga.webp';
import repartoCamioneta from '@/assets/images/reparto/reparto-camioneta.webp';
import enCasa from '@/assets/images/reparto/en-casa.webp';

export const communes: string[] = [
  'Graneros',
  'Rancagua',
  'Codegua',
  'Mostazal',
  'Machalí',
  'Olivar',
  'Doñihue',
  'Requínoa',
];

/** Opción extra del formulario. */
export const OTHER_COMMUNE = 'Otra comuna';

export const deliverySteps: DeliveryStep[] = [
  {
    title: 'Confirmamos tu pedido',
    text: 'Te respondemos por WhatsApp con el total y la hora estimada de entrega.',
    icon: 'lucide:message-circle-check',
    photo: {
      src: repartoCarga,
      alt: 'Bidones cristalinos de 20 litros sellados con tapa azul ordenados en racks dentro de un furgón blanco',
    },
  },
  {
    title: 'Salimos a repartir',
    text: `Lo que pides antes de las ${business.cutoffTime} normalmente llega el mismo día; lo demás, al día hábil siguiente.`,
    icon: 'lucide:truck',
    photo: {
      src: repartoCamioneta,
      alt: 'Furgón blanco de reparto circulando por una calle residencial soleada con cerros al fondo',
    },
  },
  {
    title: 'Recibes el agua en tu casa',
    text: 'Pagas al recibir. En una recarga, nos entregas tu bidón vacío y queda el lleno.',
    icon: 'lucide:house',
    photo: { src: enCasa, alt: 'Mano sirviendo agua purificada de una jarra de vidrio en dos vasos sobre una bandeja' },
  },
];
