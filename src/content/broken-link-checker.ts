import { ToolSeoContent } from './types';

export const brokenLinkCheckerContent: ToolSeoContent = {
  toolName: 'Broken Link Checker',
  path: '/broken-link-checker',
  whatIs: {
    heading: 'What is the Single-Page Broken Link Checker?',
    paragraphs: [
      'The Broken Link Checker fetches one target webpage, extracts every internal and external <a href="..."> hyperlink on that page (capped at 200 unique links), and checks each destination URL server-side through our SSRF-safe cached fetcher. It flags dead 4xx/5xx broken links, redirected links (301/302 chains), and slow endpoints taking 1,000 milliseconds or longer.',
      'Even well-maintained blogs and documentation hubs accumulate link rot over months: partner websites shut down, old internal slugs are renamed without updating anchor references, or outbound citations begin returning 403/404 errors or slow multi-hop redirects. Broken outbound and internal links frustrate readers, waste crawler requests, and undermine page quality.',
      'Checking one high-value page at a time up to 200 links delivers rapid, actionable diagnostics with instant filter tabs (All, Broken, Redirected, Slow, Internal, External), exact HTTP status codes, anchor text context, nofollow visibility, final resolved URLs after redirects, and one-click summary copy or CSV spreadsheet export for fast editorial cleanup.',
      'All link verification requests route safely through our SSRF-protected server fetcher with private-network blocking, per-IP rate limiting, bounded concurrency, and 1-hour URL result caching to protect remote hosts while keeping repeat scans snappy.',
    ],
  },
  howToUse: {
    heading: 'How to use the Broken Link Checker',
    steps: [
      {
        step: 1,
        title: 'Enter a single webpage URL to scan',
        description:
          'Paste the full URL of the article, resource hub, or landing page whose links you want to audit and click Scan Page Links.',
      },
      {
        step: 2,
        title: 'Wait for bounded concurrent link verification',
        description:
          'The server extracts up to 200 unique HTTP/HTTPS links, checks them safely with a 1-hour URL cache, and measures each link’s status code, redirect count, and response time.',
      },
      {
        step: 3,
        title: 'Filter Broken, Redirected, and Slow links',
        description:
          'Click the filter tabs to isolate 4xx/5xx dead links, redirected URLs that can be updated directly to their final destination, or slow hosts exceeding 1 second.',
      },
      {
        step: 4,
        title: 'Copy report or export full link CSV',
        description:
          'Download a CSV containing every scanned link URL, anchor text, internal/external classification, HTTP status code, final URL, and response latency.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'An editor audits a pillar guide containing 84 internal and external reference links before a quarterly content refresh.',
    input: {
      'Page URL': 'https://example.com/guides/seo-checklist',
      'Link Cap': 'Up to 200 unique HTTP/HTTPS links on page',
    },
    output: {
      'Summary': '84 checked · 2 Broken (404/410) · 5 Redirected (301) · 3 Slow (>=1000ms)',
      'Actionable Fix': 'Replace the two 404 outbound citations and update 5 internal links to point directly to their final HTTP 200 targets.',
    },
    explanation:
      'Scanning the page surfaces both completely dead external links and internal redirect hops that can be straightened with a quick editorial edit.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Update internal links pointing through 301 redirects directly to the final HTTP 200 destination URL to eliminate wasted hop latency.',
      'Re-verify 403 or 429 external link statuses manually in a browser: Some large publishers block automated link-checker requests even though human readers see the page normally.',
      'Check anchor text context in the table when fixing broken links so you know where the link lives inside your article.',
      'Run broken link scans on top-trafficked pillar guides quarterly, especially pages linking to external tools, statistics, or documentation.',
      'Inspect slow external links (> 1000ms) for pages where visitors expect instant documentation or tool access.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'How many links can the Broken Link Checker scan per page?',
        answer:
          'The scanner extracts and verifies up to 200 unique HTTP and HTTPS anchor links from a single live webpage per audit, deduplicating repeated URLs automatically. Fragment-only page anchors, `mailto:`, `tel:`, and `javascript:` action links are skipped cleanly so reporting stays focused on real crawlable page destinations.',
      },
      {
        question: 'Are checked link statuses cached?',
        answer:
          'Yes, both the initial target page HTML fetch and each individual outbound or internal destination URL status probe are held in a temporary one-hour server cache through our shared SSRF-safe fetcher. Repeat audits finish almost instantaneously while protecting small external blogs and documentation hosts from redundant verification bursts.',
      },
      {
        question: 'What defines a "Slow" link in the report?',
        answer:
          'Any destination URL whose complete server fetch and redirect chain resolution exceeds 1,000 milliseconds (one full second) is tagged under the Slow filter tab. Highlighting sluggish outbound tools or multi-hop redirects helps editors swap unreliable external references or straighten internal links pointing through unnecessary intermediate redirects.',
      },
      {
        question: 'Does a 301 redirected link count as broken?',
        answer:
          'No, redirected links that settle onto a healthy final HTTP 200 destination are grouped separately under the Redirected tab rather than Broken (4xx/5xx). Still, updating internal navigation links and anchor citations directly to their final canonical URL eliminates redundant network hops and improves page crawl efficiency.',
      },
      {
        question: 'Can internal links to localhost or private IPs be checked?',
        answer:
          'No, every link check executes safely through our SSRF-hardened fetcher on the server, which actively rejects loopback hostnames, RFC 1918 private network IP ranges, and cloud instance metadata URLs before making any connection. Only publicly reachable HTTP and HTTPS internet destinations can be scanned during a page audit.',
      },
      {
        question: 'Why do some working websites report 403 Forbidden during a broken link scan?',
        answer:
          'Major publishers, e-commerce retailers, and Cloudflare-protected domains sometimes serve HTTP 403 or 429 bot-protection blocks to automated link checkers while loading HTTP 200 cleanly for human desktop browsers. Whenever a trusted external reference shows 403 in your audit, click the URL in your browser to double-check manually.',
      },
      {
        question: 'Why should broken internal links be fixed before broken external links?',
        answer:
          'Broken internal 404 links directly interrupt navigation inside your own site, waste search engine crawl budget, and break internal PageRank distribution between pillar guides and tools. Fixing internal 404s and straightening 301 internal hops delivers immediate crawlability and user-experience improvements you control completely.',
      },
      {
        question: 'Does the report show which anchor text corresponds to each broken link?',
        answer:
          'Yes, every row in the link audit table displays the extracted anchor text alongside internal/external classification, `rel="nofollow"` visibility, exact HTTP status code, final resolved URL after redirects, and millisecond latency. Exporting the CSV makes locating and updating dead links inside long articles effortless.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'HTTP Status Checker',
        path: '/http-status-checker',
        description: 'Inspect multi-hop redirect details for any specific broken or redirected URL.',
      },
      {
        name: 'Redirect Checker',
        path: '/redirect-checker',
        description: 'Trace loops, 302s, and host consistency on redirected URLs.',
      },
      {
        name: 'XML Sitemap Validator',
        path: '/sitemap-validator',
        description: 'Sample-check sitemap URLs to verify your XML sitemap does not list broken 404 pages.',
      },
      {
        name: 'Meta Tag Analyzer',
        path: '/meta-tag-analyzer',
        description: 'Audit titles, canonicals, headings, and image alt attributes on the same page.',
      },
    ],
  },
};
