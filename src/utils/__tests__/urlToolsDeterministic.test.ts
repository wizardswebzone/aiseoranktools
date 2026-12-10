import { describe, expect, it } from 'vitest';
import {
  analyzeHtmlMetaTags,
  analyzeRedirectChain,
  buildGoogleSiteSearchUrl,
  evaluateGoogleIndexability,
  evaluateOpenGraphImage,
  extractLinksFromHtml,
  extractRobotsMetadata,
  isValidSitemapLastmod,
  normalizeInputUrl,
  parseAndValidateSitemapXml,
  parseBulkUrlInput,
  parseImageDimensionsFromBuffer,
  testRobotsForMultipleAgents,
} from '../urlToolsDeterministic';
import { isBlockedIp, isBlockedIpv4, safeFetch, UnsafeUrlError } from '../../../server/security/safeFetch';

describe('URL Normalization & Bulk Parsing', () => {
  it('normalizes bare domains and rejects unsupported schemes', () => {
    expect(normalizeInputUrl('example.com/blog')).toBe('https://example.com/blog');
    expect(normalizeInputUrl('http://example.com')).toBe('http://example.com');
    const parsed = parseBulkUrlInput(
      [
        'example.com',
        'https://example.com/',
        'ftp://files.example.com',
        'not a valid url',
        'http://another.org/page',
      ].join('\n'),
      20
    );
    expect(parsed.urls).toEqual(['https://example.com/', 'http://another.org/page']);
    expect(parsed.invalidLines).toContain('ftp://files.example.com');
    expect(parsed.invalidLines).toContain('not a valid url');
  });

  it('caps bulk URLs at 20 and reports truncated count', () => {
    const raw = Array.from({ length: 25 }, (_, i) => `https://example.com/page-${i + 1}`).join('\n');
    const parsed = parseBulkUrlInput(raw, 20);
    expect(parsed.urls.length).toBe(20);
    expect(parsed.truncatedCount).toBe(5);
  });
});

describe('Redirect Checker Analysis', () => {
  it('flags redirect loops, 302s, multi-hop chains, and HTTP/WWW inconsistencies', () => {
    const loopResult = analyzeRedirectChain({
      initialUrl: 'https://example.com/a',
      finalUrl: 'https://example.com/a',
      finalStatus: 302,
      hops: [
        { url: 'https://example.com/a', status: 302, location: 'https://example.com/b', responseTimeMs: 40 },
        { url: 'https://example.com/b', status: 302, location: 'https://example.com/a', responseTimeMs: 35 },
      ],
      hasRedirectLoop: true,
      loopTargetUrl: 'https://example.com/a',
    });
    expect(loopResult.issues.some((i) => i.code === 'redirect_loop')).toBe(true);
    expect(loopResult.issues.some((i) => i.code === 'temporary_302')).toBe(true);

    const inconsistentResult = analyzeRedirectChain({
      initialUrl: 'http://example.com/',
      finalUrl: 'https://www.example.com/',
      finalStatus: 200,
      hops: [
        { url: 'http://example.com/', status: 301, location: 'https://example.com/', responseTimeMs: 25 },
        { url: 'https://example.com/', status: 302, location: 'https://www.example.com/', responseTimeMs: 30 },
        { url: 'https://www.example.com/', status: 200, location: null, responseTimeMs: 40 },
      ],
      hasRedirectLoop: false,
      httpToHttpsCheck: {
        httpUrl: 'http://example.com/',
        redirectedToHttps: true,
        firstHopStatus: 301,
        finalUrl: 'https://www.example.com/',
      },
      wwwConsistencyCheck: {
        apexUrl: 'https://example.com/',
        wwwUrl: 'https://www.example.com/',
        apexFinalUrl: 'https://example.com/',
        wwwFinalUrl: 'https://www.example.com/',
        apexStatus: 200,
        wwwStatus: 200,
        consistent: false,
        firstHopStatuses: [200, 200],
      },
    });
    expect(inconsistentResult.issues.some((i) => i.code === 'multi_hop_chain')).toBe(true);
    expect(inconsistentResult.issues.some((i) => i.code === 'www_inconsistency')).toBe(true);
  });

  it('passes clean 301 -> 200 single hop with consistent HTTPS/WWW', () => {
    const clean = analyzeRedirectChain({
      initialUrl: 'http://example.com/',
      finalUrl: 'https://example.com/',
      finalStatus: 200,
      hops: [
        { url: 'http://example.com/', status: 301, location: 'https://example.com/', responseTimeMs: 20 },
        { url: 'https://example.com/', status: 200, location: null, responseTimeMs: 30 },
      ],
      hasRedirectLoop: false,
      httpToHttpsCheck: {
        httpUrl: 'http://example.com/',
        redirectedToHttps: true,
        firstHopStatus: 301,
        finalUrl: 'https://example.com/',
      },
      wwwConsistencyCheck: {
        apexUrl: 'https://example.com/',
        wwwUrl: 'https://www.example.com/',
        apexFinalUrl: 'https://example.com/',
        wwwFinalUrl: 'https://example.com/',
        apexStatus: 200,
        wwwStatus: 200,
        consistent: true,
        firstHopStatuses: [200, 301],
      },
    });
    expect(clean.issues.length).toBe(1);
    expect(clean.issues[0].code).toBe('clean_redirect');
  });
});

describe('Robots.txt Multi-Agent Parser & Longest Match', () => {
  const sampleRobots = [
    'User-agent: *',
    'Disallow: /private/',
    'Allow: /private/public-guide$',
    'Disallow: /*.pdf$',
    '',
    'User-agent: GPTBot',
    'Disallow: /',
    '',
    'Sitemap: https://example.com/sitemap.xml',
  ].join('\n');

  it('extracts sitemaps and evaluates longest-match + wildcards across agents', () => {
    const meta = extractRobotsMetadata(sampleRobots);
    expect(meta.sitemaps).toEqual(['https://example.com/sitemap.xml']);
    expect(meta.userAgentsFound).toContain('GPTBot');

    const results = testRobotsForMultipleAgents(sampleRobots, '/private/public-guide');
    const googlebot = results.find((r) => r.userAgent === 'Googlebot');
    const gptbot = results.find((r) => r.userAgent === 'GPTBot');
    expect(googlebot?.allowed).toBe(true);
    expect(gptbot?.allowed).toBe(false);

    const pdfCheck = testRobotsForMultipleAgents(sampleRobots, '/docs/report.pdf', ['Googlebot', 'Bingbot']);
    expect(pdfCheck[0].allowed).toBe(false);
    expect(pdfCheck[1].allowed).toBe(false);
  });
});

describe('XML Sitemap & Sitemap Index Validator', () => {
  it('validates a clean urlset sitemap', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://example.com/</loc>
    <lastmod>2026-11-10</lastmod>
  </url>
  <url>
    <loc>https://example.com/pricing</loc>
    <lastmod>2026-11-10T12:30:00Z</lastmod>
  </url>
</urlset>`;
    const res = parseAndValidateSitemapXml(xml);
    expect(res.validXml).toBe(true);
    expect(res.kind).toBe('urlset');
    expect(res.totalCount).toBe(2);
    expect(res.issues.length).toBe(0);
  });

  it('flags non-absolute URLs, wrong lastmod format, and malformed XML', () => {
    const badXml = `<urlset>
  <url>
    <loc>/relative-path</loc>
    <lastmod>11/16/2026</lastmod>
  </url>
  <url>
    <loc>/relative-path</loc>
  </url>
  <broken>
</urlset>`;
    const res = parseAndValidateSitemapXml(badXml);
    expect(res.validXml).toBe(false);
    expect(res.nonAbsoluteUrls).toContain('/relative-path');
    expect(res.invalidLastmodEntries.length).toBe(1);
    expect(res.duplicateUrls).toContain('/relative-path');
    expect(isValidSitemapLastmod('2026-13-01')).toBe(false);
    expect(isValidSitemapLastmod('2026-11-16')).toBe(true);
  });

  it('parses sitemapindex files accurately', () => {
    const idxXml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>https://example.com/sitemap-posts.xml</loc>
    <lastmod>2026-11-01</lastmod>
  </sitemap>
</sitemapindex>`;
    const res = parseAndValidateSitemapXml(idxXml);
    expect(res.validXml).toBe(true);
    expect(res.kind).toBe('sitemapindex');
    expect(res.totalCount).toBe(1);
  });
});

describe('HTML Meta Tag, Heading, Image Alt & JSON-LD Analyzer', () => {
  it('extracts title, meta description, canonical, robots, hreflang, OG/Twitter, headings, images, and JSON-LD', () => {
    const html = `<!doctype html>
<html>
<head>
  <title>Technical SEO Audit Guide | Example</title>
  <meta name="description" content="Learn how to audit meta tags, canonical links, headings, Open Graph images, and structured data step by step for search clarity." />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://example.com/guide" />
  <link rel="alternate" hreflang="en-us" href="https://example.com/guide" />
  <meta property="og:title" content="Technical SEO Guide" />
  <meta property="og:description" content="OG summary" />
  <meta property="og:image" content="https://example.com/og.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <script type="application/ld+json">{"@context":"https://schema.org","@type":"Article","headline":"Guide"}</script>
</head>
<body>
  <h1>Main Guide</h1>
  <h2>First Section</h2>
  <p>This guide explains technical optimization clearly with structured examples.</p>
  <img src="/hero.png" alt="Hero diagram" />
  <img src="/icon.png" />
</body>
</html>`;
    const res = analyzeHtmlMetaTags(html, 'https://example.com/guide');
    expect(res.title).toBe('Technical SEO Audit Guide | Example');
    expect(res.titleMetrics.pixels).toBeGreaterThan(0);
    expect(res.primaryCanonical).toBe('https://example.com/guide');
    expect(res.hasNoindex).toBe(false);
    expect(res.hreflangTags.length).toBe(1);
    expect(res.headings.h1Count).toBe(1);
    expect(res.imageAlt.totalImages).toBe(2);
    expect(res.imageAlt.missingAlt).toBe(1);
    expect(res.imageAlt.coveragePercent).toBe(50);
    expect(res.jsonLd.typesFound).toEqual(['Article']);
    expect(res.wordCount).toBeGreaterThan(5);
  });
});

describe('Image Dimension Binary Sniffer & OG Audit', () => {
  it('reads PNG width and height from IHDR chunk and flags undersized images', () => {
    const pngHeader = new Uint8Array(24);
    pngHeader.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    // width = 1200 (0x000004B0), height = 630 (0x00000276)
    pngHeader[18] = 0x04;
    pngHeader[19] = 0xb0;
    pngHeader[22] = 0x02;
    pngHeader[23] = 0x76;
    const dims = parseImageDimensionsFromBuffer(pngHeader);
    expect(dims).toEqual({ width: 1200, height: 630, format: 'png' });

    const passAudit = evaluateOpenGraphImage({
      rawImageUrl: 'https://example.com/og.png',
      httpStatus: 200,
      contentType: 'image/png',
      width: dims?.width,
      height: dims?.height,
    });
    expect(passAudit.status).toBe('pass');

    const smallAudit = evaluateOpenGraphImage({
      rawImageUrl: 'https://example.com/tiny.png',
      httpStatus: 200,
      contentType: 'image/png',
      width: 150,
      height: 150,
    });
    expect(smallAudit.status).toBe('fail');
  });
});

describe('HTML Link Extractor & Google Indexability Evaluator', () => {
  it('extracts and deduplicates HTTP(S) links while skipping mailto/hash links', () => {
    const html = `
      <a href="/about">About</a>
      <a href="https://example.com/about#team">About Team</a>
      <a href="https://external.org/docs" rel="nofollow">External Docs</a>
      <a href="mailto:test@example.com">Email</a>
      <a href="#top">Back to top</a>
    `;
    const extracted = extractLinksFromHtml(html, 'https://example.com/blog', 200);
    expect(extracted.links.map((l) => l.url)).toEqual([
      'https://example.com/about',
      'https://external.org/docs',
    ]);
    expect(extracted.links[0].isExternal).toBe(false);
    expect(extracted.links[1].isExternal).toBe(true);
    expect(extracted.links[1].nofollow).toBe(true);
  });

  it('evaluates indexability blockers without scraping Google', () => {
    const html = `<html><head><title>Blocked Page</title><meta name="robots" content="noindex" /><link rel="canonical" href="https://example.com/other" /></head><body><p>Test</p></body></html>`;
    const meta = analyzeHtmlMetaTags(html, 'https://example.com/page', { 'x-robots-tag': 'noindex' });
    const evalRes = evaluateGoogleIndexability({
      targetUrl: 'https://example.com/page',
      finalUrl: 'https://example.com/page',
      httpStatus: 200,
      meta,
      robotsTxtBody: 'User-agent: Googlebot\nDisallow: /page\n',
      robotsTxtFetched: true,
    });
    expect(evalRes.isIndexable).toBe(false);
    expect(evalRes.overallStatus).toBe('fail');
    expect(evalRes.googleSiteSearchUrl).toContain('https://www.google.com/search?q=site%3Aexample.com%2Fpage');
  });

  it('generates clean site: search URLs', () => {
    expect(buildGoogleSiteSearchUrl('https://example.com/blog/')).toBe(
      'https://www.google.com/search?q=site%3Aexample.com%2Fblog'
    );
  });
});

describe('SSRF & Google SERP Protection', () => {
  it('blocks private IPv4, loopback, metadata, IPv6 unique-local, and Google SERP URLs', async () => {
    expect(isBlockedIpv4('127.0.0.1')).toBe(true);
    expect(isBlockedIpv4('169.254.169.254')).toBe(true);
    expect(isBlockedIpv4('10.0.0.5')).toBe(true);
    expect(isBlockedIpv4('192.168.1.1')).toBe(true);
    expect(isBlockedIpv4('8.8.8.8')).toBe(false);
    expect(isBlockedIp('::1')).toBe(true);
    expect(isBlockedIp('fc00::1')).toBe(true);
    expect(isBlockedIp('::ffff:127.0.0.1')).toBe(true);

    await expect(safeFetch('http://127.0.0.1/admin')).rejects.toBeInstanceOf(UnsafeUrlError);
    await expect(safeFetch('http://169.254.169.254/latest/meta-data/')).rejects.toBeInstanceOf(UnsafeUrlError);
    await expect(safeFetch('https://www.google.com/search?q=site:example.com')).rejects.toBeInstanceOf(UnsafeUrlError);
  });
});
