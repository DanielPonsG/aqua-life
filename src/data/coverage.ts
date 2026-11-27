/* Reparto. ⚠️ Comunas de ejemplo: confirmar con el dueño. */
import type { DeliveryStep } from './types';
import { business } from './business';
import repartoCarga from '@/assets/images/reparto/reparto-carga.webp';
import repartoCamioneta from '@/assets/images/reparto/reparto-camioneta.webp';
import enCasa from '@/assets/images/reparto/en-casa.webp';

export const communes: string[] = [
  'Santiago Centro',
  'Providencia',
  'Ñuñoa',
  'Independencia',
  'Recoleta',
  'Estación Central',
  'San Miguel',
  'Macul',
];

/** Opción extra del formulario. */
export const OTHER_COMMUNE = 'Otra comuna';

export const deliverySteps: DeliveryStep[] = [
  {
    title: 'Confirmamos tu pedido',
    text: 'Te respondemos por WhatsApp con el total y la hora estimada de entrega.',
    icon: 'lucide:message-circle-check',
    photo: { src: repartoCarga, alt: 'Bidones azules de 20 litros cargados atrás de una camioneta' },
  },
  {
    title: 'Salimos a repartir',
    text: `Lo que pides antes de las ${business.cutoffTime} normalmente llega el mismo día; lo demás, al día hábil siguiente.`,
    icon: 'lucide:truck',
    photo: { src: repartoCamioneta, alt: 'Camioneta blanca de reparto estacionada frente a un edificio de ladrillo' },
  },
  {
    title: 'Recibes el agua en tu casa',
    text: 'Pagas al recibir. En una recarga, nos entregas tu bidón vacío y queda el lleno.',
    icon: 'lucide:house',
    photo: { src: enCasa, alt: 'Mano sirviendo agua de una jarra de vidrio en dos copas sobre una bandeja' },
  },
];
