/** Datos estructurados (JSON-LD) para Google, generados desde src/data. */
import { business } from '@/data/business';
import { communes } from '@/data/coverage';
import { products } from '@/data/products';
import type { Business, FaqItem } from '@/data/types';
import { url } from './url';

export const localBusinessLd = (site: URL | undefined, biz: Business = business) => {
  const sameAs = [biz.social.instagram, biz.social.facebook].filter((v): v is string => Boolean(v));
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: biz.name,
    description:
      `Agua purificada a domicilio en ${biz.address.commune} y alrededores: recarga de bidones de 20 L, bidones nuevos, bidones de 10 L y dispensadores.`,
    url: site ? new URL(url('/'), site).href : undefined,
    image: site ? new URL(url('/share.jpg'), site).href : undefined,
    telephone: biz.phone,
    // Solo con un correo confirmado (vacío = no se publica).
    ...(biz.email ? { email: biz.email } : {}),
    address: {
      '@type': 'PostalAddress',
      streetAddress: biz.address.street,
      addressLocality: biz.address.commune,
      addressRegion: biz.address.region,
      addressCountry: biz.address.country,
    },
    areaServed: communes.map((name) => ({ '@type': 'City', name })),
    openingHoursSpecification: biz.hours
      .filter((h) => h.opens && h.closes)
      .map((h) => ({
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: h.schemaDays,
        opens: h.opens,
        closes: h.closes,
      })),
    paymentAccepted: biz.payment.join(', '),
    ...(sameAs.length ? { sameAs } : {}),
    makesOffer: products
      .filter((p) => p.price !== null)
      .map((p) => ({
        '@type': 'Offer',
        price: p.price,
        priceCurrency: 'CLP',
        itemOffered: { '@type': 'Product', name: `${p.name} ${p.volume}`, description: p.description },
      })),
  };
};

export const faqLd = (items: FaqItem[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((q) => ({
    '@type': 'Question',
    name: q.question,
    acceptedAnswer: { '@type': 'Answer', text: q.answer },
  })),
});
