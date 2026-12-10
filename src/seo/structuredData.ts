import { BRAND_NAME, CONTACT_EMAIL, SITE_NAME, SOCIAL_PROFILES, absoluteUrl } from '../config';
import { SeoPageConfig, TOOL_ROUTES, getPageConfig } from './pages';
import { HOME_FAQS, generateFaqSchemaJsonLd, generateHomeFaqSchemaJsonLd, getToolContentByPath } from '../content';

export interface StructuredDataBlock {
  label: string;
  data: Record<string, unknown>;
}

export function buildOrganizationJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: BRAND_NAME,
    url: absoluteUrl('/'),
    logo: absoluteUrl('/icon-512.png'),
    email: CONTACT_EMAIL,
    sameAs: [...SOCIAL_PROFILES],
    description:
      `Suite of ${TOOL_ROUTES.length} free browser-based and AI-assisted search optimization, video, writing, image, PDF, and text utilities.`,
  };
}

export function buildWebSiteJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: absoluteUrl('/'),
    potentialAction: {
      '@type': 'SearchAction',
      target: absoluteUrl('/search?q={search_term_string}'),
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildBreadcrumbListJsonLd(page: SeoPageConfig): Record<string, unknown> {
  const itemListElement: Array<Record<string, unknown>> = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: absoluteUrl('/'),
    },
  ];

  const parentPage = page.parentToolPath ? getPageConfig(page.parentToolPath) : undefined;
  if (parentPage) {
    itemListElement.push({
      '@type': 'ListItem',
      position: 2,
      name: parentPage.navLabel,
      item: absoluteUrl(parentPage.path),
    });
    itemListElement.push({
      '@type': 'ListItem',
      position: 3,
      name: page.shortTitle || page.navLabel,
      item: absoluteUrl(page.path),
    });
  } else {
    itemListElement.push({
      '@type': 'ListItem',
      position: 2,
      name: page.navLabel,
      item: absoluteUrl(page.path),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement,
  };
}

export function buildSoftwareApplicationJsonLd(page: SeoPageConfig): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: page.h1,
    url: absoluteUrl(page.path),
    description: page.metaDescription,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'All',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  };
}

export function getJsonLdBlocksForPage(page: SeoPageConfig): StructuredDataBlock[] {
  if (page.path === '/admin') {
    return [];
  }

  if (page.path === '/') {
    return [
      { label: 'Organization JSON-LD', data: buildOrganizationJsonLd() },
      { label: 'WebSite JSON-LD', data: buildWebSiteJsonLd() },
      { label: 'Home FAQPage JSON-LD', data: generateHomeFaqSchemaJsonLd(HOME_FAQS) },
    ];
  }

  const blocks: StructuredDataBlock[] = [];

  if (page.category === 'tool') {
    blocks.push({
      label: 'SoftwareApplication JSON-LD',
      data: buildSoftwareApplicationJsonLd(page),
    });
  } else if (page.category === 'category') {
    blocks.push({
      label: 'CollectionPage JSON-LD',
      data: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: page.h1,
        description: page.metaDescription,
        url: absoluteUrl(page.path),
      },
    });
  }

  blocks.push({
    label: 'BreadcrumbList JSON-LD',
    data: buildBreadcrumbListJsonLd(page),
  });

  const toolContent = getToolContentByPath(page.path);
  if (toolContent && toolContent.faqs && toolContent.faqs.items.length > 0) {
    blocks.push({
      label: 'Tool FAQPage JSON-LD',
      data: generateFaqSchemaJsonLd(toolContent),
    });
  }

  return blocks;
}

export function serializeJsonLdSafe(data: Record<string, unknown>): string {
  const json = JSON.stringify(data, null, 2);
  // Ensure JSON parses cleanly and escape closing script sequences
  JSON.parse(json);
  return json.replace(/<\/script/gi, '<\\/script');
}
