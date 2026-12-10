import { ToolSeoContent } from './types';

export const googleIndexCheckerContent: ToolSeoContent = {
  toolName: 'Google Index Checker',
  path: '/google-index-checker',
  whatIs: {
    heading: 'What is the Google Indexability & Noindex Diagnostic Checker?',
    paragraphs: [
      'The Google Index Checker audits the technical indexability signals of any public web URL without ever scraping Google search result pages. Instead of automating fragile search queries, it fetches your target URL and your domain’s /robots.txt file directly through our SSRF-safe cached fetcher to verify four critical prerequisites for Google indexing: a clean HTTP 200 status code, absence of noindex directives in HTML meta tags or HTTP X-Robots-Tag headers, Googlebot crawl permission inside /robots.txt, and a self-referencing canonical tag that does not point elsewhere.',
      'Alongside live technical verification, the tool builds a one-click "site:URL" Google Search link that opens directly in your browser so you can manually check whether Google currently displays that URL in its index, paired with clear step-by-step instructions for running an authoritative check inside Google Search Console’s URL Inspection tool.',
      'Separating automated technical blocker detection from official manual Search Console verification keeps checks completely compliant with search engine terms while catching the vast majority of reasons pages fail to appear in search results.',
    ],
  },
  howToUse: {
    heading: 'How to use the Google Index Checker',
    steps: [
      {
        step: 1,
        title: 'Enter the public URL to audit',
        description:
          'Paste the exact page URL you want to diagnose and click Run Indexability Audit.',
      },
      {
        step: 2,
        title: 'Review the four technical indexability checks',
        description:
          'Verify HTTP 200 status, Meta Robots / X-Robots-Tag headers for noindex, /robots.txt permission for Googlebot, and whether rel="canonical" points to the current URL or elsewhere.',
      },
      {
        step: 3,
        title: 'Open the one-click site:URL Google check in your browser',
        description:
          'Click the generated "Check site:URL on Google" button to open Google Search manually in a new browser tab without any automated scraping.',
      },
      {
        step: 4,
        title: 'Confirm authoritative status in Google Search Console',
        description:
          'Follow the built-in URL Inspection instructions inside Google Search Console to view exact crawl dates, selected canonicals, and live coverage diagnostics.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A developer launches a new product landing page that fails to appear in search results two weeks after publication.',
    input: {
      'Target URL': 'https://example.com/features/analytics',
    },
    output: {
      'HTTP Status': 'PASS — 200 OK',
      'Meta Robots / X-Robots-Tag': 'FAIL — X-Robots-Tag: noindex present in HTTP response headers',
      'robots.txt (Googlebot)': 'PASS — Crawling allowed',
      'Canonical Alignment': 'PASS — Self-referencing canonical',
    },
    explanation:
      'Although the HTML template contained no meta noindex tag, staging server HTTP headers leaked X-Robots-Tag: noindex into production—a technical blocker surfaced immediately by the diagnostic audit.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Never rely solely on site: queries as proof of ranking health: Only Google Search Console’s URL Inspection tool provides authoritative indexing and canonical status for sites you own.',
      'Avoid combining robots.txt Disallow with meta noindex on the same URL: If Googlebot cannot crawl the page because of robots.txt, it never sees the noindex tag inside the HTML.',
      'Check canonical tags carefully after URL migrations or parameter campaigns: A canonical pointing to an old URL or parent category signals Google to skip indexing the inspected page.',
      'Inspect HTTP headers (X-Robots-Tag) in addition to HTML <meta name="robots"> tags, especially for PDFs, Next.js preview deployments, or staging environments.',
      'Verify that the inspected URL returns HTTP 200 directly rather than redirecting through a 301/302 to another destination.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Does this tool scrape Google Search result pages?',
        answer:
          'No, automated scraping of Google Search results violates Google Terms of Service and triggers unreliable CAPTCHA blocks. Instead, this checker inspects your target webpage and `/robots.txt` directly to audit technical indexability blockers, while generating a clean one-click `site:` Google Search link you can open manually.',
      },
      {
        question: 'Why might a page pass all four checks and still not be indexed by Google?',
        answer:
          'Passing all technical indexability checks is necessary but not automatically sufficient for indexing. Newly launched URLs, orphan pages lacking internal links, slow pages, or thin overlapping content often sit inside Google’s "Discovered - currently not indexed" or "Crawled - currently not indexed" status queues inside Google Search Console.',
      },
      {
        question: 'How do I check exact index status in Google Search Console?',
        answer:
          'Log in to Google Search Console, choose your verified website property, paste the complete HTTPS URL into the top "Inspect any URL" bar, and review the Page Indexing report. Search Console shows exact Googlebot crawl timestamps, user-declared versus Google-selected canonicals, and lets you request indexing via Test Live URL.',
      },
      {
        question: 'Why does a canonical tag pointing elsewhere fail the indexability check?',
        answer:
          'When `<link rel="canonical">` points to a different target URL, your website is explicitly telling search engines that the inspected page is an alternate or duplicate copy. Google respects that canonical signal by omitting the inspected URL from search results and consolidating indexing credit onto the declared canonical destination.',
      },
      {
        question: 'How long are indexability audit results cached?',
        answer:
          'Fetched webpage HTML, HTTP response headers, and domain `/robots.txt` rules are cached per URL on our server for one hour via our SSRF-safe `safeFetch()` pipeline. Short-term caching keeps repeat audits fast while protecting target websites from excessive crawl spikes; wait one hour or verify live fixes in Search Console.',
      },
      {
        question: 'Why should I never combine Disallow in robots.txt with meta noindex?',
        answer:
          'If `/robots.txt` blocks Googlebot from crawling a URL, Googlebot cannot download the HTML document or read your `<meta name="robots" content="noindex">` directive. Ironically, blocked URLs with external links can remain indexed as URL-only snippets; remove the robots.txt Disallow temporarily if you want Googlebot to process noindex.',
      },
      {
        question: 'What is X-Robots-Tag and how can it secretly block indexing?',
        answer:
          '`X-Robots-Tag: noindex` is an HTTP response header sent by web servers, CDNs, or preview platforms that carries identical de-indexing force to an HTML meta robots tag. Because it lives outside HTML markup, developers often overlook staging headers leaking into production until an HTTP header audit catches it.',
      },
      {
        question: 'Do pages returning 301 or 302 redirects count as indexable?',
        answer:
          'No, redirecting URLs return HTTP 3xx status codes rather than serving content directly with HTTP 200 OK, so search engines index the final canonical destination URL instead. Use XML sitemaps and internal links pointing strictly to HTTP 200 canonical pages rather than redirected legacy paths.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Robots.txt Tester',
        path: '/robots-txt-tester',
        description: 'Test specific URL paths against Googlebot and AI crawlers using live or edited rules.',
      },
      {
        name: 'Meta Tag Analyzer',
        path: '/meta-tag-analyzer',
        description: 'Audit titles, descriptions, canonicals, headings, and JSON-LD across any live page.',
      },
      {
        name: 'HTTP Status Checker',
        path: '/http-status-checker',
        description: 'Inspect complete redirect chains and per-hop response codes up to 20 URLs at once.',
      },
      {
        name: 'Sitemap Validator',
        path: '/sitemap-validator',
        description: 'Confirm your XML sitemap only submits healthy HTTP 200 indexable URLs.',
      },
    ],
  },
};
