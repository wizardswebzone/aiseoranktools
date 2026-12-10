import { beforeEach, describe, expect, it } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  CONSENT_STORAGE_KEY,
  EEA_UK_CH_COUNTRY_CODES,
  getDefaultConsentState,
  getStoredConsentPreference,
  initializeConsentMode,
  isEeaUkChRegion,
  preferenceToSignals,
  saveConsentPreference,
} from '../consent';
import {
  __resetAnalyticsForTest,
  getGaMeasurementId,
  initAnalytics,
  trackCsvExported,
  trackEmbedCodeCopied,
  trackErrorShown,
  trackResultCopied,
  trackToolUsed,
} from '../analytics';
import {
  buildIndexNowPayload,
  getIndexNowUrls,
  writeIndexNowKeyFile,
} from '../../../scripts/indexnow';

function installMockDom(gaId?: string) {
  const storage = new Map<string, string>();
  const appendedElements: any[] = [];
  const listeners = new Map<string, Array<(e: any) => void>>();

  const head = {
    appendChild: (el: any) => {
      appendedElements.push(el);
      return el;
    },
  };

  const mockDocument = {
    title: 'AI SEO Rank Tools Test',
    head,
    querySelector: (selector: string) => {
      if (selector === 'meta[name="ga-measurement-id"]' && gaId) {
        return { getAttribute: () => gaId };
      }
      if (selector.startsWith('script[data-ga-measurement-id=')) {
        return appendedElements.find(
          (el) => el.attributes?.['data-ga-measurement-id'] === gaId
        ) || null;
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

describe('Google Consent Mode v2 & Regional Defaults', () => {
  it('recognizes EEA, UK, and Switzerland country codes cleanly', () => {
    expect(EEA_UK_CH_COUNTRY_CODES).toContain('DE');
    expect(EEA_UK_CH_COUNTRY_CODES).toContain('FR');
    expect(EEA_UK_CH_COUNTRY_CODES).toContain('NO');
    expect(EEA_UK_CH_COUNTRY_CODES).toContain('IS');
    expect(EEA_UK_CH_COUNTRY_CODES).toContain('LI');
    expect(EEA_UK_CH_COUNTRY_CODES).toContain('GB');
    expect(EEA_UK_CH_COUNTRY_CODES).toContain('CH');
    expect(EEA_UK_CH_COUNTRY_CODES.length).toBe(32);

    expect(isEeaUkChRegion('DE')).toBe(true);
    expect(isEeaUkChRegion('gb')).toBe(true);
    expect(isEeaUkChRegion('CH')).toBe(true);
    expect(isEeaUkChRegion('US')).toBe(false);
    expect(isEeaUkChRegion('CA')).toBe(false);
    expect(isEeaUkChRegion('AU')).toBe(false);
  });

  it('falls back to timezone & language region heuristics when country header is absent', () => {
    expect(isEeaUkChRegion(null, 'Europe/Berlin', 'en-US')).toBe(true);
    expect(isEeaUkChRegion(null, 'Europe/London', 'en-US')).toBe(true);
    expect(isEeaUkChRegion(null, 'Europe/Zurich', 'de-DE')).toBe(true);
    expect(isEeaUkChRegion(null, 'Atlantic/Reykjavik', 'is')).toBe(true);
    expect(isEeaUkChRegion(null, 'America/New_York', 'en-US')).toBe(false);
    expect(isEeaUkChRegion(null, 'Europe/Moscow', 'ru-RU')).toBe(false);
    expect(isEeaUkChRegion(null, 'UTC', 'fr-FR')).toBe(true);
  });

  it('defaults analytics_storage and ad_storage to denied in EEA, UK, and Switzerland', () => {
    expect(getDefaultConsentState(true)).toEqual({
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });

    expect(getDefaultConsentState(false)).toEqual({
      analytics_storage: 'granted',
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
    });
  });

  it('maps stored preferences to Consent Mode v2 signals and persists choices', () => {
    const { storage } = installMockDom();

    expect(preferenceToSignals({ analytics: true, ads: false })).toEqual({
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });

    const saved = saveConsentPreference(true, false, 'custom');
    expect(saved.status).toBe('custom');
    expect(storage.has(CONSENT_STORAGE_KEY)).toBe(true);

    const loaded = getStoredConsentPreference();
    expect(loaded?.analytics).toBe(true);
    expect(loaded?.ads).toBe(false);
    expect(loaded?.status).toBe('custom');
  });
});

describe('GA4 Analytics Instrumentation', () => {
  beforeEach(() => {
    __resetAnalyticsForTest();
  });

  it('skips GA4 initialization and event tracking completely when GA_MEASUREMENT_ID is unset', () => {
    const { mockWindow, appendedElements } = installMockDom(undefined);

    expect(getGaMeasurementId()).toBe('');
    expect(initAnalytics()).toBe(false);
    expect(appendedElements.length).toBe(0);
    expect(mockWindow.dataLayer).toBeUndefined();

    expect(trackToolUsed('keyword-research')).toBe(false);
    expect(trackResultCopied('serp-snippet-preview', 'title')).toBe(false);
    expect(trackCsvExported('keyword-generator', 'out.csv')).toBe(false);
    expect(trackEmbedCodeCopied('keyword-research', 'html')).toBe(false);
    expect(trackErrorShown('content-outline-generator', 'Timeout')).toBe(false);
  });

  it('initializes Consent Mode defaults before GA4 script and tracks all 5 required events when GA_MEASUREMENT_ID is set', () => {
    const { mockWindow, appendedElements } = installMockDom('G-TEST123456');

    expect(getGaMeasurementId()).toBe('G-TEST123456');
    initializeConsentMode();
    expect(initAnalytics()).toBe(true);
    expect(appendedElements.length).toBe(1);
    expect(appendedElements[0].src).toBe('https://www.googletagmanager.com/gtag/js?id=G-TEST123456');

    expect(trackToolUsed('keyword-research')).toBe(true);
    expect(trackResultCopied('schema-markup-generator', 'Article')).toBe(true);
    expect(trackCsvExported('keyword-explorer', 'keyword-explorer-seo-us.csv')).toBe(true);
    expect(trackEmbedCodeCopied('keyword-research', 'html')).toBe(true);
    expect(trackErrorShown('image-alt-text-generator', 'Network error')).toBe(true);

    const calls = (mockWindow.dataLayer || []).map((args: unknown[]) => Array.from(args));
    const eventNames = calls.filter((c: any[]) => c[0] === 'event').map((c: any[]) => c[1]);
    expect(eventNames).toEqual([
      'tool_used',
      'result_copied',
      'csv_exported',
      'embed_code_copied',
      'error_shown',
    ]);

    const firstConsentIdx = calls.findIndex((c: any[]) => c[0] === 'consent' && c[1] === 'default');
    const firstConfigIdx = calls.findIndex((c: any[]) => c[0] === 'config');
    expect(firstConsentIdx).toBeGreaterThanOrEqual(0);
    expect(firstConsentIdx).toBeLessThan(firstConfigIdx);
  });
});

describe('IndexNow Key Generation & Payload Builder', () => {
  it('collects all indexable sitemap URLs without /admin', () => {
    const urls = getIndexNowUrls();
    expect(urls.length).toBeGreaterThanOrEqual(20);
    expect(urls.some((u) => u.endsWith('/keyword-research'))).toBe(true);
    expect(urls.some((u) => u.endsWith('/embed-tools'))).toBe(true);
    expect(urls.some((u) => u.includes('/admin'))).toBe(false);
  });

  it('builds valid IndexNow submission JSON and writes key file', () => {
    const key = 'a1b2c3d4e5f6g7h8';
    const payload = buildIndexNowPayload(key, 'https://example.com', [
      'https://example.com',
      'https://example.com/keyword-research',
    ]);
    expect(payload).toEqual({
      host: 'example.com',
      key,
      keyLocation: `https://example.com/${key}.txt`,
      urlList: ['https://example.com', 'https://example.com/keyword-research'],
    });

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'indexnow-test-'));
    try {
      const writtenPath = writeIndexNowKeyFile(key, tmpDir);
      expect(fs.readFileSync(writtenPath, 'utf-8')).toBe(key);
      expect(() => writeIndexNowKeyFile('bad', tmpDir)).toThrow();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
