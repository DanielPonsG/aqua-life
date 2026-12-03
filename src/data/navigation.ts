import type { NavItem } from './types';
import { url } from '@/lib/url';

export const mainNav: NavItem[] = [
  { label: 'Productos', href: url('/productos/') },
  { label: 'Proceso', href: url('/proceso/') },
  { label: 'Reparto', href: url('/reparto/') },
  { label: 'Empresas', href: url('/empresas/') },
];

export const footerNav: { title: string; links: NavItem[] }[] = [
  {
    title: 'Productos',
    links: [
      { label: 'Precios', href: url('/productos/') },
      { label: 'Arma tu pedido', href: url('/productos/#pedido') },
    ],
  },
  {
    title: 'Proceso',
    links: [
      { label: 'Cómo purificamos', href: url('/proceso/') },
      { label: 'Cuidado del bidón', href: url('/proceso/#cuidado') },
    ],
  },
  {
    title: 'Reparto',
    links: [
      { label: 'Comunas', href: url('/reparto/') },
      { label: 'Planta y horario', href: url('/reparto/#planta') },
    ],
  },
  {
    title: 'Nosotros',
    links: [
      { label: 'Quiénes somos', href: url('/#nosotros') },
      { label: 'Convenios para empresas', href: url('/empresas/') },
    ],
  },
];
