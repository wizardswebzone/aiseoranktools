import { describe, it, expect } from 'vitest';
import {
  normalizeYouTubeTags,
  enforceYouTubeTitles,
  measureYouTubeDescription,
  normalizeYouTubeHashtags,
  enforceBlogTitles,
  enforceMetaDescriptions,
  fitMetaDescriptionToRange,
  buildFaqPageSchemaFromItems,
  groupQuestionKeywords,
  parseClusterKeywordsInput,
  normalizeKeywordClusters,
} from '../aiToolsDeterministic';

describe('aiToolsDeterministic', () => {
  describe('normalizeYouTubeTags', () => {
    it('deduplicates, strips #, caps at 30 tags, and keeps comma-separated length < 500 chars', () => {
      const raw = Array.from({ length: 40 }, (_, i) => `#video seo tag number ${i + 1} guide`);
      raw.push('Video SEO Tag Number 1 Guide'); // duplicate case-insensitive
      const res = normalizeYouTubeTags(raw, 30, 500);

      expect(res.tagCount).toBeLessThanOrEqual(30);
      expect(res.totalChars).toBeLessThan(500);
      expect(res.commaSeparated.length).toBeLessThan(500);
      expect(res.wasTrimmed).toBe(true);
      expect(res.tags.every((t) => !t.startsWith('#'))).toBe(true);
    });

    it('handles empty input and whitespace cleanly', () => {
      const res = normalizeYouTubeTags(['', '   ', '#']);
      expect(res.tags).toEqual([]);
      expect(res.totalChars).toBe(0);
      expect(res.commaSeparated).toBe('');
    });

    it('handles emojis and non-English characters accurately', () => {
      const res = normalizeYouTubeTags(['🚀 vidéo seo', 'tutoriel français', '日本語ガイド']);
      expect(res.tagCount).toBe(3);
      expect(res.totalChars).toBeLessThan(500);
    });
  });

  describe('enforceYouTubeTitles', () => {
    it('measures character counts and trims titles >= 70 chars down under 70', () => {
      const longTitle = 'How to Master Technical SEO and Schema Markup Structured Data Strategy Step by Step in 2026';
      const shortTitle = 'SEO Checklist: 7 Steps to Fix Crawl Errors';
      const res = enforceYouTubeTitles([longTitle, shortTitle], 'seo');

      expect(res.overLimitRawCount).toBe(1);
      expect(res.items).toHaveLength(2);
      expect(res.items[0].characters).toBeLessThan(70);
      expect(res.items[0].wasTrimmed).toBe(true);
      expect(res.items[1].characters).toBeLessThan(70);
      expect(res.items[1].wasTrimmed).toBe(false);
      expect(res.items[1].keywordNearStart).toBe(true);
    });

    it('caps at 10 titles and handles empty input', () => {
      const twelve = Array.from({ length: 12 }, (_, i) => `YouTube SEO Tips Part ${i + 1}`);
      expect(enforceYouTubeTitles(twelve, 'seo').items).toHaveLength(10);
      expect(enforceYouTubeTitles([], 'seo').items).toEqual([]);
    });
  });

  describe('measureYouTubeDescription', () => {
    it('calculates exact characters, words, lines, and hashtags', () => {
      const sample = 'Learn YouTube SEO.\n\n00:00 Intro\n\n#YouTubeSEO #VideoMarketing';
      const m = measureYouTubeDescription(sample);
      expect(m.words).toBeGreaterThan(5);
      expect(m.lines).toBe(5);
      expect(m.hashtagCount).toBe(2);
      expect(m.characters).toBe(sample.length);

      const empty = measureYouTubeDescription('   ');
      expect(empty.characters).toBe(0);
      expect(empty.words).toBe(0);
    });
  });

  describe('normalizeYouTubeHashtags', () => {
    it('adds #, removes spaces, deduplicates, and caps at 15', () => {
      const raw = Array.from({ length: 20 }, (_, i) => `youtube seo ${i + 1}`);
      raw.unshift('#YouTubeSeo1');
      const res = normalizeYouTubeHashtags(raw, 15);
      expect(res.count).toBe(15);
      expect(res.hashtags.every((h) => h.startsWith('#') && !h.includes(' '))).toBe(true);
    });
  });

  describe('enforceBlogTitles', () => {
    it('measures characters and pixels across styles up to 10 titles', () => {
      const items = enforceBlogTitles([
        { title: 'How to Build Internal Links Fast', style: 'how-to' },
        { title: '11 Content Audit Checks for 2026', style: 'list' },
        { title: 'Schema vs Microdata: Which Wins?' },
      ]);
      expect(items).toHaveLength(3);
      expect(items[0].style).toBe('how-to');
      expect(items[1].style).toBe('list');
      expect(items[2].style).toBe('comparison');
      expect(items[0].characters).toBe(32);
      expect(items[0].pixels).toBeGreaterThan(100);
    });
  });

  describe('enforceMetaDescriptions & fitMetaDescriptionToRange', () => {
    it('keeps descriptions within 140–155 chars, injects keyword if missing, and measures pixel width', () => {
      const shortDesc = 'Learn technical SEO basics quickly.';
      const longDesc =
        'Learn how to audit your technical SEO architecture, resolve crawl budget bottlenecks, fix duplicate canonicals, validate XML sitemaps, and organize internal links effectively across every template today.';
      const perfectDesc =
        'Audit technical SEO issues fast: inspect crawl directives, fix canonical tags, check XML sitemaps, and resolve broken links in your browser.';

      const fittedShort = fitMetaDescriptionToRange(shortDesc, 'technical SEO');
      expect(fittedShort.text.length).toBeGreaterThanOrEqual(140);
      expect(fittedShort.text.length).toBeLessThanOrEqual(155);

      const res = enforceMetaDescriptions([shortDesc, longDesc, perfectDesc], 'technical SEO', 5);
      expect(res.rawOutOfRangeCount).toBe(2);
      expect(res.items).toHaveLength(3);
      for (const item of res.items) {
        expect(item.characters).toBeGreaterThanOrEqual(140);
        expect(item.characters).toBeLessThanOrEqual(155);
        expect(item.includesKeyword).toBe(true);
        expect(item.pixels).toBeGreaterThan(400);
      }
    });
  });

  describe('buildFaqPageSchemaFromItems', () => {
    it('builds valid FAQPage Schema.org JSON-LD', () => {
      const built = buildFaqPageSchemaFromItems([
        { question: 'What is canonicalization?', answer: 'Choosing the primary URL for duplicate pages.' },
      ]);
      expect(built.isValid).toBe(true);
      expect(built.jsonLd['@context']).toBe('https://schema.org');
      expect(built.jsonLd['@type']).toBe('FAQPage');
    });
  });

  describe('groupQuestionKeywords', () => {
    it('groups questions accurately into who/what/why/how/can/vs buckets', () => {
      const grouped = groupQuestionKeywords([
        { question: 'Who uses schema markup?', intent: 'Informational' },
        { question: 'What is core web vitals?', intent: 'Informational' },
        { question: 'Why is HTTPS required?', intent: 'Informational' },
        { question: 'How do redirects affect crawl budget?', intent: 'Informational' },
        { question: 'Can AI crawlers read JSON-LD?', intent: 'Commercial' },
        { question: 'Yoast vs Rank Math SEO', intent: 'Commercial' },
      ]);
      expect(grouped.totalQuestions).toBe(6);
      expect(grouped.groups.who).toHaveLength(1);
      expect(grouped.groups.what).toHaveLength(1);
      expect(grouped.groups.why).toHaveLength(1);
      expect(grouped.groups.how).toHaveLength(1);
      expect(grouped.groups.can).toHaveLength(1);
      expect(grouped.groups.vs).toHaveLength(1);
    });
  });

  describe('parseClusterKeywordsInput & normalizeKeywordClusters', () => {
    it('deduplicates and caps pasted keywords at 200', () => {
      const lines = Array.from({ length: 240 }, (_, i) => `seo keyword ${i + 1}`);
      lines.unshift('SEO Keyword 1');
      const parsed = parseClusterKeywordsInput(lines.join('\n'), 200);
      expect(parsed.totalParsed).toBe(240);
      expect(parsed.keywords).toHaveLength(200);
      expect(parsed.wasTruncated).toBe(true);
      expect(parsed.truncatedCount).toBe(40);
    });

    it('assigns every allowed keyword without duplicates and produces valid slugs', () => {
      const allowed = ['best crm software', 'crm pricing', 'what is crm'];
      const clusters = normalizeKeywordClusters(
        [
          {
            clusterName: 'CRM Buying Guides',
            primaryIntent: 'Commercial',
            keywords: ['best crm software', 'nonexistent keyword'],
            targetPage: { title: 'Best CRM Software Compared' },
          },
          {
            clusterName: 'CRM Pricing',
            primaryIntent: 'Transactional',
            keywords: ['best crm software', 'crm pricing'],
            targetPage: { title: 'CRM Pricing Plans', slug: 'crm-pricing-plans' },
          },
        ],
        allowed
      );

      const allAssigned = clusters.flatMap((c) => c.keywords);
      expect(allAssigned.sort()).toEqual(allowed.sort());
      expect(clusters.every((c) => c.targetPage.slug.startsWith('/'))).toBe(true);
    });
  });
});
