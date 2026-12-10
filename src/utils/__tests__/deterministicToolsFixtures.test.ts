import { describe, expect, it } from 'vitest';
import {
  CANONICAL_FIXTURES,
  CASE_CONVERTER_FIXTURES,
  HEADING_CHECKER_FIXTURES,
  HREFLANG_FIXTURES,
  KEYWORD_DENSITY_FIXTURES,
  META_TAG_FIXTURES,
  REDIRECT_FIXTURES,
  REMOVE_LINE_BREAKS_FIXTURES,
  REVERSE_TEXT_FIXTURES,
  ROBOTS_TESTER_FIXTURES,
  SLUG_FIXTURES,
  TEXT_COMPARE_FIXTURES,
  TITLE_META_PIXEL_FIXTURES,
  UTM_BUILDER_FIXTURES,
} from '../../../tests/fixtures/deterministicToolsFixtures';
import {
  computeLineDiff,
  convertTextCase,
  removeLineBreaks,
  reverseTextTransform,
} from '../textToolsDeterministic';
import {
  analyzeKeywordDensity,
  testRobotsRule,
} from '../seoDeterministic';
import {
  buildUtmUrl,
  checkTitleAndMetaLengths,
  generateCanonicalTag,
  generateHreflangOutput,
  generateMetaTagsHtml,
  generateRedirectRules,
  inspectHtmlHeadingStructure,
  transliterateToSlug,
} from '../seoToolsDeterministic';

describe('Deterministic SEO & Text Tools Fixture Suites (>= 15 cases each)', () => {
  describe('1. Case Converter (15 cases)', () => {
    it.each(CASE_CONVERTER_FIXTURES)('$id ($mode)', (tc) => {
      expect(convertTextCase(tc.input, tc.mode)).toBe(tc.expected);
    });
  });

  describe('2. Reverse Text (15 cases)', () => {
    it.each(REVERSE_TEXT_FIXTURES)('$id ($mode)', (tc) => {
      expect(reverseTextTransform(tc.input, tc.mode)).toBe(tc.expected);
    });
  });

  describe('3. Remove Line Breaks (15 cases)', () => {
    it.each(REMOVE_LINE_BREAKS_FIXTURES)('$id ($mode)', (tc) => {
      expect(
        removeLineBreaks(tc.input, tc.mode, tc.separator ?? ' ', tc.trimEachLine ?? true)
      ).toBe(tc.expected);
    });
  });

  describe('4. Text Compare (15 cases)', () => {
    it.each(TEXT_COMPARE_FIXTURES)('$id', (tc) => {
      const res = computeLineDiff(tc.left, tc.right, tc.options);
      expect(res.addedCount).toBe(tc.expected.addedCount);
      expect(res.removedCount).toBe(tc.expected.removedCount);
      expect(res.unchangedCount).toBe(tc.expected.unchangedCount);
      expect(res.similarityPercent).toBe(tc.expected.similarityPercent);
    });
  });

  describe('5. URL Slug Generator (15 cases)', () => {
    it.each(SLUG_FIXTURES)('$id', (tc) => {
      expect(transliterateToSlug(tc.input, tc.options)).toBe(tc.expected);
    });
  });

  describe('6. UTM Builder (15 cases)', () => {
    it.each(UTM_BUILDER_FIXTURES)('$id', (tc) => {
      const res = buildUtmUrl(tc.input);
      expect(res.finalUrl).toBe(tc.expectedFinalUrl);
      expect(res.isValid).toBe(tc.expectedIsValid);
      if (tc.expectedWarningSubstring) {
        expect(res.warnings.some((w) => w.includes(tc.expectedWarningSubstring!))).toBe(true);
      }
    });
  });

  describe('7. Redirect Generator (15 cases)', () => {
    it.each(REDIRECT_FIXTURES)('$id ($platform)', (tc) => {
      const res = generateRedirectRules(tc.rules, tc.platform);
      expect(res.validCount).toBe(tc.expectedValidCount);
      expect(res.warnings.length).toBe(tc.expectedWarningCount);
      for (const snip of tc.expectedCodeContains) {
        expect(res.code).toContain(snip);
      }
    });
  });

  describe('8. Hreflang Generator (15 cases)', () => {
    it.each(HREFLANG_FIXTURES)('$id', (tc) => {
      const res = generateHreflangOutput(tc.rows, tc.xDefaultUrl, tc.currentPageUrl);
      expect(res.isValid).toBe(tc.expectedValid);
      expect(res.normalizedEntries).toHaveLength(tc.expectedEntryCount);
      if (tc.expectedHtmlContains) {
        expect(res.htmlTags).toContain(tc.expectedHtmlContains);
      }
      if (tc.expectedErrorSubstring) {
        expect(res.issues.some((i) => i.message.includes(tc.expectedErrorSubstring!))).toBe(true);
      }
    });
  });

  describe('9. Canonical Tag Generator (15 cases)', () => {
    it.each(CANONICAL_FIXTURES)('$id', (tc) => {
      const res = generateCanonicalTag(tc.canonicalUrl, tc.inspectedUrl);
      expect(res.isValid).toBe(tc.expectedValid);
      expect(res.cleanedUrl).toBe(tc.expectedCleanedUrl);
      expect(res.htmlTag).toBe(tc.expectedHtmlTag);
      if (tc.expectedIssueSubstring) {
        expect(res.issues.some((i) => i.message.includes(tc.expectedIssueSubstring!))).toBe(true);
      }
    });
  });

  describe('10. Meta Tag Generator (15 cases)', () => {
    it.each(META_TAG_FIXTURES)('$id', (tc) => {
      const res = generateMetaTagsHtml(tc.input);
      for (const frag of tc.expectedContains) {
        expect(res.html).toContain(frag);
      }
      if (tc.expectedWarningSubstring) {
        expect(res.warnings.some((w) => w.includes(tc.expectedWarningSubstring!))).toBe(true);
      }
    });
  });

  describe('11. Robots.txt Tester (16 cases — Google longest-match * and $)', () => {
    it.each(ROBOTS_TESTER_FIXTURES)('$id', (tc) => {
      const res = testRobotsRule(tc.robotsTxt, tc.url, tc.userAgent);
      expect(res.allowed).toBe(tc.expectedAllowed);
      expect(res.matchedRule).toBe(tc.expectedMatchedRule);
    });
  });

  describe('12. Keyword Density Checker (15 cases)', () => {
    it.each(KEYWORD_DENSITY_FIXTURES)('$id', (tc) => {
      const res = analyzeKeywordDensity(tc.text, tc.target);
      expect(res.totalWords).toBe(tc.expectedTotalWords);
      expect(res.target?.count).toBe(tc.expectedTargetCount);
      expect(res.target?.percentage).toBe(tc.expectedPercentage);
      expect(res.target?.status).toBe(tc.expectedStatus);
    });
  });

  describe('13. Heading Checker (15 cases)', () => {
    it.each(HEADING_CHECKER_FIXTURES)('$id', (tc) => {
      const res = inspectHtmlHeadingStructure(tc.html);
      expect(res.isValid).toBe(tc.expectedValid);
      expect(res.totalHeadings).toBe(tc.expectedTotalHeadings);
      if (tc.expectedCounts) {
        for (const [lvl, count] of Object.entries(tc.expectedCounts)) {
          expect(res.counts[Number(lvl) as 1 | 2 | 3 | 4 | 5 | 6]).toBe(count);
        }
      }
      for (const code of tc.expectedIssueCodes) {
        expect(res.issues.some((i) => i.code === code)).toBe(true);
      }
    });
  });

  describe('14. Title & Meta Pixel Width Checker (15 cases)', () => {
    it.each(TITLE_META_PIXEL_FIXTURES)('$id', (tc) => {
      const res = checkTitleAndMetaLengths(tc.title, tc.description);
      expect(res.title.status).toBe(tc.expectedTitleStatus);
      expect(res.description.status).toBe(tc.expectedDescStatus);
      expect(res.title.desktopTruncated).toBe(tc.expectedTitleDesktopTruncated);
      expect(res.description.desktopTruncated).toBe(tc.expectedDescDesktopTruncated);
    });
  });
});
