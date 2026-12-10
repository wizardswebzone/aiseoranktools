import { describe, expect, it } from 'vitest';
import {
  assembleEssayText,
  computeSummaryCompression,
  countKeywordMatches,
  deriveDetectorVerdict,
  measureTextMetrics,
  normalizeAiDetectorResult,
  normalizeGrammarReport,
} from '../aiWritingDeterministic';

describe('aiWritingDeterministic utilities', () => {
  it('measures words, sentences, paragraphs, and reading time accurately', () => {
    const sample =
      'First sentence has five words. Second sentence ends here!\n\nThird paragraph has four words.';
    const m = measureTextMetrics(sample);
    expect(m.words).toBe(14);
    expect(m.sentences).toBe(3);
    expect(m.paragraphs).toBe(2);
    expect(m.characters).toBe(sample.length);
    expect(m.charactersNoSpaces).toBe(sample.replace(/\s+/g, '').length);
    expect(m.readingTimeSeconds).toBeGreaterThanOrEqual(1);
    expect(m.avgSentenceLength).toBe(4.7);
  });

  it('computes summary compression ratio and minutes saved cleanly', () => {
    const orig = Array(200).fill('word').join(' ');
    const sum = Array(50).fill('word').join(' ');
    const stats = computeSummaryCompression(orig, sum);
    expect(stats.originalWords).toBe(200);
    expect(stats.summaryWords).toBe(50);
    expect(stats.reductionPercent).toBe(75);
    expect(stats.minutesSaved).toBe(0.6);
  });

  it('clamps AI probability and maintains exact 100% complementary human score', () => {
    const normalized = normalizeAiDetectorResult(
      {
        aiProbability: 124,
        summary: '  Strong uniform transitions detected.  ',
        signals: [' Uniform cadence ', '', 'Generic openings'],
        sentences: [
          { text: 'In today digital world...', classification: 'ai-pattern', reason: 'Cliché' },
          { text: 'I tested this personally.', classification: 'human-like', reason: 'First-person' },
        ],
      },
      'In today digital world... I tested this personally.'
    );
    expect(normalized.aiProbability).toBe(100);
    expect(normalized.humanProbability).toBe(0);
    expect(normalized.verdict).toBe('Likely AI-Generated');
    expect(deriveDetectorVerdict(50)).toBe('Mixed / AI-Assisted');
    expect(deriveDetectorVerdict(15)).toBe('Likely Human-Written');
    expect(normalized.signals).toEqual(['Uniform cadence', 'Generic openings']);
    expect(normalized.sentences).toHaveLength(2);
  });

  it('filters identical no-op grammar corrections and tallies categories cleanly', () => {
    const report = normalizeGrammarReport(
      {
        correctedText: 'We went to the store yesterday.',
        issues: [
          {
            original: 'goed',
            suggestion: 'went',
            category: 'Grammar',
            explanation: 'Irregular past tense.',
          },
          {
            original: 'store',
            suggestion: 'store',
            category: 'Spelling',
            explanation: 'No-op should be excluded.',
          },
          {
            original: 'yesterdy',
            suggestion: 'yesterday',
            category: 'Spelling',
            explanation: 'Spelling correction.',
          },
        ],
      },
      'fallback'
    );

    expect(report.totalIssues).toBe(2);
    expect(report.counts.Grammar).toBe(1);
    expect(report.counts.Spelling).toBe(1);
    expect(report.counts.Clarity).toBe(0);
  });

  it('counts target keyword matches without partial substring false positives', () => {
    const text = 'Technical SEO audits improve SEO performance, while other topics vary.';
    expect(countKeywordMatches(text, 'SEO')).toBe(2);
    expect(countKeywordMatches(text, 'technical seo')).toBe(1);
    expect(countKeywordMatches(text, '')).toBe(0);
  });

  it('assembles structured essay sections cleanly into copyable plain text', () => {
    const assembled = assembleEssayText('Urban Transit Policy', 'Bus lanes save hours.', [
      { heading: 'Introduction', content: 'Cities grow rapidly.' },
      { heading: 'Conclusion', content: 'Dedicated lanes matter.' },
    ]);
    expect(assembled).toContain('Urban Transit Policy');
    expect(assembled).toContain('Thesis Statement: Bus lanes save hours.');
    expect(assembled).toContain('Introduction\nCities grow rapidly.');
    expect(assembled).toContain('Conclusion\nDedicated lanes matter.');
  });
});
