/**
 * Deterministic text measurement and post-generation normalization helpers
 * for PART 5 AI Writing Tools. Kept DOM-free for Vitest & server sharing.
 */

import {
  countCharacters,
  countCharactersNoSpaces,
  countWords as countDocumentWords,
} from './serpMetrics';

export interface TextMetrics {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  readingTimeSeconds: number;
  avgSentenceLength: number;
}

export function countWords(text: string): number {
  return countDocumentWords(text);
}

export function countSentences(text: string): number {
  const cleaned = (text || '').trim();
  if (!cleaned) return 0;
  const parts = cleaned
    .split(/(?<=[.!?])\s+|\r?\n+/)
    .map((s) => s.trim())
    .filter((s) => /[a-zA-Z0-9\p{L}]/u.test(s));
  return Math.max(parts.length, 1);
}

export function countParagraphs(text: string): number {
  const cleaned = (text || '').trim();
  if (!cleaned) return 0;
  return cleaned.split(/\n\s*\n+/).filter((p) => p.trim().length > 0).length;
}

export function measureTextMetrics(text: string): TextMetrics {
  const raw = text || '';
  const words = countWords(raw);
  const characters = countCharacters(raw);
  const charactersNoSpaces = countCharactersNoSpaces(raw);
  const sentences = countSentences(raw);
  const paragraphs = countParagraphs(raw);
  const readingTimeSeconds = words > 0 ? Math.max(1, Math.round((words / 238) * 60)) : 0;
  const avgSentenceLength = words > 0 && sentences > 0 ? Math.round((words / sentences) * 10) / 10 : 0;

  return {
    words,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    readingTimeSeconds,
    avgSentenceLength,
  };
}

export interface SummaryCompressionStats {
  originalWords: number;
  summaryWords: number;
  reductionPercent: number;
  minutesSaved: number;
}

export function computeSummaryCompression(
  originalText: string,
  summaryText: string
): SummaryCompressionStats {
  const originalWords = countWords(originalText);
  const summaryWords = countWords(summaryText);
  const reductionPercent =
    originalWords > 0
      ? Math.max(0, Math.min(99.9, Math.round(((originalWords - summaryWords) / originalWords) * 1000) / 10))
      : 0;
  const rawMinSaved = Math.max(0, (originalWords - summaryWords) / 238);
  const minutesSaved = Math.round(rawMinSaved * 10) / 10;

  return {
    originalWords,
    summaryWords,
    reductionPercent,
    minutesSaved,
  };
}

export function countKeywordMatches(text: string, keyword: string): number {
  const cleanKw = (keyword || '').trim().toLowerCase();
  if (!cleanKw || !text) return 0;
  const escaped = cleanKw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?:^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`, 'gi');
  const matches = text.toLowerCase().match(re);
  return matches ? matches.length : 0;
}

export type SentenceOriginClass = 'ai-pattern' | 'mixed' | 'human-like';

export interface DetectorSentenceItem {
  text: string;
  classification: SentenceOriginClass;
  reason: string;
}

export type DetectorVerdict =
  | 'Likely Human-Written'
  | 'Mixed / AI-Assisted'
  | 'Likely AI-Generated';

export interface NormalizedDetectorResult {
  aiProbability: number;
  humanProbability: number;
  verdict: DetectorVerdict;
  summary: string;
  signals: string[];
  sentences: DetectorSentenceItem[];
  metrics: TextMetrics;
}

export function clampPercent(val: number): number {
  if (!Number.isFinite(val)) return 50;
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function deriveDetectorVerdict(aiProbability: number): DetectorVerdict {
  if (aiProbability >= 65) return 'Likely AI-Generated';
  if (aiProbability >= 35) return 'Mixed / AI-Assisted';
  return 'Likely Human-Written';
}

export function normalizeAiDetectorResult(
  raw: {
    aiProbability: number;
    summary: string;
    signals: string[];
    sentences: Array<{ text: string; classification: string; reason: string }>;
  },
  sourceText: string
): NormalizedDetectorResult {
  const aiProbability = clampPercent(raw.aiProbability);
  const humanProbability = 100 - aiProbability;
  const verdict = deriveDetectorVerdict(aiProbability);

  const normalizedSentences: DetectorSentenceItem[] = (raw.sentences || [])
    .map((s) => {
      const cls: SentenceOriginClass =
        s.classification === 'ai-pattern' || s.classification === 'human-like'
          ? s.classification
          : 'mixed';
      return {
        text: (s.text || '').trim(),
        classification: cls,
        reason: (s.reason || '').trim(),
      };
    })
    .filter((s) => s.text.length > 0)
    .slice(0, 40);

  return {
    aiProbability,
    humanProbability,
    verdict,
    summary: (raw.summary || '').trim(),
    signals: (raw.signals || []).map((s) => s.trim()).filter(Boolean).slice(0, 8),
    sentences: normalizedSentences,
    metrics: measureTextMetrics(sourceText),
  };
}

export type GrammarIssueCategory = 'Grammar' | 'Spelling' | 'Punctuation' | 'Clarity' | 'Style';

export interface GrammarIssueItem {
  original: string;
  suggestion: string;
  category: GrammarIssueCategory;
  explanation: string;
}

export interface NormalizedGrammarReport {
  correctedText: string;
  issues: GrammarIssueItem[];
  counts: Record<GrammarIssueCategory, number>;
  totalIssues: number;
  metrics: TextMetrics;
}

export function normalizeGrammarReport(
  raw: {
    correctedText: string;
    issues: Array<{
      original: string;
      suggestion: string;
      category: string;
      explanation: string;
    }>;
  },
  correctedFallbackSource: string
): NormalizedGrammarReport {
  const validCategories: GrammarIssueCategory[] = [
    'Grammar',
    'Spelling',
    'Punctuation',
    'Clarity',
    'Style',
  ];

  const issues: GrammarIssueItem[] = (raw.issues || [])
    .map((item) => {
      const matchedCat =
        validCategories.find((c) => c.toLowerCase() === (item.category || '').toLowerCase()) ||
        'Grammar';
      return {
        original: (item.original || '').trim(),
        suggestion: (item.suggestion || '').trim(),
        category: matchedCat,
        explanation: (item.explanation || '').trim(),
      };
    })
    .filter((i) => i.original.length > 0 && i.suggestion.length > 0 && i.original !== i.suggestion)
    .slice(0, 35);

  const counts: Record<GrammarIssueCategory, number> = {
    Grammar: 0,
    Spelling: 0,
    Punctuation: 0,
    Clarity: 0,
    Style: 0,
  };
  for (const issue of issues) {
    counts[issue.category]++;
  }

  const finalCorrected = (raw.correctedText || correctedFallbackSource).trim();
  return {
    correctedText: finalCorrected,
    issues,
    counts,
    totalIssues: issues.length,
    metrics: measureTextMetrics(finalCorrected),
  };
}

export interface EssaySectionItem {
  heading: string;
  content: string;
}

export function assembleEssayText(
  title: string,
  thesis: string,
  sections: EssaySectionItem[]
): string {
  const lines: string[] = [];
  if (title.trim()) {
    lines.push(title.trim(), '');
  }
  if (thesis.trim()) {
    lines.push(`Thesis Statement: ${thesis.trim()}`, '');
  }
  for (const sec of sections) {
    if (sec.heading.trim()) {
      lines.push(sec.heading.trim());
    }
    if (sec.content.trim()) {
      lines.push(sec.content.trim(), '');
    }
  }
  return lines.join('\n').trim();
}
