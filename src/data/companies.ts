/* Empresas y convenios (/empresas/). ⚠️ Beneficios de ejemplo: confirmar con AquaLife. */

export interface CompanyBenefit {
  icon: string;
  title: string;
  text: string;
}

export const companyBenefits: CompanyBenefit[] = [
  {
    icon: 'lucide:badge-percent',
    title: 'Precio por volumen',
    text: 'Una tarifa según los bidones que usa tu equipo al mes.',
  },
  {
    icon: 'lucide:calendar-check',
    title: 'Reparto programado',
    text: 'Acordamos el día de entrega para que no tengas que pedir cada vez.',
  },
  {
    icon: 'lucide:glass-water',
    title: 'Dispensadores',
    text: 'De mesa o eléctricos, a consultar dentro del convenio.',
  },
];

/** Rubros del formulario (el último abre la puerta a cualquier otro). */
export const companySectors = ['Oficina', 'Comercio', 'Industria o bodega', 'Colegio o jardín', 'Salud', 'Otro rubro'];

/** Rangos de consumo: bidones de 20 L al mes. */
export const monthlyVolumes = ['Menos de 10', '10 a 30', '31 a 60', 'Más de 60'];
