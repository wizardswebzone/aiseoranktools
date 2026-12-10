import { describe, expect, it } from 'vitest';
import {
  analyzeCharacterStats,
  computeLineDiff,
  convertTextCase,
  generateInvisibleString,
  generateLoremIpsum,
  inspectAndCleanInvisible,
  isPalindrome,
  removeLineBreaks,
  reverseTextTransform,
  transformSmallText,
} from '../textToolsDeterministic';

describe('PART 6 Text Tools deterministic helpers', () => {
  it('generates, inspects, and cleans invisible characters', () => {
    const zwsp3 = generateInvisibleString('\u200B', 3);
    expect(zwsp3.length).toBe(3);

    const sample = `Hello${zwsp3}World\u3164!`;
    const inspection = inspectAndCleanInvisible(sample);
    expect(inspection.totalFound).toBe(4);
    expect(inspection.cleanedText).toBe('HelloWorld!');
    expect(inspection.breakdown.length).toBe(2);
  });

  it('converts cases cleanly across title, camel, snake, and kebab', () => {
    expect(convertTextCase('the guide to technical seo', 'title')).toBe('The Guide to Technical Seo');
    expect(convertTextCase('first sentence. second line!', 'sentence')).toBe('First sentence. Second line!');
    expect(convertTextCase('Technical SEO Audit', 'camel')).toBe('technicalSeoAudit');
    expect(convertTextCase('Technical SEO Audit', 'snake')).toBe('technical_seo_audit');
    expect(convertTextCase('Technical SEO Audit', 'kebab')).toBe('technical-seo-audit');
  });

  it('computes accurate LCS line diffs and similarity', () => {
    const a = 'alpha\nbeta\ngamma';
    const b = 'alpha\nbeta updated\ngamma\ndelta';
    const diff = computeLineDiff(a, b);
    expect(diff.unchangedCount).toBe(2);
    expect(diff.removedCount).toBe(1);
    expect(diff.addedCount).toBe(2);
    expect(diff.similarityPercent).toBe(40);
  });

  it('removes line breaks with all-join and paragraph preservation', () => {
    const text = 'line one\nline two\n\npara two a\npara two b';
    expect(removeLineBreaks(text, 'remove-all')).toBe('line one line two para two a para two b');
    expect(removeLineBreaks(text, 'keep-paragraphs')).toBe('line one line two\n\npara two a para two b');
    expect(removeLineBreaks(text, 'collapse-blank-lines')).toBe('line one\nline two\npara two a\npara two b');
  });

  it('generates Lorem Ipsum paragraphs, words, and HTML list items', () => {
    const paras = generateLoremIpsum({ unit: 'paragraphs', count: 2, wrapHtmlTags: true });
    expect(paras.startsWith('<p>Lorem ipsum dolor sit amet')).toBe(true);
    expect(paras.split('\n\n').length).toBe(2);

    const listHtml = generateLoremIpsum({ unit: 'list', count: 3, wrapHtmlTags: true });
    expect(listHtml).toContain('<ul>');
    expect(listHtml.match(/<li>/g)?.length).toBe(3);
  });

  it('transforms small text, reverses strings, and checks palindromes', () => {
    const caps = transformSmallText('Hello SEO', 'small-caps');
    expect(caps).toContain('ʜᴇʟʟᴏ');
    expect(transformSmallText('2nd', 'superscript')).toBe('²ⁿᵈ');

    expect(reverseTextTransform('one two three', 'words-order')).toBe('three two one');
    expect(reverseTextTransform('abc def', 'each-word')).toBe('cba fed');
    expect(isPalindrome('A man a plan a canal Panama')).toBe(true);
    expect(isPalindrome('Technical SEO')).toBe(false);
  });

  it('analyzes character counts, UTF-8 bytes, keywords, and platform limits', () => {
    const stats = analyzeCharacterStats('Technical SEO helps technical sites grow.\n\nTechnical audits matter.');
    expect(stats.words).toBe(9);
    expect(stats.paragraphs).toBe(2);
    expect(stats.lines).toBe(3);
    expect(stats.topKeywords[0]).toEqual({ word: 'technical', count: 3 });
    const titleBar = stats.platformLimits.find((p) => p.id === 'meta-title');
    expect(titleBar?.status).toBe('over');
  });
});
