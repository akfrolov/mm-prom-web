import type { CollectionEntry } from 'astro:content';

/** Корень сайта со слэшем на конце — база для @id узлов графа. */
function siteRoot(site: URL): string {
  return new URL('/', site).href;
}

/** Организация ГК «ММ ПРОМ» — единый узел для всех страниц. */
export function organizationNode(site: URL) {
  const root = siteRoot(site);
  const address = {
    '@type': 'PostalAddress',
    streetAddress: 'ул. Савушкина, 125 к.6',
    addressLocality: 'Санкт-Петербург',
    addressRegion: 'Санкт-Петербург',
    addressCountry: 'RU',
  };
  return {
    '@type': 'Organization',
    '@id': `${root}#organization`,
    name: 'ГК «ММ ПРОМ»',
    legalName: 'ООО «ЗВЕЗДА»',
    url: root,
    logo: new URL('/mmprom-logo.png', site).href,
    image: new URL('/mmprom-logo.png', site).href,
    telephone: '+7 (800) 333-10-10',
    email: 'info@mm-prom.ru',
    address,
    // openingHoursSpecification допустим только на Place/LocalBusiness, не на
    // Organization: офис моделируется отдельным Place внутри location.
    location: {
      '@type': 'Place',
      '@id': `${root}#office`,
      name: 'Офис ГК «ММ ПРОМ»',
      address,
      openingHoursSpecification: {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '09:00',
        closes: '19:00',
      },
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+7 (800) 333-10-10',
      email: 'info@mm-prom.ru',
      contactType: 'customer service',
      areaServed: 'RU',
      availableLanguage: 'Russian',
    },
    sameAs: [
      'https://t.me/mm_prom1',
      'https://max.ru/channel_MM_PROM',
      'https://www.cian.ru/company/62039710',
      'https://www.avito.ru/brands/mmprom/all/nedvizhimost',
    ],
  };
}

/** WebSite — узел сайта (поиска по сайту нет, SearchAction не выводим). */
export function webSiteNode(site: URL) {
  const root = siteRoot(site);
  return {
    '@type': 'WebSite',
    '@id': `${root}#website`,
    name: 'ГК «ММ ПРОМ»',
    url: root,
    inLanguage: 'ru-RU',
    publisher: { '@id': `${root}#organization` },
  };
}

/** BreadcrumbList; последний пункт ведёт на текущий canonical. */
export function breadcrumbNode(
  site: URL,
  items: { label: string; href?: string }[],
  currentPath: string,
) {
  const canonical = new URL(currentPath, site).href;
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.label,
      item: i === items.length - 1 ? canonical : new URL(item.href ?? '/', site).href,
    })),
  };
}

/** Service — услуга компании. */
export function serviceNode(
  site: URL,
  service: { slug: string; name: string; description: string },
) {
  const root = siteRoot(site);
  return {
    '@type': 'Service',
    '@id': `${new URL(`/${service.slug}/`, site).href}#service`,
    name: service.name,
    description: service.description,
    serviceType: service.name,
    provider: { '@id': `${root}#organization` },
    areaServed: {
      '@type': 'AdministrativeArea',
      name: 'Санкт-Петербург и Ленинградская область',
    },
  };
}

/** ItemList — лента карточек (объекты, услуги, статьи). */
export function itemListNode(
  site: URL,
  list: { name: string; items: { name: string; path: string }[] },
) {
  return {
    '@type': 'ItemList',
    name: list.name,
    numberOfItems: list.items.length,
    itemListElement: list.items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      url: new URL(item.path, site).href,
    })),
  };
}

/** Цена из строки «по запросу»/«150 000 000 ₽» → число или null. */
export function parseRub(text: string): number | null {
  const match = text.match(/(\d[\d\s\u00a0]*)\s*₽/);
  if (!match) return null;
  const value = Number(match[1].replace(/[\s\u00a0]/g, ''));
  return Number.isFinite(value) ? value : null;
}

/** Place + RealEstateListing (+ Offer) для карточки объекта. */
export function realEstateNodes(
  site: URL,
  obj: CollectionEntry<'objects'>,
  imageUrl: string,
  pagePath?: string,
) {
  const d = obj.data;
  // Карточки брендбуков живут на отдельных промо-маршрутах (/atlas-garazhnyj/,
  // /avrora-vitebskij/), а не на /obekt/<id>/: url Offer/RealEstateListing должен
  // указывать на реально существующую страницу, иначе 404.
  const url = new URL(pagePath ?? `/obekt/${obj.id}/`, site).href;
  const description = (d.hero?.description ?? d.hero?.text ?? d.desc).replace(/\s+/g, ' ').trim();
  const price = parseRub(d.price);
  const offers = !d.busy
    ? d.dealTypes.map((dealType) => ({
        '@type': 'Offer',
        priceCurrency: 'RUB',
        availability: 'https://schema.org/InStock',
        businessFunction:
          dealType === 'rent'
            ? 'http://purl.org/goodrelations/v1#LeaseOut'
            : 'http://purl.org/goodrelations/v1#Sell',
        url,
        ...(price !== null ? { price } : {}),
      }))
    : [];

  return [
    {
      '@type': 'Place',
      '@id': `${url}#place`,
      name: d.title,
      address: {
        '@type': 'PostalAddress',
        streetAddress: d.address,
        addressLocality: d.location === 'spb' ? 'Санкт-Петербург' : d.district,
        addressRegion: d.location === 'spb' ? 'Санкт-Петербург' : 'Ленинградская область',
        addressCountry: 'RU',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: d.coords[0],
        longitude: d.coords[1],
      },
      additionalProperty: d.specs.map(([, name, value]) => ({
        '@type': 'PropertyValue',
        name,
        value,
      })),
    },
    {
      '@type': 'RealEstateListing',
      '@id': `${url}#listing`,
      name: d.title,
      description,
      url,
      image: [imageUrl],
      about: { '@id': `${url}#place` },
      ...(offers.length > 0 ? { offers } : {}),
    },
  ];
}

/** BlogPosting — страница статьи. */
export function blogPostingNode(
  site: URL,
  post: {
    title: string;
    lead: string;
    date?: string;
    categoryLabel: string;
    imageUrl: string;
    url: string;
  },
) {
  const root = siteRoot(site);
  return {
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.lead,
    image: [post.imageUrl],
    ...(post.date ? { datePublished: post.date } : {}),
    author: { '@id': `${root}#organization` },
    publisher: { '@id': `${root}#organization` },
    mainEntityOfPage: { '@type': 'WebPage', '@id': post.url },
    articleSection: post.categoryLabel,
    inLanguage: 'ru-RU',
  };
}
