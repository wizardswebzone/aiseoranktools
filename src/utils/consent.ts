/**
 * Google Consent Mode v2 + Cookie Consent State Manager
 *
 * COMPLIANCE NOTE (AdSense / EEA):
 * For serving Google AdSense ads to visitors in the EEA, United Kingdom, and Switzerland,
 * Google requires using a Google-certified Consent Management Platform (CMP) that integrates
 * with the IAB Transparency & Consent Framework (TCF v2.2).
 *
 * This module and CookieConsentBanner.tsx are intentionally self-contained and decoupled
 * from tool logic so you can drop in a Google-certified CMP (e.g., Google Funding Choices /
 * AdSense Privacy & Messaging or a certified 3P CMP) by replacing CookieConsentBanner.tsx
 * and delegating these helpers to the CMP API.
 */

export type ConsentGrantValue = 'granted' | 'denied';

export interface ConsentModeSignals {
  analytics_storage: ConsentGrantValue;
  ad_storage: ConsentGrantValue;
  ad_user_data: ConsentGrantValue;
  ad_personalization: ConsentGrantValue;
}

export interface StoredConsentPreference {
  analytics: boolean;
  ads: boolean;
  status: 'accepted' | 'rejected' | 'custom';
  updatedAt: string;
  version: 1;
}

export const CONSENT_STORAGE_KEY = 'aiseo_cookie_consent_v1';
export const OPEN_COOKIE_SETTINGS_EVENT = 'aiseo:open-cookie-settings';
export const CONSENT_UPDATED_EVENT = 'aiseo:consent-updated';

// 27 EU member states + 3 EEA EFTA (IS, LI, NO) + UK (GB) + Switzerland (CH)
export const EEA_UK_CH_COUNTRY_CODES: string[] = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
  'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
  'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
  'IS', 'LI', 'NO',
  'GB', 'CH',
];

const EEA_UK_CH_COUNTRY_SET = new Set(EEA_UK_CH_COUNTRY_CODES);

const EEA_EXTRA_TIMEZONES = new Set([
  'Atlantic/Reykjavik',
  'Atlantic/Canary',
  'Atlantic/Faroe',
  'Atlantic/Madeira',
  'Atlantic/Azores',
  'Arctic/Longyearbyen',
  'Europe/London',
  'Europe/Zurich',
]);

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Reads an optional server-injected <meta name="visitor-country" content="XX" /> tag.
 */
export function getMetaVisitorCountry(): string | null {
  if (typeof document === 'undefined') return null;
  const el = document.querySelector('meta[name="visitor-country"]');
  const content = el?.getAttribute('content')?.trim().toUpperCase();
  return content && /^[A-Z]{2}$/.test(content) ? content : null;
}

/**
 * Determines whether the visitor is in the EEA, United Kingdom, or Switzerland.
 * Uses server-provided country header when available, otherwise falls back safely
 * to browser timezone / locale hints.
 */
export function isEeaUkChRegion(
  explicitCountryCode?: string | null,
  timeZoneOverride?: string | null,
  languageOverride?: string | null
): boolean {
  const code = (explicitCountryCode ?? getMetaVisitorCountry() ?? '').trim().toUpperCase();
  if (code && /^[A-Z]{2}$/.test(code)) {
    return EEA_UK_CH_COUNTRY_SET.has(code);
  }

  let tz = timeZoneOverride ?? '';
  if (!tz && typeof Intl !== 'undefined') {
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch {
      tz = '';
    }
  }

  if (tz && (tz.startsWith('Europe/') || EEA_EXTRA_TIMEZONES.has(tz))) {
    // Exclude non-EEA/non-UK/non-CH Eastern European/Eurasian capitals where distinguishable
    const nonEeaEurope = new Set([
      'Europe/Moscow',
      'Europe/Kiev',
      'Europe/Kyiv',
      'Europe/Minsk',
      'Europe/Istanbul',
      'Europe/Belgrade',
      'Europe/Sarajevo',
      'Europe/Skopje',
      'Europe/Podgorica',
      'Europe/Tirane',
      'Europe/Chisinau',
    ]);
    if (!nonEeaEurope.has(tz)) {
      return true;
    }
  }

  const lang = (
    languageOverride ??
    (typeof navigator !== 'undefined' ? navigator.language : '')
  ).trim();
  const regionMatch = lang.match(/[-_]([A-Za-z]{2})$/);
  if (regionMatch && EEA_UK_CH_COUNTRY_SET.has(regionMatch[1].toUpperCase())) {
    return true;
  }

  return false;
}

/**
 * Builds the default Google Consent Mode v2 signal object.
 * Visitors in EEA, UK, and Switzerland default to "denied" until explicit acceptance.
 */
export function getDefaultConsentState(inEeaUkCh: boolean): ConsentModeSignals {
  if (inEeaUkCh) {
    return {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    };
  }
  return {
    analytics_storage: 'granted',
    ad_storage: 'granted',
    ad_user_data: 'granted',
    ad_personalization: 'granted',
  };
}

export function preferenceToSignals(pref: Pick<StoredConsentPreference, 'analytics' | 'ads'>): ConsentModeSignals {
  return {
    analytics_storage: pref.analytics ? 'granted' : 'denied',
    ad_storage: pref.ads ? 'granted' : 'denied',
    ad_user_data: pref.ads ? 'granted' : 'denied',
    ad_personalization: pref.ads ? 'granted' : 'denied',
  };
}

export function getStoredConsentPreference(): StoredConsentPreference | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredConsentPreference>;
    if (
      typeof parsed.analytics === 'boolean' &&
      typeof parsed.ads === 'boolean' &&
      parsed.version === 1
    ) {
      return {
        analytics: parsed.analytics,
        ads: parsed.ads,
        status:
          parsed.status === 'accepted' || parsed.status === 'rejected' || parsed.status === 'custom'
            ? parsed.status
            : parsed.analytics && parsed.ads
            ? 'accepted'
            : !parsed.analytics && !parsed.ads
            ? 'rejected'
            : 'custom',
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
        version: 1,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function ensureGtagQueue(): (...args: unknown[]) => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag(...args: unknown[]) {
      // Standard gtag signature pushes the Arguments object or array to dataLayer
      window.dataLayer!.push(args);
    };
  }
  return window.gtag;
}

let consentInitialized = false;

/**
 * Registers Google Consent Mode v2 default commands BEFORE GA4/gtag.js runs,
 * and restores any saved user consent selection from localStorage.
 */
export function initializeConsentMode(): ConsentModeSignals {
  const inRestrictedRegion = isEeaUkChRegion();
  const saved = getStoredConsentPreference();

  if (typeof window !== 'undefined' && !consentInitialized) {
    consentInitialized = true;
    const gtag = ensureGtagQueue();

    // Regional default strictly denying storage for EEA, UK, and Switzerland
    gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      wait_for_update: 500,
      region: EEA_UK_CH_COUNTRY_CODES,
    });

    // Global baseline matching client region evaluation
    const baseline = getDefaultConsentState(inRestrictedRegion);
    gtag('consent', 'default', baseline);

    if (saved) {
      gtag('consent', 'update', preferenceToSignals(saved));
    }
  }

  return saved ? preferenceToSignals(saved) : getDefaultConsentState(inRestrictedRegion);
}

/**
 * Persists user consent decision to localStorage and emits gtag('consent', 'update', ...).
 */
export function saveConsentPreference(
  analytics: boolean,
  ads: boolean,
  explicitStatus?: StoredConsentPreference['status']
): StoredConsentPreference {
  const status: StoredConsentPreference['status'] =
    explicitStatus ??
    (analytics && ads ? 'accepted' : !analytics && !ads ? 'rejected' : 'custom');

  const record: StoredConsentPreference = {
    analytics,
    ads,
    status,
    updatedAt: new Date().toISOString(),
    version: 1,
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Ignore storage quota errors
    }

    // Only push Consent Mode update when gtag/dataLayer is initialized or already present
    if (consentInitialized || typeof window.gtag === 'function' || Array.isArray(window.dataLayer)) {
      const gtag = ensureGtagQueue();
      gtag('consent', 'update', preferenceToSignals(record));
    }

    try {
      window.dispatchEvent(new CustomEvent(CONSENT_UPDATED_EVENT, { detail: record }));
    } catch {
      // Ignore environments without CustomEvent support
    }
  }

  return record;
}

/**
 * Returns true when ad_storage is granted either by saved preference or non-EEA Consent Mode baseline.
 */
export function hasAdConsent(): boolean {
  const saved = getStoredConsentPreference();
  if (saved) {
    return saved.ads === true;
  }
  return !isEeaUkChRegion();
}

export function onConsentUpdated(handler: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(CONSENT_UPDATED_EVENT, handler);
  return () => window.removeEventListener(CONSENT_UPDATED_EVENT, handler);
}

/**
 * Opens the Cookie Settings modal from anywhere in the app (Footer, Privacy Policy, etc.).
 */
export function openCookieSettings(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_COOKIE_SETTINGS_EVENT));
}

export function onOpenCookieSettings(handler: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, handler);
  return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, handler);
}
