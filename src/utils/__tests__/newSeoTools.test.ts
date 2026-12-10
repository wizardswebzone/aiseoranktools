import { describe, it, expect } from 'vitest';
import {
  generateMetaTagsHtml,
  truncateToPixelWidth,
  checkTitleAndMetaLengths,
  analyzeKeywordNgrams,
  segmentHighlightedText,
  inspectHtmlHeadingStructure,
  computeDetailedWordCount,
  generateOpenGraphHtml,
  generateHreflangOutput,
  generateCanonicalTag,
  parseRedirectCsv,
  generateRedirectRules,
  transliterateToSlug,
  generateBulkSlugs,
  buildUtmUrl,
  buildBulkUtmUrls,
  UTM_PRESETS,
  generateLlmsTxt,
  validateLlmsTxt,
} from '../seoToolsDeterministic';
import { SERP_TITLE_FONT } from '../serpMetrics';

describe('1. Meta Tag Generator (generateMetaTagsHtml)', () => {
  it('generates complete HTML with escaping, robots extras, canonical, OG, and Twitter tags', () => {
    const res = generateMetaTagsHtml({
      title: 'Guide to "SEO" & Meta Tags',
      description: 'Learn how to format meta tags cleanly for search crawlers & social cards.',
      canonicalUrl: 'https://example.com/seo-guide',
      robotsIndex: 'index',
      robotsFollow: 'follow',
      robotsExtras: { noarchive: true, maxImagePreview: 'large' },
      includeOpenGraph: true,
      ogType: 'article',
      ogImage: 'https://example.com/cover.jpg',
      ogSiteName: 'ExampleDocs',
      includeTwitter: true,
      twitterCard: 'summary_large_image',
      twitterSite: 'examplehandle',
    });

    expect(res.html).toContain('<title>Guide to &quot;SEO&quot; &amp; Meta Tags</title>');
    expect(res.html).toContain('content="index, follow, noarchive, max-image-preview:large"');
    expect(res.html).toContain('<link rel="canonical" href="https://example.com/seo-guide" />');
    expect(res.html).toContain('<meta property="og:type" content="article" />');
    expect(res.html).toContain('<meta name="twitter:site" content="@examplehandle" />');
    expect(res.warnings).toEqual([]);
  });

  it('flags empty title/description and relative canonical/og:image URLs', () => {
    const res = generateMetaTagsHtml({
      title: '',
      description: '',
      canonicalUrl: '/relative-path',
      robotsIndex: 'noindex',
      robotsFollow: 'nofollow',
      includeOpenGraph: true,
      ogImage: '/img.png',
    });

    expect(res.warnings.length).toBeGreaterThanOrEqual(4);
    expect(res.warnings.some((w) => w.includes('Title tag is empty'))).toBe(true);
    expect(res.warnings.some((w) => w.includes('Canonical URL should be an absolute'))).toBe(true);
    expect(res.warnings.some((w) => w.includes('og:image should be an absolute'))).toBe(true);
  });
});

describe('2. Title & Meta Length Checker (checkTitleAndMetaLengths)', () => {
  it('detects optimal short titles without pixel truncation', () => {
    const res = checkTitleAndMetaLengths(
      'Best Running Shoes for Flat Feet',
      'Compare cushioning, arch support, and durability across top daily trainers in our independent buyer guide.'
    );
    expect(res.title.status).toBe('optimal');
    expect(res.title.desktopTruncated).toBe(false);
    expect(res.title.pixels).toBeGreaterThan(0);
    expect(res.description.desktopTruncated).toBe(false);
  });

  it('truncates excessively wide titles on desktop using Arial pixel width', () => {
    const longTitle = 'Comprehensive Technical Search Engine Optimization Handbook for Modern Web Applications 2026';
    const res = checkTitleAndMetaLengths(longTitle, 'Short summary.');
    expect(res.title.desktopTruncated).toBe(true);
    expect(res.title.desktopPreview.endsWith('...')).toBe(true);
    expect(res.title.status).toBe('truncated');
  });

  it('handles empty inputs and emojis accurately', () => {
    const empty = checkTitleAndMetaLengths('', '');
    expect(empty.title.status).toBe('empty');
    expect(empty.description.status).toBe('empty');

    const emojiCheck = truncateToPixelWidth('🚀 SEO Guide 🔥', 580, SERP_TITLE_FONT);
    expect(emojiCheck.isTruncated).toBe(false);
  });
});

describe('3. Keyword Density Checker (analyzeKeywordNgrams & segmentHighlightedText)', () => {
  const sample = 'Technical SEO audits improve crawlability. A thorough technical SEO audit catches broken links and duplicate meta tags.';

  it('extracts 1, 2, and 3-word phrases excluding stop words', () => {
    const res = analyzeKeywordNgrams(sample, { excludeStopWords: true });
    expect(res.totalWords).toBeGreaterThan(10);
    expect(res.oneWord.some((e) => e.phrase === 'seo' && e.count === 2)).toBe(true);
    expect(res.twoWord.some((e) => e.phrase === 'technical seo' && e.count === 2)).toBe(true);
    expect(res.threeWord.every((e) => e.words === 3)).toBe(true);
  });

  it('includes stop words when excludeStopWords is false and segments highlights cleanly', () => {
    const withStop = analyzeKeywordNgrams('and the SEO and the guide', { excludeStopWords: false });
    expect(withStop.oneWord.some((e) => e.phrase === 'and' && e.count === 2)).toBe(true);

    const hl = segmentHighlightedText(sample, 'technical SEO');
    expect(hl.matchCount).toBe(2);
    expect(hl.segments.filter((s) => s.highlighted)).toHaveLength(2);
  });

  it('handles empty text cleanly', () => {
    const empty = analyzeKeywordNgrams('');
    expect(empty.totalWords).toBe(0);
    expect(empty.oneWord).toEqual([]);
  });
});

describe('4. Heading Structure Checker (inspectHtmlHeadingStructure)', () => {
  it('parses valid nested H1-H3 HTML hierarchy without issues', () => {
    const html = `
      <main>
        <h1>Main Guide &amp; Reference</h1>
        <section>
          <h2><span>Section One</span></h2>
          <h3>Detail 1.1</h3>
        </section>
      </main>
    `;
    const res = inspectHtmlHeadingStructure(html);
    expect(res.isValid).toBe(true);
    expect(res.counts[1]).toBe(1);
    expect(res.counts[2]).toBe(1);
    expect(res.counts[3]).toBe(1);
    expect(res.headings[0].text).toBe('Main Guide & Reference');
  });

  it('flags missing H1, multiple H1s, skipped levels, empty headings, and ignores script tags', () => {
    const messyHtml = `
      <script>const s = "<h1>Fake Script Heading</h1>";</script>
      <h2>Starts With H2</h2>
      <h4>Skipped H3</h4>
      <h3>   </h3>
    `;
    const res = inspectHtmlHeadingStructure(messyHtml);
    expect(res.isValid).toBe(false);
    expect(res.counts[1]).toBe(0);
    expect(res.issues.some((i) => i.code === 'missing_h1')).toBe(true);
    expect(res.issues.some((i) => i.code === 'skipped_level')).toBe(true);
    expect(res.issues.some((i) => i.code === 'empty_heading')).toBe(true);

    const multiH1 = inspectHtmlHeadingStructure('<h1>One</h1><h1>Two</h1>');
    expect(multiH1.issues.some((i) => i.code === 'multiple_h1')).toBe(true);
  });
});

describe('5. Word Counter (computeDetailedWordCount)', () => {
  it('computes words, chars with/without spaces, sentences, paragraphs, reading & speaking times', () => {
    const text = 'First paragraph sentence one. Sentence two!\n\nSecond paragraph has five words.';
    const res = computeDetailedWordCount(text);
    expect(res.words).toBe(11);
    expect(res.paragraphs).toBe(2);
    expect(res.sentences).toBe(3);
    expect(res.charactersWithSpaces).toBeGreaterThan(res.charactersWithoutSpaces);
    expect(res.readingTimeSeconds).toBeGreaterThan(0);
    expect(res.speakingTimeSeconds).toBeGreaterThanOrEqual(res.readingTimeSeconds);
  });

  it('handles empty text and emojis gracefully', () => {
    expect(computeDetailedWordCount('').words).toBe(0);
    expect(computeDetailedWordCount('').readingTimeLabel).toBe('0 sec');
    expect(computeDetailedWordCount('Hello 👋🏽 world').words).toBe(2);
  });
});

describe('6. Open Graph Generator (generateOpenGraphHtml)', () => {
  it('builds OG and Twitter tags and extracts host domain cleanly', () => {
    const out = generateOpenGraphHtml({
      title: '2026 Technical SEO Checklist',
      description: 'Step-by-step technical checklist for crawlability and indexing.',
      url: 'https://www.example.com/checklist',
      image: 'https://www.example.com/og-checklist.png',
      imageAlt: 'Technical SEO checklist preview',
      type: 'article',
      siteName: 'ExampleSEO',
      locale: 'en_US',
      twitterCard: 'summary_large_image',
      twitterSite: '@exampleseo',
      twitterCreator: 'jane_doe',
    });

    expect(out.domainHost).toBe('example.com');
    expect(out.html).toContain('<meta property="og:title" content="2026 Technical SEO Checklist" />');
    expect(out.html).toContain('<meta name="twitter:creator" content="@jane_doe" />');
    expect(out.warnings).toEqual([]);
  });

  it('warns on relative URL or missing image', () => {
    const out = generateOpenGraphHtml({
      title: 'Test Title',
      description: 'Desc',
      url: '/relative',
      image: 'bad-path.png',
      type: 'website',
      twitterCard: 'summary',
    });
    expect(out.warnings.some((w) => w.includes('og:url'))).toBe(true);
    expect(out.warnings.some((w) => w.includes('og:image'))).toBe(true);
  });
});

describe('7. Hreflang Tag Generator (generateHreflangOutput)', () => {
  it('generates valid HTML link tags and XML xhtml:link sitemap for valid ISO codes & self-reference', () => {
    const res = generateHreflangOutput(
      [
        { language: 'en', region: 'US', url: 'https://example.com/en-us/' },
        { language: 'es', region: 'MX', url: 'https://example.com/es-mx/' },
        { language: 'fr', url: 'https://example.com/fr/' },
      ],
      'https://example.com/',
      'https://example.com/en-us/'
    );

    expect(res.isValid).toBe(true);
    expect(res.htmlTags).toContain('<link rel="alternate" hreflang="en-US" href="https://example.com/en-us/" />');
    expect(res.htmlTags).toContain('hreflang="x-default"');
    expect(res.xmlSitemap).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    expect(res.xmlSitemap).toContain('<xhtml:link rel="alternate" hreflang="es-MX"');
  });

  it('detects invalid ISO 639-1, UK instead of GB, duplicate hreflang, and missing self-reference', () => {
    const res = generateHreflangOutput(
      [
        { language: 'en', region: 'UK', url: 'https://example.com/uk/' },
        { language: 'en', region: 'UK', url: 'https://example.com/uk-2/' },
        { language: 'zz', url: 'relative/path' },
      ],
      '',
      'https://example.com/de/'
    );

    expect(res.isValid).toBe(false);
    expect(res.issues.some((i) => i.message.includes('use "GB"'))).toBe(true);
    expect(res.issues.some((i) => i.message.includes('Duplicate hreflang'))).toBe(true);
    expect(res.issues.some((i) => i.message.includes('ISO 639-1'))).toBe(true);
    expect(res.issues.some((i) => i.message.includes('Missing reciprocal self-reference'))).toBe(true);
  });
});

describe('8. Canonical Tag Generator (generateCanonicalTag)', () => {
  it('builds canonical tag and HTTP Link header for clean HTTPS URL', () => {
    const res = generateCanonicalTag('https://example.com/blog/seo-tips/');
    expect(res.isValid).toBe(true);
    expect(res.htmlTag).toBe('<link rel="canonical" href="https://example.com/blog/seo-tips/" />');
    expect(res.httpHeader).toBe('Link: <https://example.com/blog/seo-tips/>; rel="canonical"');
    expect(res.issues).toEqual([]);
  });

  it('flags relative URLs, UTM parameters, hash fragments, and trailing slash mismatch', () => {
    const rel = generateCanonicalTag('/blog/post');
    expect(rel.isValid).toBe(false);

    const messy = generateCanonicalTag(
      'http://example.com/products?utm_source=fb&sort=asc#reviews',
      'https://example.com/products/'
    );
    expect(messy.isValid).toBe(false);
    expect(messy.issues.some((i) => i.message.includes('Tracking parameter'))).toBe(true);
    expect(messy.issues.some((i) => i.message.includes('Fragment identifier'))).toBe(true);
    expect(messy.issues.some((i) => i.message.includes('Trailing slash mismatch'))).toBe(true);
    expect(messy.cleanedUrl).toBe('http://example.com/products?sort=asc');
  });
});

describe('9. Redirect Generator (generateRedirectRules & parseRedirectCsv)', () => {
  const sampleRules = [
    { source: '/old-page', destination: '/new-page', status: 301 as const },
    { source: '/promo', destination: 'https://example.com/sale', status: 302 as const },
  ];

  it('outputs valid syntax across Apache, Nginx, Netlify, Vercel, and Cloudflare', () => {
    expect(generateRedirectRules(sampleRules, 'apache').code).toContain('RewriteRule ^old-page$ /new-page [R=301,L]');
    expect(generateRedirectRules(sampleRules, 'nginx').code).toContain('rewrite ^/old-page$ /new-page permanent;');
    expect(generateRedirectRules(sampleRules, 'netlify').code).toContain('/old-page  /new-page  301');
    const vercelParsed = JSON.parse(generateRedirectRules(sampleRules, 'vercel').code);
    expect(vercelParsed.redirects).toHaveLength(2);
    expect(vercelParsed.redirects[0].permanent).toBe(true);
    expect(vercelParsed.redirects[1].permanent).toBe(false);
    expect(generateRedirectRules(sampleRules, 'cloudflare').code).toContain('/promo https://example.com/sale 302');
  });

  it('parses bulk CSV with headers and warns on self-redirect loops', () => {
    const csv = `source,destination,status\n/a,/b,301\n/temp,/target,302\n/loop,/loop,301`;
    const parsed = parseRedirectCsv(csv);
    expect(parsed.rules).toHaveLength(3);
    const out = generateRedirectRules(parsed.rules, 'netlify');
    expect(out.validCount).toBe(2);
    expect(out.warnings.some((w) => w.includes('Redirect loop'))).toBe(true);
  });
});

describe('10. URL Slug Generator (transliterateToSlug & generateBulkSlugs)', () => {
  it('transliterates German, Nordic, Polish, Cyrillic characters and strips accents/emojis', () => {
    expect(transliterateToSlug('Straße über große Häuser 🇩🇪')).toBe('strasse-uber-grosse-hauser');
    expect(transliterateToSlug('Łódź & Ægir Øresund')).toBe('lodz-aegir-oresund');
    expect(transliterateToSlug('Привет мир SEO')).toBe('privet-mir-seo');
  });

  it('supports stop-word removal, custom separator, max length, and bulk mode', () => {
    expect(
      transliterateToSlug('The Complete Guide to Technical SEO in 2026', {
        removeStopWords: true,
        separator: '_',
        maxLength: 30,
      })
    ).toBe('complete_guide_technical_seo');

    const bulk = generateBulkSlugs('First Post!\nSecond Post for You', { removeStopWords: true });
    expect(bulk).toHaveLength(2);
    expect(bulk[1].slug).toBe('second-post');
  });
});

describe('11. UTM Builder (buildUtmUrl & buildBulkUtmUrls)', () => {
  it('preserves existing params and hash fragments while applying UTM presets', () => {
    const res = buildUtmUrl({
      baseUrl: 'https://example.com/pricing?plan=pro#faq',
      ...UTM_PRESETS.google_ads,
      utmTerm: 'seo tools',
    });
    expect(res.isValid).toBe(true);
    expect(res.finalUrl).toContain('plan=pro');
    expect(res.finalUrl).toContain('utm_source=google');
    expect(res.finalUrl).toContain('utm_term=seo_tools');
    expect(res.finalUrl.endsWith('#faq')).toBe(true);
  });

  it('handles bulk URLs and reports invalid destination URLs', () => {
    const invalid = buildUtmUrl({
      baseUrl: '',
      utmSource: 'fb',
      utmMedium: 'social',
      utmCampaign: 'test',
    });
    expect(invalid.isValid).toBe(false);

    const bulk = buildBulkUtmUrls('https://example.com/a\nhttps://example.com/b', {
      utmSource: 'newsletter',
      utmMedium: 'email',
      utmCampaign: 'may',
    });
    expect(bulk).toHaveLength(2);
    expect(bulk[0].finalUrl).toContain('utm_campaign=may');
  });
});

describe('12. LLMs.txt Generator & Validator (generateLlmsTxt & validateLlmsTxt)', () => {
  it('generates llmstxt.org compliant markdown and validates it as passing', () => {
    const md = generateLlmsTxt({
      siteName: 'Example Docs',
      summary: 'Developer documentation and guides for the Example API.',
      details: 'Built for fast server-side integrations.',
      sections: [
        {
          title: 'Core Guides',
          links: [
            { title: 'Quickstart', url: 'https://example.com/docs/quickstart', description: '5-minute setup guide' },
          ],
        },
      ],
      optionalLinks: [{ title: 'Changelog', url: 'https://example.com/changelog' }],
    });

    expect(md).toContain('# Example Docs\n> Developer documentation');
    expect(md).toContain('## Core Guides');
    expect(md).toContain('## Optional');

    const val = validateLlmsTxt(md);
    expect(val.valid).toBe(true);
    expect(val.sectionCount).toBe(2);
    expect(val.linkCount).toBe(2);
    expect(val.issues).toEqual([]);
  });

  it('flags missing H1, multiple H1s, empty sections, and invalid link URLs', () => {
    const badMd = `
# Title One
# Title Two
## Empty Section
## Bad Links
- [Broken](not-a-valid-url)
`;
    const val = validateLlmsTxt(badMd);
    expect(val.valid).toBe(false);
    expect(val.issues.some((i) => i.message.includes('Multiple H1 headings'))).toBe(true);
    expect(val.issues.some((i) => i.message.includes('has no Markdown list links'))).toBe(true);
    expect(val.issues.some((i) => i.message.includes('Invalid link URL'))).toBe(true);
  });
});
