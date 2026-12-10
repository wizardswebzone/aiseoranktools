/**
 * Google Analytics 4 (GA4) Instrumentation
 *
 * - Reads runtime measurement ID from server-injected <meta name="ga-measurement-id" content="..." />
 *   (populated strictly from server env GA_MEASUREMENT_ID).
 * - If GA_MEASUREMENT_ID is unset or empty, GA4 script loading and all tracking calls
 *   are skipped completely (zero network requests, zero dataLayer overhead).
 * - Always initializes Google Consent Mode v2 defaults prior to loading gtag.js.
 */

import { initializeConsentMode } from './consent';

export type AnalyticsEventName =
  | 'tool_used'
  | 'result_copied'
  | 'csv_exported'
  | 'embed_code_copied'
  | 'error_shown'
  | 'ad_slot_viewed'
  | 'affiliate_click'
  | 'service_cta_click'
  | 'pro_signup';

let initializedMeasurementId: string | null = null;
let lastTrackedPath: string | null = null;

/**
 * Reads the configured GA4 Measurement ID injected by the server (or empty string if unset).
 */
export function getGaMeasurementId(): string {
  if (typeof document === 'undefined') return '';
  const meta = document.querySelector('meta[name="ga-measurement-id"]');
  const id = meta?.getAttribute('content')?.trim() || '';
  return id;
}

/**
 * Initializes Consent Mode v2 and loads gtag.js ONLY if GA_MEASUREMENT_ID is configured.
 * Safe to call repeatedly across mounts/tests.
 */
export function initAnalytics(explicitMeasurementId?: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  const measurementId = (explicitMeasurementId ?? getGaMeasurementId()).trim();
  if (!measurementId) {
    return false;
  }

  if (initializedMeasurementId === measurementId && typeof window.gtag === 'function') {
    return true;
  }

  // 1. Apply Consent Mode v2 default + saved user choices BEFORE loading gtag.js
  initializeConsentMode();

  // 2. Register GA4 bootstrap commands
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer!.push(args);
    };
  }

  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    anonymize_ip: true,
    send_page_view: false,
  });

  // 3. Inject gtag.js async script once
  const scriptSelector = `script[data-ga-measurement-id="${measurementId}"]`;
  if (!document.querySelector(scriptSelector)) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    script.setAttribute('data-ga-measurement-id', measurementId);
    document.head.appendChild(script);
  }

  initializedMeasurementId = measurementId;
  return true;
}

/**
 * Tracks a GA4 page_view when GA_MEASUREMENT_ID is configured.
 */
export function trackPageView(path: string, title?: string): void {
  const measurementId = getGaMeasurementId();
  if (!measurementId) return;
  if (!initAnalytics(measurementId)) return;

  const cleanPath = path || '/';
  if (lastTrackedPath === cleanPath) return;
  lastTrackedPath = cleanPath;

  window.gtag?.('event', 'page_view', {
    page_path: cleanPath,
    page_title: title || (typeof document !== 'undefined' ? document.title : ''),
  });
}

/**
 * Sends a named GA4 event only when GA_MEASUREMENT_ID is set.
 */
export function trackEvent(
  eventName: AnalyticsEventName,
  params: Record<string, string | number | boolean | undefined> = {}
): boolean {
  const measurementId = getGaMeasurementId();
  if (!measurementId) return false;
  if (!initAnalytics(measurementId)) return false;

  const cleanParams: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      cleanParams[k] = typeof v === 'string' ? v.slice(0, 120) : v;
    }
  }

  window.gtag?.('event', eventName, cleanParams);
  return true;
}

export function trackToolUsed(toolName: string, action?: string): boolean {
  return trackEvent('tool_used', {
    tool_name: toolName,
    ...(action ? { action } : {}),
  });
}

export function trackResultCopied(toolName: string, copyType?: string): boolean {
  return trackEvent('result_copied', {
    tool_name: toolName,
    ...(copyType ? { copy_type: copyType } : {}),
  });
}

export function trackCsvExported(toolName: string, filename?: string): boolean {
  return trackEvent('csv_exported', {
    tool_name: toolName,
    ...(filename ? { filename } : {}),
  });
}

export function trackEmbedCodeCopied(toolId: string, format: string): boolean {
  return trackEvent('embed_code_copied', {
    tool_name: toolId,
    format,
  });
}

export function trackErrorShown(toolName: string, errorMessage?: string): boolean {
  return trackEvent('error_shown', {
    tool_name: toolName,
    ...(errorMessage ? { error_message: errorMessage } : {}),
  });
}

export function trackAdSlotViewed(position: string, pagePath?: string): boolean {
  return trackEvent('ad_slot_viewed', {
    position,
    ...(pagePath ? { page_path: pagePath } : {}),
  });
}

export function trackAffiliateClick(
  affiliateId: string,
  toolName: string,
  category?: string,
  pagePath?: string
): boolean {
  return trackEvent('affiliate_click', {
    affiliate_id: affiliateId,
    tool_name: toolName,
    ...(category ? { category } : {}),
    ...(pagePath ? { page_path: pagePath } : {}),
  });
}

export function trackServiceCtaClick(source: string, guideSlug?: string): boolean {
  return trackEvent('service_cta_click', {
    source,
    ...(guideSlug ? { guide_slug: guideSlug } : {}),
  });
}

export function trackProSignup(planInterest?: string): boolean {
  return trackEvent('pro_signup', {
    ...(planInterest ? { plan_interest: planInterest } : {}),
  });
}

/**
 * Exposed purely for unit testing resets.
 */
export function __resetAnalyticsForTest(): void {
  initializedMeasurementId = null;
  lastTrackedPath = null;
}
