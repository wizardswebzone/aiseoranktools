/**
 * Pure client-side TypeScript engines for 12 deterministic SEO utilities.
 * Zero AI / Gemini calls, zero backend dependencies, works in Browser & Node/Vitest.
 */

import {
  countCharacters,
  countCharactersNoSpaces,
  countWords,
  tokenizeWords,
  measureTextPixels,
  measureTitleMetrics,
  measureDescriptionMetrics,
  SERP_TITLE_FONT,
  SERP_TITLE_MAX_PX,
  SERP_DESC_FONT,
  SERP_DESC_MAX_PX,
  type TextMeasureFn,
} from './serpMetrics';

// ---------------------------------------------------------------------------
// Shared Escaping Helpers
// ---------------------------------------------------------------------------

export function escapeHtmlAttr(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function isAbsoluteHttpUrl(value: string): boolean {
  const trimmed = (value || '').trim();
  if (!trimmed) return false;
  try {
    const u = new URL(trimmed);
    return (u.protocol === 'https:' || u.protocol === 'http:') && Boolean(u.hostname);
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// 1. Meta Tag Generator
// ---------------------------------------------------------------------------

export interface MetaTagInput {
  title: string;
  description: string;
  canonicalUrl?: string;
  robotsIndex: 'index' | 'noindex';
  robotsFollow: 'follow' | 'nofollow';
  robotsExtras?: {
    noarchive?: boolean;
    nosnippet?: boolean;
    maxSnippet?: string;
    maxImagePreview?: '' | 'none' | 'standard' | 'large';
  };
  viewport?: string;
  charset?: string;
  language?: string;
  author?: string;
  themeColor?: string;
  includeOpenGraph?: boolean;
  ogType?: string;
  ogUrl?: string;
  ogImage?: string;
  ogSiteName?: string;
  includeTwitter?: boolean;
  twitterCard?: 'summary' | 'summary_large_image';
  twitterSite?: string;
}

export interface MetaTagResult {
  html: string;
  tagCount: number;
  warnings: string[];
}

export function generateMetaTagsHtml(input: MetaTagInput): MetaTagResult {
  const warnings: string[] = [];
  const lines: string[] = [];

  const charset = (input.charset ?? 'UTF-8').trim();
  if (charset) {
    lines.push(`<meta charset="${escapeHtmlAttr(charset)}" />`);
  }

  const viewport = (input.viewport ?? 'width=device-width, initial-scale=1.0').trim();
  if (viewport) {
    lines.push(`<meta name="viewport" content="${escapeHtmlAttr(viewport)}" />`);
  }

  const title = (input.title || '').trim();
  if (title) {
    lines.push(`<title>${escapeHtmlAttr(title)}</title>`);
    if (countCharacters(title) > 60) {
      warnings.push(`Title is ${countCharacters(title)} characters (may truncate past ~60 characters in Google search results).`);
    }
  } else {
    warnings.push('Title tag is empty. Search engines use <title> as the primary clickable headline.');
  }

  const description = (input.description || '').trim();
  if (description) {
    lines.push(`<meta name="description" content="${escapeHtmlAttr(description)}" />`);
    if (countCharacters(description) > 160) {
      warnings.push(`Meta description is ${countCharacters(description)} characters (may truncate past ~155–160 characters).`);
    }
  } else {
    warnings.push('Meta description is empty. Adding a 140–155 character summary helps control SERP snippets.');
  }

  const robotsDirectives: string[] = [input.robotsIndex || 'index', input.robotsFollow || 'follow'];
  if (input.robotsExtras?.noarchive) robotsDirectives.push('noarchive');
  if (input.robotsExtras?.nosnippet) robotsDirectives.push('nosnippet');
  if (input.robotsExtras?.maxSnippet && input.robotsExtras.maxSnippet.trim() !== '') {
    robotsDirectives.push(`max-snippet:${input.robotsExtras.maxSnippet.trim()}`);
  }
  if (input.robotsExtras?.maxImagePreview) {
    robotsDirectives.push(`max-image-preview:${input.robotsExtras.maxImagePreview}`);
  }
  lines.push(`<meta name="robots" content="${escapeHtmlAttr(robotsDirectives.join(', '))}" />`);

  const canonical = (input.canonicalUrl || '').trim();
  if (canonical) {
    if (!isAbsoluteHttpUrl(canonical)) {
      warnings.push('Canonical URL should be an absolute URL starting with https:// or http://.');
    }
    lines.push(`<link rel="canonical" href="${escapeHtmlAttr(canonical)}" />`);
  }

  const author = (input.author || '').trim();
  if (author) {
    lines.push(`<meta name="author" content="${escapeHtmlAttr(author)}" />`);
  }

  const language = (input.language || '').trim();
  if (language) {
    lines.push(`<meta http-equiv="content-language" content="${escapeHtmlAttr(language)}" />`);
  }

  const themeColor = (input.themeColor || '').trim();
  if (themeColor) {
    lines.push(`<meta name="theme-color" content="${escapeHtmlAttr(themeColor)}" />`);
  }

  if (input.includeOpenGraph) {
    const ogUrl = (input.ogUrl || canonical || '').trim();
    const ogImage = (input.ogImage || '').trim();
    if (ogUrl && !isAbsoluteHttpUrl(ogUrl)) {
      warnings.push('og:url should be an absolute HTTPS URL.');
    }
    if (ogImage && !isAbsoluteHttpUrl(ogImage)) {
      warnings.push('og:image should be an absolute HTTPS URL so social crawlers can fetch it.');
    }
    lines.push('');
    lines.push('<!-- Open Graph -->');
    lines.push(`<meta property="og:type" content="${escapeHtmlAttr((input.ogType || 'website').trim())}" />`);
    if (title) lines.push(`<meta property="og:title" content="${escapeHtmlAttr(title)}" />`);
    if (description) lines.push(`<meta property="og:description" content="${escapeHtmlAttr(description)}" />`);
    if (ogUrl) lines.push(`<meta property="og:url" content="${escapeHtmlAttr(ogUrl)}" />`);
    if (ogImage) lines.push(`<meta property="og:image" content="${escapeHtmlAttr(ogImage)}" />`);
    if (input.ogSiteName?.trim()) {
      lines.push(`<meta property="og:site_name" content="${escapeHtmlAttr(input.ogSiteName.trim())}" />`);
    }
  }

  if (input.includeTwitter) {
    const ogImage = (input.ogImage || '').trim();
    lines.push('');
    lines.push('<!-- Twitter Card -->');
    lines.push(`<meta name="twitter:card" content="${escapeHtmlAttr(input.twitterCard || 'summary_large_image')}" />`);
    if (title) lines.push(`<meta name="twitter:title" content="${escapeHtmlAttr(title)}" />`);
    if (description) lines.push(`<meta name="twitter:description" content="${escapeHtmlAttr(description)}" />`);
    if (ogImage) lines.push(`<meta name="twitter:image" content="${escapeHtmlAttr(ogImage)}" />`);
    if (input.twitterSite?.trim()) {
      const handle = input.twitterSite.trim().startsWith('@')
        ? input.twitterSite.trim()
        : `@${input.twitterSite.trim()}`;
      lines.push(`<meta name="twitter:site" content="${escapeHtmlAttr(handle)}" />`);
    }
  }

  const tagCount = lines.filter((l) => l.startsWith('<')).length;
  return {
    html: lines.join('\n'),
    tagCount,
    warnings,
  };
}

// ---------------------------------------------------------------------------
// 2. Title & Meta Length Checker (with Pixel Truncation Preview)
// ---------------------------------------------------------------------------

export function truncateToPixelWidth(
  text: string,
  maxPixels: number,
  font: string,
  customMeasurer?: TextMeasureFn
): { previewText: string; isTruncated: boolean; fullPixels: number } {
  const safe = (text || '').replace(/\s+/g, ' ').trim();
  if (!safe) return { previewText: '', isTruncated: false, fullPixels: 0 };

  const fullPixels = measureTextPixels(safe, font, customMeasurer);
  if (fullPixels <= maxPixels) {
    return { previewText: safe, isTruncated: false, fullPixels };
  }

  const ellipsis = ' ...';
  const chars = Array.from(safe);
  let lo = 0;
  let hi = chars.length;
  let best = 0;

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const candidate = chars.slice(0, mid).join('').trimEnd() + ellipsis;
    const width = measureTextPixels(candidate, font, customMeasurer);
    if (width <= maxPixels) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  let cutText = chars.slice(0, best).join('').trimEnd();
  // Prefer snapping back to last space if close so mid-word cuts look realistic like Google SERPs
  const lastSpace = cutText.lastIndexOf(' ');
  if (lastSpace >= Math.floor(cutText.length * 0.72)) {
    cutText = cutText.slice(0, lastSpace);
  }
  const previewText = cutText ? `${cutText} ...` : '...';
  return { previewText, isTruncated: true, fullPixels };
}

export interface TitleMetaCheckResult {
  title: ReturnType<typeof measureTitleMetrics> & {
    desktopPreview: string;
    desktopTruncated: boolean;
    mobilePreview: string;
    mobileTruncated: boolean;
  };
  description: ReturnType<typeof measureDescriptionMetrics> & {
    desktopPreview: string;
    desktopTruncated: boolean;
    mobilePreview: string;
    mobileTruncated: boolean;
  };
}

export function checkTitleAndMetaLengths(
  titleInput: string,
  descriptionInput: string,
  customMeasurer?: TextMeasureFn
): TitleMetaCheckResult {
  const tMetrics = measureTitleMetrics(titleInput, customMeasurer);
  const dMetrics = measureDescriptionMetrics(descriptionInput, customMeasurer);

  // Desktop limits: 580px title (20px Arial), 920px description (~2 lines, 14px Arial)
  // Mobile limits: slightly wider 2-line wrap allowance for titles (~620px combined across 2 lines) & narrower for description (~680px)
  const titleDesktop = truncateToPixelWidth(titleInput, SERP_TITLE_MAX_PX, SERP_TITLE_FONT, customMeasurer);
  const titleMobile = truncateToPixelWidth(titleInput, 620, SERP_TITLE_FONT, customMeasurer);
  const descDesktop = truncateToPixelWidth(descriptionInput, SERP_DESC_MAX_PX, SERP_DESC_FONT, customMeasurer);
  const descMobile = truncateToPixelWidth(descriptionInput, 680, SERP_DESC_FONT, customMeasurer);

  return {
    title: {
      ...tMetrics,
      desktopPreview: titleDesktop.previewText,
      desktopTruncated: titleDesktop.isTruncated,
      mobilePreview: titleMobile.previewText,
      mobileTruncated: titleMobile.isTruncated,
    },
    description: {
      ...dMetrics,
      desktopPreview: descDesktop.previewText,
      desktopTruncated: descDesktop.isTruncated,
      mobilePreview: descMobile.previewText,
      mobileTruncated: descMobile.isTruncated,
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Keyword Density Checker (1/2/3-word N-grams + Stop-word Toggle + Highlight)
// ---------------------------------------------------------------------------

export const KEYWORD_STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'as', 'at',
  'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by',
  'can', 'could', 'did', 'do', 'does', 'doing', 'down', 'during',
  'each', 'few', 'for', 'from', 'further',
  'had', 'has', 'have', 'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how',
  'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself',
  'just', 'me', 'more', 'most', 'my', 'myself',
  'no', 'nor', 'not', 'now',
  'of', 'off', 'on', 'once', 'only', 'or', 'other', 'our', 'ours', 'ourselves', 'out', 'over', 'own',
  'same', 'she', 'should', 'so', 'some', 'such',
  'than', 'that', 'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', 'these', 'they', 'this',
  'those', 'through', 'to', 'too',
  'under', 'until', 'up', 'very',
  'was', 'we', 'were', 'what', 'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with',
  'you', 'your', 'yours', 'yourself', 'yourselves',
]);

export interface NgramEntry {
  phrase: string;
  count: number;
  densityPercent: number;
  words: number;
}

export interface KeywordNgramAnalysis {
  totalWords: number;
  filteredWordsCount: number;
  uniqueWords: number;
  oneWord: NgramEntry[];
  twoWord: NgramEntry[];
  threeWord: NgramEntry[];
}

export function analyzeKeywordNgrams(
  text: string,
  options: { excludeStopWords?: boolean; minCount?: number; limit?: number } = {}
): KeywordNgramAnalysis {
  const { excludeStopWords = true, minCount = 1, limit = 25 } = options;
  if (!text || !text.trim()) {
    return {
      totalWords: 0,
      filteredWordsCount: 0,
      uniqueWords: 0,
      oneWord: [],
      twoWord: [],
      threeWord: [],
    };
  }

  // Extract words cleanly
  const rawMatches = text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) || [];
  const lowerTokens = rawMatches.map((w) => w.toLowerCase());
  const totalWords = lowerTokens.length;
  if (totalWords === 0) {
    return {
      totalWords: 0,
      filteredWordsCount: 0,
      uniqueWords: 0,
      oneWord: [],
      twoWord: [],
      threeWord: [],
    };
  }

  const activeTokens = excludeStopWords
    ? lowerTokens.filter((w) => !KEYWORD_STOP_WORDS.has(w) && countCharacters(w) > 1)
    : lowerTokens;

  const uniqueSet = new Set(activeTokens);

  const buildNgrams = (n: 1 | 2 | 3): NgramEntry[] => {
    const counts = new Map<string, number>();
    // For n-grams: when excluding stop words, build bigrams/trigrams on raw stream skipping phrases that start/end with stop words OR build across filtered?
    // Wait: standard SEO density analyzers build phrases from contiguous text tokens and skip n-grams whose tokens are all stop words or start/end with stop words when excludeStopWords=true!
    const source = lowerTokens;
    for (let i = 0; i <= source.length - n; i++) {
      const slice = source.slice(i, i + n);
      if (excludeStopWords) {
        if (n === 1) {
          if (KEYWORD_STOP_WORDS.has(slice[0]) || countCharacters(slice[0]) <= 1) continue;
        } else {
          // Skip phrases starting or ending with a stop word (or single char) for clean topical n-grams
          if (KEYWORD_STOP_WORDS.has(slice[0]) || KEYWORD_STOP_WORDS.has(slice[slice.length - 1])) {
            continue;
          }
          if (slice.every((t) => KEYWORD_STOP_WORDS.has(t))) continue;
        }
      }
      const phrase = slice.join(' ');
      counts.set(phrase, (counts.get(phrase) || 0) + 1);
    }

    return Array.from(counts.entries())
      .filter(([, count]) => count >= minCount)
      .map(([phrase, count]) => ({
        phrase,
        count,
        // Density = (count * n / totalWords) * 100
        densityPercent: Number((((count * n) / totalWords) * 100).toFixed(2)),
        words: n,
      }))
      .sort((a, b) => b.count - a.count || a.phrase.localeCompare(b.phrase))
      .slice(0, limit);
  };

  return {
    totalWords,
    filteredWordsCount: activeTokens.length,
    uniqueWords: uniqueSet.size,
    oneWord: buildNgrams(1),
    twoWord: buildNgrams(2),
    threeWord: buildNgrams(3),
  };
}

export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

export function segmentHighlightedText(
  text: string,
  keyword: string
): { segments: HighlightSegment[]; matchCount: number } {
  const cleanKw = (keyword || '').trim();
  if (!text) return { segments: [], matchCount: 0 };
  if (!cleanKw) return { segments: [{ text, highlighted: false }], matchCount: 0 };

  const escaped = cleanKw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  const regex = new RegExp(`(?<!\\p{L}|\\p{N})(${escaped})(?!\\p{L}|\\p{N})`, 'giu');

  const segments: HighlightSegment[] = [];
  let lastIndex = 0;
  let matchCount = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, match.index), highlighted: false });
    }
    segments.push({ text: match[0], highlighted: true });
    matchCount++;
    lastIndex = match.index + match[0].length;
    if (match[0].length === 0) regex.lastIndex++;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), highlighted: false });
  }

  return { segments, matchCount };
}

// ---------------------------------------------------------------------------
// 4. Heading Structure Checker (HTML H1–H6 Tree & Issue Detector)
// ---------------------------------------------------------------------------

export interface HtmlHeadingNode {
  index: number;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  tag: 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6';
  text: string;
  isEmpty: boolean;
  hasSkippedParent: boolean;
}

export interface HtmlHeadingIssue {
  severity: 'error' | 'warning';
  code: 'no_headings' | 'missing_h1' | 'multiple_h1' | 'empty_heading' | 'h1_not_first' | 'skipped_level';
  message: string;
}

export interface HtmlHeadingInspectionResult {
  headings: HtmlHeadingNode[];
  counts: Record<1 | 2 | 3 | 4 | 5 | 6, number>;
  totalHeadings: number;
  issues: HtmlHeadingIssue[];
  isValid: boolean;
}

function decodeBasicHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
}

export function inspectHtmlHeadingStructure(html: string): HtmlHeadingInspectionResult {
  const counts: Record<1 | 2 | 3 | 4 | 5 | 6, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  const headings: HtmlHeadingNode[] = [];
  const issues: HtmlHeadingIssue[] = [];

  if (!html || !html.trim()) {
    return {
      headings: [],
      counts,
      totalHeadings: 0,
      issues: [{ severity: 'warning', code: 'no_headings', message: 'Paste HTML markup containing <h1>–<h6> tags to inspect heading hierarchy.' }],
      isValid: false,
    };
  }

  // Strip comments, scripts, styles, and SVG blocks safely before scanning headings
  const cleanedHtml = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');

  const headingRegex = /<h([1-6])(?:\s+[^>]*)?>([\s\S]*?)<\/h\1>/gi;
  let match: RegExpExecArray | null;

  while ((match = headingRegex.exec(cleanedHtml)) !== null) {
    const level = Number(match[1]) as 1 | 2 | 3 | 4 | 5 | 6;
    const rawInner = match[2].replace(/<[^>]+>/g, ' ');
    const decoded = decodeBasicHtmlEntities(rawInner).replace(/\s+/g, ' ').trim();
    const isEmpty = decoded.length === 0;

    const prevLevel = headings.length > 0 ? headings[headings.length - 1].level : 0;
    const hasSkippedParent = headings.length > 0 && level - prevLevel > 1;

    counts[level]++;
    headings.push({
      index: headings.length + 1,
      level,
      tag: `H${level}` as HtmlHeadingNode['tag'],
      text: isEmpty ? '(Empty heading)' : decoded,
      isEmpty,
      hasSkippedParent,
    });
  }

  if (headings.length === 0) {
    issues.push({
      severity: 'error',
      code: 'no_headings',
      message: 'No HTML heading tags (<h1>–<h6>) were found in the pasted markup.',
    });
    return {
      headings,
      counts,
      totalHeadings: 0,
      issues,
      isValid: false,
    };
  }

  if (counts[1] === 0) {
    issues.push({
      severity: 'error',
      code: 'missing_h1',
      message: 'Missing <h1> heading. Add a single descriptive <h1> tag as the main page title.',
    });
  } else if (counts[1] > 1) {
    issues.push({
      severity: 'warning',
      code: 'multiple_h1',
      message: `Multiple <h1> tags found (${counts[1]}). Use one primary <h1> per page for a clear document outline.`,
    });
  }

  if (counts[1] > 0 && headings[0].level !== 1) {
    issues.push({
      severity: 'warning',
      code: 'h1_not_first',
      message: `First heading is <${headings[0].tag.toLowerCase()}> instead of <h1>. Place <h1> above subheadings where possible.`,
    });
  }

  const emptyNodes = headings.filter((h) => h.isEmpty);
  if (emptyNodes.length > 0) {
    issues.push({
      severity: 'warning',
      code: 'empty_heading',
      message: `${emptyNodes.length} empty heading tag${emptyNodes.length > 1 ? 's' : ''} detected (${emptyNodes.map((n) => n.tag).join(', ')}).`,
    });
  }

  for (let i = 1; i < headings.length; i++) {
    const prev = headings[i - 1];
    const curr = headings[i];
    if (curr.level - prev.level > 1) {
      issues.push({
        severity: 'warning',
        code: 'skipped_level',
        message: `Skipped heading level at #${curr.index}: ${prev.tag} jumps directly to ${curr.tag} ("${curr.text.slice(0, 48)}").`,
      });
    }
  }

  const hasErrors = issues.some((i) => i.severity === 'error');
  return {
    headings,
    counts,
    totalHeadings: headings.length,
    issues,
    isValid: !hasErrors && issues.length === 0,
  };
}

// ---------------------------------------------------------------------------
// 5. Word Counter
// ---------------------------------------------------------------------------

export {
  type DetailedWordCountResult,
  formatDurationLabel,
  computeDetailedWordCount,
} from './wordCounterEngine';

// ---------------------------------------------------------------------------
// 6. Open Graph Generator
// ---------------------------------------------------------------------------

export interface OpenGraphInput {
  title: string;
  description: string;
  url: string;
  image: string;
  imageAlt?: string;
  type: 'website' | 'article' | 'product' | 'profile' | 'video.other';
  siteName?: string;
  locale?: string;
  twitterCard: 'summary_large_image' | 'summary';
  twitterSite?: string;
  twitterCreator?: string;
}

export interface OpenGraphOutput {
  html: string;
  domainHost: string;
  warnings: string[];
}

export function generateOpenGraphHtml(input: OpenGraphInput): OpenGraphOutput {
  const warnings: string[] = [];
  const lines: string[] = [];

  const title = (input.title || '').trim();
  const description = (input.description || '').trim();
  const url = (input.url || '').trim();
  const image = (input.image || '').trim();

  let domainHost = 'example.com';
  if (url) {
    if (!isAbsoluteHttpUrl(url)) {
      warnings.push('og:url must be an absolute URL (including https://).');
    } else {
      try {
        domainHost = new URL(url).hostname.replace(/^www\./, '');
      } catch {
        domainHost = 'example.com';
      }
    }
  } else {
    warnings.push('og:url is empty; Facebook and LinkedIn expect a canonical page URL.');
  }

  if (image && !isAbsoluteHttpUrl(image)) {
    warnings.push('og:image must be a full absolute URL (recommended 1200x630px JPEG/PNG/WebP).');
  }

  if (!title) {
    warnings.push('og:title is empty.');
  } else if (countCharacters(title) > 70) {
    warnings.push('og:title exceeds 70 characters and may be clipped on Facebook, LinkedIn, or WhatsApp cards.');
  }

  if (countCharacters(description) > 200) {
    warnings.push('og:description exceeds 200 characters and may truncate in social feeds.');
  }

  lines.push('<!-- Open Graph / Facebook / LinkedIn / WhatsApp -->');
  lines.push(`<meta property="og:type" content="${escapeHtmlAttr(input.type || 'website')}" />`);
  if (url) lines.push(`<meta property="og:url" content="${escapeHtmlAttr(url)}" />`);
  if (title) lines.push(`<meta property="og:title" content="${escapeHtmlAttr(title)}" />`);
  if (description) lines.push(`<meta property="og:description" content="${escapeHtmlAttr(description)}" />`);
  if (image) lines.push(`<meta property="og:image" content="${escapeHtmlAttr(image)}" />`);
  if (image && input.imageAlt?.trim()) {
    lines.push(`<meta property="og:image:alt" content="${escapeHtmlAttr(input.imageAlt.trim())}" />`);
  }
  if (input.siteName?.trim()) {
    lines.push(`<meta property="og:site_name" content="${escapeHtmlAttr(input.siteName.trim())}" />`);
  }
  if (input.locale?.trim()) {
    lines.push(`<meta property="og:locale" content="${escapeHtmlAttr(input.locale.trim())}" />`);
  }

  lines.push('');
  lines.push('<!-- X (Twitter) Card -->');
  lines.push(`<meta name="twitter:card" content="${escapeHtmlAttr(input.twitterCard || 'summary_large_image')}" />`);
  if (title) lines.push(`<meta name="twitter:title" content="${escapeHtmlAttr(title)}" />`);
  if (description) lines.push(`<meta name="twitter:description" content="${escapeHtmlAttr(description)}" />`);
  if (image) lines.push(`<meta name="twitter:image" content="${escapeHtmlAttr(image)}" />`);
  if (input.imageAlt?.trim() && image) {
    lines.push(`<meta name="twitter:image:alt" content="${escapeHtmlAttr(input.imageAlt.trim())}" />`);
  }
  if (input.twitterSite?.trim()) {
    const s = input.twitterSite.trim().startsWith('@') ? input.twitterSite.trim() : `@${input.twitterSite.trim()}`;
    lines.push(`<meta name="twitter:site" content="${escapeHtmlAttr(s)}" />`);
  }
  if (input.twitterCreator?.trim()) {
    const c = input.twitterCreator.trim().startsWith('@') ? input.twitterCreator.trim() : `@${input.twitterCreator.trim()}`;
    lines.push(`<meta name="twitter:creator" content="${escapeHtmlAttr(c)}" />`);
  }

  return {
    html: lines.join('\n'),
    domainHost,
    warnings,
  };
}

// ---------------------------------------------------------------------------
// 7. Hreflang Tag Generator (ISO 639-1 & ISO 3166-1 + Reciprocal Checks)
// ---------------------------------------------------------------------------

// Full ISO 639-1 2-letter language codes
export const ISO_639_1_CODES = new Set([
  'aa', 'ab', 'ae', 'af', 'ak', 'am', 'an', 'ar', 'as', 'av', 'ay', 'az',
  'ba', 'be', 'bg', 'bh', 'bi', 'bm', 'bn', 'bo', 'br', 'bs',
  'ca', 'ce', 'ch', 'co', 'cr', 'cs', 'cu', 'cv', 'cy',
  'da', 'de', 'dv', 'dz',
  'ee', 'el', 'en', 'eo', 'es', 'et', 'eu',
  'fa', 'ff', 'fi', 'fj', 'fo', 'fr', 'fy',
  'ga', 'gd', 'gl', 'gn', 'gu', 'gv',
  'ha', 'he', 'hi', 'ho', 'hr', 'ht', 'hu', 'hy', 'hz',
  'ia', 'id', 'ie', 'ig', 'ii', 'ik', 'io', 'is', 'it', 'iu',
  'ja', 'jv',
  'ka', 'kg', 'ki', 'kj', 'kk', 'kl', 'km', 'kn', 'ko', 'kr', 'ks', 'ku', 'kv', 'kw', 'ky',
  'la', 'lb', 'lg', 'li', 'ln', 'lo', 'lt', 'lu', 'lv',
  'mg', 'mh', 'mi', 'mk', 'ml', 'mn', 'mr', 'ms', 'mt', 'my',
  'na', 'nb', 'nd', 'ne', 'ng', 'nl', 'nn', 'no', 'nr', 'nv', 'ny',
  'oc', 'oj', 'om', 'or', 'os',
  'pa', 'pi', 'pl', 'ps', 'pt',
  'qu',
  'rm', 'rn', 'ro', 'ru', 'rw',
  'sa', 'sc', 'sd', 'se', 'sg', 'si', 'sk', 'sl', 'sm', 'sn', 'so', 'sq', 'sr', 'ss', 'st', 'su', 'sv', 'sw',
  'ta', 'te', 'tg', 'th', 'ti', 'tk', 'tl', 'tn', 'to', 'tr', 'ts', 'tt', 'tw', 'ty',
  'ug', 'uk', 'ur', 'uz',
  've', 'vi', 'vo',
  'wa', 'wo',
  'xh',
  'yi', 'yo',
  'za', 'zh', 'zu',
]);

// Standard ISO 3166-1 alpha-2 country/region codes
export const ISO_3166_1_CODES = new Set([
  'AD', 'AE', 'AF', 'AG', 'AI', 'AL', 'AM', 'AO', 'AQ', 'AR', 'AS', 'AT', 'AU', 'AW', 'AX', 'AZ',
  'BA', 'BB', 'BD', 'BE', 'BF', 'BG', 'BH', 'BI', 'BJ', 'BL', 'BM', 'BN', 'BO', 'BQ', 'BR', 'BS', 'BT', 'BV', 'BW', 'BY', 'BZ',
  'CA', 'CC', 'CD', 'CF', 'CG', 'CH', 'CI', 'CK', 'CL', 'CM', 'CN', 'CO', 'CR', 'CU', 'CV', 'CW', 'CX', 'CY', 'CZ',
  'DE', 'DJ', 'DK', 'DM', 'DO', 'DZ',
  'EC', 'EE', 'EG', 'EH', 'ER', 'ES', 'ET',
  'FI', 'FJ', 'FK', 'FM', 'FO', 'FR',
  'GA', 'GB', 'GD', 'GE', 'GF', 'GG', 'GH', 'GI', 'GL', 'GM', 'GN', 'GP', 'GQ', 'GR', 'GS', 'GT', 'GU', 'GW', 'GY',
  'HK', 'HM', 'HN', 'HR', 'HT', 'HU',
  'ID', 'IE', 'IL', 'IM', 'IN', 'IO', 'IQ', 'IR', 'IS', 'IT',
  'JE', 'JM', 'JO', 'JP',
  'KE', 'KG', 'KH', 'KI', 'KM', 'KN', 'KP', 'KR', 'KW', 'KY', 'KZ',
  'LA', 'LB', 'LC', 'LI', 'LK', 'LR', 'LS', 'LT', 'LU', 'LV', 'LY',
  'MA', 'MC', 'MD', 'ME', 'MF', 'MG', 'MH', 'MK', 'ML', 'MM', 'MN', 'MO', 'MP', 'MQ', 'MR', 'MS', 'MT', 'MU', 'MV', 'MW', 'MX', 'MY', 'MZ',
  'NA', 'NC', 'NE', 'NF', 'NG', 'NI', 'NL', 'NO', 'NP', 'NR', 'NU', 'NZ',
  'OM',
  'PA', 'PE', 'PF', 'PG', 'PH', 'PK', 'PL', 'PM', 'PN', 'PR', 'PS', 'PT', 'PW', 'PY',
  'QA',
  'RE', 'RO', 'RS', 'RU', 'RW',
  'SA', 'SB', 'SC', 'SD', 'SE', 'SG', 'SH', 'SI', 'SJ', 'SK', 'SL', 'SM', 'SN', 'SO', 'SR', 'SS', 'ST', 'SV', 'SX', 'SY', 'SZ',
  'TC', 'TD', 'TF', 'TG', 'TH', 'TJ', 'TK', 'TL', 'TM', 'TN', 'TO', 'TR', 'TT', 'TV', 'TW', 'TZ',
  'UA', 'UG', 'UM', 'US', 'UY', 'UZ',
  'VA', 'VC', 'VE', 'VG', 'VI', 'VN', 'VU',
  'WF', 'WS',
  'YE', 'YT',
  'ZA', 'ZM', 'ZW',
]);

export interface HreflangRow {
  language: string;
  region?: string;
  url: string;
}

export interface HreflangIssue {
  severity: 'error' | 'warning';
  rowIndex?: number;
  message: string;
}

export interface HreflangOutput {
  htmlTags: string;
  xmlSitemap: string;
  normalizedEntries: Array<{ hreflang: string; href: string }>;
  issues: HreflangIssue[];
  isValid: boolean;
}

function escapeXmlLocal(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateHreflangOutput(
  rows: HreflangRow[],
  xDefaultUrl?: string,
  currentPageUrl?: string
): HreflangOutput {
  const issues: HreflangIssue[] = [];
  const normalizedEntries: Array<{ hreflang: string; href: string }> = [];
  const seenCodes = new Set<string>();

  rows.forEach((row, idx) => {
    const rawLang = (row.language || '').trim().toLowerCase();
    const rawRegion = (row.region || '').trim().toUpperCase();
    const url = (row.url || '').trim();

    if (!rawLang && !url) return;

    if (!rawLang) {
      issues.push({ severity: 'error', rowIndex: idx, message: `Row ${idx + 1}: Missing ISO 639-1 language code (e.g. "en", "es", "fr").` });
    } else if (rawLang === 'x-default') {
      issues.push({ severity: 'warning', rowIndex: idx, message: `Row ${idx + 1}: Use the dedicated x-default URL field instead of entering "x-default" as a language code.` });
    } else if (!ISO_639_1_CODES.has(rawLang)) {
      issues.push({ severity: 'error', rowIndex: idx, message: `Row ${idx + 1}: "${rawLang}" is not a recognized ISO 639-1 2-letter language code.` });
    }

    if (rawRegion) {
      if (rawRegion === 'UK') {
        issues.push({ severity: 'error', rowIndex: idx, message: `Row ${idx + 1}: Region "UK" is invalid in ISO 3166-1; use "GB" for the United Kingdom.` });
      } else if (!ISO_3166_1_CODES.has(rawRegion)) {
        issues.push({ severity: 'error', rowIndex: idx, message: `Row ${idx + 1}: "${rawRegion}" is not a recognized ISO 3166-1 alpha-2 country code.` });
      }
    }

    if (!url || !isAbsoluteHttpUrl(url)) {
      issues.push({ severity: 'error', rowIndex: idx, message: `Row ${idx + 1}: Hreflang href must be an absolute URL (https://...).` });
    }

    const code = rawRegion ? `${rawLang}-${rawRegion}` : rawLang;
    if (code) {
      if (seenCodes.has(code.toLowerCase())) {
        issues.push({ severity: 'error', rowIndex: idx, message: `Row ${idx + 1}: Duplicate hreflang attribute "${code}". Each language/region pair must be unique.` });
      }
      seenCodes.add(code.toLowerCase());
    }

    if (code && url) {
      normalizedEntries.push({ hreflang: code, href: url });
    }
  });

  const cleanXDefault = (xDefaultUrl || '').trim();
  if (cleanXDefault) {
    if (!isAbsoluteHttpUrl(cleanXDefault)) {
      issues.push({ severity: 'error', message: 'x-default URL must be an absolute URL (https://...).' });
    }
    if (!seenCodes.has('x-default')) {
      normalizedEntries.push({ hreflang: 'x-default', href: cleanXDefault });
    }
  } else if (normalizedEntries.length > 0) {
    issues.push({
      severity: 'warning',
      message: 'No x-default fallback URL specified. Google recommends x-default for language selectors or unmatched locales.',
    });
  }

  // Reciprocal self-reference validation
  const cleanSelf = (currentPageUrl || '').trim();
  if (cleanSelf) {
    if (!isAbsoluteHttpUrl(cleanSelf)) {
      issues.push({ severity: 'warning', message: 'Current page URL for self-reference check should be an absolute URL.' });
    } else if (normalizedEntries.length > 0) {
      const normalizedSelf = cleanSelf.replace(/\/$/, '');
      const hasSelf = normalizedEntries.some((e) => e.href.replace(/\/$/, '') === normalizedSelf);
      if (!hasSelf) {
        issues.push({
          severity: 'error',
          message: `Missing reciprocal self-reference: "${cleanSelf}" is not included in the hreflang annotations. Every page in an hreflang cluster must reference itself and all alternates.`,
        });
      }
    }
  }

  const htmlTags = normalizedEntries
    .map((e) => `<link rel="alternate" hreflang="${escapeHtmlAttr(e.hreflang)}" href="${escapeHtmlAttr(e.href)}" />`)
    .join('\n');

  const uniqueLocUrls = Array.from(
    new Set(
      normalizedEntries
        .filter((e) => e.hreflang !== 'x-default' || normalizedEntries.length === 1)
        .map((e) => e.href)
    )
  );

  const xmlBlocks = uniqueLocUrls.map((locUrl) => {
    const links = normalizedEntries
      .map(
        (e) =>
          `    <xhtml:link rel="alternate" hreflang="${escapeXmlLocal(e.hreflang)}" href="${escapeXmlLocal(e.href)}" />`
      )
      .join('\n');
    return `  <url>\n    <loc>${escapeXmlLocal(locUrl)}</loc>\n${links}\n  </url>`;
  });

  const xmlSitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...xmlBlocks,
    '</urlset>',
  ].join('\n');

  const hasErrors = issues.some((i) => i.severity === 'error');
  return {
    htmlTags,
    xmlSitemap,
    normalizedEntries,
    issues,
    isValid: normalizedEntries.length > 0 && !hasErrors,
  };
}

// ---------------------------------------------------------------------------
// 8. Canonical Tag Generator
// ---------------------------------------------------------------------------

export interface CanonicalIssue {
  severity: 'error' | 'warning' | 'info';
  message: string;
}

export interface CanonicalTagResult {
  htmlTag: string;
  httpHeader: string;
  cleanedUrl: string;
  issues: CanonicalIssue[];
  isValid: boolean;
}

const TRACKING_PARAMS = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id',
  'gclid', 'fbclid', 'msclkid', 'mc_cid', 'mc_eid', 'ref', 'sessionid', 'sid',
]);

export function generateCanonicalTag(rawCanonicalUrl: string, inspectedUrl?: string): CanonicalTagResult {
  const issues: CanonicalIssue[] = [];
  const trimmed = (rawCanonicalUrl || '').trim();

  if (!trimmed) {
    return {
      htmlTag: '',
      httpHeader: '',
      cleanedUrl: '',
      issues: [{ severity: 'error', message: 'Enter a target canonical URL to generate the <link rel="canonical"> tag.' }],
      isValid: false,
    };
  }

  let parsed: URL | null = null;
  if (!/^https?:\/\//i.test(trimmed)) {
    issues.push({
      severity: 'error',
      message: 'Relative canonical URL detected. Google recommends always using full absolute URLs starting with https:// (avoid "/page").',
    });
  } else {
    try {
      parsed = new URL(trimmed);
    } catch {
      issues.push({ severity: 'error', message: 'Canonical URL syntax is malformed and could not be parsed.' });
    }
  }

  if (parsed) {
    if (parsed.protocol === 'http:') {
      issues.push({
        severity: 'warning',
        message: 'URL uses insecure http:// scheme. Confirm your site uses HTTPS and point canonicals to https://.',
      });
    }
    if (parsed.hash) {
      issues.push({
        severity: 'warning',
        message: `Fragment identifier "${parsed.hash}" found. Search engines strip #hash fragments when evaluating canonical tags.`,
      });
    }
    if (parsed.search) {
      const trackingFound: string[] = [];
      const otherParams: string[] = [];
      parsed.searchParams.forEach((_, key) => {
        if (TRACKING_PARAMS.has(key.toLowerCase())) trackingFound.push(key);
        else otherParams.push(key);
      });
      if (trackingFound.length > 0) {
        issues.push({
          severity: 'error',
          message: `Tracking parameter(s) detected (${trackingFound.join(', ')}). Strip UTM and click-ID query strings from canonical URLs.`,
        });
      }
      if (otherParams.length > 0) {
        issues.push({
          severity: 'warning',
          message: `Query parameters detected (${otherParams.join(', ')}). Keep query parameters in canonicals only if they identify unique content (not sort/filter duplicates).`,
        });
      }
    }

    if (/[A-Z]/.test(parsed.pathname)) {
      issues.push({
        severity: 'info',
        message: 'Uppercase characters detected in URL path. Ensure server casing matches exactly since URLs are case-sensitive after the domain.',
      });
    }

    if (inspectedUrl && inspectedUrl.trim()) {
      const inspTrim = inspectedUrl.trim();
      try {
        const inspParsed = new URL(inspTrim.startsWith('http') ? inspTrim : `https://example.com${inspTrim.startsWith('/') ? '' : '/'}${inspTrim}`);
        const canonHasSlash = parsed.pathname.length > 1 && parsed.pathname.endsWith('/');
        const inspHasSlash = inspParsed.pathname.length > 1 && inspParsed.pathname.endsWith('/');
        if (canonHasSlash !== inspHasSlash && parsed.pathname.replace(/\/$/, '') === inspParsed.pathname.replace(/\/$/, '')) {
          issues.push({
            severity: 'warning',
            message: 'Trailing slash mismatch between canonical URL and page URL. Pick one trailing-slash convention consistently across internal links, sitemaps, and canonicals.',
          });
        }
        if (parsed.hostname !== inspParsed.hostname && /^https?:\/\//i.test(inspTrim)) {
          issues.push({
            severity: 'info',
            message: `Cross-domain canonical detected (${inspParsed.hostname} -> ${parsed.hostname}). Verify both properties in Search Console.`,
          });
        }
      } catch {
        // Ignore unparseable comparison URL
      }
    }
  }

  let cleanedUrl = trimmed;
  if (parsed) {
    const cleaned = new URL(parsed.toString());
    cleaned.hash = '';
    TRACKING_PARAMS.forEach((p) => cleaned.searchParams.delete(p));
    cleanedUrl = cleaned.toString();
  }

  const htmlTag = `<link rel="canonical" href="${escapeHtmlAttr(trimmed)}" />`;
  const httpHeader = `Link: <${trimmed}>; rel="canonical"`;
  const hasError = issues.some((i) => i.severity === 'error');

  return {
    htmlTag,
    httpHeader,
    cleanedUrl,
    issues,
    isValid: !hasError,
  };
}

// ---------------------------------------------------------------------------
// 9. Redirect Generator (Apache, Nginx, Netlify, Vercel, Cloudflare + CSV)
// ---------------------------------------------------------------------------

export type RedirectPlatform = 'apache' | 'nginx' | 'netlify' | 'vercel' | 'cloudflare';

export interface RedirectRuleInput {
  source: string;
  destination: string;
  status: 301 | 302;
}

export interface RedirectOutputResult {
  code: string;
  validCount: number;
  warnings: string[];
}

function normalizeSourcePath(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const u = new URL(trimmed);
      return `${u.pathname || '/'}${u.search || ''}`;
    } catch {
      return trimmed;
    }
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export function parseRedirectCsv(csvText: string): { rules: RedirectRuleInput[]; errors: string[] } {
  const rules: RedirectRuleInput[] = [];
  const errors: string[] = [];
  if (!csvText || !csvText.trim()) return { rules, errors };

  const lines = csvText.split(/\r?\n/);
  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) return;

    // Simple RFC-4180 aware CSV line splitter
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());

    const src = (cells[0] || '').trim();
    const dst = (cells[1] || '').trim();
    const rawStatus = (cells[2] || '301').trim();

    // Skip CSV header row
    if (
      idx === 0 &&
      /^(source|from|old|old_url)$/i.test(src) &&
      /^(destination|target|to|new|new_url)$/i.test(dst)
    ) {
      return;
    }

    if (!src || !dst) {
      errors.push(`Line ${idx + 1}: Expected "source,destination[,301|302]".`);
      return;
    }

    const status: 301 | 302 = rawStatus === '302' ? 302 : 301;
    if (cells[2] && rawStatus !== '301' && rawStatus !== '302') {
      errors.push(`Line ${idx + 1}: Unsupported status "${rawStatus}"; defaulted to 301.`);
    }

    rules.push({ source: src, destination: dst, status });
  });

  return { rules, errors };
}

export function generateRedirectRules(
  rules: RedirectRuleInput[],
  platform: RedirectPlatform
): RedirectOutputResult {
  const warnings: string[] = [];
  const cleanRules: RedirectRuleInput[] = [];

  rules.forEach((rule, idx) => {
    const src = normalizeSourcePath(rule.source);
    const dstRaw = (rule.destination || '').trim();
    if (!src && !dstRaw) return;
    if (!src || !dstRaw) {
      warnings.push(`Rule #${idx + 1}: Both source path and destination URL/path are required.`);
      return;
    }
    const dst = /^https?:\/\//i.test(dstRaw) ? dstRaw : dstRaw.startsWith('/') ? dstRaw : `/${dstRaw}`;
    if (src === dst) {
      warnings.push(`Rule #${idx + 1}: Redirect loop detected ("${src}" points to itself). Skipped.`);
      return;
    }
    cleanRules.push({ source: src, destination: dst, status: rule.status === 302 ? 302 : 301 });
  });

  if (cleanRules.length === 0) {
    return {
      code:
        platform === 'vercel'
          ? JSON.stringify({ redirects: [] }, null, 2)
          : '# Add at least one valid redirect rule',
      validCount: 0,
      warnings,
    };
  }

  let code = '';

  if (platform === 'apache') {
    const apacheLines = ['# Apache .htaccess Redirect Rules', 'RewriteEngine On', ''];
    for (const r of cleanRules) {
      // Exact match using Redirect vs RewriteRule if query string or wildcard exists
      const safeSrc = r.source.replace(/^\/+/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const flag = r.status === 302 ? 'R=302,L' : 'R=301,L';
      apacheLines.push(`RewriteRule ^${safeSrc}$ ${r.destination} [${flag}]`);
    }
    code = apacheLines.join('\n');
  } else if (platform === 'nginx') {
    const nginxLines = ['# Nginx Server Block Redirect Rules'];
    for (const r of cleanRules) {
      const escapedSrc = r.source.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const keyword = r.status === 302 ? 'redirect' : 'permanent';
      nginxLines.push(`rewrite ^${escapedSrc}$ ${r.destination} ${keyword};`);
    }
    code = nginxLines.join('\n');
  } else if (platform === 'netlify') {
    const netlifyLines = ['# Netlify _redirects file'];
    for (const r of cleanRules) {
      netlifyLines.push(`${r.source}  ${r.destination}  ${r.status}`);
    }
    code = netlifyLines.join('\n');
  } else if (platform === 'vercel') {
    const payload = {
      redirects: cleanRules.map((r) => ({
        source: r.source,
        destination: r.destination,
        permanent: r.status === 301,
      })),
    };
    code = JSON.stringify(payload, null, 2);
  } else {
    // Cloudflare Pages _redirects (also compatible with bulk redirect CSV notes)
    const cfLines = ['# Cloudflare Pages _redirects'];
    for (const r of cleanRules) {
      cfLines.push(`${r.source} ${r.destination} ${r.status}`);
    }
    code = cfLines.join('\n');
  }

  return {
    code,
    validCount: cleanRules.length,
    warnings,
  };
}

// ---------------------------------------------------------------------------
// 10. URL Slug Generator (Extended Transliteration + Stop-words + Bulk)
// ---------------------------------------------------------------------------

const TRANSLITERATION_MAP: Record<string, string> = {
  // Extended Latin ligatures & special letters not decomposed by NFD
  'ß': 'ss', 'ẞ': 'ss', 'æ': 'ae', 'Æ': 'ae', 'œ': 'oe', 'Œ': 'oe',
  'ø': 'o', 'Ø': 'o', 'ł': 'l', 'Ł': 'l', 'đ': 'd', 'Đ': 'd',
  'ð': 'd', 'Ð': 'd', 'þ': 'th', 'Þ': 'th', 'ı': 'i', 'İ': 'i',
  // Spanish/German/Nordic/Turkish/Vietnamese common explicit fallback pairs
  'ñ': 'n', 'Ñ': 'n', 'ç': 'c', 'Ç': 'c', 'ş': 's', 'Ş': 's', 'ğ': 'g', 'Ğ': 'g',
  'å': 'a', 'Å': 'a', 'ä': 'a', 'Ä': 'a', 'ö': 'o', 'Ö': 'o', 'ü': 'u', 'Ü': 'u',
  // Cyrillic -> Latin
  'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'ґ': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo',
  'є': 'ye', 'ж': 'zh', 'з': 'z', 'и': 'i', 'і': 'i', 'ї': 'yi', 'й': 'y', 'к': 'k',
  'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't',
  'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch',
  'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya',
  'А': 'a', 'Б': 'b', 'В': 'v', 'Г': 'g', 'Ґ': 'g', 'Д': 'd', 'Е': 'e', 'Ё': 'yo',
  'Є': 'ye', 'Ж': 'zh', 'З': 'z', 'И': 'i', 'І': 'i', 'Ї': 'yi', 'Й': 'y', 'К': 'k',
  'Л': 'l', 'М': 'm', 'Н': 'n', 'О': 'o', 'П': 'p', 'Р': 'r', 'С': 's', 'Т': 't',
  'У': 'u', 'Ф': 'f', 'Х': 'kh', 'Ц': 'ts', 'Ч': 'ch', 'Ш': 'sh', 'Щ': 'shch',
  'Ъ': '', 'Ы': 'y', 'Ь': '', 'Э': 'e', 'Ю': 'yu', 'Я': 'ya',
};

const EXTENDED_SLUG_STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 'from',
  'is', 'are', 'was', 'were', 'be', 'that', 'this', 'your', 'you', 'my', 'our',
]);

export interface SlugOptions {
  removeStopWords?: boolean;
  separator?: '-' | '_';
  maxLength?: number;
  lowercase?: boolean;
}

export function transliterateToSlug(input: string, options: SlugOptions = {}): string {
  const {
    removeStopWords = false,
    separator = '-',
    maxLength = 80,
    lowercase = true,
  } = options;

  if (!input || !input.trim()) return '';

  // Remove emojis first, replace known characters, then NFD strip combining accents
  let out = input.replace(/\p{Extended_Pictographic}/gu, ' ');
  let mapped = '';
  for (const ch of out) {
    mapped += ch in TRANSLITERATION_MAP ? TRANSLITERATION_MAP[ch] : ch;
  }
  out = mapped.normalize('NFD').replace(/\p{M}/gu, '');
  if (lowercase) {
    out = out.toLowerCase();
  }

  const rawTokens = out
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (rawTokens.length === 0) return '';

  const filtered = removeStopWords
    ? rawTokens.filter((t) => !EXTENDED_SLUG_STOP_WORDS.has(t.toLowerCase()))
    : rawTokens;

  const finalTokens = filtered.length > 0 ? filtered : rawTokens;
  let slug = finalTokens.join(separator);

  if (maxLength > 0 && slug.length > maxLength) {
    const kept: string[] = [];
    for (const part of finalTokens) {
      const candidate = kept.length === 0 ? part : `${kept.join(separator)}${separator}${part}`;
      if (candidate.length <= maxLength) {
        kept.push(part);
      } else {
        break;
      }
    }
    slug =
      kept.length > 0
        ? kept.join(separator)
        : slug.slice(0, maxLength).replace(new RegExp(`[${separator}]+$`), '');
  }

  return slug;
}

export function generateBulkSlugs(
  multilineInput: string,
  options: SlugOptions = {}
): Array<{ source: string; slug: string }> {
  if (!multilineInput || !multilineInput.trim()) return [];
  return multilineInput
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((source) => ({
      source,
      slug: transliterateToSlug(source, options),
    }));
}

// ---------------------------------------------------------------------------
// 11. UTM Builder (+ Presets + Bulk)
// ---------------------------------------------------------------------------

export interface UtmParamsInput {
  baseUrl: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmTerm?: string;
  utmContent?: string;
  lowercase?: boolean;
  spaceReplacement?: '_' | '-' | 'encode';
}

export interface UtmBuildResult {
  finalUrl: string;
  warnings: string[];
  isValid: boolean;
}

export const UTM_PRESETS: Record<
  'facebook' | 'google_ads' | 'newsletter',
  { label: string; utmSource: string; utmMedium: string; utmCampaign: string; utmContent: string }
> = {
  facebook: {
    label: 'Facebook Ads / Social',
    utmSource: 'facebook',
    utmMedium: 'paid_social',
    utmCampaign: 'spring_launch',
    utmContent: 'carousel_ad',
  },
  google_ads: {
    label: 'Google Ads CPC',
    utmSource: 'google',
    utmMedium: 'cpc',
    utmCampaign: 'brand_search',
    utmContent: 'responsive_search_ad',
  },
  newsletter: {
    label: 'Email Newsletter',
    utmSource: 'newsletter',
    utmMedium: 'email',
    utmCampaign: 'weekly_digest',
    utmContent: 'hero_cta',
  },
};

function formatUtmValue(raw: string, lowercase: boolean, spaceReplacement: '_' | '-' | 'encode'): string {
  let v = (raw || '').trim();
  if (!v) return '';
  if (lowercase) v = v.toLowerCase();
  if (spaceReplacement === '_') v = v.replace(/\s+/g, '_');
  else if (spaceReplacement === '-') v = v.replace(/\s+/g, '-');
  return v;
}

export function buildUtmUrl(input: UtmParamsInput): UtmBuildResult {
  const warnings: string[] = [];
  const rawBase = (input.baseUrl || '').trim();
  const lowercase = input.lowercase !== false;
  const spaceRep = input.spaceReplacement || '_';

  if (!rawBase) {
    return {
      finalUrl: '',
      warnings: ['Enter a destination website URL (e.g. https://example.com/pricing).'],
      isValid: false,
    };
  }

  let parsed: URL;
  try {
    if (/^[a-z][a-z0-9+.-]*:/i.test(rawBase) && !/^https?:\/\//i.test(rawBase)) {
      throw new Error('Unsupported scheme');
    }
    parsed = new URL(/^https?:\/\//i.test(rawBase) ? rawBase : `https://${rawBase}`);
    if (!/^https?:$/i.test(parsed.protocol) || !parsed.hostname) {
      throw new Error('Invalid protocol or host');
    }
  } catch {
    return {
      finalUrl: '',
      warnings: ['Destination URL is invalid. Include a valid domain such as https://example.com/page.'],
      isValid: false,
    };
  }

  if (!/^https?:\/\//i.test(rawBase)) {
    warnings.push('Added missing https:// scheme automatically.');
  }

  const src = formatUtmValue(input.utmSource, lowercase, spaceRep);
  const med = formatUtmValue(input.utmMedium, lowercase, spaceRep);
  const camp = formatUtmValue(input.utmCampaign, lowercase, spaceRep);
  const term = formatUtmValue(input.utmTerm || '', lowercase, spaceRep);
  const content = formatUtmValue(input.utmContent || '', lowercase, spaceRep);

  if (!src) warnings.push('utm_source is recommended (e.g. google, facebook, newsletter).');
  if (!med) warnings.push('utm_medium is recommended (e.g. cpc, email, paid_social).');
  if (!camp) warnings.push('utm_campaign is recommended to group results in analytics reports.');

  if (src) parsed.searchParams.set('utm_source', src);
  else parsed.searchParams.delete('utm_source');

  if (med) parsed.searchParams.set('utm_medium', med);
  else parsed.searchParams.delete('utm_medium');

  if (camp) parsed.searchParams.set('utm_campaign', camp);
  else parsed.searchParams.delete('utm_campaign');

  if (term) parsed.searchParams.set('utm_term', term);
  else parsed.searchParams.delete('utm_term');

  if (content) parsed.searchParams.set('utm_content', content);
  else parsed.searchParams.delete('utm_content');

  const hasError = warnings.some((w) => w.includes('invalid'));
  return {
    finalUrl: parsed.toString(),
    warnings,
    isValid: !hasError && Boolean(src || med || camp),
  };
}

export function buildBulkUtmUrls(
  urlsMultiline: string,
  params: Omit<UtmParamsInput, 'baseUrl'>
): Array<{ baseUrl: string; finalUrl: string; isValid: boolean }> {
  if (!urlsMultiline || !urlsMultiline.trim()) return [];
  return urlsMultiline
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((baseUrl) => {
      const res = buildUtmUrl({ ...params, baseUrl });
      return { baseUrl, finalUrl: res.finalUrl, isValid: res.isValid };
    });
}

// ---------------------------------------------------------------------------
// 12. LLMs.txt Generator & Validator (llmstxt.org Specification)
// ---------------------------------------------------------------------------

export interface LlmsTxtLink {
  title: string;
  url: string;
  description?: string;
}

export interface LlmsTxtSection {
  title: string;
  links: LlmsTxtLink[];
}

export interface LlmsTxtInput {
  siteName: string;
  summary: string;
  details?: string;
  sections: LlmsTxtSection[];
  optionalLinks?: LlmsTxtLink[];
}

export function generateLlmsTxt(input: LlmsTxtInput): string {
  const lines: string[] = [];
  const siteName = (input.siteName || 'My Website').trim();
  const summary = (input.summary || '').trim();
  const details = (input.details || '').trim();

  lines.push(`# ${siteName}`);
  if (summary) {
    lines.push(`> ${summary.replace(/\r?\n+/g, ' ')}`);
  }
  lines.push('');

  if (details) {
    lines.push(details);
    lines.push('');
  }

  for (const sec of input.sections || []) {
    const secTitle = (sec.title || '').trim();
    const validLinks = (sec.links || []).filter((l) => l.title.trim() && l.url.trim());
    if (!secTitle || validLinks.length === 0) continue;

    lines.push(`## ${secTitle}`);
    for (const link of validLinks) {
      const desc = link.description?.trim() ? `: ${link.description.trim()}` : '';
      lines.push(`- [${link.title.trim()}](${link.url.trim()})${desc}`);
    }
    lines.push('');
  }

  const validOptional = (input.optionalLinks || []).filter((l) => l.title.trim() && l.url.trim());
  if (validOptional.length > 0) {
    lines.push('## Optional');
    for (const link of validOptional) {
      const desc = link.description?.trim() ? `: ${link.description.trim()}` : '';
      lines.push(`- [${link.title.trim()}](${link.url.trim()})${desc}`);
    }
    lines.push('');
  }

  return lines.join('\n').trimEnd() + '\n';
}

export interface LlmsTxtValidationIssue {
  severity: 'error' | 'warning';
  line?: number;
  message: string;
}

export interface LlmsTxtValidationResult {
  valid: boolean;
  title: string | null;
  summary: string | null;
  sectionCount: number;
  linkCount: number;
  issues: LlmsTxtValidationIssue[];
}

export function validateLlmsTxt(markdown: string): LlmsTxtValidationResult {
  const issues: LlmsTxtValidationIssue[] = [];
  if (!markdown || !markdown.trim()) {
    return {
      valid: false,
      title: null,
      summary: null,
      sectionCount: 0,
      linkCount: 0,
      issues: [{ severity: 'error', message: 'llms.txt content is empty.' }],
    };
  }

  const lines = markdown.split(/\r?\n/);
  let h1Count = 0;
  let title: string | null = null;
  let summary: string | null = null;
  let sectionCount = 0;
  let linkCount = 0;
  let inCodeFence = false;
  let currentSectionTitle: string | null = null;
  let currentSectionLinks = 0;

  lines.forEach((rawLine, idx) => {
    const lineNum = idx + 1;
    const trimmed = rawLine.trim();

    if (trimmed.startsWith('```')) {
      inCodeFence = !inCodeFence;
      return;
    }
    if (inCodeFence || !trimmed) return;

    // H1 check
    const h1Match = trimmed.match(/^#\s+(.+)$/);
    if (h1Match) {
      h1Count++;
      if (!title) title = h1Match[1].trim();
      else {
        issues.push({
          severity: 'error',
          line: lineNum,
          message: `Multiple H1 headings found on line ${lineNum}. An llms.txt file must have exactly one # Title H1.`,
        });
      }
      return;
    }

    // Blockquote summary check
    const quoteMatch = trimmed.match(/^>\s*(.+)$/);
    if (quoteMatch && !summary) {
      summary = quoteMatch[1].trim();
      return;
    }

    // H2 section check
    const h2Match = trimmed.match(/^##\s+(.+)$/);
    if (h2Match) {
      if (currentSectionTitle && currentSectionLinks === 0) {
        issues.push({
          severity: 'warning',
          line: lineNum,
          message: `Section "## ${currentSectionTitle}" has no Markdown list links.`,
        });
      }
      sectionCount++;
      currentSectionTitle = h2Match[1].trim();
      currentSectionLinks = 0;
      return;
    }

    // List item link check
    if (/^[-*]\s+/.test(trimmed)) {
      const linkMatch = trimmed.match(/^[-*]\s+\[([^\]]+)\]\(([^)]+)\)(?::\s*(.*))?$/);
      if (!linkMatch) {
        issues.push({
          severity: 'warning',
          line: lineNum,
          message: `Line ${lineNum}: List items under sections should follow Markdown link syntax "- [Title](url): optional description".`,
        });
      } else {
        const href = linkMatch[2].trim();
        const validUrl = isAbsoluteHttpUrl(href) || href.startsWith('/');
        if (!validUrl) {
          issues.push({
            severity: 'error',
            line: lineNum,
            message: `Line ${lineNum}: Invalid link URL "${href}". Use an absolute https:// URL or root-relative path.`,
          });
        } else {
          linkCount++;
          currentSectionLinks++;
        }
      }
    }
  });

  if (currentSectionTitle && currentSectionLinks === 0) {
    issues.push({
      severity: 'warning',
      message: `Section "## ${currentSectionTitle}" has no Markdown list links.`,
    });
  }

  if (h1Count === 0) {
    issues.push({
      severity: 'error',
      message: 'Missing required single H1 heading (# Site Name) per llmstxt.org specification.',
    });
  }

  if (!summary) {
    issues.push({
      severity: 'warning',
      message: 'Missing recommended blockquote summary (> concise site description) directly under the H1 heading.',
    });
  }

  if (sectionCount === 0) {
    issues.push({
      severity: 'warning',
      message: 'No ## Section headings found. Group documentation links under ## Sections for AI crawlers.',
    });
  }

  const hasError = issues.some((i) => i.severity === 'error');
  return {
    valid: !hasError,
    title,
    summary,
    sectionCount,
    linkCount,
    issues,
  };
}
