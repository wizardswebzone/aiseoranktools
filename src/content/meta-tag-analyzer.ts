import { ToolSeoContent } from './types';

export const metaTagAnalyzerContent: ToolSeoContent = {
  toolName: 'Meta Tag & On-Page SEO Analyzer',
  path: '/meta-tag-analyzer',
  whatIs: {
    heading: 'What is the Live Page Meta Tag & On-Page SEO Analyzer?',
    paragraphs: [
      'The Live Page Meta Tag & On-Page SEO Analyzer fetches any public web URL and performs a structured on-page HTML audit covering title tags (both character length and rendered Arial 20px pixel width), meta descriptions (characters and Arial 14px pixel width), canonical URLs, meta robots and HTTP X-Robots-Tag headers, hreflang alternate tags, Open Graph and Twitter Card tags, heading hierarchy from H1 to H6, image alt attribute coverage, visible body word count, and embedded JSON-LD structured data types.',
      'Viewing raw page source manually makes it easy to miss duplicate canonical tags, noindex headers sent outside HTML inside HTTP response headers, missing image alt attributes, skipped heading levels, or titles that stay under 60 characters yet exceed desktop Google’s 580-pixel truncation limit because of uppercase letters. Every section reports an objective Pass, Warn, or Fail status with exact extracted values.',
      'All live HTML fetches execute through our SSRF-safe server proxy with private IP blocking, per-IP rate limiting, and a 1-hour URL cache, while HTML tokenization and SERP pixel metrics run deterministically in plain TypeScript.',
    ],
  },
  howToUse: {
    heading: 'How to use the Meta Tag Analyzer',
    steps: [
      {
        step: 1,
        title: 'Enter any public webpage URL',
        description:
          'Paste a full HTTP or HTTPS article, product, or homepage URL into the analyzer input field and click Analyze Page.',
      },
      {
        step: 2,
        title: 'Inspect the Pass / Warn / Fail scorecard',
        description:
          'Review each on-page SEO check at the top of the report—Title Tag, Meta Description, Canonical, Robots, Hreflang, Social Cards, Headings, Image Alt Coverage, Word Count, and JSON-LD.',
      },
      {
        step: 3,
        title: 'Drill down into headings, hreflang, and JSON-LD schemas',
        description:
          'Expand the detailed outline tree, inspect extracted Schema.org @type labels and validation notes, and list any image URLs missing alt attributes.',
      },
      {
        step: 4,
        title: 'Copy report or export audit CSV',
        description:
          'Copy the complete Markdown/text scorecard or export every check row to CSV for client deliverables or sprint tickets.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A content editor audits a newly published product guide URL before sharing it across marketing channels.',
    input: {
      'Analyzed URL': 'https://example.com/guides/schema-markup',
    },
    output: {
      'Title Tag': 'PASS — 54 chars / 492px (within 580px Google desktop cap)',
      'Canonical & Robots': 'PASS — Self-referencing HTTPS canonical; index, follow',
      'Image Alt Coverage': 'WARN — 80% covered (4 descriptive, 1 missing alt)',
      'JSON-LD Types Found': 'PASS — Article, BreadcrumbList (valid syntax)',
    },
    explanation:
      'The report shows clean SERP sizing, valid structured data, and indexability while catching a single hero screenshot missing an alt attribute.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Measure both character counts and pixel widths: Wide letters like M and W push a 58-character title past 580 pixels on desktop SERPs.',
      'Check HTTP response headers alongside HTML meta tags: A CMS plugin or CDN might send X-Robots-Tag: noindex in HTTP headers even when <meta name="robots"> says index.',
      'Audit single H1 presence and clean H2/H3 nesting: Multiple H1 tags or jumping from H1 directly to H4 weakens semantic section outlines.',
      'Verify JSON-LD types on live pages after template deploys: Missing commas or relative image URLs inside Schema scripts invalidate structured data.',
      'Keep decorative icons marked with alt="" rather than omitting the alt attribute altogether so accessibility checkers distinguish decorative from unlabeled images.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Why does the analyzer check pixel width in addition to character count?',
        answer:
          'Google truncates search titles and meta descriptions based on rendered pixel width rather than fixed character counts, capping desktop titles near 580 pixels in Arial 20px and descriptions near 920 pixels in Arial 14px. Narrow letters like i and l fit many more glyphs than wide uppercase letters.',
      },
      {
        question: 'Can this tool detect noindex directives sent via HTTP headers?',
        answer:
          'Yes, alongside HTML meta robots and googlebot tags inside the document head, the analyzer inspects HTTP X-Robots-Tag headers returned by the origin server. Checking response headers is crucial because CDN rules or staging server configs often block indexing silently without altering your visible HTML template code.',
      },
      {
        question: 'What if my website renders meta tags solely with client-side JavaScript?',
        answer:
          'This analyzer evaluates the raw HTML document returned directly by your server, mirroring first-wave search engine HTML crawling. If core title tags, canonical links, or JSON-LD blocks are missing from server HTML, adding server-side rendering or static pre-rendering prevents crawlers and social bots from missing critical metadata.',
      },
      {
        question: 'How is image alt coverage calculated during the audit?',
        answer:
          'Every image tag extracted from the fetched HTML is inspected for the presence of an alt attribute. Images carrying descriptive alt text or intentionally empty decorative alt attributes count as covered, whereas image elements completely lacking an alt attribute are flagged so editors can resolve accessibility gaps.',
      },
      {
        question: 'Does the JSON-LD check inspect nested @graph arrays?',
        answer:
          'Yes, the structured data parser extracts every script block marked application/ld+json, including single schema objects, multiple standalone blocks, and nested @graph arrays. It lists every detected Schema.org @type label and flags syntax errors such as trailing commas or unclosed braces before search engines encounter them.',
      },
      {
        question: 'Why does the analyzer flag multiple canonical tags on one page?',
        answer:
          'Having two or more canonical link tags, often caused by overlapping SEO plugins or theme templates, creates conflicting signals for search engines. When Google encounters contradictory canonical tags pointing to different URLs, it may ignore all canonical hints and pick an unintended URL variant on its own.',
      },
      {
        question: 'Are inspected URLs or audit results stored permanently on your servers?',
        answer:
          'No, fetched HTML responses are held briefly in a short-lived one-hour server cache strictly to protect origin servers from repeated lookups and enforce fair rate limits. Audit outputs are not written to permanent user profiles or shared across accounts, keeping client diagnostics temporary and private.',
      },
      {
        question: 'Why can some protected websites block automated HTML audits?',
        answer:
          'Sites using strict Web Application Firewalls, bot-challenge interstitials, or private authentication gates may reject server-side fetch requests with HTTP 403 or login redirects. When testing staging or firewalled sites, copy the rendered page HTML and inspect specific elements using our local Heading Structure Checker instead.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Title & Meta Length Checker',
        path: '/title-meta-length-checker',
        description: 'Draft and fine-tune title and description pixel widths with live Google desktop/mobile previews.',
      },
      {
        name: 'Open Graph Checker',
        path: '/open-graph-checker',
        description: 'Preview live social share cards across Facebook, LinkedIn, X, and WhatsApp.',
      },
      {
        name: 'Schema Markup Generator',
        path: '/schema-markup-generator',
        description: 'Generate and validate Schema.org JSON-LD blocks for 15 structured data types.',
      },
      {
        name: 'HTTP Status Checker',
        path: '/http-status-checker',
        description: 'Verify live HTTP response codes, redirect chains, and security headers for any URL.',
      },
    ],
  },
};
