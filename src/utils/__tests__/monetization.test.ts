import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { buildAdsTxtContent, formatAdsTxtLine, normalizeAdSensePublisherId } from '../../../server/adsTxt';
import {
  AFFILIATE_COMMISSION_NOTE,
  CATEGORY_AFFILIATES,
  getRecommendedToolForCategory,
  getRecommendedToolForPath,
} from '../../config/affiliates';
import {
  EXPERT_SERVICES,
  PORTFOLIO_LINKS,
  SERVICE_CTA_CONFIG,
  shouldShowServiceBoxForGuide,
} from '../../config/services';
import { COMPANY_LINKS, LEGAL_LINKS, SEO_PAGES, ToolCategory } from '../../seo/pages';
import {
  __resetAdSlotRegistryForTest,
  allocateAdSlot,
  getAllocatedAdSlotCount,
  MAX_AD_SLOTS_PER_PAGE,
  releaseAdSlot,
} from '../adSlotRegistry';
import { AD_SLOT_MIN_HEIGHT_CLASS, AdSlot, getAdSenseClientId } from '../../components/AdSlot';
import { RecommendedTool } from '../../components/RecommendedTool';
import { ServiceCtaBox } from '../../components/ServiceCtaBox';
import {
  __resetAnalyticsForTest,
  trackAdSlotViewed,
  trackAffiliateClick,
  trackProSignup,
  trackServiceCtaClick,
} from '../analytics';
import { hasAdConsent, saveConsentPreference } from '../consent';

function installMockDom(options: { gaId?: string; adsenseClientId?: string; visitorCountry?: string } = {}) {
  const storage = new Map<string, string>();
  const appendedElements: any[] = [];
  const listeners = new Map<string, Array<(e: any) => void>>();

  const mockDocument = {
    title: 'Monetization Test',
    head: {
      appendChild: (el: any) => {
        appendedElements.push(el);
        return el;
      },
    },
    querySelector: (selector: string) => {
      if (selector === 'meta[name="ga-measurement-id"]' && options.gaId) {
        return { getAttribute: () => options.gaId };
      }
      if (selector === 'meta[name="adsense-client-id"]' && options.adsenseClientId) {
        return { getAttribute: () => options.adsenseClientId };
      }
      if (selector === 'meta[name="visitor-country"]' && options.visitorCountry) {
        return { getAttribute: () => options.visitorCountry };
      }
      return null;
    },
    createElement: (tagName: string) => {
      const attrs: Record<string, string> = {};
      return {
        tagName: tagName.toUpperCase(),
        async: false,
        src: '',
        attributes: attrs,
        setAttribute: (k: string, v: string) => {
          attrs[k] = v;
        },
        getAttribute: (k: string) => attrs[k] ?? null,
      };
    },
  };

  const mockWindow: any = {
    location: { pathname: '/word-counter', search: '' },
    localStorage: {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => storage.set(k, v),
      removeItem: (k: string) => storage.delete(k),
    },
    dispatchEvent: (ev: any) => {
      for (const fn of listeners.get(ev.type) || []) fn(ev);
      return true;
    },
    addEventListener: (type: string, fn: (e: any) => void) => {
      const list = listeners.get(type) || [];
      list.push(fn);
      listeners.set(type, list);
    },
    removeEventListener: () => {},
  };

  (globalThis as any).window = mockWindow;
  (globalThis as any).document = mockDocument;
  return { mockWindow, mockDocument, appendedElements, storage };
}

describe('/ads.txt Builder (ADSENSE_PUBLISHER_ID)', () => {
  it('normalizes pub-XXXX, ca-pub-XXXX, and numeric publisher IDs into standard ads.txt record', () => {
    expect(normalizeAdSensePublisherId('pub-1234567890123456')).toBe('pub-1234567890123456');
    expect(normalizeAdSensePublisherId('ca-pub-1234567890123456')).toBe('pub-1234567890123456');
    expect(normalizeAdSensePublisherId('1234567890123456')).toBe('pub-1234567890123456');

    expect(formatAdsTxtLine('ca-pub-9876543210987654')).toBe(
      'google.com, pub-9876543210987654, DIRECT, f08c47fec0942fa0'
    );
    expect(buildAdsTxtContent('pub-9876543210987654')).toContain(
      'google.com, pub-9876543210987654, DIRECT, f08c47fec0942fa0'
    );
  });

  it('omits publisher line cleanly when ADSENSE_PUBLISHER_ID is empty', () => {
    expect(formatAdsTxtLine('')).toBeNull();
    expect(buildAdsTxtContent('')).not.toContain('DIRECT, f08c47fec0942fa0');
  });
});

describe('AdSlot Component, Consent Gating, and Max 3 Slots Rule', () => {
  beforeEach(() => {
    __resetAdSlotRegistryForTest();
  });

  it('enforces fixed min-heights for every slot position to prevent CLS', () => {
    expect(AD_SLOT_MIN_HEIGHT_CLASS['below-result']).toContain('min-h-[');
    expect(AD_SLOT_MIN_HEIGHT_CLASS['sidebar']).toContain('min-h-[');
    expect(AD_SLOT_MIN_HEIGHT_CLASS['in-content']).toContain('min-h-[');
    expect(AD_SLOT_MIN_HEIGHT_CLASS['footer']).toContain('min-h-[');
  });

  it('enforces max 3 ad slots per route cleanly and isolates across routes', () => {
    expect(MAX_AD_SLOTS_PER_PAGE).toBe(3);

    expect(allocateAdSlot('/word-counter', 'slot-1')).toBe(true);
    expect(allocateAdSlot('/word-counter', 'slot-2')).toBe(true);
    expect(allocateAdSlot('/word-counter', 'slot-3')).toBe(true);
    expect(allocateAdSlot('/word-counter', 'slot-4')).toBe(false);
    expect(getAllocatedAdSlotCount('/word-counter')).toBe(3);

    // Re-allocating an already registered slot stays allowed
    expect(allocateAdSlot('/word-counter', 'slot-2')).toBe(true);

    // Another route has its own independent 3-slot cap
    expect(allocateAdSlot('/pdf-to-word', 'slot-1')).toBe(true);
    expect(getAllocatedAdSlotCount('/pdf-to-word')).toBe(1);

    // Releasing opens up a slot
    releaseAdSlot('/word-counter', 'slot-2');
    expect(allocateAdSlot('/word-counter', 'slot-4')).toBe(true);
  });

  it('remains hidden when ADSENSE_CLIENT_ID is unset or ad_storage consent is denied, and renders up to 3 slots when enabled', () => {
    // Case 1: ADSENSE_CLIENT_ID unset
    installMockDom({ adsenseClientId: undefined, visitorCountry: 'US' });
    expect(getAdSenseClientId()).toBe('');
    expect(
      renderToStaticMarkup(React.createElement(AdSlot, { position: 'below-result', pagePath: '/word-counter' }))
    ).toBe('');

    // Case 2: ADSENSE_CLIENT_ID set, EEA visitor with no stored consent -> ad_storage denied -> hidden
    __resetAdSlotRegistryForTest();
    installMockDom({ adsenseClientId: 'ca-pub-1234567890123456', visitorCountry: 'DE' });
    expect(hasAdConsent()).toBe(false);
    expect(
      renderToStaticMarkup(React.createElement(AdSlot, { position: 'below-result', pagePath: '/word-counter' }))
    ).toBe('');

    // Case 3: Consent granted & client ID set -> up to 3 slots render with min-height; 4th stays hidden
    saveConsentPreference(true, true, 'accepted');
    expect(hasAdConsent()).toBe(true);

    const s1 = renderToStaticMarkup(React.createElement(AdSlot, { position: 'below-result', pagePath: '/word-counter' }));
    const s2 = renderToStaticMarkup(React.createElement(AdSlot, { position: 'in-content', pagePath: '/word-counter' }));
    const s3 = renderToStaticMarkup(React.createElement(AdSlot, { position: 'footer', pagePath: '/word-counter' }));
    const s4 = renderToStaticMarkup(React.createElement(AdSlot, { position: 'sidebar', pagePath: '/word-counter' }));

    expect(s1).toContain('min-h-[100px]');
    expect(s1).toContain('data-ad-client="ca-pub-1234567890123456"');
    expect(s2).toContain('min-h-[250px]');
    expect(s3).toContain('min-h-[90px]');
    expect(s4).toBe('');
  });
});

describe('Affiliate Recommendations & Disclosure Page', () => {
  it('defines a recommendation for every tool category with commission note', () => {
    const categories: ToolCategory[] = [
      'research',
      'onpage',
      'content',
      'video',
      'technical',
      'image',
      'pdf',
      'aiwriting',
      'text',
    ];
    for (const cat of categories) {
      const item = getRecommendedToolForCategory(cat);
      expect(item).not.toBeNull();
      expect(item?.name.length).toBeGreaterThan(3);
      expect(item?.shortReason.length).toBeGreaterThan(20);
      expect(item?.url.startsWith('https://')).toBe(true);
    }

    expect(Object.keys(CATEGORY_AFFILIATES).length).toBe(categories.length);
    expect(AFFILIATE_COMMISSION_NOTE).toBe('We may earn a commission');
    expect(getRecommendedToolForPath('/keyword-research')?.category).toBe('research');
    expect(getRecommendedToolForPath('/word-counter')?.category).toBe('onpage');
    expect(getRecommendedToolForPath('/readability-checker')?.category).toBe('text');
  });

  it('renders RecommendedTool with rel="sponsored noopener" and commission disclosure link', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/keyword-research'] },
        React.createElement(RecommendedTool, { pagePath: '/keyword-research' })
      )
    );
    expect(html).toContain('rel="sponsored noopener"');
    expect(html).toContain('We may earn a commission');
    expect(html).toContain('/affiliate-disclosure');
    expect(html).toContain('Semrush Keyword Magic');
  });
});

describe('"Need this done for you?" Service Box & /hire-an-expert', () => {
  it('matches SEO, Technical, AI Writing, and WordPress/Shopify guides cleanly', () => {
    expect(shouldShowServiceBoxForGuide({ category: 'SEO Research', slug: 'keyword-guide' })).toBe(true);
    expect(shouldShowServiceBoxForGuide({ category: 'Technical SEO', slug: 'robots-txt-examples-wordpress-shopify' })).toBe(true);
    expect(shouldShowServiceBoxForGuide({ category: 'AI Writing', slug: 'humanize-ai-workflow' })).toBe(true);
    expect(shouldShowServiceBoxForGuide({ title: 'Shopify Speed Checklist', tags: ['shopify'] })).toBe(true);
    expect(shouldShowServiceBoxForGuide({ category: 'General', slug: 'cooking-recipes', title: 'Pasta Tips' })).toBe(false);
  });

  it('exports editable services & portfolio items and renders ServiceCtaBox linking to /hire-an-expert', () => {
    expect(EXPERT_SERVICES.length).toBeGreaterThanOrEqual(3);
    expect(PORTFOLIO_LINKS.length).toBeGreaterThanOrEqual(2);
    expect(SERVICE_CTA_CONFIG.heading).toBe('Need this done for you?');

    const html = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/guides/robots-txt-examples-wordpress-shopify'] },
        React.createElement(ServiceCtaBox, { guideSlug: 'robots-txt-examples-wordpress-shopify' })
      )
    );
    expect(html).toContain('Need this done for you?');
    expect(html).toContain('/hire-an-expert');
  });
});

describe('Monetization Routes, Footer Links, Pro Page, & Embed Widget Branding', () => {
  it('registers /pro, /hire-an-expert, and /affiliate-disclosure in SEO_PAGES and footer link arrays', () => {
    expect(SEO_PAGES['/pro']).toBeDefined();
    expect(SEO_PAGES['/hire-an-expert']).toBeDefined();
    expect(SEO_PAGES['/affiliate-disclosure']).toBeDefined();

    expect(COMPANY_LINKS.some((l) => l.path === '/hire-an-expert')).toBe(true);
    expect(COMPANY_LINKS.some((l) => l.path === '/pro')).toBe(true);
    expect(LEGAL_LINKS.some((l) => l.path === '/affiliate-disclosure')).toBe(true);
  });

  it('includes planned Pro features without payment checkout on /pro and preserves embed branding + remove-branding link', () => {
    const proSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/ProPage.tsx'), 'utf-8');
    expect(proSrc).toContain('Zero Ads');
    expect(proSrc).toContain('Larger File');
    expect(proSrc).toContain('Batch Processing');
    expect(proSrc).toContain('Saved Project History');
    expect(proSrc).toContain('Developer REST API');
    expect(proSrc).toContain('submitProWaitlistSignup');
    expect(proSrc.toLowerCase()).toContain('no payment');

    const embedSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/EmbedPage.tsx'), 'utf-8');
    expect(embedSrc).toContain('Powered by');
    expect(embedSrc).toContain('Remove branding - contact us');
  });
});

describe('GA4 Monetization Event Tracking', () => {
  beforeEach(() => {
    __resetAnalyticsForTest();
  });

  it('skips monetization GA4 events when GA_MEASUREMENT_ID is unset and sends all 4 when set', () => {
    installMockDom({ gaId: undefined });
    expect(trackAdSlotViewed('below-result', '/word-counter')).toBe(false);
    expect(trackAffiliateClick('semrush-keyword-suite', 'Semrush', 'research', '/keyword-research')).toBe(false);
    expect(trackServiceCtaClick('guide_article', 'robots-txt')).toBe(false);
    expect(trackProSignup('pro_monthly')).toBe(false);

    const { mockWindow } = installMockDom({ gaId: 'G-MONETIZE123' });
    expect(trackAdSlotViewed('below-result', '/word-counter')).toBe(true);
    expect(trackAffiliateClick('semrush-keyword-suite', 'Semrush', 'research', '/keyword-research')).toBe(true);
    expect(trackServiceCtaClick('guide_article', 'robots-txt')).toBe(true);
    expect(trackProSignup('pro_monthly')).toBe(true);

    const calls = (mockWindow.dataLayer || []).map((args: unknown[]) => Array.from(args));
    const events = calls.filter((c: any[]) => c[0] === 'event').map((c: any[]) => c[1]);
    expect(events).toEqual([
      'ad_slot_viewed',
      'affiliate_click',
      'service_cta_click',
      'pro_signup',
    ]);
  });
});
