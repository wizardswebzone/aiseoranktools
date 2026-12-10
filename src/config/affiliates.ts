import type { ToolCategory } from '../seo/pages';
import { getPageConfig } from '../seo/pages';

export interface AffiliateRecommendation {
  id: string;
  name: string;
  shortReason: string;
  url: string;
  category: ToolCategory;
  ctaLabel?: string;
}

export const AFFILIATE_COMMISSION_NOTE = 'We may earn a commission';

export const CATEGORY_AFFILIATES: Record<ToolCategory, AffiliateRecommendation> = {
  research: {
    id: 'semrush-keyword-suite',
    name: 'Semrush Keyword Magic & Domain Analytics',
    shortReason:
      'Go beyond quick estimates with historical clickstream keyword volume, competitor gap audits, and backlink databases.',
    url: 'https://www.semrush.com/?utm_source=aiseoranktools&utm_medium=affiliate',
    category: 'research',
    ctaLabel: 'Explore Semrush',
  },
  onpage: {
    id: 'surfer-onpage-editor',
    name: 'Surfer SEO Content Editor',
    shortReason:
      'Compare your draft side-by-side against top ranking pages with live NLP term targets and structural scoring.',
    url: 'https://surferseo.com/?utm_source=aiseoranktools&utm_medium=affiliate',
    category: 'onpage',
    ctaLabel: 'Try Surfer SEO',
  },
  content: {
    id: 'frase-content-briefs',
    name: 'Frase Content Briefs & Optimization',
    shortReason:
      'Build data-backed content briefs from live SERP competitors and optimize headings before publishing.',
    url: 'https://www.frase.io/?utm_source=aiseoranktools&utm_medium=affiliate',
    category: 'content',
    ctaLabel: 'Check Frase',
  },
  video: {
    id: 'vidiq-youtube-growth',
    name: 'vidIQ YouTube Growth Suite',
    shortReason:
      'Track real-time YouTube search velocity, channel scorecards, and daily viral video title ideas inside Studio.',
    url: 'https://vidiq.com/?utm_source=aiseoranktools&utm_medium=affiliate',
    category: 'video',
    ctaLabel: 'Visit vidIQ',
  },
  technical: {
    id: 'siteground-cloud-hosting',
    name: 'SiteGround Managed Cloud Hosting',
    shortReason:
      'Boost Core Web Vitals, TTFB speed, SSL reliability, and automated staging for WordPress and technical SEO sites.',
    url: 'https://www.siteground.com/?utm_source=aiseoranktools&utm_medium=affiliate',
    category: 'technical',
    ctaLabel: 'View SiteGround',
  },
  image: {
    id: 'canva-pro-design',
    name: 'Canva Pro Design & Brand Kit',
    shortReason:
      'Design high-CTR blog thumbnails, social graphics, and transparent PNG brand assets at scale with Magic Resize.',
    url: 'https://www.canva.com/pro/?utm_source=aiseoranktools&utm_medium=affiliate',
    category: 'image',
    ctaLabel: 'Try Canva Pro',
  },
  pdf: {
    id: 'adobe-acrobat-pro',
    name: 'Adobe Acrobat Pro Desktop Suite',
    shortReason:
      'Sign, redact, e-sign, and archive high-volume enterprise PDF packets with full desktop compliance workflows.',
    url: 'https://www.adobe.com/acrobat/online.html?utm_source=aiseoranktools&utm_medium=affiliate',
    category: 'pdf',
    ctaLabel: 'See Acrobat Pro',
  },
  aiwriting: {
    id: 'grammarly-pro-writing',
    name: 'Grammarly Business & Tone Assistant',
    shortReason:
      'Enforce consistent brand style guides, tone clarity, and real-time proofreading across Google Docs and browsers.',
    url: 'https://www.grammarly.com/?utm_source=aiseoranktools&utm_medium=affiliate',
    category: 'aiwriting',
    ctaLabel: 'Try Grammarly',
  },
  text: {
    id: 'notion-editorial-workspace',
    name: 'Notion Editorial & Knowledge Workspace',
    shortReason:
      'Organize writing drafts, SEO briefs, editorial calendars, and team documentation in one searchable workspace.',
    url: 'https://www.notion.so/?utm_source=aiseoranktools&utm_medium=affiliate',
    category: 'text',
    ctaLabel: 'Open Notion',
  },
};

export function getRecommendedToolForCategory(
  category?: ToolCategory
): AffiliateRecommendation | null {
  if (!category) return null;
  return CATEGORY_AFFILIATES[category] || null;
}

export function getRecommendedToolForPath(
  pathname?: string
): AffiliateRecommendation | null {
  if (!pathname) return null;
  const page = getPageConfig(pathname);
  if (!page || page.category !== 'tool' || !page.toolCategory) {
    return null;
  }
  return getRecommendedToolForCategory(page.toolCategory);
}
