import { BRAND_NAME, CONTACT_EMAIL } from '../config';

export interface ServiceOffering {
  id: string;
  title: string;
  description: string;
  deliverables: string[];
  turnaround: string;
}

export interface PortfolioLinkItem {
  title: string;
  summary: string;
  url: string;
  tag: string;
}

export const SERVICE_CTA_CONFIG = {
  heading: 'Need this done for you?',
  subheading:
    'Prefer an experienced specialist to audit, configure, and ship these SEO, technical, AI writing, or WordPress/Shopify changes cleanly for your site?',
  ctaLabel: 'Hire an Expert',
  ctaPath: '/hire-an-expert',
  highlights: [
    'Technical SEO & Schema.org JSON-LD implementation',
    'WordPress & Shopify crawl, robots.txt, and Core Web Vitals fixes',
    'Editorial SEO strategy & AI-assisted content workflows',
  ],
};

export const EXPERT_SERVICES: ServiceOffering[] = [
  {
    id: 'technical-seo-audit',
    title: 'Technical SEO, Crawl & Schema Setup',
    description:
      'Complete audit and implementation of robots.txt directives, XML sitemaps, canonicals, redirect rules, Core Web Vitals, and validated JSON-LD structured data.',
    deliverables: [
      'Crawl & indexability audit report',
      'Validated Schema.org JSON-LD markup',
      'Redirect map, canonical & hreflang verification',
    ],
    turnaround: '3–5 business days',
  },
  {
    id: 'wp-shopify-seo',
    title: 'WordPress & Shopify SEO Optimization',
    description:
      'Hands-on configuration for WordPress and Shopify storefronts—fixing duplicate tag/filter URLs, faceted crawl waste, speed bottlenecks, and product rich snippets.',
    deliverables: [
      'CMS robots.txt & sitemap cleanup',
      'Product & collection meta template tuning',
      'LCP/CLS speed & image WebP optimization',
    ],
    turnaround: '3–7 business days',
  },
  {
    id: 'seo-content-ai-workflow',
    title: 'Keyword Strategy & AI Content Systems',
    description:
      'Commercial keyword clustering, human-edited content briefs, AI writing guardrails, and on-page internal linking designed to earn durable organic traffic.',
    deliverables: [
      'Clustered keyword & topic roadmap',
      'Humanized editorial SOPs & outlines',
      'On-page title, meta & FAQ optimization',
    ],
    turnaround: '5–7 business days',
  },
];

export const PORTFOLIO_LINKS: PortfolioLinkItem[] = [
  {
    title: `${BRAND_NAME} Platform Architecture`,
    summary:
      'High-speed, Lighthouse-90+ multi-tool SEO, PDF, image, and AI platform engineered with SSR metadata, structured JSON-LD, and browser Web Workers.',
    url: '/guides',
    tag: 'SEO & Web Engineering',
  },
  {
    title: 'Schema.org Structured Data Suite',
    summary:
      'Automated JSON-LD validator covering LocalBusiness, Product, Article, Event, Recipe, and JobPosting rich results rules.',
    url: '/schema-markup-generator',
    tag: 'Technical SEO',
  },
  {
    title: 'WordPress & Shopify Robots.txt Blueprints',
    summary:
      'Production-tested crawl-budget directives preventing faceted search bloat while keeping core category and product pages indexable.',
    url: '/guides/robots-txt-examples-wordpress-shopify',
    tag: 'WordPress / Shopify',
  },
];

export const HIRE_EXPERT_CONTACT = {
  email: CONTACT_EMAIL,
  responseTime: 'Within 24 business hours',
};

const MATCHING_PATTERN =
  /(seo|technical|ai[\s_-]*writing|ai[\s_-]*search|wordpress|shopify|keyword|on-page|schema|hreflang|robots|llms|meta|alt-text|content)/i;

/**
 * Displays the "Need this done for you?" box on SEO, Technical, AI Writing,
 * and WordPress/Shopify-related guides.
 */
export function shouldShowServiceBoxForGuide(guide: {
  category?: string;
  slug?: string;
  title?: string;
  tags?: string[];
  relatedTool?: string;
}): boolean {
  const haystack = [
    guide.category || '',
    guide.slug || '',
    guide.title || '',
    guide.relatedTool || '',
    ...(guide.tags || []),
  ].join(' ');
  return MATCHING_PATTERN.test(haystack);
}
