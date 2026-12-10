import { HeaderConfig, FooterConfig, SiteConfig } from '../types';
import { BRAND_NAME } from '../config';

export const DEFAULT_HEADER_CONFIG: HeaderConfig = {
  brandName: BRAND_NAME,
  badgeText: 'SEO & Search Intelligence',
  tagline: 'Comprehensive Google Search & AI Search Optimization Suite',
  announcementText: '⚡ Real-time Google & Multimodal AI Search Intelligence with global geo-targeted keyword data.',
  showAnnouncement: true,
  ctaText: 'Embed Widget',
  ctaLink: '#embed',
};

export const DEFAULT_FOOTER_CONFIG: FooterConfig = {
  brandName: BRAND_NAME,
  tagline: 'The all-in-one organic search intelligence, keyword explorer, schema generator & SEO monetization engine for webmasters, content creators, and growth teams.',
  copyrightText: `© 2026 ${BRAND_NAME}. Engineered for high organic Google rankings, AI Overviews, and website growth.`,
  links: [
    { id: '1', label: 'Keyword Research', href: '/keyword-research' },
    { id: '2', label: 'Keyword Generator', href: '/keyword-generator' },
    { id: '3', label: 'Keyword Explorer', href: '/keyword-explorer' },
    { id: '4', label: 'Meta & SERP Preview', href: '/serp-snippet-preview' },
    { id: '5', label: 'Image Alt Tags', href: '/image-alt-text-generator' },
    { id: '6', label: 'Schema (JSON-LD)', href: '/schema-markup-generator' },
    { id: '7', label: 'Content Audit', href: '/content-audit' },
    { id: '8', label: 'Content Outline & FAQs', href: '/content-outline-generator' },
    { id: '9', label: 'Robots.txt & Sitemap', href: '/robots-txt-sitemap-generator' },
    { id: '10', label: 'About', href: '/about' },
    { id: '11', label: 'Contact', href: '/contact' },
    { id: '12', label: 'Privacy Policy', href: '/privacy-policy' },
    { id: '13', label: 'Terms of Service', href: '/terms-of-service' },
  ],
  badges: [
    'Structured Outputs & Best-Practice Formatting',
    '100% Free Browser-Based SEO Suite',
    'Syntax-Checked JSON-LD & Robots.txt Output',
    '14 Global Search Market Estimates',
  ],
};

const STORAGE_KEY = 'aiseoranktools_site_config';

export function getStoredSiteConfig(): SiteConfig {
  if (typeof window === 'undefined') {
    return {
      header: DEFAULT_HEADER_CONFIG,
      footer: DEFAULT_FOOTER_CONFIG,
    };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        header: DEFAULT_HEADER_CONFIG,
        footer: DEFAULT_FOOTER_CONFIG,
      };
    }
    const parsed = JSON.parse(raw);
    return {
      header: { ...DEFAULT_HEADER_CONFIG, ...(parsed.header || {}) },
      footer: { ...DEFAULT_FOOTER_CONFIG, ...(parsed.footer || {}) },
    };
  } catch {
    return {
      header: DEFAULT_HEADER_CONFIG,
      footer: DEFAULT_FOOTER_CONFIG,
    };
  }
}

export function saveStoredSiteConfig(config: SiteConfig): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function resetDefaultSiteConfig(): SiteConfig {
  const defaults: SiteConfig = {
    header: DEFAULT_HEADER_CONFIG,
    footer: DEFAULT_FOOTER_CONFIG,
  };
  saveStoredSiteConfig(defaults);
  return defaults;
}
