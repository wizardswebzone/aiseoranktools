/**
 * Deterministic URL, HTTP chain, Sitemap XML, Robots.txt, Meta Tag,
 * Open Graph Image, Broken Link Extraction, and Indexability Parsers.
 * Runs cleanly in both Node.js (server/tests) and Browser.
 */

import {
  analyzeHeadingStructure,
  testRobotsRule,
  validateJsonLdSyntax,
  type HeadingStructureResult,
  type JsonLdValidationResult,
} from './seoDeterministic';
import {
  countCharacters,
  countWords,
  measureDescriptionMetrics,
  measureTitleMetrics,
  type SerpLengthMetrics,
} from './serpMetrics';

export type AuditCheckStatus = 'pass' | 'warn' | 'fail';

export function normalizeInputUrl(raw: string, defaultProtocol: 'https' | 'http' = 'https'): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return trimmed;
  return `${defaultProtocol}://${trimmed}`;
}

export function parseBulkUrlInput(raw: string, maxUrls = 20): {
  urls: string[];
  truncatedCount: number;
  invalidLines: string[];
} {
  const lines = (raw || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const valid: string[] = [];
  const invalidLines: string[] = [];

  for (const line of lines) {
    const normalized = normalizeInputUrl(line);
    try {
      const parsed = new URL(normalized);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        invalidLines.push(line);
        continue;
      }
      const str = parsed.toString();
      if (!seen.has(str)) {
        seen.add(str);
        valid.push(str);
      }
    } catch {
      invalidLines.push(line);
    }
  }

  return {
    urls: valid.slice(0, maxUrls),
    truncatedCount: Math.max(0, valid.length - maxUrls),
    invalidLines,
  };
}

// ---------------------------------------------------------------------------
// 1 & 2. Redirect Chain & Consistency Analysis
// ---------------------------------------------------------------------------

export interface RedirectHopRecord {
  url: string;
  status: number;
  location: string | null;
  responseTimeMs: number;
}

export interface RedirectIssue {
  severity: AuditCheckStatus;
  code:
    | 'redirect_loop'
    | 'temporary_302'
    | 'multi_hop_chain'
    | 'http_not_redirected'
    | 'www_inconsistency'
    | 'final_non_200'
    | 'clean_redirect';
  message: string;
}

export interface RedirectChainAnalysis {
  initialUrl: string;
  finalUrl: string;
  finalStatus: number;
  redirectCount: number;
  hasRedirectLoop: boolean;
  loopTargetUrl: string | null;
  temporaryRedirectCount: number;
  issues: RedirectIssue[];
}

export function analyzeRedirectChain(params: {
  initialUrl: string;
  finalUrl: string;
  finalStatus: number;
  hops: RedirectHopRecord[];
  hasRedirectLoop: boolean;
  loopTargetUrl?: string | null;
  httpToHttpsCheck?: {
    httpUrl: string;
    redirectedToHttps: boolean;
    firstHopStatus: number;
    finalUrl: string;
  } | null;
  wwwConsistencyCheck?: {
    apexUrl: string;
    wwwUrl: string;
    apexFinalUrl: string;
    wwwFinalUrl: string;
    apexStatus: number;
    wwwStatus: number;
    consistent: boolean;
    firstHopStatuses: number[];
  } | null;
}): RedirectChainAnalysis {
  const redirectHops = params.hops.filter((h) => h.status >= 300 && h.status < 400);
  const temporaryHops = redirectHops.filter((h) => h.status === 302 || h.status === 307);
  const issues: RedirectIssue[] = [];

  if (params.hasRedirectLoop) {
    issues.push({
      severity: 'fail',
      code: 'redirect_loop',
      message: `Redirect loop detected${params.loopTargetUrl ? ` cycling back to ${params.loopTargetUrl}` : ''}. Browsers and Googlebot will abort loading.`,
    });
  }

  if (temporaryHops.length > 0) {
    issues.push({
      severity: 'warn',
      code: 'temporary_302',
      message: `${temporaryHops.length} temporary redirect(s) (${temporaryHops.map((h) => h.status).join(', ')}) detected. Use permanent 301/308 redirects for canonical URL moves.`,
    });
  }

  if (redirectHops.length > 1 && !params.hasRedirectLoop) {
    issues.push({
      severity: 'warn',
      code: 'multi_hop_chain',
      message: `Redirect chain has ${redirectHops.length} hops. Consolidate to a single 301 hop directly to ${params.finalUrl}.`,
    });
  }

  if (!params.hasRedirectLoop && (params.finalStatus < 200 || params.finalStatus >= 400)) {
    issues.push({
      severity: 'fail',
      code: 'final_non_200',
      message: `Final destination returned HTTP ${params.finalStatus} instead of 200 OK.`,
    });
  }

  if (params.httpToHttpsCheck) {
    const h = params.httpToHttpsCheck;
    if (!h.redirectedToHttps) {
      issues.push({
        severity: 'fail',
        code: 'http_not_redirected',
        message: `HTTP URL (${h.httpUrl}) did not redirect to HTTPS (final URL: ${h.finalUrl}, status: ${h.firstHopStatus}).`,
      });
    } else if (h.firstHopStatus === 302 || h.firstHopStatus === 307) {
      issues.push({
        severity: 'warn',
        code: 'temporary_302',
        message: `HTTP -> HTTPS redirect uses temporary HTTP ${h.firstHopStatus} instead of permanent 301.`,
      });
    }
  }

  if (params.wwwConsistencyCheck) {
    const w = params.wwwConsistencyCheck;
    if (!w.consistent) {
      issues.push({
        severity: 'warn',
        code: 'www_inconsistency',
        message: `Both non-www (${w.apexFinalUrl}, ${w.apexStatus}) and www (${w.wwwFinalUrl}, ${w.wwwStatus}) resolve differently. Enforce a single canonical host redirect.`,
      });
    } else if (w.firstHopStatuses.some((s) => s === 302 || s === 307)) {
      issues.push({
        severity: 'warn',
        code: 'temporary_302',
        message: 'Host www / non-www canonicalization uses a temporary 302/307 redirect instead of 301.',
      });
    }
  }

  if (issues.length === 0) {
    issues.push({
      severity: 'pass',
      code: 'clean_redirect',
      message:
        redirectHops.length === 0
          ? 'URL resolves directly with HTTP 200 and clean HTTPS/host canonicalization.'
          : 'Single clean permanent redirect resolves to HTTP 200 with consistent HTTPS and host.',
    });
  }

  return {
    initialUrl: params.initialUrl,
    finalUrl: params.finalUrl,
    finalStatus: params.finalStatus,
    redirectCount: redirectHops.length,
    hasRedirectLoop: params.hasRedirectLoop,
    loopTargetUrl: params.loopTargetUrl ?? null,
    temporaryRedirectCount: temporaryHops.length,
    issues,
  };
}

// ---------------------------------------------------------------------------
// 3. Robots.txt Tester (Multi-agent + Sitemap extraction)
// ---------------------------------------------------------------------------

export const STANDARD_ROBOTS_USER_AGENTS = [
  'Googlebot',
  'Bingbot',
  'GPTBot',
  'ClaudeBot',
  'Google-Extended',
  '*',
] as const;

export interface RobotsMetadataSummary {
  sitemaps: string[];
  userAgentsFound: string[];
  ruleCount: number;
  lineCount: number;
}

export function extractRobotsMetadata(robotsTxt: string): RobotsMetadataSummary {
  const lines = (robotsTxt || '').split(/\r?\n/);
  const sitemaps: string[] = [];
  const agents = new Set<string>();
  let ruleCount = 0;

  for (const rawLine of lines) {
    const clean = rawLine.replace(/#.*$/, '').trim();
    if (!clean) continue;
    const idx = clean.indexOf(':');
    if (idx === -1) continue;
    const key = clean.slice(0, idx).trim().toLowerCase();
    const val = clean.slice(idx + 1).trim();
    if (key === 'user-agent' && val) {
      agents.add(val);
    } else if (key === 'allow' || key === 'disallow') {
      ruleCount++;
    } else if (key === 'sitemap' && val && !sitemaps.includes(val)) {
      sitemaps.push(val);
    }
  }

  return {
    sitemaps,
    userAgentsFound: Array.from(agents),
    ruleCount,
    lineCount: lines.length,
  };
}

export function testRobotsForMultipleAgents(
  robotsTxt: string,
  targetUrlOrPath: string,
  agents: string[] = [...STANDARD_ROBOTS_USER_AGENTS]
) {
  return agents.map((agent) => ({
    userAgent: agent,
    ...testRobotsRule(robotsTxt, targetUrlOrPath, agent),
  }));
}

// ---------------------------------------------------------------------------
// 4. XML Sitemap & Sitemap Index Validator
// ---------------------------------------------------------------------------

export interface ParsedSitemapEntry {
  loc: string;
  lastmod?: string;
  changefreq?: string;
  priority?: string;
  isAbsoluteUrl: boolean;
  isValidLastmod: boolean;
}

export interface SitemapValidationIssue {
  severity: 'error' | 'warning';
  code: string;
  message: string;
  url?: string;
}

export interface SitemapValidationResult {
  validXml: boolean;
  kind: 'urlset' | 'sitemapindex' | 'invalid';
  totalCount: number;
  entries: ParsedSitemapEntry[];
  exceeds50kLimit: boolean;
  nonAbsoluteUrls: string[];
  invalidLastmodEntries: Array<{ loc: string; lastmod: string }>;
  duplicateUrls: string[];
  issues: SitemapValidationIssue[];
}

export function isValidSitemapLastmod(value: string): boolean {
  const trimmed = (value || '').trim();
  if (!trimmed) return false;
  // W3C Datetime formats supported by sitemaps.org:
  // YYYY | YYYY-MM | YYYY-MM-DD | YYYY-MM-DDThh:mm[:ss][.s+](Z|+hh:mm|-hh:mm)
  const w3cRegex =
    /^(\d{4})(?:-(\d{2})(?:-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?)?)?$/;
  const match = trimmed.match(w3cRegex);
  if (!match) return false;
  const year = Number(match[1]);
  const month = match[2] ? Number(match[2]) : undefined;
  const day = match[3] ? Number(match[3]) : undefined;
  if (year < 1970 || year > 2100) return false;
  if (month !== undefined && (month < 1 || month > 12)) return false;
  if (day !== undefined && month !== undefined) {
    const maxDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    if (day < 1 || day > maxDay) return false;
  }
  if (match[4] !== undefined) {
    const h = Number(match[4]);
    const m = Number(match[5]);
    const s = match[6] !== undefined ? Number(match[6]) : 0;
    if (h > 23 || m > 59 || s > 59) return false;
  }
  return true;
}

function decodeBasicXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function extractXmlTagText(block: string, tagName: string): string | undefined {
  const re = new RegExp(`<(?:[a-z0-9_-]+:)?${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[a-z0-9_-]+:)?${tagName}>`, 'i');
  const m = block.match(re);
  if (!m) return undefined;
  return decodeBasicXmlEntities(m[1].replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/, '$1').trim());
}

function hasUnbalancedXmlTags(xml: string, expectedRoot: 'urlset' | 'sitemapindex'): string | null {
  // Remove XML declaration, comments, CDATA, and processing instructions before scanning tags
  const stripped = xml
    .replace(/<\?[\s\S]*?\?>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '');

  const openRoot = new RegExp(`<${expectedRoot}(?:\\s[^>]*)?>`, 'i');
  const closeRoot = new RegExp(`</${expectedRoot}>`, 'i');
  if (!openRoot.test(stripped)) {
    return `Missing opening <${expectedRoot}> element.`;
  }
  if (!closeRoot.test(stripped)) {
    return `Missing closing </${expectedRoot}> tag.`;
  }

  // Verify basic tag stack balance for key elements
  const stack: string[] = [];
  const tagRegex = /<\/?([a-zA-Z0-9_:-]+)(?:\s[^>]*)?\/?>/g;
  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(stripped)) !== null) {
    const rawTag = match[0];
    const name = match[1].toLowerCase();
    if (rawTag.endsWith('/>')) continue;
    if (rawTag.startsWith('</')) {
      const top = stack.pop();
      if (top !== name) {
        return `Malformed XML: unexpected closing tag </${name}>${top ? ` (expected </${top}>)` : ''}.`;
      }
    } else {
      stack.push(name);
    }
  }
  if (stack.length > 0) {
    return `Malformed XML: unclosed tag <${stack[stack.length - 1]}>.`;
  }

  // Flag unescaped ampersands outside valid entities
  const bodyWithoutCdata = xml.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '');
  if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(bodyWithoutCdata)) {
    return 'Unescaped "&" character detected outside CDATA. Replace "&" with "&amp;".';
  }

  return null;
}

export function parseAndValidateSitemapXml(xml: string): SitemapValidationResult {
  const trimmed = (xml || '').trim();
  const issues: SitemapValidationIssue[] = [];

  if (!trimmed) {
    return {
      validXml: false,
      kind: 'invalid',
      totalCount: 0,
      entries: [],
      exceeds50kLimit: false,
      nonAbsoluteUrls: [],
      invalidLastmodEntries: [],
      duplicateUrls: [],
      issues: [{ severity: 'error', code: 'empty_xml', message: 'Sitemap XML input is empty.' }],
    };
  }

  if (/^\s*<!doctype\s+html/i.test(trimmed) || /^\s*<html[\s>]/i.test(trimmed)) {
    return {
      validXml: false,
      kind: 'invalid',
      totalCount: 0,
      entries: [],
      exceeds50kLimit: false,
      nonAbsoluteUrls: [],
      invalidLastmodEntries: [],
      duplicateUrls: [],
      issues: [
        {
          severity: 'error',
          code: 'html_instead_of_xml',
          message: 'Response returned an HTML page instead of an XML sitemap.',
        },
      ],
    };
  }

  const hasUrlset = /<urlset(?:\s[^>]*)?>/i.test(trimmed);
  const hasSitemapIndex = /<sitemapindex(?:\s[^>]*)?>/i.test(trimmed);

  if (!hasUrlset && !hasSitemapIndex) {
    return {
      validXml: false,
      kind: 'invalid',
      totalCount: 0,
      entries: [],
      exceeds50kLimit: false,
      nonAbsoluteUrls: [],
      invalidLastmodEntries: [],
      duplicateUrls: [],
      issues: [
        {
          severity: 'error',
          code: 'missing_root_element',
          message: 'Invalid sitemap XML: root must be <urlset> or <sitemapindex>.',
        },
      ],
    };
  }

  const kind: 'urlset' | 'sitemapindex' = hasSitemapIndex ? 'sitemapindex' : 'urlset';
  const xmlError = hasUnbalancedXmlTags(trimmed, kind);
  if (xmlError) {
    issues.push({ severity: 'error', code: 'invalid_xml', message: xmlError });
  }

  const itemTag = kind === 'sitemapindex' ? 'sitemap' : 'url';
  const blockRegex = new RegExp(`<${itemTag}(?:\\s[^>]*)?>([\\s\\S]*?)</${itemTag}>`, 'gi');
  const entries: ParsedSitemapEntry[] = [];
  const nonAbsoluteUrls: string[] = [];
  const invalidLastmodEntries: Array<{ loc: string; lastmod: string }> = [];
  const duplicateUrls: string[] = [];
  const seenUrls = new Set<string>();

  let blockMatch: RegExpExecArray | null;
  while ((blockMatch = blockRegex.exec(trimmed)) !== null) {
    const inner = blockMatch[1];
    const loc = extractXmlTagText(inner, 'loc') || '';
    const lastmod = extractXmlTagText(inner, 'lastmod');
    const changefreq = extractXmlTagText(inner, 'changefreq');
    const priority = extractXmlTagText(inner, 'priority');

    let isAbsoluteUrl = false;
    if (loc) {
      try {
        const parsed = new URL(loc);
        isAbsoluteUrl = (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname);
      } catch {
        isAbsoluteUrl = false;
      }
      if (!isAbsoluteUrl) {
        nonAbsoluteUrls.push(loc);
      }
      if (seenUrls.has(loc)) {
        if (!duplicateUrls.includes(loc)) duplicateUrls.push(loc);
      } else {
        seenUrls.add(loc);
      }
    } else {
      nonAbsoluteUrls.push('(missing <loc>)');
    }

    const isValidLastmod = lastmod === undefined ? true : isValidSitemapLastmod(lastmod);
    if (lastmod !== undefined && !isValidLastmod) {
      invalidLastmodEntries.push({ loc: loc || '(missing <loc>)', lastmod });
    }

    entries.push({
      loc,
      lastmod,
      changefreq,
      priority,
      isAbsoluteUrl,
      isValidLastmod,
    });
  }

  const totalCount = entries.length;
  const exceeds50kLimit = totalCount > 50_000;

  if (totalCount === 0 && !xmlError) {
    issues.push({
      severity: 'warning',
      code: 'empty_sitemap',
      message: `Sitemap XML parsed cleanly but contains 0 <${itemTag}> entries.`,
    });
  }
  if (exceeds50kLimit) {
    issues.push({
      severity: 'error',
      code: 'exceeds_50k_limit',
      message: `Sitemap contains ${totalCount.toLocaleString()} entries, exceeding the sitemaps.org 50,000 URL limit. Split into multiple files with a <sitemapindex>.`,
    });
  }
  if (nonAbsoluteUrls.length > 0) {
    issues.push({
      severity: 'error',
      code: 'non_absolute_urls',
      message: `${nonAbsoluteUrls.length} entry URL(s) are not valid absolute HTTP/HTTPS URLs (first: ${nonAbsoluteUrls[0]}).`,
      url: nonAbsoluteUrls[0],
    });
  }
  if (invalidLastmodEntries.length > 0) {
    issues.push({
      severity: 'warning',
      code: 'invalid_lastmod',
      message: `${invalidLastmodEntries.length} entry <lastmod> value(s) do not match W3C Datetime / ISO 8601 format (e.g. "${invalidLastmodEntries[0].lastmod}").`,
      url: invalidLastmodEntries[0].loc,
    });
  }
  if (duplicateUrls.length > 0) {
    issues.push({
      severity: 'warning',
      code: 'duplicate_urls',
      message: `${duplicateUrls.length} duplicate <loc> URL(s) detected in sitemap.`,
      url: duplicateUrls[0],
    });
  }

  return {
    validXml: xmlError === null,
    kind,
    totalCount,
    entries,
    exceeds50kLimit,
    nonAbsoluteUrls,
    invalidLastmodEntries,
    duplicateUrls,
    issues,
  };
}

// ---------------------------------------------------------------------------
// 5 & 6 & 8. HTML Attribute, Meta Tag, Open Graph, and Link Extraction
// ---------------------------------------------------------------------------

export function decodeHtmlEntities(input: string): string {
  return (input || '')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const n = parseInt(hex, 16);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
    });
}

function parseTagAttributes(attrString: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z0-9_:-]+)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m: RegExpExecArray | null;
  while ((m = attrRegex.exec(attrString)) !== null) {
    const key = m[1].toLowerCase();
    const rawVal = m[2] ?? m[3] ?? m[4] ?? '';
    attrs[key] = decodeHtmlEntities(rawVal).trim();
  }
  return attrs;
}

export interface HreflangEntry {
  hreflang: string;
  href: string;
}

export interface MetaTagCheckItem {
  id: string;
  label: string;
  status: AuditCheckStatus;
  value: string;
  message: string;
}

export interface JsonLdSnippetSummary {
  valid: boolean;
  types: string[];
  errors: string[];
  warnings: string[];
}

export interface ImageAltSummary {
  totalImages: number;
  withAlt: number;
  emptyAlt: number;
  missingAlt: number;
  coveragePercent: number;
  missingSamples: string[];
}

export interface OpenGraphTagsExtracted {
  title: string;
  description: string;
  image: string;
  imageWidth: string;
  imageHeight: string;
  imageAlt: string;
  url: string;
  siteName: string;
  type: string;
  twitterCard: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
  twitterSite: string;
  fallbackTitle: string;
  fallbackDescription: string;
}

export interface PageMetaAnalysisResult {
  fetchedUrl: string;
  title: string;
  titleMetrics: SerpLengthMetrics;
  description: string;
  descriptionMetrics: SerpLengthMetrics;
  canonicals: string[];
  primaryCanonical: string;
  robotsMeta: string[];
  googlebotMeta: string[];
  xRobotsTag: string;
  hasNoindex: boolean;
  hasNofollow: boolean;
  hreflangTags: HreflangEntry[];
  openGraph: OpenGraphTagsExtracted;
  headings: HeadingStructureResult;
  imageAlt: ImageAltSummary;
  wordCount: number;
  jsonLd: {
    blocksFound: number;
    typesFound: string[];
    validBlocks: number;
    invalidBlocks: number;
    details: JsonLdSnippetSummary[];
  };
  checks: MetaTagCheckItem[];
}

function collectJsonLdTypes(node: unknown, out: Set<string>): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectJsonLdTypes(item, out);
    return;
  }
  const rec = node as Record<string, unknown>;
  const t = rec['@type'];
  if (typeof t === 'string' && t.trim()) {
    out.add(t.trim());
  } else if (Array.isArray(t)) {
    for (const item of t) {
      if (typeof item === 'string' && item.trim()) out.add(item.trim());
    }
  }
  if (Array.isArray(rec['@graph'])) {
    for (const g of rec['@graph']) collectJsonLdTypes(g, out);
  }
}

export function extractVisibleBodyText(html: string): string {
  const withoutBlocks = (html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  const bodyMatch = withoutBlocks.match(/<body(?:\s[^>]*)?>([\s\S]*?)<\/body>/i);
  const contentHtml = bodyMatch ? bodyMatch[1] : withoutBlocks;
  const plainText = decodeHtmlEntities(contentHtml.replace(/<[^>]+>/g, ' '));
  return plainText.replace(/\s+/g, ' ').trim();
}

export function analyzeHtmlMetaTags(
  html: string,
  fetchedUrl: string,
  responseHeaders: Record<string, string> = {}
): PageMetaAnalysisResult {
  const cleanHtml = html || '';

  // 1. <title>
  const titleMatch = cleanHtml.match(/<title(?:\s[^>]*)?>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, '')).trim() : '';
  const titleMetrics = measureTitleMetrics(title);

  // 2. <meta ...> tags
  let description = '';
  const robotsMeta: string[] = [];
  const googlebotMeta: string[] = [];
  const ogMap: Record<string, string> = {};

  const metaRegex = /<meta\s+((?:[^>"']|"[^"]*"|'[^']*')*?)\/?>/gi;
  let metaMatch: RegExpExecArray | null;
  while ((metaMatch = metaRegex.exec(cleanHtml)) !== null) {
    const attrs = parseTagAttributes(metaMatch[1]);
    const name = (attrs.name || '').toLowerCase();
    const property = (attrs.property || '').toLowerCase();
    const content = attrs.content || '';

    if (name === 'description' && !description && content) {
      description = content;
    } else if (name === 'robots' && content) {
      robotsMeta.push(content);
    } else if (name === 'googlebot' && content) {
      googlebotMeta.push(content);
    }

    const key = property || name;
    if (key && content && (key.startsWith('og:') || key.startsWith('twitter:'))) {
      if (!ogMap[key]) ogMap[key] = content;
    }
  }

  const descriptionMetrics = measureDescriptionMetrics(description);

  // 3. <link ...> canonical & hreflang
  const canonicals: string[] = [];
  const hreflangTags: HreflangEntry[] = [];
  const linkRegex = /<link\s+((?:[^>"']|"[^"]*"|'[^']*')*?)\/?>/gi;
  let linkMatch: RegExpExecArray | null;
  while ((linkMatch = linkRegex.exec(cleanHtml)) !== null) {
    const attrs = parseTagAttributes(linkMatch[1]);
    const rel = (attrs.rel || '').toLowerCase().split(/\s+/);
    const href = attrs.href || '';
    if (rel.includes('canonical') && href) {
      canonicals.push(href);
    }
    if (rel.includes('alternate') && attrs.hreflang && href) {
      hreflangTags.push({
        hreflang: attrs.hreflang,
        href,
      });
    }
  }

  const primaryCanonical = canonicals[0] || '';
  const xRobotsTag = (responseHeaders['x-robots-tag'] || '').trim();
  const combinedRobots = [...robotsMeta, ...googlebotMeta, xRobotsTag]
    .join(',')
    .toLowerCase();
  const hasNoindex = /\b(noindex|none)\b/.test(combinedRobots);
  const hasNofollow = /\b(nofollow|none)\b/.test(combinedRobots);

  // 4. Headings
  const bodyOrFull = cleanHtml
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '');
  const headings = analyzeHeadingStructure(bodyOrFull);

  // 5. Image Alt Coverage
  const imgRegex = /<img\s+((?:[^>"']|"[^"]*"|'[^']*')*?)\/?>/gi;
  let totalImages = 0;
  let withAlt = 0;
  let emptyAlt = 0;
  let missingAlt = 0;
  const missingSamples: string[] = [];
  let imgMatch: RegExpExecArray | null;
  while ((imgMatch = imgRegex.exec(bodyOrFull)) !== null) {
    totalImages++;
    const attrs = parseTagAttributes(imgMatch[1]);
    if (!Object.prototype.hasOwnProperty.call(attrs, 'alt')) {
      missingAlt++;
      if (missingSamples.length < 10 && attrs.src) {
        missingSamples.push(attrs.src);
      }
    } else if (attrs.alt.length === 0) {
      emptyAlt++;
    } else {
      withAlt++;
    }
  }
  const coveragePercent =
    totalImages === 0 ? 100 : Math.round(((withAlt + emptyAlt) / totalImages) * 100);

  // 6. Visible Word Count
  const visibleText = extractVisibleBodyText(cleanHtml);
  const wordCount = countWords(visibleText);

  // 7. JSON-LD extraction
  const jsonLdDetails: JsonLdSnippetSummary[] = [];
  const typesSet = new Set<string>();
  const jsonLdRegex = /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let ldMatch: RegExpExecArray | null;
  while ((ldMatch = jsonLdRegex.exec(cleanHtml)) !== null) {
    const rawJson = ldMatch[1].trim();
    if (!rawJson) continue;
    try {
      const parsed = JSON.parse(rawJson);
      const localTypes = new Set<string>();
      collectJsonLdTypes(parsed, localTypes);
      localTypes.forEach((t) => typesSet.add(t));

      if (Array.isArray(parsed)) {
        jsonLdDetails.push({
          valid: true,
          types: Array.from(localTypes),
          errors: [],
          warnings: [],
        });
      } else {
        const res: JsonLdValidationResult = validateJsonLdSyntax(parsed);
        jsonLdDetails.push({
          valid: res.valid,
          types: Array.from(localTypes),
          errors: res.errors,
          warnings: res.warnings,
        });
      }
    } catch (err: any) {
      jsonLdDetails.push({
        valid: false,
        types: [],
        errors: [`Invalid JSON-LD syntax: ${err?.message || 'Parse error'}`],
        warnings: [],
      });
    }
  }

  const openGraph: OpenGraphTagsExtracted = {
    title: ogMap['og:title'] || '',
    description: ogMap['og:description'] || '',
    image: ogMap['og:image'] || ogMap['og:image:url'] || ogMap['og:image:secure_url'] || '',
    imageWidth: ogMap['og:image:width'] || '',
    imageHeight: ogMap['og:image:height'] || '',
    imageAlt: ogMap['og:image:alt'] || '',
    url: ogMap['og:url'] || '',
    siteName: ogMap['og:site_name'] || '',
    type: ogMap['og:type'] || '',
    twitterCard: ogMap['twitter:card'] || '',
    twitterTitle: ogMap['twitter:title'] || '',
    twitterDescription: ogMap['twitter:description'] || '',
    twitterImage: ogMap['twitter:image'] || ogMap['twitter:image:src'] || '',
    twitterSite: ogMap['twitter:site'] || '',
    fallbackTitle: title,
    fallbackDescription: description,
  };

  // Build structured Pass / Warn / Fail checks
  const checks: MetaTagCheckItem[] = [];

  // Title check
  if (!title) {
    checks.push({
      id: 'title',
      label: 'Title Tag',
      status: 'fail',
      value: '(missing)',
      message: 'Page is missing a <title> tag.',
    });
  } else if (titleMetrics.pixels > 580 || titleMetrics.characters > 65) {
    checks.push({
      id: 'title',
      label: 'Title Tag',
      status: 'warn',
      value: `${titleMetrics.characters} chars / ${titleMetrics.pixels}px`,
      message: `Title exceeds desktop Google width (~580px) or 60 chars and may truncate.`,
    });
  } else if (titleMetrics.characters < 25) {
    checks.push({
      id: 'title',
      label: 'Title Tag',
      status: 'warn',
      value: `${titleMetrics.characters} chars / ${titleMetrics.pixels}px`,
      message: 'Title is short (< 25 characters); consider adding descriptive keywords.',
    });
  } else {
    checks.push({
      id: 'title',
      label: 'Title Tag',
      status: 'pass',
      value: `${titleMetrics.characters} chars / ${titleMetrics.pixels}px`,
      message: 'Title length and pixel width fit cleanly within desktop SERP limits.',
    });
  }

  // Description check
  if (!description) {
    checks.push({
      id: 'description',
      label: 'Meta Description',
      status: 'fail',
      value: '(missing)',
      message: 'Missing <meta name="description"> tag.',
    });
  } else if (descriptionMetrics.pixels > 920 || descriptionMetrics.characters > 165) {
    checks.push({
      id: 'description',
      label: 'Meta Description',
      status: 'warn',
      value: `${descriptionMetrics.characters} chars / ${descriptionMetrics.pixels}px`,
      message: 'Meta description exceeds ~920px / 160 characters and may be truncated in desktop SERPs.',
    });
  } else if (descriptionMetrics.characters < 70) {
    checks.push({
      id: 'description',
      label: 'Meta Description',
      status: 'warn',
      value: `${descriptionMetrics.characters} chars / ${descriptionMetrics.pixels}px`,
      message: 'Meta description is short (< 70 characters).',
    });
  } else {
    checks.push({
      id: 'description',
      label: 'Meta Description',
      status: 'pass',
      value: `${descriptionMetrics.characters} chars / ${descriptionMetrics.pixels}px`,
      message: 'Meta description fits cleanly within desktop SERP pixel bounds.',
    });
  }

  // Canonical check
  if (canonicals.length === 0) {
    checks.push({
      id: 'canonical',
      label: 'Canonical Tag',
      status: 'warn',
      value: '(missing)',
      message: 'No <link rel="canonical"> tag found. Self-referencing canonicals prevent duplicate URL issues.',
    });
  } else if (canonicals.length > 1) {
    checks.push({
      id: 'canonical',
      label: 'Canonical Tag',
      status: 'fail',
      value: `${canonicals.length} canonical tags found`,
      message: 'Multiple canonical tags detected; search engines may ignore conflicting hints.',
    });
  } else if (!/^https?:\/\//i.test(primaryCanonical)) {
    checks.push({
      id: 'canonical',
      label: 'Canonical Tag',
      status: 'warn',
      value: primaryCanonical,
      message: 'Canonical URL is relative; use a full absolute https:// URL.',
    });
  } else if (areUrlsEquivalent(primaryCanonical, fetchedUrl)) {
    checks.push({
      id: 'canonical',
      label: 'Canonical Tag',
      status: 'pass',
      value: primaryCanonical,
      message: 'Self-referencing absolute canonical URL present.',
    });
  } else {
    checks.push({
      id: 'canonical',
      label: 'Canonical Tag',
      status: 'warn',
      value: primaryCanonical,
      message: `Canonical points to a different URL (${primaryCanonical}) than fetched (${fetchedUrl}).`,
    });
  }

  // Robots check
  checks.push({
    id: 'robots',
    label: 'Robots & X-Robots-Tag',
    status: hasNoindex ? 'fail' : 'pass',
    value: [...robotsMeta, ...googlebotMeta, xRobotsTag].filter(Boolean).join(' | ') || 'index, follow (default)',
    message: hasNoindex
      ? 'noindex directive detected; search engines will omit this page from search results.'
      : 'No noindex directive found; page allows indexing.',
  });

  // Hreflang check
  if (hreflangTags.length === 0) {
    checks.push({
      id: 'hreflang',
      label: 'Hreflang Tags',
      status: 'pass',
      value: 'None (Single-language page)',
      message: 'No hreflang tags detected (expected unless site targets multiple languages/regions).',
    });
  } else {
    const badHreflang = hreflangTags.filter((h) => !/^https?:\/\//i.test(h.href));
    checks.push({
      id: 'hreflang',
      label: 'Hreflang Tags',
      status: badHreflang.length > 0 ? 'warn' : 'pass',
      value: `${hreflangTags.length} alternate tag(s)`,
      message:
        badHreflang.length > 0
          ? `${badHreflang.length} hreflang tag(s) use relative URLs instead of absolute URLs.`
          : `Found ${hreflangTags.length} valid hreflang alternate link(s).`,
    });
  }

  // OG & Twitter check
  const hasCoreOg = Boolean(openGraph.title && openGraph.description && openGraph.image);
  const hasTw = Boolean(openGraph.twitterCard);
  checks.push({
    id: 'social',
    label: 'Open Graph & Twitter Cards',
    status: hasCoreOg && hasTw ? 'pass' : openGraph.title || openGraph.image ? 'warn' : 'fail',
    value: `OG: ${[openGraph.title && 'title', openGraph.description && 'desc', openGraph.image && 'image'].filter(Boolean).join(', ') || 'none'} | Twitter: ${openGraph.twitterCard || 'missing'}`,
    message:
      hasCoreOg && hasTw
        ? 'Core Open Graph and Twitter Card tags are configured.'
        : 'Incomplete Open Graph or Twitter Card metadata; social shares may fall back or omit thumbnails.',
  });

  // Headings check
  checks.push({
    id: 'headings',
    label: 'Heading Structure (H1–H6)',
    status:
      headings.h1Count === 1 && headings.isValidHierarchy
        ? 'pass'
        : headings.h1Count === 0
        ? 'fail'
        : 'warn',
    value: `H1:${headings.h1Count} · H2:${headings.h2Count} · H3:${headings.h3Count}`,
    message:
      headings.h1Count === 0
        ? 'Missing H1 heading.'
        : headings.issues[0] || `Clean hierarchy across ${headings.totalHeadings} heading(s).`,
  });

  // Image Alt check
  checks.push({
    id: 'images',
    label: 'Image Alt Coverage',
    status: missingAlt === 0 ? 'pass' : coveragePercent >= 70 ? 'warn' : 'fail',
    value:
      totalImages === 0
        ? '0 images on page'
        : `${coveragePercent}% covered (${withAlt} descriptive, ${emptyAlt} decorative, ${missingAlt} missing)`,
    message:
      totalImages === 0
        ? 'No <img> elements found.'
        : missingAlt === 0
        ? 'Every image includes an alt attribute.'
        : `${missingAlt} image(s) missing an alt attribute.`,
  });

  // Word count check
  checks.push({
    id: 'wordCount',
    label: 'Visible Word Count',
    status: wordCount >= 300 ? 'pass' : wordCount >= 100 ? 'warn' : 'fail',
    value: `${wordCount.toLocaleString()} words`,
    message:
      wordCount >= 300
        ? 'Page has substantial readable body content.'
        : 'Low visible body word count (< 300 words).',
  });

  // JSON-LD check
  const invalidLd = jsonLdDetails.filter((d) => !d.valid).length;
  const typesFound = Array.from(typesSet);
  checks.push({
    id: 'jsonLd',
    label: 'Structured Data (JSON-LD)',
    status: invalidLd > 0 ? 'fail' : jsonLdDetails.length > 0 ? 'pass' : 'warn',
    value:
      jsonLdDetails.length === 0
        ? 'None detected'
        : `${jsonLdDetails.length} block(s): ${typesFound.join(', ') || 'Parsed'}`,
    message:
      invalidLd > 0
        ? `${invalidLd} JSON-LD block(s) have syntax or schema validation errors.`
        : jsonLdDetails.length > 0
        ? `Valid JSON-LD detected (${typesFound.join(', ')}).`
        : 'No JSON-LD structured data detected on page.',
  });

  return {
    fetchedUrl,
    title,
    titleMetrics,
    description,
    descriptionMetrics,
    canonicals,
    primaryCanonical,
    robotsMeta,
    googlebotMeta,
    xRobotsTag,
    hasNoindex,
    hasNofollow,
    hreflangTags,
    openGraph,
    headings,
    imageAlt: {
      totalImages,
      withAlt,
      emptyAlt,
      missingAlt,
      coveragePercent,
      missingSamples,
    },
    wordCount,
    jsonLd: {
      blocksFound: jsonLdDetails.length,
      typesFound,
      validBlocks: jsonLdDetails.filter((d) => d.valid).length,
      invalidBlocks: invalidLd,
      details: jsonLdDetails,
    },
    checks,
  };
}

export function areUrlsEquivalent(a: string, b: string): boolean {
  try {
    const ua = new URL(a);
    const ub = new URL(b);
    const normPathA = ua.pathname.replace(/\/+$/, '') || '/';
    const normPathB = ub.pathname.replace(/\/+$/, '') || '/';
    return (
      ua.protocol === ub.protocol &&
      ua.host.toLowerCase() === ub.host.toLowerCase() &&
      normPathA === normPathB &&
      ua.search === ub.search
    );
  } catch {
    return a.trim() === b.trim();
  }
}

// ---------------------------------------------------------------------------
// 6. Binary Image Header Dimension Sniffer (PNG, JPEG, GIF, WebP)
// ---------------------------------------------------------------------------

export interface ImageDimensions {
  width: number;
  height: number;
  format: 'png' | 'jpeg' | 'gif' | 'webp' | 'unknown';
}

export function parseImageDimensionsFromBuffer(buf: Uint8Array): ImageDimensions | null {
  if (!buf || buf.length < 10) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A ... IHDR at offset 16..23
  if (
    buf.length >= 24 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    const width = (buf[16] << 24) | (buf[17] << 16) | (buf[18] << 8) | buf[19];
    const height = (buf[20] << 24) | (buf[21] << 16) | (buf[22] << 8) | buf[23];
    if (width > 0 && height > 0) return { width, height, format: 'png' };
  }

  // GIF87a / GIF89a: bytes 6..9 little endian
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
    const width = buf[6] | (buf[7] << 8);
    const height = buf[8] | (buf[9] << 8);
    if (width > 0 && height > 0) return { width, height, format: 'gif' };
  }

  // WebP: RIFF....WEBP
  if (
    buf.length >= 30 &&
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    const chunk = String.fromCharCode(buf[12], buf[13], buf[14], buf[15]);
    if (chunk === 'VP8X' && buf.length >= 30) {
      const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
      const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
      return { width, height, format: 'webp' };
    }
    if (chunk === 'VP8 ' && buf.length >= 30) {
      const width = (buf[26] | (buf[27] << 8)) & 0x3fff;
      const height = (buf[28] | (buf[29] << 8)) & 0x3fff;
      if (width > 0 && height > 0) return { width, height, format: 'webp' };
    }
    if (chunk === 'VP8L' && buf.length >= 25) {
      const bits = buf[21] | (buf[22] << 8) | (buf[23] << 16) | (buf[24] << 24);
      const width = (bits & 0x3fff) + 1;
      const height = ((bits >> 14) & 0x3fff) + 1;
      if (width > 0 && height > 0) return { width, height, format: 'webp' };
    }
  }

  // JPEG: FF D8 ... SOF0..SOF3 / SOF5..SOF7 / SOF9..SOF11 / SOF13..SOF15
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset + 4 < buf.length) {
      if (buf[offset] !== 0xff) {
        offset++;
        continue;
      }
      const marker = buf[offset + 1];
      if (marker === 0xff) {
        offset++;
        continue;
      }
      // Standalone markers without length
      if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
        offset += 2;
        continue;
      }
      if (offset + 3 >= buf.length) break;
      const segLen = (buf[offset + 2] << 8) | buf[offset + 3];
      if (segLen < 2) break;
      const isSof =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);
      if (isSof && offset + 8 < buf.length) {
        const height = (buf[offset + 5] << 8) | buf[offset + 6];
        const width = (buf[offset + 7] << 8) | buf[offset + 8];
        if (width > 0 && height > 0) return { width, height, format: 'jpeg' };
      }
      offset += 2 + segLen;
    }
  }

  return null;
}

export interface OpenGraphImageAudit {
  imageUrl: string | null;
  status: AuditCheckStatus;
  httpStatus: number | null;
  contentType: string | null;
  width: number | null;
  height: number | null;
  sizeBytes: number | null;
  issues: string[];
}

export function evaluateOpenGraphImage(params: {
  rawImageUrl: string;
  declaredWidth?: string;
  declaredHeight?: string;
  httpStatus?: number | null;
  contentType?: string | null;
  width?: number | null;
  height?: number | null;
  sizeBytes?: number | null;
  fetchError?: string | null;
}): OpenGraphImageAudit {
  const issues: string[] = [];
  const trimmed = (params.rawImageUrl || '').trim();
  const w = params.width ?? (params.declaredWidth ? Number(params.declaredWidth) || null : null);
  const h = params.height ?? (params.declaredHeight ? Number(params.declaredHeight) || null : null);

  if (!trimmed) {
    return {
      imageUrl: null,
      status: 'fail',
      httpStatus: null,
      contentType: null,
      width: null,
      height: null,
      sizeBytes: null,
      issues: ['No og:image or twitter:image tag found. Social platforms will show a plain or fallback card.'],
    };
  }

  if (!/^https?:\/\//i.test(trimmed)) {
    issues.push('og:image URL is relative; social crawlers require a full absolute https:// URL.');
  }

  if (params.fetchError) {
    issues.push(`Could not fetch og:image (${params.fetchError}).`);
  } else if (params.httpStatus !== undefined && params.httpStatus !== null && params.httpStatus >= 400) {
    issues.push(`og:image returned HTTP ${params.httpStatus} (broken image URL).`);
  }

  if (params.contentType && /svg/i.test(params.contentType)) {
    issues.push('og:image uses SVG format, which Facebook, LinkedIn, X, and WhatsApp ignore. Use PNG, JPEG, or WebP.');
  }

  if (w !== null && h !== null) {
    if (w < 200 || h < 200) {
      issues.push(`Image dimensions (${w}×${h}px) are below the 200×200px minimum and may be dropped by social platforms.`);
    } else if (w < 1200 || h < 630) {
      issues.push(`Image dimensions (${w}×${h}px) are smaller than the recommended 1200×630px large-card size.`);
    }
  } else if (!params.fetchError && (params.httpStatus === undefined || params.httpStatus === 200)) {
    issues.push('Could not verify image pixel dimensions; add og:image:width and og:image:height tags (1200×630).');
  }

  const hasFail =
    !trimmed ||
    Boolean(params.fetchError) ||
    (params.httpStatus !== undefined && params.httpStatus !== null && params.httpStatus >= 400) ||
    (w !== null && h !== null && (w < 200 || h < 200));

  return {
    imageUrl: trimmed,
    status: hasFail ? 'fail' : issues.length > 0 ? 'warn' : 'pass',
    httpStatus: params.httpStatus ?? null,
    contentType: params.contentType ?? null,
    width: w,
    height: h,
    sizeBytes: params.sizeBytes ?? null,
    issues,
  };
}

// ---------------------------------------------------------------------------
// 7. Page Link Extraction for Broken Link Checker (Max 200 unique links)
// ---------------------------------------------------------------------------

export interface ExtractedPageLink {
  url: string;
  anchorText: string;
  isExternal: boolean;
  nofollow: boolean;
}

export function extractLinksFromHtml(
  html: string,
  baseUrl: string,
  maxLinks = 200
): {
  links: ExtractedPageLink[];
  totalDiscovered: number;
  truncatedCount: number;
} {
  let baseParsed: URL;
  try {
    baseParsed = new URL(baseUrl);
  } catch {
    return { links: [], totalDiscovered: 0, truncatedCount: 0 };
  }

  const baseHost = baseParsed.hostname.toLowerCase();
  const seen = new Set<string>();
  const allLinks: ExtractedPageLink[] = [];

  const anchorRegex = /<a\s+((?:[^>"']|"[^"]*"|'[^']*')*?)>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = anchorRegex.exec(html || '')) !== null) {
    const attrs = parseTagAttributes(m[1]);
    const rawHref = (attrs.href || '').trim();
    if (
      !rawHref ||
      rawHref.startsWith('#') ||
      /^(mailto:|tel:|javascript:|data:|sms:)/i.test(rawHref)
    ) {
      continue;
    }

    let resolved: URL;
    try {
      resolved = new URL(rawHref, baseParsed.toString());
    } catch {
      continue;
    }

    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
      continue;
    }

    // Strip fragment identifier for deduplicated HTTP fetching
    resolved.hash = '';
    const cleanUrl = resolved.toString();
    if (seen.has(cleanUrl)) continue;
    seen.add(cleanUrl);

    const anchorText = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, ' '))
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 140);

    const relTokens = (attrs.rel || '').toLowerCase().split(/\s+/);
    const nofollow = relTokens.includes('nofollow');
    const isExternal = resolved.hostname.toLowerCase() !== baseHost;

    allLinks.push({
      url: cleanUrl,
      anchorText: anchorText || '(no anchor text)',
      isExternal,
      nofollow,
    });
  }

  return {
    links: allLinks.slice(0, maxLinks),
    totalDiscovered: allLinks.length,
    truncatedCount: Math.max(0, allLinks.length - maxLinks),
  };
}

// ---------------------------------------------------------------------------
// 8. Google Indexability Evaluation (Zero Google Scraping)
// ---------------------------------------------------------------------------

export interface IndexabilityFactor {
  id: 'http_status' | 'meta_robots' | 'robots_txt' | 'canonical';
  label: string;
  status: AuditCheckStatus;
  detail: string;
}

export interface IndexabilityEvaluation {
  targetUrl: string;
  finalUrl: string;
  httpStatus: number;
  googleSiteSearchUrl: string;
  overallStatus: AuditCheckStatus;
  isIndexable: boolean;
  factors: IndexabilityFactor[];
}

export function buildGoogleSiteSearchUrl(targetUrl: string): string {
  const clean = normalizeInputUrl(targetUrl).replace(/^https?:\/\//i, '').replace(/\/$/, '');
  return `https://www.google.com/search?q=${encodeURIComponent(`site:${clean}`)}`;
}

export function evaluateGoogleIndexability(params: {
  targetUrl: string;
  finalUrl: string;
  httpStatus: number;
  meta: PageMetaAnalysisResult;
  robotsTxtBody: string | null;
  robotsTxtFetched: boolean;
}): IndexabilityEvaluation {
  const factors: IndexabilityFactor[] = [];

  // 1. HTTP Status
  const statusOk = params.httpStatus === 200;
  factors.push({
    id: 'http_status',
    label: 'HTTP Response Status',
    status: statusOk ? 'pass' : 'fail',
    detail: statusOk
      ? `Returns HTTP 200 OK (${params.finalUrl}).`
      : `Returned HTTP ${params.httpStatus}${params.finalUrl !== params.targetUrl ? ` -> ${params.finalUrl}` : ''}. Non-200 URLs are not indexed directly.`,
  });

  // 2. Meta Robots & X-Robots-Tag
  factors.push({
    id: 'meta_robots',
    label: 'Meta Robots & X-Robots-Tag',
    status: params.meta.hasNoindex ? 'fail' : 'pass',
    detail: params.meta.hasNoindex
      ? `Found noindex directive (${[...params.meta.robotsMeta, ...params.meta.googlebotMeta, params.meta.xRobotsTag].filter(Boolean).join(', ')}).`
      : 'No noindex directive in HTML meta tags or X-Robots-Tag headers.',
  });

  // 3. Robots.txt check
  let robotsBlocked = false;
  if (params.robotsTxtFetched && params.robotsTxtBody !== null) {
    const robotsEval = testRobotsRule(params.robotsTxtBody, params.finalUrl, 'Googlebot');
    robotsBlocked = !robotsEval.allowed;
    factors.push({
      id: 'robots_txt',
      label: 'robots.txt Crawl Access (Googlebot)',
      status: robotsEval.allowed ? 'pass' : 'fail',
      detail: robotsEval.reason,
    });
  } else {
    factors.push({
      id: 'robots_txt',
      label: 'robots.txt Crawl Access (Googlebot)',
      status: 'pass',
      detail: 'No restrictive /robots.txt file found; Googlebot crawling is allowed by default.',
    });
  }

  // 4. Canonical pointing elsewhere
  const canonical = params.meta.primaryCanonical;
  let canonicalElsewhere = false;
  if (!canonical) {
    factors.push({
      id: 'canonical',
      label: 'Canonical Tag Alignment',
      status: 'warn',
      detail: 'No rel="canonical" tag present. Google will select a canonical URL automatically.',
    });
  } else {
    let resolvedCanonical = canonical;
    try {
      resolvedCanonical = new URL(canonical, params.finalUrl).toString();
    } catch {}
    canonicalElsewhere = !areUrlsEquivalent(resolvedCanonical, params.finalUrl);
    factors.push({
      id: 'canonical',
      label: 'Canonical Tag Alignment',
      status: canonicalElsewhere ? 'fail' : 'pass',
      detail: canonicalElsewhere
        ? `Canonical points elsewhere (${resolvedCanonical}), signaling Google to index that URL instead.`
        : `Canonical matches current URL (${resolvedCanonical}).`,
    });
  }

  const hasFail = !statusOk || params.meta.hasNoindex || robotsBlocked || canonicalElsewhere;
  const hasWarn = factors.some((f) => f.status === 'warn');

  return {
    targetUrl: params.targetUrl,
    finalUrl: params.finalUrl,
    httpStatus: params.httpStatus,
    googleSiteSearchUrl: buildGoogleSiteSearchUrl(params.targetUrl),
    overallStatus: hasFail ? 'fail' : hasWarn ? 'warn' : 'pass',
    isIndexable: !hasFail,
    factors,
  };
}
