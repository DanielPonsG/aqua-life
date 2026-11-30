/* =====================================================================
   AquaLife · DATOS DEL NEGOCIO
   ⚠️  WhatsApp y teléfono confirmados. Confirmar antes de indexar:
   correo, dirección (con número), horario, hora de corte y formas de pago.
   ===================================================================== */
import type { Business } from './types';

export const business: Business = {
  name: 'AquaLife',
  whatsapp: '56972029505',
  defaultMessage: 'Hola AquaLife, quiero hacer un pedido de agua.',
  phone: '+56972029505',
  phoneDisplay: '+56 9 7202 9505',
  // Vacío hasta confirmarlo: aqualife.cl ya tiene correo activo y podría no ser del dueño.
  // Con un correo real se muestra en el footer, en «Visita la planta» y en el JSON-LD.
  email: '',
  address: {
    // Ejemplo sin número a propósito, para no mostrar una puerta que no existe.
    street: 'Av. Ejemplo',
    commune: 'Graneros',
    region: "Región de O'Higgins",
    country: 'CL',
    mapsQuery: "Plaza de Armas, Graneros, O'Higgins, Chile",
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
  // Feriados nacionales de Chile (dic-2026 a dic-2027). ⚠️ Confirmar con el calendario oficial
  // y con el dueño: no incluye feriados regionales ni días que la planta decida cerrar.
  holidays: [
    '2026-12-08',
    '2026-12-25',
    '2027-01-01',
    '2027-03-26',
    '2027-03-27',
    '2027-05-01',
    '2027-05-21',
    '2027-06-21',
    '2027-06-28',
    '2027-07-16',
    '2027-08-15',
    '2027-09-17',
    '2027-09-18',
    '2027-09-19',
    '2027-10-11',
    '2027-10-31',
    '2027-11-01',
    '2027-12-08',
    '2027-12-25',
  ],
  // En minúscula: se usan dentro de frases ("Pagas al recibir: efectivo, …").
  payment: ['efectivo', 'transferencia', 'tarjeta'],
  social: {
    // Pegar la URL completa de la cuenta real; vacío = no se muestra.
    instagram: '',
    facebook: '',
  },
};
