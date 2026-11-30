import type { ImageMetadata } from 'astro';

/** Imagen local procesada por astro:assets, siempre con texto alternativo. */
export interface Photo {
  src: ImageMetadata;
  alt: string;
}

export interface OpeningHours {
  /** Texto visible, p. ej. "Lunes a viernes". */
  days: string;
  /** Días para schema.org (vacío si está cerrado). */
  schemaDays: Array<'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday'>;
  /** "09:00" (24 h). null = cerrado. */
  opens: string | null;
  closes: string | null;
}

export interface Business {
  name: string;
  /** Solo dígitos, con código de país: 56 + 9 + 8 dígitos. */
  whatsapp: string;
  /** Mensaje de los botones generales de WhatsApp. */
  defaultMessage: string;
  phone: string;
  phoneDisplay: string;
  email: string;
  address: {
    street: string;
    commune: string;
    region: string;
    country: 'CL';
    /** Texto que se busca en Google Maps para "Cómo llegar". */
    mapsQuery: string;
  };
  /** Hora límite para entrega el mismo día ("13:00"). */
  cutoffTime: string;
  hours: OpeningHours[];
  /** Festivos sin reparto, `YYYY-MM-DD` (fecha de Chile). Los usa el reloj de corte. */
  holidays: string[];
  payment: string[];
  social: { instagram?: string; facebook?: string };
}

export interface Product {
  id: string;
  name: string;
  /** Nombre corto para chips del formulario. */
  shortLabel: string;
  volume: string;
  description: string;
  /** Precio en CLP. null = "A consultar". */
  price: number | null;
  photo?: Photo;
  /** Se muestra en la landing. */
  featured: boolean;
}

export interface ProcessStep {
  number: string;
  title: string;
  /** Nombre corto para pestañas y chips (Hero y diagrama). */
  shortLabel: string;
  /** Etiqueta breve del diagrama del proceso. */
  tag: string;
  summary: string;
  detail: string;
  photo: Photo;
}

export interface DeliveryStep {
  title: string;
  text: string;
  icon: string;
  photo: Photo;
}

export type FaqTag = 'pedido' | 'reparto' | 'recarga' | 'pago' | 'agua';

export interface FaqItem {
  question: string;
  answer: string;
  tags: FaqTag[];
}

export interface NavItem {
  label: string;
  href: string;
}
