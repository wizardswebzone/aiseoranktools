import { ToolSeoContent } from './types';

export const metaTagGeneratorContent: ToolSeoContent = {
  toolName: 'HTML Meta Tag Generator',
  path: '/meta-tag-generator',
  whatIs: {
    heading: 'What is the HTML Meta Tag Generator?',
    paragraphs: [
      'The HTML Meta Tag Generator is a browser-based utility that constructs standardized <head> metadata for web pages using deterministic formatting rules. Search engines, web browsers, and social messaging apps inspect HTML meta elements to identify a page title, concise summary description, canonical origin, crawl permissions, mobile viewport scaling, and social preview imagery.',
      'By generating title, meta description, robots, canonical link, viewport, Open Graph, and X (Twitter) Card markup together in one structured output, the tool prevents character escaping bugs, missing closing slashes, and malformed directive strings. Every calculation runs locally in your browser without sending unpublished drafts or staging URLs to external servers.',
    ],
  },
  howToUse: {
    heading: 'How to use the HTML Meta Tag Generator',
    steps: [
      {
        step: 1,
        title: 'Enter your SEO title and meta description',
        description:
          'Write a descriptive page title around 50–60 characters and a factual meta description around 140–155 characters. Live character counters update immediately as you type.',
      },
      {
        step: 2,
        title: 'Set robots directives and viewport rules',
        description:
          'Choose whether search crawlers should index and follow links on the page, toggle optional directives such as noarchive or max-image-preview:large, and confirm the responsive viewport setting.',
      },
      {
        step: 3,
        title: 'Add canonical URL, language, and author metadata',
        description:
          'Provide a full HTTPS canonical URL so duplicate query strings consolidate cleanly, and optionally specify content-language or author tags.',
      },
      {
        step: 4,
        title: 'Toggle Open Graph and Twitter Card output',
        description:
          'Enable Open Graph and Twitter Card switches and enter an og:image URL and site handle to include social share tags alongside standard SEO tags.',
      },
      {
        step: 5,
        title: 'Review warnings and copy the HTML snippet',
        description:
          'Check any automated notices regarding long titles or relative URLs, then click Copy HTML Tags to paste directly inside your template <head> section.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A product marketing team launching a new pricing comparison article needs clean HTML head tags covering Google crawling directives, canonical consolidation, and social link previews.',
    input: {
      'Title Tag': 'Team Project Software Pricing Comparison 2026',
      'Meta Description': 'Compare monthly seat costs, storage tiers, and API limits across five team project management tools in this updated breakdown.',
      'Robots Directive': 'index, follow, max-image-preview:large',
      'Canonical URL': 'https://example.com/guides/project-software-pricing',
    },
    output: {
      'Generated Tags Count': '12 escaped HTML <meta> and <link> elements',
      'Canonical & Social Sync': 'Consistent title, description, and HTTPS URL across SERP and Open Graph',
      'Syntax Warnings': '0 warnings detected',
    },
    explanation:
      'The generator encodes special HTML entities such as ampersands and quotes automatically, outputs uniform XHTML-safe tags, and syncs title and description values across standard meta tags and social properties.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Avoid unescaped quotes or ampersands in content attributes: An unescaped double quote inside content="..." prematurely closes the HTML attribute and hides trailing words from crawlers.',
      'Always use absolute HTTPS URLs for canonical and og:image fields: Relative paths such as /images/card.png frequently fail when parsed by external social scrapers and feed readers.',
      'Do not combine noindex with canonical URLs pointing elsewhere without reason: Mixing conflicting crawl signals confuses search engines about whether a page should be consolidated or dropped.',
      'Keep the viewport tag intact on responsive pages: Omitting width=device-width, initial-scale=1.0 prevents mobile browsers from scaling typography properly.',
      'Keep each page title and description unique across your site: Reusing identical head tags across dozens of URLs makes search snippets harder to distinguish for users.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Which HTML meta tags actually matter for Google Search?',
        answer:
          'Google Search relies primarily on the title element, meta description, meta robots, mobile viewport, and canonical link tag. Google ignores the legacy meta keywords tag completely for web rankings, so this generator focuses exclusively on active head elements that control indexing, snippet presentation, mobile rendering, and social previews.',
      },
      {
        question: 'Where do generated meta tags go in an HTML document?',
        answer:
          'Place all generated tags inside the opening and closing head element near the top of your HTML document before body markup begins. Keep character encoding and the responsive viewport declaration at the very top so browsers decode text properly and set mobile scaling prior to rendering page styles.',
      },
      {
        question: 'Should I put both Open Graph and Twitter meta tags on every page?',
        answer:
          'Yes, including core Open Graph properties alongside Twitter card and site handle tags ensures Facebook, LinkedIn, Slack, WhatsApp, and X display uniform titles, summaries, and rich preview images. Most platforms fall back to Open Graph when Twitter tags are absent, yet defining both prevents mismatched share cards.',
      },
      {
        question: 'What does max-image-preview:large do in a robots meta tag?',
        answer:
          'The max-image-preview:large directive signals to Google crawlers that full-width preview thumbnails may be shown alongside your page in Google Discover, Google Images, and visual search cards. Without this directive or with restrictive preview settings, search results may downgrade visual cards to small low-click thumbnails.',
      },
      {
        question: 'Does a meta description guarantee Google will display it verbatim?',
        answer:
          'No, Google frequently constructs dynamic snippets directly from on-page paragraphs when a searcher enters a specific long-tail question or phrase. Nevertheless, supplying a clear, factual meta description between 140 and 155 characters improves snippet quality for broad queries and stops random boilerplate menus from appearing.',
      },
      {
        question: 'Does this tool store or transmit my meta tag inputs?',
        answer:
          'No, everything executes locally in TypeScript inside your active browser session with zero external requests. You can generate metadata safely for private staging sites, unreleased product launches, confidential client builds, or internal web apps without transmitting titles, descriptions, or URLs to any third-party database.',
      },
      {
        question: 'Why should canonical URLs always use full HTTPS links?',
        answer:
          'Using absolute HTTPS URLs prevents ambiguity when pages load over alternate subdomains, HTTP redirects, or tracking query parameters. Relative paths inside canonical link elements are easier for template bugs to break, whereas full absolute URLs tell crawlers unmistakably which exact origin and protocol should be indexed.',
      },
      {
        question: 'Can using noindex and a canonical tag together cause crawling conflicts?',
        answer:
          'Yes, combining noindex with a canonical URL pointing to a different page sends contradictory signals to search bots. Google recommends using canonical links without noindex when consolidating duplicate variants, or using noindex alone when you genuinely want a page excluded from search results completely.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Title & Meta Length Checker',
        path: '/title-meta-length-checker',
        description: 'Verify desktop and mobile Arial pixel widths for your generated title and description.',
      },
      {
        name: 'Open Graph Generator',
        path: '/open-graph-generator',
        description: 'Preview Facebook, LinkedIn, X, and WhatsApp share cards side by side.',
      },
      {
        name: 'Canonical Tag Generator',
        path: '/canonical-tag-generator',
        description: 'Inspect canonical URLs for trailing slashes, parameters, and protocol mismatches.',
      },
      {
        name: 'Robots.txt & Sitemap Generator',
        path: '/robots-txt-sitemap-generator',
        description: 'Generate crawl rules and XML sitemap markup to pair with your page robots tags.',
      },
    ],
  },
};
