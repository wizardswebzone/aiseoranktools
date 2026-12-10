import { describe, it, expect } from 'vitest';
import {
  countCharacters,
  countCharactersNoSpaces,
  tokenizeWords,
  countWords,
  measureTextPixels,
  measureTitleMetrics,
  measureDescriptionMetrics,
  enforceMaxTitleLength,
  generateSlug,
  generateRobotsTxt,
  testRobotsRule,
  generateSitemapXml,
  validateJsonLdSyntax,
  analyzeKeywordDensity,
  computeContentAudit,
  analyzeHeadingStructure,
  escapeCsvCell,
  buildCsv,
} from '../seoDeterministic';

describe('countCharacters & countCharactersNoSpaces (10+ cases)', () => {
  it('1. handles empty string', () => {
    expect(countCharacters('')).toBe(0);
    expect(countCharactersNoSpaces('')).toBe(0);
  });

  it('2. counts whitespace-only string accurately', () => {
    expect(countCharacters('   \t\n ')).toBe(6);
    expect(countCharactersNoSpaces('   \t\n ')).toBe(0);
  });

  it('3. counts standard ASCII text and excludes spaces', () => {
    expect(countCharacters('Hello SEO')).toBe(9);
    expect(countCharactersNoSpaces('Hello SEO')).toBe(8);
  });

  it('4. treats single-codepoint emojis as 1 grapheme each', () => {
    expect(countCharacters('🚀🔥')).toBe(2);
    expect(countCharactersNoSpaces('SEO 🚀 2026')).toBe(8);
  });

  it('5. treats ZWJ family emoji as 1 grapheme character', () => {
    expect(countCharacters('👨‍👩‍👧‍👦')).toBe(1);
  });

  it('6. handles skin-tone modifier emojis cleanly', () => {
    expect(countCharacters('👍🏽')).toBe(1);
  });

  it('7. counts precomposed & decomposed non-English diacritics as single characters', () => {
    expect(countCharacters('café')).toBe(4);
    expect(countCharacters('cafe\u0301')).toBe(4);
  });

  it('8. counts Japanese CJK text accurately', () => {
    expect(countCharacters('日本語テスト')).toBe(6);
  });

  it('9. counts Arabic text without inflating combining marks', () => {
    expect(countCharacters('مرحبا')).toBe(5);
  });

  it('10. handles very long 12,000-character input quickly and accurately', () => {
    const longText = 'a'.repeat(12000);
    expect(countCharacters(longText)).toBe(12000);
    expect(countCharactersNoSpaces(longText)).toBe(12000);
  });
});

describe('countWords & tokenizeWords (10+ cases)', () => {
  it('1. returns 0 for empty string', () => {
    expect(countWords('')).toBe(0);
    expect(tokenizeWords('')).toEqual([]);
  });

  it('2. returns 0 for whitespace and punctuation only', () => {
    expect(countWords('   ... --- !!!  ')).toBe(0);
  });

  it('3. counts simple English sentence', () => {
    expect(countWords('The quick brown fox jumps')).toBe(5);
  });

  it('4. preserves hyphenated/apostrophe contractions cleanly', () => {
    const words = tokenizeWords("It's an on-page SEO checklist");
    expect(words.length).toBeGreaterThanOrEqual(5);
    expect(countWords("We don't stuff keywords")).toBe(4);
  });

  it('5. counts 0 words for emojis-only input', () => {
    expect(countWords('🚀 🔥 🎉 💡')).toBe(0);
  });

  it('6. counts real words when mixed with emojis', () => {
    expect(countWords('SEO 🚀 guide 2026 🔥')).toBe(3);
  });

  it('7. handles French non-English accented words', () => {
    expect(countWords('Optimisation café München crème')).toBe(4);
  });

  it('8. handles Arabic non-English sentence', () => {
    expect(countWords('تحسين محركات البحث للمواقع')).toBe(4);
  });

  it('9. handles Cyrillic text accurately', () => {
    expect(countWords('поисковая оптимизация сайта')).toBe(3);
  });

  it('10. handles Japanese / CJK text', () => {
    expect(countWords('SEO対策 キーワード')).toBeGreaterThanOrEqual(2);
  });

  it('11. counts very long 2,500-word document accurately', () => {
    const longDoc = Array(2500).fill('keyword').join(' ');
    expect(countWords(longDoc)).toBe(2500);
  });
});

describe('measureTitleMetrics & measureDescriptionMetrics (12 cases)', () => {
  it('1. handles empty title and description', () => {
    const tm = measureTitleMetrics('');
    const dm = measureDescriptionMetrics('');
    expect(tm.characters).toBe(0);
    expect(tm.pixels).toBe(0);
    expect(tm.status).toBe('empty');
    expect(dm.status).toBe('empty');
  });

  it('2. marks short title (<30 chars) as short and within limits', () => {
    const tm = measureTitleMetrics('Free SEO Tool');
    expect(tm.characters).toBe(13);
    expect(tm.isWithinCharLimit).toBe(true);
    expect(tm.isWithinPixelLimit).toBe(true);
    expect(tm.status).toBe('short');
  });

  it('3. marks optimal 55-char standard title as optimal within 60 chars and 580px', () => {
    const tm = measureTitleMetrics('How to Rank on Google: Complete 2026 SEO Strategy Guide');
    expect(tm.characters).toBe(55);
    expect(tm.isWithinCharLimit).toBe(true);
    expect(tm.isWithinPixelLimit).toBe(true);
    expect(tm.pixels).toBeGreaterThan(350);
    expect(tm.pixels).toBeLessThanOrEqual(580);
    expect(tm.status).toBe('optimal');
  });

  it('4. narrow characters (iii) take fewer pixels than wide characters (WWW)', () => {
    const narrow = measureTitleMetrics('i'.repeat(40));
    const wide = measureTitleMetrics('W'.repeat(40));
    expect(narrow.characters).toBe(40);
    expect(wide.characters).toBe(40);
    expect(narrow.pixels).toBeLessThan(300);
    expect(wide.pixels).toBeGreaterThan(580);
    expect(narrow.isWithinPixelLimit).toBe(true);
    expect(wide.isWithinPixelLimit).toBe(false);
    expect(wide.status).toBe('truncated');
  });

  it('5. flags >60 character title as truncated', () => {
    const tm = measureTitleMetrics('This is an excessively long SEO title tag that will certainly exceed sixty chars');
    expect(tm.isWithinCharLimit).toBe(false);
    expect(tm.status).toBe('truncated');
  });

  it('6. handles emojis in title pixels without undercounting', () => {
    const plain = measureTitleMetrics('Best SEO Tools');
    const withEmojis = measureTitleMetrics('Best SEO Tools 🚀🔥');
    expect(withEmojis.pixels).toBeGreaterThan(plain.pixels);
    expect(withEmojis.characters).toBe(17);
  });

  it('7. handles non-English title text cleanly', () => {
    const tm = measureTitleMetrics('Guía completa de SEO técnico y posicionamiento web 2026');
    expect(tm.characters).toBe(55);
    expect(tm.isWithinCharLimit).toBe(true);
  });

  it('8. marks optimal 144-char description within 920px', () => {
    const dm = measureDescriptionMetrics(
      'Learn practical technical SEO tips, keyword research methods, and structured data workflows designed to improve website crawlability and clicks.'
    );
    expect(dm.characters).toBe(144);
    expect(dm.isWithinCharLimit).toBe(true);
    expect(dm.isWithinPixelLimit).toBe(true);
    expect(dm.status).toBe('optimal');
  });

  it('9. flags >158 character or >920px description as truncated', () => {
    const dm = measureDescriptionMetrics('Wide SEO description '.repeat(12));
    expect(dm.isWithinCharLimit).toBe(false);
    expect(dm.isWithinPixelLimit).toBe(false);
    expect(dm.status).toBe('truncated');
  });

  it('10. honors injected Canvas measureText function (Arial 20px / 14px)', () => {
    const calls: string[] = [];
    const mockMeasurer = (text: string, font: string) => {
      calls.push(font);
      return text.length * (font.includes('20px') ? 12 : 8);
    };
    const tm = measureTitleMetrics('Short Title', mockMeasurer);
    const dm = measureDescriptionMetrics('Desc', mockMeasurer);
    expect(calls).toEqual(['20px Arial', '14px Arial']);
    expect(tm.pixels).toBe(132);
    expect(dm.pixels).toBe(32);
    expect(measureTextPixels('', '20px Arial', mockMeasurer)).toBe(0);
  });

  it('11. handles very long 2,000-character title & description safely', () => {
    const veryLong = 'keyword '.repeat(250);
    const tm = measureTitleMetrics(veryLong);
    const dm = measureDescriptionMetrics(veryLong);
    expect(tm.percentOfPixelLimit).toBe(100);
    expect(dm.percentOfPixelLimit).toBe(100);
    expect(tm.status).toBe('truncated');
    expect(dm.status).toBe('truncated');
  });

  it('12. enforceMaxTitleLength trims cleanly at word boundaries <= 60 chars', () => {
    const enforced = enforceMaxTitleLength(
      'How to Build an Organic Search Strategy That Scales Effortlessly Across Multiple Countries',
      60
    );
    expect(enforced.length).toBeLessThanOrEqual(60);
    expect(enforced.endsWith(' ')).toBe(false);
    expect(enforceMaxTitleLength('')).toBe('');
  });
});

describe('generateSlug (10+ cases)', () => {
  it('1. returns empty string for empty input', () => {
    expect(generateSlug('')).toBe('');
  });

  it('2. returns empty string for whitespace only', () => {
    expect(generateSlug('   \t\n  ')).toBe('');
  });

  it('3. returns empty string for punctuation only', () => {
    expect(generateSlug('!!! ??? --- @@@')).toBe('');
  });

  it('4. normalizes standard title case and punctuation', () => {
    expect(generateSlug('Best Web Hosting 2026: Complete Guide!')).toBe('best-web-hosting-2026-complete-guide');
  });

  it('5. strips emojis cleanly while preserving surrounding words', () => {
    expect(generateSlug('🚀 Best SEO Tools 🔥 for Beginners 💡')).toBe('best-seo-tools-for-beginners');
  });

  it('6. normalizes non-English accented Latin characters (NFD folding)', () => {
    expect(generateSlug('Café à la crème & München')).toBe('cafe-a-la-creme-munchen');
  });

  it('7. preserves non-Latin Unicode scripts like Arabic cleanly', () => {
    expect(generateSlug('دليل تحسين محركات البحث SEO')).toBe('دليل-تحسين-محركات-البحث-seo');
  });

  it('8. optionally removes English stop words when configured', () => {
    expect(generateSlug('How to Rank on the First Page of Google', { removeStopWords: true })).toBe(
      'how-rank-first-page-google'
    );
  });

  it('9. falls back gracefully if every word is a stop word', () => {
    expect(generateSlug('the and of', { removeStopWords: true })).toBe('the-and-of');
  });

  it('10. truncates very long titles cleanly at word boundary within maxLength', () => {
    const longInput = Array(50).fill('longtail').join(' ');
    const slug = generateSlug(longInput, { maxLength: 60 });
    expect(slug.length).toBeLessThanOrEqual(60);
    expect(slug.endsWith('-')).toBe(false);
  });
});

describe('generateRobotsTxt & testRobotsRule (12 cases)', () => {
  const sampleRobots = generateRobotsTxt({
    siteUrl: 'https://sample-site.example/',
    allowAdminAjax: true,
    protectWooCommerce: true,
    blockSearchQueries: true,
    protectWpIncludes: true,
    sitemapFilename: 'sitemap.xml',
  });

  it('1. strips trailing slash from base URL and outputs normalized Sitemap', () => {
    expect(sampleRobots).toContain('Sitemap: https://sample-site.example/sitemap.xml');
    expect(sampleRobots).not.toContain('.example//sitemap.xml');
  });

  it('2. defaults empty siteUrl cleanly to https://example.com', () => {
    const txt = generateRobotsTxt({ siteUrl: '' });
    expect(txt).toContain('Sitemap: https://example.com/sitemap.xml');
  });

  it('3. handles empty robots.txt input by allowing all paths', () => {
    const res = testRobotsRule('', '/blog/post-1', 'Googlebot');
    expect(res.allowed).toBe(true);
  });

  it('4. always allows /robots.txt itself', () => {
    const strict = 'User-agent: *\nDisallow: /\n';
    expect(testRobotsRule(strict, '/robots.txt', 'Googlebot').allowed).toBe(true);
  });

  it('5. blocks disallowed /admin/ directory', () => {
    const res = testRobotsRule(sampleRobots, '/admin/settings', 'Googlebot');
    expect(res.allowed).toBe(false);
    expect(res.matchedRule).toBe('Disallow: /admin/');
  });

  it('6. longest Allow rule overrides shorter Disallow rule (admin-ajax exception)', () => {
    const res = testRobotsRule(sampleRobots, '/wp-admin/admin-ajax.php', 'Googlebot');
    expect(res.allowed).toBe(true);
    expect(res.matchedRule).toBe('Allow: /wp-admin/admin-ajax.php');
  });

  it('7. blocks internal search query parameter URLs including full domain input', () => {
    const res = testRobotsRule(sampleRobots, 'https://sample-site.example/?s=keyword-research', 'Googlebot');
    expect(res.allowed).toBe(false);
  });

  it('8. specific User-agent group overrides wildcard group', () => {
    const txt = 'User-agent: *\nDisallow: /private/\n\nUser-agent: Googlebot\nAllow: /private/\nDisallow: /secret/\n';
    expect(testRobotsRule(txt, '/private/report', 'Googlebot').allowed).toBe(true);
    expect(testRobotsRule(txt, '/private/report', 'Bingbot').allowed).toBe(false);
  });

  it('9. supports wildcard (*) and end-anchor ($) patterns', () => {
    const txt = 'User-agent: *\nDisallow: /*.pdf$\nAllow: /public/\n';
    expect(testRobotsRule(txt, '/docs/guide.pdf', 'Googlebot').allowed).toBe(false);
    expect(testRobotsRule(txt, '/docs/guide.pdf?v=2', 'Googlebot').allowed).toBe(true);
  });

  it('10. Allow ties with equal-length Disallow per RFC 9309', () => {
    const txt = 'User-agent: *\nDisallow: /page\nAllow: /page\n';
    expect(testRobotsRule(txt, '/page', 'Googlebot').allowed).toBe(true);
  });

  it('11. handles emoji and non-English URL paths cleanly', () => {
    expect(testRobotsRule(sampleRobots, '/blog/guía-seo-🚀', 'Googlebot').allowed).toBe(true);
    expect(testRobotsRule(sampleRobots, '/admin/guía-🚀', 'Googlebot').allowed).toBe(false);
  });

  it('12. handles very long 5,000-char path without failing or backtracking slow', () => {
    const veryLongPath = '/blog/' + 'slug-'.repeat(1000);
    const res = testRobotsRule(sampleRobots, veryLongPath, 'Googlebot');
    expect(res.allowed).toBe(true);
    expect(res.testedPath.length).toBe(5006);
  });
});

describe('generateSitemapXml (10 cases)', () => {
  it('1. generates valid empty urlset when entries array is empty', () => {
    const xml = generateSitemapXml('https://example.com', []);
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain('</urlset>');
    expect(xml).not.toContain('<url>');
  });

  it('2. normalizes bare hostname base URL without scheme', () => {
    const xml = generateSitemapXml('example.com/', [{ loc: '/about' }]);
    expect(xml).toContain('<loc>https://example.com/about</loc>');
  });

  it('3. prepends slash when relative path lacks leading slash', () => {
    const xml = generateSitemapXml('https://example.com', [{ loc: 'keyword-research' }]);
    expect(xml).toContain('<loc>https://example.com/keyword-research</loc>');
  });

  it('4. preserves absolute URLs as-is', () => {
    const xml = generateSitemapXml('https://example.com', [{ loc: 'https://cdn.example.com/guide' }]);
    expect(xml).toContain('<loc>https://cdn.example.com/guide</loc>');
  });

  it('5. deduplicates repeated URL entries', () => {
    const xml = generateSitemapXml('https://example.com', [{ loc: '/seo' }, { loc: 'https://example.com/seo' }]);
    expect(xml.match(/<url>/g)?.length).toBe(1);
  });

  it('6. escapes XML special characters (&, <, >, ", \') properly', () => {
    const xml = generateSitemapXml('https://example.com', [{ loc: "/search?a=1&b='two'\"<x>" }]);
    expect(xml).toContain('&amp;b=&apos;two&apos;&quot;&lt;x&gt;');
  });

  it('7. clamps priority strictly within [0.0, 1.0]', () => {
    const xml = generateSitemapXml('https://example.com', [
      { loc: '/high', priority: 2.5 },
      { loc: '/low', priority: -0.4 },
    ]);
    expect(xml).toContain('<priority>1.0</priority>');
    expect(xml).toContain('<priority>0.0</priority>');
  });

  it('8. ignores blank/whitespace-only loc entries', () => {
    const xml = generateSitemapXml('https://example.com', [{ loc: '   ' }, { loc: '/valid' }]);
    expect(xml.match(/<url>/g)?.length).toBe(1);
  });

  it('9. handles non-English & emoji paths cleanly', () => {
    const xml = generateSitemapXml('https://example.com', [{ loc: '/café-🚀', changefreq: 'weekly', lastmod: '2026-11-14' }]);
    expect(xml).toContain('<loc>https://example.com/café-🚀</loc>');
    expect(xml).toContain('<lastmod>2026-11-14</lastmod>');
    expect(xml).toContain('<changefreq>weekly</changefreq>');
  });

  it('10. generates 1,000+ URL sitemap accurately without errors', () => {
    const entries = Array.from({ length: 1000 }, (_, i) => ({ loc: `/page-${i}` }));
    const xml = generateSitemapXml('https://example.com', entries);
    expect(xml.match(/<url>/g)?.length).toBe(1000);
  });
});

describe('validateJsonLdSyntax (11 cases)', () => {
  it('1. rejects empty input', () => {
    const res = validateJsonLdSyntax('');
    expect(res.valid).toBe(false);
    expect(res.errors[0]).toMatch(/empty/i);
  });

  it('2. rejects invalid JSON syntax', () => {
    const res = validateJsonLdSyntax('{ "@context": "https://schema.org", broken }');
    expect(res.valid).toBe(false);
    expect(res.errors[0]).toMatch(/Invalid JSON syntax/i);
  });

  it('3. rejects top-level JSON array', () => {
    const res = validateJsonLdSyntax('[{"@type":"FAQPage"}]');
    expect(res.valid).toBe(false);
    expect(res.errors[0]).toMatch(/must be a JSON object/i);
  });

  it('4. strips wrapping <script type="application/ld+json"> tags and validates valid FAQPage', () => {
    const wrapped = `<script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
          { "@type": "Question", "name": "What is SEO?", "acceptedAnswer": { "@type": "Answer", "text": "Search engine optimization." } }
        ]
      }
    </script>`;
    const res = validateJsonLdSyntax(wrapped);
    expect(res.valid).toBe(true);
    expect(res.parsedType).toBe('FAQPage');
  });

  it('5. flags missing @context and @type', () => {
    const res = validateJsonLdSyntax({ name: 'Incomplete' });
    expect(res.valid).toBe(false);
    expect(res.errors.length).toBe(2);
  });

  it('6. flags FAQPage with empty mainEntity or blank answer', () => {
    const res = validateJsonLdSyntax({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [{ '@type': 'Question', name: 'Question?', acceptedAnswer: { '@type': 'Answer', text: ' ' } }],
    });
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('acceptedAnswer.text'))).toBe(true);
  });

  it('7. validates Article and warns when headline > 110 chars', () => {
    const res = validateJsonLdSyntax({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: 'A'.repeat(120),
      author: { '@type': 'Person', name: 'Alex' },
      datePublished: '2026-11-14',
    });
    expect(res.valid).toBe(true);
    expect(res.warnings.some((w) => w.includes('110 character'))).toBe(true);
  });

  it('8. validates Product and warns when offers missing priceCurrency', () => {
    const res = validateJsonLdSyntax({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: 'SEO Suite',
      offers: { '@type': 'Offer', price: '49.00' },
    });
    expect(res.valid).toBe(true);
    expect(res.warnings.some((w) => w.includes('priceCurrency'))).toBe(true);
  });

  it('9. flags HowTo missing step items', () => {
    const res = validateJsonLdSyntax({
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: 'How to audit SEO',
      step: [],
    });
    expect(res.valid).toBe(false);
  });

  it('10. validates JSON-LD containing emojis and non-English Unicode text', () => {
    const res = validateJsonLdSyntax({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: 'Guía SEO para café 🚀 日本語',
      author: { '@type': 'Person', name: 'María' },
      datePublished: '2026-11-14',
    });
    expect(res.valid).toBe(true);
  });

  it('11. validates very long 10,000-char field content cleanly', () => {
    const res = validateJsonLdSyntax({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Long FAQ?',
          acceptedAnswer: { '@type': 'Answer', text: 'Answer text '.repeat(900) },
        },
      ],
    });
    expect(res.valid).toBe(true);
  });
});

describe('analyzeKeywordDensity & computeContentAudit (11 cases)', () => {
  it('1. handles empty string returning zeros and absent target status', () => {
    const audit = computeContentAudit('', 'seo');
    expect(audit.words).toBe(0);
    expect(audit.characters).toBe(0);
    expect(audit.fleschScore).toBe(0);
    expect(audit.targetKeywordStats?.status).toBe('absent');
  });

  it('2. matches target keyword case-insensitively and computes exact density percentage', () => {
    // 10 words, "seo" appears 2 times => 20%
    const res = analyzeKeywordDensity('SEO improves organic traffic and seo helps search visibility greatly', 'SEO');
    expect(res.totalWords).toBe(10);
    expect(res.target?.count).toBe(2);
    expect(res.target?.percentage).toBe(20);
    expect(res.target?.isOverOptimized).toBe(true);
  });

  it('3. excludes common English stop words from topWords frequency table', () => {
    const res = analyzeKeywordDensity('the and with optimization optimization optimization');
    expect(res.topWords[0]?.word).toBe('optimization');
    expect(res.topWords.some((w) => w.word === 'the' || w.word === 'with')).toBe(false);
  });

  it('4. accurately matches multi-word keyphrases', () => {
    const text = 'Learn keyword research basics today. Effective keyword research helps content planning significantly.';
    const res = analyzeKeywordDensity(text, 'keyword research');
    expect(res.target?.count).toBe(2);
  });

  it('5. escapes regex-special characters in target keywords like c++', () => {
    const res = analyzeKeywordDensity('Learn modern c++ programming patterns with c++ examples today.', 'c++');
    expect(res.target?.count).toBe(2);
  });

  it('6. handles emoji text without breaking word count or keyword matching', () => {
    const res = analyzeKeywordDensity('Technical 🚀 SEO audit guide 🔥 improves crawlability', 'SEO');
    expect(res.totalWords).toBe(6);
    expect(res.target?.count).toBe(1);
  });

  it('7. handles non-English Spanish/German Unicode content accurately', () => {
    const res = analyzeKeywordDensity('Optimización técnica en München mejora la optimización móvil.', 'optimización');
    expect(res.target?.count).toBe(2);
    expect(res.totalWords).toBe(8);
  });

  it('8. classifies optimal density (between 1.0% and 2.8%) correctly', () => {
    // 50 words with 1 target keyword = 2.0%
    const filler = Array(49).fill('content').join(' ');
    const res = analyzeKeywordDensity(`${filler} marketing`, 'marketing');
    expect(res.target?.percentage).toBe(2);
    expect(res.target?.isOptimal).toBe(true);
    expect(res.target?.status).toBe('optimal');
  });

  it('9. classifies low density (< 1.0%) correctly', () => {
    const filler = Array(199).fill('alpha').join(' ');
    const res = analyzeKeywordDensity(`${filler} beta`, 'beta');
    expect(res.target?.percentage).toBe(0.5);
    expect(res.target?.status).toBe('low');
  });

  it('10. handles Arabic & RTL text tokenization inside computeContentAudit', () => {
    const audit = computeContentAudit('تحسين محركات البحث يساعد في ظهور المواقع.', 'البحث');
    expect(audit.words).toBe(7);
    expect(audit.targetKeywordStats?.count).toBe(1);
  });

  it('11. computes audit cleanly on very long 10,000+ char content', () => {
    const longContent = ('Search engine optimization helps users discover helpful content. ').repeat(180);
    const audit = computeContentAudit(longContent, 'optimization');
    expect(audit.words).toBe(1440);
    expect(audit.targetKeywordStats?.count).toBe(180);
    expect(audit.readingTimeMinutes).toBe(7);
  });
});

describe('analyzeHeadingStructure (10 cases)', () => {
  it('1. returns zeros and valid hierarchy for empty input', () => {
    const res = analyzeHeadingStructure('');
    expect(res.totalHeadings).toBe(0);
    expect(res.isValidHierarchy).toBe(true);
  });

  it('2. parses Markdown # H1, ## H2, ### H3 accurately', () => {
    const md = '# Main Title\n## Section One\n### Subsection\n## Section Two';
    const res = analyzeHeadingStructure(md);
    expect(res.h1Count).toBe(1);
    expect(res.h2Count).toBe(2);
    expect(res.h3Count).toBe(1);
    expect(res.isValidHierarchy).toBe(true);
  });

  it('3. parses HTML <h1>..<h3> tags accurately', () => {
    const html = '<h1>HTML Title</h1><p>Body</p><h2>Part 1</h2><h3>Detail</h3>';
    const res = analyzeHeadingStructure(html);
    expect(res.h1Count).toBe(1);
    expect(res.h2Count).toBe(1);
    expect(res.h3Count).toBe(1);
    expect(res.headings[0].source).toBe('html');
  });

  it('4. ignores Markdown headings inside fenced code blocks', () => {
    const md = '# Title\n```bash\n# shell comment\n## not a heading\n```\n## Real Section';
    const res = analyzeHeadingStructure(md);
    expect(res.h1Count).toBe(1);
    expect(res.h2Count).toBe(1);
    expect(res.totalHeadings).toBe(2);
  });

  it('5. flags multiple H1 headings as a hierarchy issue', () => {
    const res = analyzeHeadingStructure('# First H1\n# Second H1');
    expect(res.isValidHierarchy).toBe(false);
    expect(res.issues.some((i) => i.includes('Multiple H1'))).toBe(true);
  });

  it('6. flags skipped heading level (H1 directly to H3)', () => {
    const res = analyzeHeadingStructure('# Main Title\n### Skipped H2');
    expect(res.isValidHierarchy).toBe(false);
    expect(res.issues.some((i) => i.includes('H1 followed directly by H3'))).toBe(true);
  });

  it('7. flags subheadings without any H1 present', () => {
    const res = analyzeHeadingStructure('## Only H2\n### Only H3');
    expect(res.isValidHierarchy).toBe(false);
    expect(res.issues.some((i) => i.includes('without an H1'))).toBe(true);
  });

  it('8. parses headings containing emojis cleanly', () => {
    const res = analyzeHeadingStructure('# 🚀 Launch Guide\n## 🔥 Setup Steps');
    expect(res.totalHeadings).toBe(2);
    expect(res.headings[0].text).toBe('🚀 Launch Guide');
    expect(res.isValidHierarchy).toBe(true);
  });

  it('9. parses non-English Japanese and French headings cleanly', () => {
    const res = analyzeHeadingStructure('# Guide SEO en Français\n## 日本語のセクション');
    expect(res.totalHeadings).toBe(2);
    expect(res.headings[1].text).toBe('日本語のセクション');
  });

  it('10. handles very long 100-heading document cleanly', () => {
    const lines = ['# Master Guide'];
    for (let i = 1; i <= 99; i++) lines.push(`## Section ${i}`);
    const res = analyzeHeadingStructure(lines.join('\n'));
    expect(res.totalHeadings).toBe(100);
    expect(res.h1Count).toBe(1);
    expect(res.h2Count).toBe(99);
    expect(res.isValidHierarchy).toBe(true);
  });
});

describe('escapeCsvCell & buildCsv (10 cases)', () => {
  it('1. quotes empty string cleanly', () => {
    expect(escapeCsvCell('')).toBe('""');
  });

  it('2. escapes internal double quotes by doubling them', () => {
    expect(escapeCsvCell('best "seo" tool')).toBe('"best ""seo"" tool"');
  });

  it('3. preserves commas safely inside quoted cells', () => {
    expect(escapeCsvCell('Denver, CO')).toBe('"Denver, CO"');
  });

  it('4. neutralizes spreadsheet formula injection prefixes (=, +, -, @)', () => {
    expect(escapeCsvCell('=CMD()')).toBe('"\'=CMD()"');
    expect(escapeCsvCell('+1-800')).toBe('"\'+1-800"');
    expect(escapeCsvCell('-5')).toBe('"\'-5"');
    expect(escapeCsvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
  });

  it('5. handles null and undefined gracefully', () => {
    expect(escapeCsvCell(null)).toBe('""');
    expect(escapeCsvCell(undefined)).toBe('""');
  });

  it('6. formats numeric cells cleanly', () => {
    expect(escapeCsvCell(27000)).toBe('"27000"');
  });

  it('7. preserves emojis inside CSV cells', () => {
    expect(escapeCsvCell('SEO 🚀 2026')).toBe('"SEO 🚀 2026"');
  });

  it('8. preserves non-English UTF-8 text inside CSV cells', () => {
    expect(escapeCsvCell('تحسين محركات البحث')).toBe('"تحسين محركات البحث"');
  });

  it('9. builds header + data rows separated by newlines', () => {
    const csv = buildCsv(['Keyword', 'Volume'], [['seo', 12000], ['meta tags', 5400]]);
    expect(csv.split('\n')).toEqual(['"Keyword","Volume"', '"seo","12000"', '"meta tags","5400"']);
  });

  it('10. builds large 500-row CSV export without truncation', () => {
    const rows = Array.from({ length: 500 }, (_, i) => [`kw-${i}`, i * 100]);
    const csv = buildCsv(['Keyword', 'Volume'], rows);
    expect(csv.split('\n').length).toBe(501);
  });
});
