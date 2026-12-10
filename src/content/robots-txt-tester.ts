import { ToolSeoContent } from './types';

export const robotsTxtTesterContent: ToolSeoContent = {
  toolName: 'Robots.txt Tester',
  path: '/robots-txt-tester',
  whatIs: {
    heading: 'What is the Live Robots.txt Tester?',
    paragraphs: [
      'The Live Robots.txt Tester lets webmasters fetch a website’s live /robots.txt file directly—or paste draft robots.txt directives manually—and evaluate whether specific URL paths are allowed or disallowed across major search engines and AI crawlers including Googlebot, Bingbot, GPTBot, ClaudeBot, Google-Extended, and the wildcard * agent.',
      'Modern robots.txt evaluation follows longest-match precedence rules defined in RFC 9309 and Google’s crawler specification rather than top-to-bottom order. When a user-agent block contains overlapping Disallow rules, Allow overrides, * wildcards, and $ end-of-URL anchors, guessing which directive wins often leads to accidentally blocking CSS/JS bundles, staging assets, or entire blog categories.',
      'Whether verifying that you blocked /wp-admin/ without blocking /wp-admin/admin-ajax.php, validating sitemap declarations, or auditing AI training crawler permissions for GPTBot and ClaudeBot, this tester reveals the exact winning rule and agent block immediately. Live fetches are cached for 1 hour via our SSRF-safe server proxy.',
    ],
  },
  howToUse: {
    heading: 'How to use the Robots.txt Tester',
    steps: [
      {
        step: 1,
        title: 'Fetch a live site’s robots.txt or paste custom rules',
        description:
          'Enter any domain or URL and click Fetch Live robots.txt to pull its live /robots.txt via our SSRF-safe server proxy, or edit/paste directives directly in the editor.',
      },
      {
        step: 2,
        title: 'Enter the URL path you want to test',
        description:
          'Type any path (e.g. /blog/guide or /search?q=test) or full URL; the tester normalizes the path and query string automatically.',
      },
      {
        step: 3,
        title: 'Select or inspect User-Agents',
        description:
          'Compare allow/block status simultaneously across Googlebot, Bingbot, GPTBot, ClaudeBot, Google-Extended, and *, or enter a custom User-agent string.',
      },
      {
        step: 4,
        title: 'Inspect matching directives and export results',
        description:
          'Review which exact Allow/Disallow pattern matched and copy the edited robots.txt or export the multi-bot test matrix as CSV.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A site allows Googlebot full blog access while blocking AI training bots from /articles/ and ensuring query parameter pages like /?s=stay are disallowed.',
    input: {
      'Tested Path': '/articles/technical-guide',
      'User-agents Tested': 'Googlebot, Bingbot, GPTBot, ClaudeBot, Google-Extended',
    },
    output: {
      'Googlebot': 'ALLOWED (no matching Disallow under * or Googlebot)',
      'GPTBot / ClaudeBot': 'BLOCKED by "Disallow: /articles/" under specific User-agent block',
      'Sitemaps Found': 'https://example.com/sitemap.xml',
    },
    explanation:
      'Because User-agent: GPTBot matches a specific group in robots.txt, GPTBot ignores the wildcard User-agent: * block and evaluates only the directives inside its dedicated group.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Remember that specific User-agent groups override User-agent: * completely: If you create a dedicated User-agent: Googlebot block, global Disallow rules under * no longer apply to Googlebot unless repeated.',
      'Understand longest-match precedence: Allow: /blog/news/ (11 chars) beats Disallow: /blog/ (6 chars) regardless of which line appears first.',
      'Use robots.txt to control crawling, NOT to hide sensitive pages from search results: Pages blocked by robots.txt can still appear in search results as URL-only snippets if external sites link to them; use meta noindex instead.',
      'Keep wildcard patterns clean: Use * for zero or more characters and $ only when matching the exact end of a URL path.',
      'List your absolute Sitemap URL at the bottom of robots.txt so crawlers discover XML sitemaps without waiting for manual pings.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'How does longest-match priority work in robots.txt?',
        answer:
          'Under RFC 9309 and Googlebot parsing rules, crawlers test every Allow and Disallow rule inside the winning User-agent group against your target path and enforce whichever pattern has the longest character match. Line order does not matter; if an Allow and Disallow rule match with identical length, Allow takes precedence.',
      },
      {
        question: 'Does blocking GPTBot or ClaudeBot affect Google Search rankings?',
        answer:
          'No, GPTBot and ClaudeBot operate independently from Googlebot search indexing. Adding dedicated User-agent blocks for AI training scrapers or setting Disallow: / for Google-Extended opts out of model training pipelines without restricting Googlebot from crawling, rendering, and ranking your pages in organic Google Search.',
      },
      {
        question: 'What happens if a site has no robots.txt file (returns 404)?',
        answer:
          'When requesting /robots.txt returns HTTP 404 Not Found or 410 Gone, search engines treat the domain as having no crawl restrictions and proceed to crawl all publicly discoverable URLs. By contrast, persistent 5xx server errors on /robots.txt can cause Googlebot to pause crawling across the entire site temporarily.',
      },
      {
        question: 'Can I test edited robots.txt rules before uploading to my server?',
        answer:
          'Yes, after loading your live /robots.txt file or pasting fresh directives into the editor, every edit evaluates immediately inside your browser against Googlebot, Bingbot, GPTBot, ClaudeBot, Google-Extended, and wildcard agents. Testing draft rules locally stops accidental production lockouts before publishing changes live.',
      },
      {
        question: 'Do query parameters like ?utm_source= get tested by robots.txt rules?',
        answer:
          'Yes, crawlers evaluate the full path plus query string starting from the leading slash, which makes wildcard rules like `Disallow: /*?sort=` or `Disallow: /*?s=` effective at stopping crawler traps on search filters and faceted navigation. Always test concrete URLs with parameters attached before deploying.',
      },
      {
        question: 'Why does adding a specific User-agent: Googlebot block override User-agent: *?',
        answer:
          'Per RFC 9309, crawlers obey only the single most specific matching User-agent group rather than merging wildcard rules with agent-specific blocks. Creating a separate `User-agent: Googlebot` section causes Googlebot to ignore every Disallow line under `User-agent: *` unless you explicitly repeat those shared rules.',
      },
      {
        question: 'What do the * wildcard and $ anchor symbols mean in robots.txt?',
        answer:
          'An asterisk wildcard `*` matches any sequence of zero or more characters anywhere in the path, while a trailing dollar sign `$` anchors the pattern strictly to the exact end of the URL. For example, `Disallow: /*.pdf$` blocks direct `.pdf` file paths without blocking `/pdf-guide/`.',
      },
      {
        question: 'Can robots.txt remove an already indexed URL from Google Search?',
        answer:
          'No, blocking a URL in robots.txt stops Googlebot from fetching page content, yet Google can still keep the URL indexed as a link-only result if external domains point to it. To drop a page from search results reliably, keep crawling allowed and serve a `noindex` meta tag.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Robots.txt & Sitemap Generator',
        path: '/robots-txt-sitemap-generator',
        description: 'Build production robots.txt templates and companion XML sitemaps cleanly.',
      },
      {
        name: 'Google Indexability Checker',
        path: '/google-index-checker',
        description: 'Check robots.txt access alongside noindex tags, canonicals, and HTTP status codes.',
      },
      {
        name: 'XML Sitemap Validator',
        path: '/sitemap-validator',
        description: 'Verify your sitemap XML declared inside robots.txt has valid formatting and HTTP 200 URLs.',
      },
      {
        name: 'HTTP Status Checker',
        path: '/http-status-checker',
        description: 'Verify that /robots.txt and listed URLs return clean HTTP 200 status codes.',
      },
    ],
  },
};
