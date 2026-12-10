import type express from 'express';
import { safeFetch, UnsafeUrlError, type SafeFetchOptions, type SafeFetchResult } from './security/safeFetch';
import { getClientIp, hashCacheKey } from './security/middleware';
import {
  analyzeHtmlMetaTags,
  analyzeRedirectChain,
  evaluateGoogleIndexability,
  evaluateOpenGraphImage,
  extractLinksFromHtml,
  extractRobotsMetadata,
  normalizeInputUrl,
  parseAndValidateSitemapXml,
  parseBulkUrlInput,
  parseImageDimensionsFromBuffer,
  testRobotsForMultipleAgents,
} from '../src/utils/urlToolsDeterministic';

const ONE_HOUR_MS = 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 2000;

interface UrlCacheEntry<T = any> {
  data: T;
  expiresAt: number;
}

/**
 * 1-hour per-URL LRU cache for all server-side URL fetches.
 */
class OneHourUrlCache {
  private map = new Map<string, UrlCacheEntry>();

  get<T = any>(key: string): T | null {
    const entry = this.map.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.map.delete(key);
      return null;
    }
    this.map.delete(key);
    this.map.set(key, entry);
    return entry.data as T;
  }

  set<T = any>(key: string, data: T): void {
    if (this.map.has(key)) {
      this.map.delete(key);
    } else if (this.map.size >= MAX_CACHE_ENTRIES) {
      const oldest = this.map.keys().next().value;
      if (oldest) this.map.delete(oldest);
    }
    this.map.set(key, {
      data,
      expiresAt: Date.now() + ONE_HOUR_MS,
    });
  }

  clear(): void {
    this.map.clear();
  }
}

export const urlToolCache = new OneHourUrlCache();

interface UrlRateRecord {
  minCount: number;
  minReset: number;
  hourCount: number;
  hourReset: number;
}

const urlToolRateStore = new Map<string, UrlRateRecord>();

export function checkUrlToolRateLimit(req: express.Request): { allowed: boolean; message?: string } {
  const ip = getClientIp(req);
  const now = Date.now();
  const ONE_MIN_MS = 60 * 1000;

  let record = urlToolRateStore.get(ip);
  if (!record) {
    record = {
      minCount: 0,
      minReset: now + ONE_MIN_MS,
      hourCount: 0,
      hourReset: now + ONE_HOUR_MS,
    };
    urlToolRateStore.set(ip, record);
  }

  if (now > record.minReset) {
    record.minCount = 0;
    record.minReset = now + ONE_MIN_MS;
  }
  if (now > record.hourReset) {
    record.hourCount = 0;
    record.hourReset = now + ONE_HOUR_MS;
  }

  if (record.minCount >= 25) {
    return {
      allowed: false,
      message: 'Rate limit exceeded: Maximum 25 URL-checking requests per minute. Please wait a moment.',
    };
  }
  if (record.hourCount >= 200) {
    return {
      allowed: false,
      message: 'Hourly rate limit reached: Maximum 200 URL-checking requests per hour. Please try again later.',
    };
  }

  record.minCount += 1;
  record.hourCount += 1;
  return { allowed: true };
}

function assertValidHttpUrl(rawUrl: string): string {
  const normalized = normalizeInputUrl(rawUrl);
  if (!normalized || normalized.length > 2048) {
    throw new UnsafeUrlError('Please enter a valid HTTP or HTTPS URL (up to 2048 characters).', 400);
  }
  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    throw new UnsafeUrlError('Invalid URL format. Example: https://example.com', 400);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new UnsafeUrlError('Only http:// and https:// URLs are supported.', 400);
  }
  return parsed.toString();
}

/**
 * Shared 1-hour cached wrapper around safeFetch().
 * Every single remote HTTP request across all 8 URL tools flows through this helper.
 */
async function cachedSafeFetch(
  cacheScope: string,
  targetUrl: string,
  options: SafeFetchOptions
): Promise<{ result: SafeFetchResult; cached: boolean }> {
  const cacheKey = hashCacheKey(`urltool:${cacheScope}`, targetUrl);
  const existing = urlToolCache.get<SafeFetchResult>(cacheKey);
  if (existing) {
    return { result: existing, cached: true };
  }
  const fresh = await safeFetch(targetUrl, options);
  urlToolCache.set(cacheKey, fresh);
  return { result: fresh, cached: false };
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIdx = 0;

  const runWorker = async () => {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      results[idx] = await worker(items[idx], idx);
    }
  };

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => runWorker());
  await Promise.all(workers);
  return results;
}

export async function runHttpStatusCheck(rawInput: string) {
  const parsed = parseBulkUrlInput(rawInput, 20);
  if (parsed.urls.length === 0) {
    throw new UnsafeUrlError('Enter at least one valid http:// or https:// URL (up to 20 URLs).', 400);
  }

  const results = await mapWithConcurrency(parsed.urls, 5, async (url) => {
    try {
      const { result, cached } = await cachedSafeFetch('status', url, {
        method: 'GET',
        followRedirects: true,
        maxRedirects: 10,
        readBody: false,
        allowAnyContentType: true,
        detectRedirectLoop: true,
        timeoutMs: 8000,
      });
      return {
        initialUrl: url,
        finalUrl: result.url,
        status: result.status,
        redirectCount: result.redirectCount,
        hasRedirectLoop: result.hasRedirectLoop,
        loopTargetUrl: result.loopTargetUrl,
        responseTimeMs: result.responseTimeMs,
        contentType: result.contentType,
        hops: result.redirectChain.map((h) => ({
          url: h.url,
          status: h.status,
          location: h.location,
          responseTimeMs: h.responseTimeMs,
        })),
        cached,
        error: null as string | null,
      };
    } catch (err: any) {
      if (parsed.urls.length === 1 && err instanceof UnsafeUrlError) {
        throw err;
      }
      return {
        initialUrl: url,
        finalUrl: url,
        status: 0,
        redirectCount: 0,
        hasRedirectLoop: false,
        loopTargetUrl: null,
        responseTimeMs: 0,
        contentType: '',
        hops: [],
        cached: false,
        error: err?.message || 'Unable to reach URL.',
      };
    }
  });

  return {
    dataSource: 'Live HTTP check (SSRF-safe)' as const,
    checkedAt: new Date().toISOString(),
    totalChecked: results.length,
    truncatedCount: parsed.truncatedCount,
    invalidLines: parsed.invalidLines,
    results,
  };
}

export async function runRedirectCheck(rawUrl: string) {
  const url = assertValidHttpUrl(rawUrl);
  const cacheKey = hashCacheKey('urltool:redirect-suite', url);
  const cachedPayload = urlToolCache.get(cacheKey);
  if (cachedPayload) {
    return { ...cachedPayload, cached: true };
  }

  const mainFetch = await cachedSafeFetch('redirect-main', url, {
    method: 'GET',
    followRedirects: true,
    maxRedirects: 10,
    readBody: false,
    allowAnyContentType: true,
    detectRedirectLoop: true,
    timeoutMs: 9000,
  });

  const parsedTarget = new URL(url);
  const bareHost = parsedTarget.hostname.replace(/^www\./i, '');
  const pathWithQuery = `${parsedTarget.pathname}${parsedTarget.search}`;

  const httpUrl = `http://${parsedTarget.host}${pathWithQuery}`;
  const apexHttpsUrl = `https://${bareHost}${pathWithQuery}`;
  const wwwHttpsUrl = `https://www.${bareHost}${pathWithQuery}`;

  const safeStatusCheck = async (checkUrl: string) => {
    try {
      const r = await cachedSafeFetch('status', checkUrl, {
        method: 'GET',
        followRedirects: true,
        maxRedirects: 10,
        readBody: false,
        allowAnyContentType: true,
        detectRedirectLoop: true,
        timeoutMs: 7000,
      });
      return r.result;
    } catch {
      return null;
    }
  };

  const [httpRes, apexRes, wwwRes] = await Promise.all([
    safeStatusCheck(httpUrl),
    safeStatusCheck(apexHttpsUrl),
    safeStatusCheck(wwwHttpsUrl),
  ]);

  const httpToHttpsCheck = httpRes
    ? {
        httpUrl,
        redirectedToHttps: httpRes.url.startsWith('https://'),
        firstHopStatus: httpRes.redirectChain[0]?.status || httpRes.status,
        finalUrl: httpRes.url,
      }
    : null;

  const wwwConsistencyCheck =
    apexRes && wwwRes
      ? {
          apexUrl: apexHttpsUrl,
          wwwUrl: wwwHttpsUrl,
          apexFinalUrl: apexRes.url,
          wwwFinalUrl: wwwRes.url,
          apexStatus: apexRes.status,
          wwwStatus: wwwRes.status,
          consistent: apexRes.url.replace(/\/+$/, '') === wwwRes.url.replace(/\/+$/, ''),
          firstHopStatuses: [
            apexRes.redirectChain[0]?.status || apexRes.status,
            wwwRes.redirectChain[0]?.status || wwwRes.status,
          ],
        }
      : null;

  const analysis = analyzeRedirectChain({
    initialUrl: url,
    finalUrl: mainFetch.result.url,
    finalStatus: mainFetch.result.status,
    hops: mainFetch.result.redirectChain.map((h) => ({
      url: h.url,
      status: h.status,
      location: h.location,
      responseTimeMs: h.responseTimeMs,
    })),
    hasRedirectLoop: mainFetch.result.hasRedirectLoop,
    loopTargetUrl: mainFetch.result.loopTargetUrl,
    httpToHttpsCheck,
    wwwConsistencyCheck,
  });

  const payload = {
    dataSource: 'Live HTTP check (SSRF-safe)' as const,
    checkedAt: new Date().toISOString(),
    cached: mainFetch.cached,
    responseTimeMs: mainFetch.result.responseTimeMs,
    hops: mainFetch.result.redirectChain.map((h) => ({
      url: h.url,
      status: h.status,
      location: h.location,
      responseTimeMs: h.responseTimeMs,
    })),
    httpToHttpsCheck,
    wwwConsistencyCheck,
    analysis,
  };

  urlToolCache.set(cacheKey, payload);
  return payload;
}

export async function runRobotsTxtFetchAndTest(rawUrl: string, testPath = '/', userAgent = 'Googlebot') {
  const url = assertValidHttpUrl(rawUrl);
  const parsed = new URL(url);
  const robotsUrl = `${parsed.origin}/robots.txt`;

  const { result, cached } = await cachedSafeFetch('robots', robotsUrl, {
    method: 'GET',
    followRedirects: true,
    maxRedirects: 5,
    readBody: true,
    allowAnyContentType: false,
    maxBodyBytes: 512 * 1024,
    timeoutMs: 8000,
  });

  const robotsFound = result.status >= 200 && result.status < 300;
  const content = robotsFound ? result.body : '';
  const metadata = extractRobotsMetadata(content);
  const agentResults = testRobotsForMultipleAgents(content, testPath || parsed.pathname || '/');
  const selectedResult =
    agentResults.find((r) => r.userAgent.toLowerCase() === userAgent.toLowerCase()) ||
    testRobotsForMultipleAgents(content, testPath || parsed.pathname || '/', [userAgent])[0];

  return {
    dataSource: 'Live HTTP check (SSRF-safe)' as const,
    checkedAt: new Date().toISOString(),
    cached,
    robotsUrl,
    finalUrl: result.url,
    httpStatus: result.status,
    robotsFound,
    robotsTxt: content,
    metadata,
    selectedResult,
    agentResults,
  };
}

export async function runSitemapValidation(rawUrl: string) {
  const url = assertValidHttpUrl(rawUrl);
  const cacheKey = hashCacheKey('urltool:sitemap-full', url);
  const cachedPayload = urlToolCache.get(cacheKey);
  if (cachedPayload) {
    return { ...cachedPayload, cached: true };
  }

  const { result, cached } = await cachedSafeFetch('sitemap-raw', url, {
    method: 'GET',
    followRedirects: true,
    maxRedirects: 5,
    readBody: true,
    maxBodyBytes: 5 * 1024 * 1024,
    timeoutMs: 10000,
  });

  if (result.status >= 400) {
    throw new UnsafeUrlError(`Sitemap URL returned HTTP ${result.status}.`, 400);
  }

  const validation = parseAndValidateSitemapXml(result.body);

  // Sample up to 10 URLs for HTTP status check
  let sampleTargetUrls = validation.entries
    .filter((e) => e.isAbsoluteUrl)
    .slice(0, 10)
    .map((e) => e.loc);

  // If sitemapindex, also try checking first child sitemap URLs if available
  let sampledFromChildSitemap: string | null = null;
  if (validation.kind === 'sitemapindex' && sampleTargetUrls.length > 0) {
    const childUrl = sampleTargetUrls[0];
    try {
      const childFetch = await cachedSafeFetch('sitemap-child', childUrl, {
        method: 'GET',
        followRedirects: true,
        maxRedirects: 3,
        readBody: true,
        maxBodyBytes: 2 * 1024 * 1024,
        timeoutMs: 7000,
      });
      if (childFetch.result.status === 200) {
        const childParsed = parseAndValidateSitemapXml(childFetch.result.body);
        const childUrls = childParsed.entries
          .filter((e) => e.isAbsoluteUrl)
          .slice(0, 10)
          .map((e) => e.loc);
        if (childUrls.length > 0) {
          sampleTargetUrls = childUrls;
          sampledFromChildSitemap = childUrl;
        }
      }
    } catch {
      // Fall back to checking child sitemap URLs themselves
    }
  }

  const sampleChecks = await mapWithConcurrency(sampleTargetUrls, 5, async (sampleUrl) => {
    try {
      const r = await cachedSafeFetch('status', sampleUrl, {
        method: 'GET',
        followRedirects: true,
        maxRedirects: 5,
        readBody: false,
        allowAnyContentType: true,
        timeoutMs: 6000,
      });
      return {
        url: sampleUrl,
        finalUrl: r.result.url,
        status: r.result.status,
        redirectCount: r.result.redirectCount,
        responseTimeMs: r.result.responseTimeMs,
        cached: r.cached,
        error: null as string | null,
      };
    } catch (err: any) {
      return {
        url: sampleUrl,
        finalUrl: sampleUrl,
        status: 0,
        redirectCount: 0,
        responseTimeMs: 0,
        cached: false,
        error: err?.message || 'Fetch error',
      };
    }
  });

  const payload = {
    dataSource: 'Live HTTP check (SSRF-safe)' as const,
    checkedAt: new Date().toISOString(),
    cached,
    sitemapUrl: url,
    finalUrl: result.url,
    httpStatus: result.status,
    contentType: result.contentType,
    sampledFromChildSitemap,
    validation: {
      ...validation,
      entries: validation.entries.slice(0, 200), // keep response payload snappy
      nonAbsoluteUrls: validation.nonAbsoluteUrls.slice(0, 50),
      invalidLastmodEntries: validation.invalidLastmodEntries.slice(0, 50),
      duplicateUrls: validation.duplicateUrls.slice(0, 50),
    },
    sampleChecks,
  };

  urlToolCache.set(cacheKey, payload);
  return payload;
}

export async function runMetaTagAnalysis(rawUrl: string) {
  const url = assertValidHttpUrl(rawUrl);
  const { result, cached } = await cachedSafeFetch('page-html', url, {
    method: 'GET',
    followRedirects: true,
    maxRedirects: 5,
    readBody: true,
    maxBodyBytes: 3 * 1024 * 1024,
    timeoutMs: 10000,
  });

  const analysis = analyzeHtmlMetaTags(result.body, result.url, result.headers);
  return {
    dataSource: 'Live HTTP check (SSRF-safe)' as const,
    checkedAt: new Date().toISOString(),
    cached,
    httpStatus: result.status,
    responseTimeMs: result.responseTimeMs,
    finalUrl: result.url,
    analysis,
  };
}

export async function runOpenGraphCheck(rawUrl: string) {
  const url = assertValidHttpUrl(rawUrl);
  const { result, cached } = await cachedSafeFetch('page-html', url, {
    method: 'GET',
    followRedirects: true,
    maxRedirects: 5,
    readBody: true,
    maxBodyBytes: 3 * 1024 * 1024,
    timeoutMs: 10000,
  });

  const analysis = analyzeHtmlMetaTags(result.body, result.url, result.headers);
  const og = analysis.openGraph;
  const candidateImg = og.image || og.twitterImage;

  let resolvedImgUrl = candidateImg;
  if (candidateImg && !/^https?:\/\//i.test(candidateImg)) {
    try {
      resolvedImgUrl = new URL(candidateImg, result.url).toString();
    } catch {
      resolvedImgUrl = candidateImg;
    }
  }

  let imgHttpStatus: number | null = null;
  let imgContentType: string | null = null;
  let imgWidth: number | null = null;
  let imgHeight: number | null = null;
  let imgSizeBytes: number | null = null;
  let imgFetchError: string | null = null;

  if (resolvedImgUrl && /^https?:\/\//i.test(resolvedImgUrl)) {
    try {
      const imgFetch = await cachedSafeFetch('og-image', resolvedImgUrl, {
        method: 'GET',
        followRedirects: true,
        maxRedirects: 5,
        readBody: true,
        readBinaryBuffer: true,
        allowImageContentTypes: true,
        allowAnyContentType: false,
        maxBodyBytes: 256 * 1024,
        timeoutMs: 8000,
      });
      imgHttpStatus = imgFetch.result.status;
      imgContentType = imgFetch.result.contentType;
      const contentLen = Number(imgFetch.result.headers['content-length'] || 0);
      imgSizeBytes = contentLen > 0 ? contentLen : imgFetch.result.buffer?.length || null;

      if (imgFetch.result.buffer && imgFetch.result.buffer.length > 0) {
        const dims = parseImageDimensionsFromBuffer(imgFetch.result.buffer);
        if (dims) {
          imgWidth = dims.width;
          imgHeight = dims.height;
        }
      }
    } catch (err: any) {
      imgFetchError = err?.message || 'Unable to fetch image.';
    }
  }

  const imageAudit = evaluateOpenGraphImage({
    rawImageUrl: candidateImg,
    declaredWidth: og.imageWidth,
    declaredHeight: og.imageHeight,
    httpStatus: imgHttpStatus,
    contentType: imgContentType,
    width: imgWidth,
    height: imgHeight,
    sizeBytes: imgSizeBytes,
    fetchError: imgFetchError,
  });

  // Ensure preview uses resolved absolute image URL if valid
  return {
    dataSource: 'Live HTTP check (SSRF-safe)' as const,
    checkedAt: new Date().toISOString(),
    cached,
    httpStatus: result.status,
    finalUrl: result.url,
    openGraph: {
      ...og,
      resolvedImageUrl: resolvedImgUrl,
      effectiveTitle: og.title || og.twitterTitle || og.fallbackTitle,
      effectiveDescription: og.description || og.twitterDescription || og.fallbackDescription,
    },
    imageAudit,
  };
}

export async function runBrokenLinkCheck(rawUrl: string) {
  const url = assertValidHttpUrl(rawUrl);
  const cacheKey = hashCacheKey('urltool:broken-links', url);
  const cachedPayload = urlToolCache.get(cacheKey);
  if (cachedPayload) {
    return { ...cachedPayload, cached: true };
  }

  const { result, cached } = await cachedSafeFetch('page-html', url, {
    method: 'GET',
    followRedirects: true,
    maxRedirects: 5,
    readBody: true,
    maxBodyBytes: 3 * 1024 * 1024,
    timeoutMs: 10000,
  });

  const extracted = extractLinksFromHtml(result.body, result.url, 200);

  const linkResults = await mapWithConcurrency(extracted.links, 6, async (item) => {
    try {
      const check = await cachedSafeFetch('status', item.url, {
        method: 'GET',
        followRedirects: true,
        maxRedirects: 5,
        readBody: false,
        allowAnyContentType: true,
        timeoutMs: 7000,
      });
      const status = check.result.status;
      const isBroken = status >= 400 || status === 0;
      const isRedirected = check.result.redirectCount > 0;
      const isSlow = check.result.responseTimeMs >= 1000;
      return {
        url: item.url,
        finalUrl: check.result.url,
        anchorText: item.anchorText,
        isExternal: item.isExternal,
        nofollow: item.nofollow,
        status,
        redirectCount: check.result.redirectCount,
        responseTimeMs: check.result.responseTimeMs,
        category: isBroken ? ('broken' as const) : isRedirected ? ('redirected' as const) : ('ok' as const),
        isSlow,
        cached: check.cached,
        error: null as string | null,
      };
    } catch (err: any) {
      return {
        url: item.url,
        finalUrl: item.url,
        anchorText: item.anchorText,
        isExternal: item.isExternal,
        nofollow: item.nofollow,
        status: 0,
        redirectCount: 0,
        responseTimeMs: 0,
        category: 'broken' as const,
        isSlow: false,
        cached: false,
        error: err?.message || 'Unable to connect',
      };
    }
  });

  const summary = {
    totalChecked: linkResults.length,
    totalDiscovered: extracted.totalDiscovered,
    truncatedCount: extracted.truncatedCount,
    brokenCount: linkResults.filter((l) => l.category === 'broken').length,
    redirectedCount: linkResults.filter((l) => l.category === 'redirected').length,
    slowCount: linkResults.filter((l) => l.isSlow).length,
    okCount: linkResults.filter((l) => l.category === 'ok').length,
  };

  const payload = {
    dataSource: 'Live HTTP check (SSRF-safe)' as const,
    checkedAt: new Date().toISOString(),
    cached,
    sourceUrl: result.url,
    sourceStatus: result.status,
    summary,
    links: linkResults,
  };

  urlToolCache.set(cacheKey, payload);
  return payload;
}

export async function runGoogleIndexCheck(rawUrl: string) {
  const url = assertValidHttpUrl(rawUrl);
  const cacheKey = hashCacheKey('urltool:google-index', url);
  const cachedPayload = urlToolCache.get(cacheKey);
  if (cachedPayload) {
    return { ...cachedPayload, cached: true };
  }

  const pageFetch = await cachedSafeFetch('page-html', url, {
    method: 'GET',
    followRedirects: true,
    maxRedirects: 5,
    readBody: true,
    allowAnyContentType: false,
    maxBodyBytes: 3 * 1024 * 1024,
    detectRedirectLoop: true,
    timeoutMs: 10000,
  });

  const origin = new URL(pageFetch.result.url).origin;
  let robotsTxtBody: string | null = null;
  let robotsTxtFetched = false;
  let robotsStatus = 0;

  try {
    const robotsFetch = await cachedSafeFetch('robots', `${origin}/robots.txt`, {
      method: 'GET',
      followRedirects: true,
      maxRedirects: 5,
      readBody: true,
      maxBodyBytes: 512 * 1024,
      timeoutMs: 6000,
    });
    robotsStatus = robotsFetch.result.status;
    if (robotsFetch.result.status >= 200 && robotsFetch.result.status < 300) {
      robotsTxtBody = robotsFetch.result.body;
      robotsTxtFetched = true;
    }
  } catch {
    robotsTxtFetched = false;
  }

  const meta = analyzeHtmlMetaTags(pageFetch.result.body, pageFetch.result.url, pageFetch.result.headers);
  const evaluation = evaluateGoogleIndexability({
    targetUrl: url,
    finalUrl: pageFetch.result.url,
    httpStatus: pageFetch.result.status,
    meta,
    robotsTxtBody,
    robotsTxtFetched,
  });

  const payload = {
    dataSource: 'Live HTTP check (SSRF-safe)' as const,
    checkedAt: new Date().toISOString(),
    cached: pageFetch.cached,
    robotsUrl: `${origin}/robots.txt`,
    robotsStatus,
    evaluation,
    metaSummary: {
      title: meta.title,
      canonical: meta.primaryCanonical,
      robotsMeta: meta.robotsMeta,
      googlebotMeta: meta.googlebotMeta,
      xRobotsTag: meta.xRobotsTag,
    },
  };

  urlToolCache.set(cacheKey, payload);
  return payload;
}
