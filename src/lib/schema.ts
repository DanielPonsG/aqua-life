/** Datos estructurados (JSON-LD) para Google, generados desde src/data. */
import { business } from '@/data/business';
import { communes } from '@/data/coverage';
import { products } from '@/data/products';
import type { FaqItem } from '@/data/types';
import { url } from './url';

export const localBusinessLd = (site: URL | undefined) => ({
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  name: business.name,
  description:
    `Agua purificada a domicilio en ${business.address.commune} y alrededores: recarga de bidones de 20 L, bidones nuevos y packs de botellas.`,
  url: site ? new URL(url('/'), site).href : undefined,
  image: site ? new URL(url('/share.jpg'), site).href : undefined,
  telephone: business.phone,
  email: business.email,
  address: {
    '@type': 'PostalAddress',
    streetAddress: business.address.street,
    addressLocality: business.address.commune,
    addressRegion: business.address.region,
    addressCountry: business.address.country,
  },
  areaServed: communes.map((name) => ({ '@type': 'City', name })),
  openingHoursSpecification: business.hours
    .filter((h) => h.opens && h.closes)
    .map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: h.schemaDays,
      opens: h.opens,
      closes: h.closes,
    })),
  paymentAccepted: business.payment.join(', '),
  sameAs: [business.social.instagram, business.social.facebook].filter(Boolean),
  makesOffer: products
    .filter((p) => p.price !== null)
    .map((p) => ({
      '@type': 'Offer',
      price: p.price,
      priceCurrency: 'CLP',
      itemOffered: { '@type': 'Product', name: `${p.name} ${p.volume}`, description: p.description },
    })),
});

export const faqLd = (items: FaqItem[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((q) => ({
    '@type': 'Question',
    name: q.question,
    acceptedAnswer: { '@type': 'Answer', text: q.answer },
  })),
});
