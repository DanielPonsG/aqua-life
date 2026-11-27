/* =====================================================================
   Aqua Life · DATOS DEL NEGOCIO
   ⚠️  TODOS LOS DATOS SON DE EJEMPLO. Confirmar con el dueño antes de publicar:
   número de WhatsApp, teléfono, correo, dirección (con número), horario,
   hora de corte y formas de pago.
   ===================================================================== */
import type { Business } from './types';

export const business: Business = {
  name: 'Aqua Life',
  whatsapp: '56912345678',
  defaultMessage: 'Hola Aqua Life, quiero hacer un pedido de agua.',
  phone: '+56912345678',
  phoneDisplay: '+56 9 1234 5678',
  email: 'contacto@aqualife.cl',
  address: {
    // Ejemplo sin número a propósito, para no mostrar una puerta que no existe.
    street: 'Av. Ejemplo',
    commune: 'Santiago',
    region: 'Región Metropolitana',
    country: 'CL',
    mapsQuery: 'Plaza de Armas, Santiago, Chile',
  },
  cutoffTime: '13:00',
  hours: [
    {
      days: 'Lunes a viernes',
      schemaDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      opens: '09:00',
      closes: '19:00',
    },
    { days: 'Sábado', schemaDays: ['Saturday'], opens: '09:00', closes: '14:00' },
    { days: 'Domingo y festivos', schemaDays: [], opens: null, closes: null },
  ],
  // En minúscula: se usan dentro de frases ("Pagas al recibir: efectivo, …").
  payment: ['efectivo', 'transferencia', 'tarjeta'],
  social: {
    // Pegar la URL completa de la cuenta real; vacío = no se muestra.
    instagram: '',
    facebook: '',
  },
};
