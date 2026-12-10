import { ToolSeoContent } from './types';

export const sitemapValidatorContent: ToolSeoContent = {
  toolName: 'XML Sitemap Validator',
  path: '/sitemap-validator',
  whatIs: {
    heading: 'What is the XML Sitemap & Sitemap Index Validator?',
    paragraphs: [
      'The XML Sitemap Validator fetches and parses live XML <urlset> sitemaps and <sitemapindex> index files to verify protocol compliance against the sitemaps.org specification used by Google, Bing, and Yandex. Rather than merely checking whether an endpoint loads HTTP 200, it inspects XML tag structure, counts total entries, checks for the 50,000-URL per-sitemap ceiling, verifies that every <loc> value is an absolute HTTP/HTTPS URL, validates W3C Datetime <lastmod> formatting, detects duplicate URLs, and sample-checks up to 10 listed URLs for their live HTTP response codes.',
      'Even subtle sitemap defects—such as unescaped ampersands (&), HTML error pages masquerading at /sitemap.xml, relative URLs without domains, future or slash-formatted dates in <lastmod>, or broken 404/301 URLs inside an auto-generated CMS sitemap—cause Google Search Console to reject sitemap submissions or waste crawl capacity.',
      'This tool uses an SSRF-safe server fetcher with a 1-hour URL cache and rate limiting, while allowing you to copy diagnostic summaries or export parsed sitemap entries directly to CSV.',
    ],
  },
  howToUse: {
    heading: 'How to use the XML Sitemap Validator',
    steps: [
      {
        step: 1,
        title: 'Enter your sitemap or sitemap index URL',
        description:
          'Paste a full URL such as https://example.com/sitemap.xml or https://example.com/sitemap_index.xml into the validator bar.',
      },
      {
        step: 2,
        title: 'Click Validate Sitemap',
        description:
          'The server fetches the XML file safely, detects whether it is a <urlset> or <sitemapindex>, parses all entries, and runs deterministic XML and specification checks.',
      },
      {
        step: 3,
        title: 'Review XML errors, warnings, and sample HTTP checks',
        description:
          'Inspect any flagged errors (invalid XML, relative URLs, > 50,000 URLs, bad lastmod format) alongside the live HTTP status codes for 10 sampled sitemap URLs.',
      },
      {
        step: 4,
        title: 'Copy report or export entries to CSV',
        description:
          'Export parsed URLs, lastmod timestamps, and sample HTTP status checks to CSV for quick cleanup in WordPress, Next.js, or custom sitemap pipelines.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A publisher audits a newly deployed blog sitemap before submitting it inside Google Search Console.',
    input: {
      'Sitemap URL': 'https://example.com/sitemap.xml',
    },
    output: {
      'Detected Type': '<urlset> (148 URLs, within 50,000 URL limit)',
      'XML & Format Checks': 'Valid well-formed XML, 100% absolute HTTPS <loc> URLs, valid ISO 8601 <lastmod>',
      'Sample HTTP Check (10 URLs)': '9 URLs returned 200 OK; 1 legacy URL returned 301 redirect',
    },
    explanation:
      'While the XML file is syntactically clean, the live sample probe caught a redirected 301 URL still listed in the sitemap so the team can update it to the canonical 200 destination.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Include only canonical HTTP 200 indexable URLs inside sitemaps: Exclude 301 redirects, 404 URLs, and pages marked with meta noindex.',
      'Format <lastmod> strictly using ISO 8601 / W3C Datetime (YYYY-MM-DD or YYYY-MM-DDThh:mm:ssZ): Non-standard strings like 11/16/2026 cause parsers to discard the date hint.',
      'Escape XML special characters inside dynamic URLs: Raw & query separators must be encoded as &amp; inside <loc> tags.',
      'Split large sites cleanly using a <sitemapindex>: Keep each child sitemap under 50,000 URLs and 50 MB uncompressed.',
      'Check that your sitemap endpoint actually sends XML rather than redirecting to an HTML 404 page.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'What is the maximum number of URLs allowed in one XML sitemap?',
        answer:
          'The official sitemaps.org protocol limits each individual urlset or sitemapindex XML file to a strict ceiling of 50,000 URL entries and 50 megabytes uncompressed. Large e-commerce catalogs or multi-region publishers split URLs across organized child sitemaps and reference all of them inside one central sitemap index file.',
      },
      {
        question: 'Does the validator support <sitemapindex> files?',
        answer:
          'Yes, our parser automatically detects whether your URL serves a standard `<urlset>` or a nested `<sitemapindex>` file. For sitemap indexes, it validates every child `<sitemap>` loc URL and `<lastmod>` date, then sample-checks up to 10 listed destination URLs so you catch broken 404s or redirects quickly.',
      },
      {
        question: 'Why does Google ignore <changefreq> and <priority> in sitemaps?',
        answer:
          'Google Search publicly ignores changefreq and priority XML hints because automated plugins routinely set every URL to daily frequency and 1.0 priority regardless of actual importance. By contrast, Google actively uses accurate `<lastmod>` timestamps whenever they reflect genuine substantial content updates rather than automatic build timestamps.',
      },
      {
        question: 'Why did the validator flag an unescaped ampersand in my sitemap?',
        answer:
          'Under strict XML syntax specifications, raw ampersand characters introduce entity references such as `&amp;`. Whenever a URL inside a `<loc>` tag contains multiple query parameters or special symbols, leaving an unescaped `&` causes XML parsers and Google Search Console sitemap readers to reject the entire file with syntax errors.',
      },
      {
        question: 'How many URLs are status-checked during validation?',
        answer:
          'To complete diagnostics rapidly without overloading target web servers, the validator fetches and inspects live HTTP response codes for a sample of up to 10 listed URLs through our SSRF-safe cached fetcher. For full multi-URL audits, export your parsed URL list to CSV and run batch HTTP Status checks.',
      },
      {
        question: 'Should redirected 301 or noindex URLs be inside my XML sitemap?',
        answer:
          'No, XML sitemaps should contain exclusively your final canonical HTTP 200 indexable URLs. Listing 301 redirects, 404 error pages, non-canonical variants, or `noindex` pages sends mixed crawling signals, wastes Googlebot crawl capacity, and generates coverage warnings inside Google Search Console Index reports.',
      },
      {
        question: 'Can a sitemap list URLs from another subdomain or protocol?',
        answer:
          'Per sitemaps.org host-scoping rules, every `<loc>` entry inside `https://example.com/sitemap.xml` must match the exact same HTTPS protocol and host domain unless cross-host ownership is verified via Search Console. Mixing `http://` and `https://` or `www` and apex links inside one sitemap frequently triggers Search Console rejection.',
      },
      {
        question: 'Where should I reference my XML sitemap URL for search engines?',
        answer:
          'Declare your absolute sitemap URL using a `Sitemap: https://yourdomain.com/sitemap.xml` line inside `/robots.txt`, and also submit the exact URL once inside Google Search Console and Bing Webmaster Tools. Doing both helps automated crawlers discover updated child sitemaps cleanly without manual re-pings.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Robots.txt Tester',
        path: '/robots-txt-tester',
        description: 'Inspect Sitemap directives declared in robots.txt and test crawler access rules.',
      },
      {
        name: 'Robots.txt & Sitemap Generator',
        path: '/robots-txt-sitemap-generator',
        description: 'Generate clean escaped XML sitemaps and robots.txt files locally.',
      },
      {
        name: 'HTTP Status Checker',
        path: '/http-status-checker',
        description: 'Batch-check up to 20 URLs from your sitemap for full redirect chains.',
      },
      {
        name: 'Google Index Checker',
        path: '/google-index-checker',
        description: 'Verify individual sitemap URLs pass HTTP 200, robots.txt, noindex, and canonical checks.',
      },
    ],
  },
};
