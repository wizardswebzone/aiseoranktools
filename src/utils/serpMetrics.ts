/**
 * Lightweight SERP snippet metrics, grapheme/word counting, slug generation,
 * and RFC-4180 CSV export utilities.
 * Separated from Schema.org validation tables so keyword & SERP routes stay tiny.
 */
import { trackCsvExported } from './analytics';

export const SERP_TITLE_MAX_CHARS = 60;
export const SERP_TITLE_MAX_PX = 580;
export const SERP_TITLE_FONT = '20px Arial';

export const SERP_DESC_MAX_CHARS = 158;
export const SERP_DESC_MAX_PX = 920;
export const SERP_DESC_FONT = '14px Arial';

export type TextMeasureFn = (text: string, font: string) => number;

// Cached offscreen canvas context in browser environments
let cachedCanvasCtx: CanvasRenderingContext2D | null = null;

function getBrowserCanvasContext(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (cachedCanvasCtx) return cachedCanvasCtx;
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      cachedCanvasCtx = ctx;
    }
    return ctx;
  } catch {
    return null;
  }
}

// Calibrated Arial character width ratios (relative to 1em fontSize in px)
const NARROW_CHARS = new Set([' ', 'i', 'l', 'I', 'j', '!', '.', ',', ':', ';', '|', '\'', '`', 't', 'f', 'r']);
const MEDIUM_NARROW_CHARS = new Set(['-', '(', ')', '[', ']', '{', '}', '/', '\\', '"', '1']);
const WIDE_CHARS = new Set(['m', 'w', 'M', 'W', 'G', 'H', 'N', 'O', 'Q', 'U', 'D', '@', '%', '&', '—', '–']);

/**
 * Deterministic Arial width estimator used when HTML5 Canvas is unavailable (SSR / Node / Vitest).
 * Calibrated against Chrome/Arial rendering at 20px and 14px.
 */
export function estimateArialWidthPx(text: string, fontSizePx: number): number {
  if (!text) return 0;
  let totalRatio = 0;

  for (const ch of text) {
    const cp = ch.codePointAt(0) || 0;
    if (cp === 10 || cp === 13) continue; // Ignore newlines

    // Emoji / CJK / full-width characters are roughly ~1.0em to 1.25em wide
    if (cp > 0x2e80) {
      totalRatio += cp >= 0x1f000 ? 1.22 : 1.0;
    } else if (NARROW_CHARS.has(ch)) {
      totalRatio += 0.28;
    } else if (MEDIUM_NARROW_CHARS.has(ch)) {
      totalRatio += 0.34;
    } else if (WIDE_CHARS.has(ch)) {
      totalRatio += 0.84;
    } else if (ch >= 'A' && ch <= 'Z') {
      totalRatio += 0.68;
    } else if (ch >= '0' && ch <= '9') {
      totalRatio += 0.56;
    } else {
      totalRatio += 0.50;
    }
  }

  return Math.round(totalRatio * fontSizePx);
}

/**
 * Measure rendered pixel width of a string using HTML5 Canvas (Arial 20px / 14px),
 * with deterministic fallback outside browser environments.
 */
export function measureTextPixels(
  text: string,
  font: string,
  customMeasurer?: TextMeasureFn
): number {
  if (!text) return 0;

  if (customMeasurer) {
    const measured = customMeasurer(text, font);
    return Number.isFinite(measured) ? Math.max(0, Math.round(measured)) : 0;
  }

  const ctx = getBrowserCanvasContext();
  if (ctx) {
    ctx.font = font;
    const width = ctx.measureText(text).width;
    if (Number.isFinite(width)) {
      return Math.round(width);
    }
  }

  const fontSizeMatch = font.match(/(\d+(?:\.\d+)?)px/i);
  const fontSizePx = fontSizeMatch ? parseFloat(fontSizeMatch[1]) : 14;
  return estimateArialWidthPx(text, fontSizePx);
}

export interface SerpLengthMetrics {
  characters: number;
  pixels: number;
  maxCharacters: number;
  maxPixels: number;
  percentOfPixelLimit: number;
  isWithinCharLimit: boolean;
  isWithinPixelLimit: boolean;
  status: 'empty' | 'short' | 'optimal' | 'truncated';
}

/**
 * Grapheme-aware character count (handles Unicode, combining marks, and multi-codepoint emojis as 1 character).
 */
export function countCharacters(text: string): number {
  if (!text) return 0;
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    let count = 0;
    for (const _ of segmenter.segment(text)) {
      count++;
    }
    return count;
  }
  return Array.from(text).length;
}

/**
 * Character count excluding all whitespace characters.
 */
export function countCharactersNoSpaces(text: string): number {
  if (!text) return 0;
  return countCharacters(text.replace(/\s+/g, ''));
}

const UNSPACED_SCRIPT_RE =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

const DOCUMENT_WORD_TOKEN_RE =
  /https?:\/\/[^\s"'<>()[\]{}]+|www\.[^\s"'<>()[\]{}]+|[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}|[$€£¥₹+]?\p{N}+(?:[.,:/-]\p{N}+)*%?|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}][\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\p{M}]*|[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:['’\-‐\u200C][\p{L}\p{N}][\p{L}\p{N}\p{M}]*)*/gu;

/**
 * Extract normalized word tokens following Google Docs / Microsoft Word rules:
 * - Hyphenated words ("well-known") = 1 word
 * - Apostrophe contractions ("don't") = 1 word
 * - Numbers, decimals, currencies, percentages ("2026", "42.50", "$19.99") = 1 word
 * - URLs and emails = 1 word
 * - Standalone emojis & punctuation are excluded
 * - Unspaced scripts (CJK/Thai/etc.) use Intl.Segmenter word boundaries
 */
export function tokenizeWords(text: string): string[] {
  if (!text || !text.trim()) return [];

  const matches = text.match(DOCUMENT_WORD_TOKEN_RE);
  if (!matches) return [];

  const hasSegmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl;
  const wordSegmenter = hasSegmenter ? new Intl.Segmenter(undefined, { granularity: 'word' }) : null;
  const words: string[] = [];

  for (const rawToken of matches) {
    let token = rawToken;
    if (/^(?:https?:\/\/|www\.)/i.test(token)) {
      token = token.replace(/[.,;:!?)\]"']+$/g, '');
      if (token) words.push(token);
      continue;
    }

    if (UNSPACED_SCRIPT_RE.test(token)) {
      if (wordSegmenter) {
        for (const seg of wordSegmenter.segment(token)) {
          if (seg.isWordLike) {
            words.push(seg.segment);
          }
        }
      } else {
        words.push(...Array.from(token));
      }
      continue;
    }

    words.push(token);
  }

  return words;
}

/**
 * Unicode-safe deterministic word count matching Google Docs / MS Word.
 */
export function countWords(text: string): number {
  return tokenizeWords(text).length;
}

/**
 * Measure Google SERP Title metrics (chars + Arial 20px pixels, ~580px desktop limit).
 */
export function measureTitleMetrics(
  title: string,
  customMeasurer?: TextMeasureFn
): SerpLengthMetrics {
  const safe = title || '';
  const characters = countCharacters(safe);
  const pixels = measureTextPixels(safe, SERP_TITLE_FONT, customMeasurer);
  const isWithinCharLimit = characters <= SERP_TITLE_MAX_CHARS;
  const isWithinPixelLimit = pixels <= SERP_TITLE_MAX_PX;

  let status: SerpLengthMetrics['status'] = 'optimal';
  if (characters === 0) {
    status = 'empty';
  } else if (!isWithinPixelLimit || !isWithinCharLimit) {
    status = 'truncated';
  } else if (characters < 30 && pixels < 280) {
    status = 'short';
  }

  return {
    characters,
    pixels,
    maxCharacters: SERP_TITLE_MAX_CHARS,
    maxPixels: SERP_TITLE_MAX_PX,
    percentOfPixelLimit: Math.min(100, Math.round((pixels / SERP_TITLE_MAX_PX) * 100)),
    isWithinCharLimit,
    isWithinPixelLimit,
    status,
  };
}

/**
 * Measure Google SERP Meta Description metrics (chars + Arial 14px pixels, ~920px desktop limit).
 */
export function measureDescriptionMetrics(
  description: string,
  customMeasurer?: TextMeasureFn
): SerpLengthMetrics {
  const safe = description || '';
  const characters = countCharacters(safe);
  const pixels = measureTextPixels(safe, SERP_DESC_FONT, customMeasurer);
  const isWithinCharLimit = characters <= SERP_DESC_MAX_CHARS;
  const isWithinPixelLimit = pixels <= SERP_DESC_MAX_PX;

  let status: SerpLengthMetrics['status'] = 'optimal';
  if (characters === 0) {
    status = 'empty';
  } else if (!isWithinPixelLimit || !isWithinCharLimit) {
    status = 'truncated';
  } else if (characters < 110 && pixels < 580) {
    status = 'short';
  }

  return {
    characters,
    pixels,
    maxCharacters: SERP_DESC_MAX_CHARS,
    maxPixels: SERP_DESC_MAX_PX,
    percentOfPixelLimit: Math.min(100, Math.round((pixels / SERP_DESC_MAX_PX) * 100)),
    isWithinCharLimit,
    isWithinPixelLimit,
    status,
  };
}

/**
 * Strictly enforce a max character cap at word boundaries where possible.
 */
export function enforceMaxTitleLength(raw: string, maxChars: number = SERP_TITLE_MAX_CHARS): string {
  const clean = (raw || '').trim().replace(/^["']|["']$/g, '').replace(/\s+/g, ' ');
  if (!clean) return '';
  const chars = Array.from(clean);
  if (chars.length <= maxChars) return clean;

  let sliced = chars.slice(0, maxChars).join('');
  const lastSpaceIndex = sliced.lastIndexOf(' ');
  if (lastSpaceIndex >= Math.floor(maxChars * 0.65)) {
    sliced = sliced.slice(0, lastSpaceIndex);
  }
  return sliced.replace(/[\s\-_:|(\[,]+$/, '').trim();
}

const SLUG_STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 'from', 'is', 'are',
]);

/**
 * Generate a clean, deterministic URL slug.
 * Strips emojis and diacritics, lowercases, replaces separators with hyphens, and optionally strips stop words.
 */
export function generateSlug(
  input: string,
  options: { removeStopWords?: boolean; maxLength?: number } = {}
): string {
  const { removeStopWords = false, maxLength = 80 } = options;
  if (!input || !input.trim()) return '';

  const stripped = input
    .replace(/\p{Extended_Pictographic}/gu, ' ')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();

  const rawTokens = stripped
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .split('-')
    .filter(Boolean);

  if (rawTokens.length === 0) return '';

  const filteredTokens = removeStopWords
    ? rawTokens.filter((t) => !SLUG_STOP_WORDS.has(t))
    : rawTokens;

  const finalTokens = filteredTokens.length > 0 ? filteredTokens : rawTokens;
  let slug = finalTokens.join('-');

  if (maxLength > 0 && slug.length > maxLength) {
    const parts: string[] = [];
    for (const part of finalTokens) {
      const next = parts.length === 0 ? part : `${parts.join('-')}-${part}`;
      if (next.length <= maxLength) {
        parts.push(part);
      } else {
        break;
      }
    }
    slug = parts.length > 0 ? parts.join('-') : slug.slice(0, maxLength).replace(/-+$/g, '');
  }

  return slug;
}

/**
 * Deterministic RFC-4180 CSV builder with formula-injection protection.
 */
export function escapeCsvCell(value: unknown): string {
  let str = String(value ?? '');
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildCsv(headers: string[], rows: Array<Array<unknown>>): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...dataLines].join('\n');
}

function inferCsvToolName(filename: string): string {
  const f = filename.toLowerCase();
  if (f.startsWith('generated-keywords-')) return 'keyword-generator';
  if (f.startsWith('keyword-explorer-')) return 'keyword-explorer';
  if (f.startsWith('keywords-')) return 'keyword-research';
  if (f.startsWith('serp-meta-')) return 'serp-snippet-preview';
  if (f.startsWith('image-alt-tags-')) return 'image-alt-text-generator';
  if (f.startsWith('schema-')) return 'schema-markup-generator';
  if (f.startsWith('content-audit-')) return 'content-audit';
  if (f.startsWith('content-outline-')) return 'content-outline-generator';
  if (f.startsWith('robots-txt-') || f.startsWith('sitemap-')) return 'robots-txt-sitemap-generator';
  return 'seo-tool';
}

export function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: Array<Array<unknown>>,
  toolName?: string
): void {
  if (typeof document === 'undefined') return;
  const csv = buildCsv(headers, rows);
  const finalFilename = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = finalFilename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  trackCsvExported(toolName || inferCsvToolName(finalFilename), finalFilename);
}
