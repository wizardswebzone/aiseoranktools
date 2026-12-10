export interface ParsedPageRangeResult {
  pages: number[];
  error?: string;
}

export interface ParsedSplitChunksResult {
  chunks: number[][];
  error?: string;
}

export interface WordParagraphBlock {
  text: string;
  isHeading: boolean;
  isList: boolean;
}

export interface PdfStyledRun {
  text: string;
  bold?: boolean;
  italics?: boolean;
}

export type PdfStructuredBlock =
  | {
      kind: 'heading';
      level: 1 | 2 | 3;
      runs: PdfStyledRun[];
    }
  | {
      kind: 'paragraph';
      runs: PdfStyledRun[];
    }
  | {
      kind: 'list-item';
      ordered: boolean;
      marker?: string;
      runs: PdfStyledRun[];
    }
  | {
      kind: 'table';
      rows: PdfStyledRun[][][];
    };

export interface ExtractedPdfPageText {
  pageNumber: number;
  text: string;
  blocks?: PdfStructuredBlock[];
}

export function parsePageSelection(input: string, totalPages: number): ParsedPageRangeResult {
  const maxPages = Math.max(0, Math.floor(totalPages));
  const raw = (input || '').trim();
  if (!raw) {
    return { pages: [] };
  }
  if (maxPages <= 0) {
    return { pages: [], error: 'PDF contains zero pages.' };
  }

  const chosen = new Set<number>();
  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  for (const part of parts) {
    const dashMatch = /^(\d+)\s*-\s*(\d+)$/.exec(part);
    if (dashMatch) {
      const start = Number(dashMatch[1]);
      const end = Number(dashMatch[2]);
      if (start < 1 || end < 1 || start > end || end > maxPages) {
        return {
          pages: [],
          error: `Invalid range "${part}". Valid pages are 1 to ${maxPages}.`,
        };
      }
      for (let p = start; p <= end; p++) chosen.add(p);
      continue;
    }

    const singleMatch = /^(\d+)$/.exec(part);
    if (singleMatch) {
      const num = Number(singleMatch[1]);
      if (num < 1 || num > maxPages) {
        return {
          pages: [],
          error: `Page "${part}" is out of range (1 to ${maxPages}).`,
        };
      }
      chosen.add(num);
      continue;
    }

    return {
      pages: [],
      error: `Invalid page syntax "${part}". Use numbers and ranges like "1-3, 5".`,
    };
  }

  return { pages: Array.from(chosen).sort((a, b) => a - b) };
}

export function parseSplitChunks(
  mode: 'every' | 'ranges',
  rangeExpr: string,
  totalPages: number
): ParsedSplitChunksResult {
  const maxPages = Math.max(0, Math.floor(totalPages));
  if (maxPages <= 0) {
    return { chunks: [], error: 'PDF contains zero pages.' };
  }

  if (mode === 'every') {
    const chunks: number[][] = [];
    for (let p = 1; p <= maxPages; p++) {
      chunks.push([p]);
    }
    return { chunks };
  }

  const raw = (rangeExpr || '').trim();
  if (!raw) {
    return { chunks: [], error: 'Enter at least one range (for example: 1-3, 4-6).' };
  }

  const tokens = raw
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
  const chunks: number[][] = [];

  for (const token of tokens) {
    const singleParsed = parsePageSelection(token, maxPages);
    if (singleParsed.error || singleParsed.pages.length === 0) {
      return {
        chunks: [],
        error: singleParsed.error || `Invalid split group "${token}".`,
      };
    }
    chunks.push(singleParsed.pages);
  }

  return { chunks };
}

export function computeRemainingPagesAfterDelete(
  totalPages: number,
  pagesToDelete: number[]
): { kept: number[]; error?: string } {
  const maxPages = Math.max(0, Math.floor(totalPages));
  if (maxPages <= 0) {
    return { kept: [], error: 'PDF contains zero pages.' };
  }
  const delSet = new Set(pagesToDelete.filter((p) => p >= 1 && p <= maxPages));
  const kept: number[] = [];
  for (let p = 1; p <= maxPages; p++) {
    if (!delSet.has(p)) kept.push(p);
  }
  if (kept.length === 0) {
    return { kept: [], error: 'At least 1 page must remain in the final PDF.' };
  }
  return { kept };
}

export function normalizeRotationDegrees(deg: number): 0 | 90 | 180 | 270 {
  const normalized = ((Math.round(deg) % 360) + 360) % 360;
  if (normalized === 90) return 90;
  if (normalized === 180) return 180;
  if (normalized === 270) return 270;
  return 0;
}

export function sanitizeTextForWinAnsi(text: string): string {
  return (text || '')
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u2022\u25CF\u25AA]/g, '*')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA1-\xFF]/g, '?');
}

export function parseDocxHtmlToBlocks(html: string): WordParagraphBlock[] {
  const cleanHtml = (html || '').trim();
  if (!cleanHtml) return [];

  const blocks: WordParagraphBlock[] = [];
  const blockRegex = /<(h[1-6]|p|li|blockquote)[^>]*>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;

  const decodeEntities = (raw: string) =>
    raw
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\r?\n+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();

  while ((match = blockRegex.exec(cleanHtml)) !== null) {
    const tag = match[1].toLowerCase();
    const text = sanitizeTextForWinAnsi(decodeEntities(match[2]));
    if (!text) continue;
    blocks.push({
      text,
      isHeading: tag.startsWith('h'),
      isList: tag === 'li',
    });
  }

  if (blocks.length === 0) {
    const fallback = sanitizeTextForWinAnsi(decodeEntities(cleanHtml));
    if (fallback) {
      blocks.push({ text: fallback, isHeading: false, isList: false });
    }
  }

  return blocks;
}
