import { ToolSeoContent } from './types';

export const canonicalTagGeneratorContent: ToolSeoContent = {
  toolName: 'Canonical URL Tag Generator & Inspector',
  path: '/canonical-tag-generator',
  whatIs: {
    heading: 'What is the Canonical Tag Generator?',
    paragraphs: [
      'The Canonical Tag Generator constructs clean HTML <link rel="canonical" href="..." /> tags and equivalent HTTP Link header directives while inspecting target URLs for common canonicalization errors. Websites regularly expose duplicate or near-duplicate URLs through UTM campaign parameters, session IDs, sort filters, HTTP versus HTTPS protocols, trailing-slash inconsistencies, or syndication.',
      'When you enter your preferred canonical URL—and optionally an alternate page URL being consolidated—this browser utility detects relative paths, non-HTTPS protocols, hash fragments, tracking query strings, uppercase path casing, and trailing-slash mismatches so search engines receive clear, unambiguous consolidation signals.',
      'E-commerce catalogs with color or price sort parameters, publishers syndicating partner articles, and engineering teams running HTTPS migrations benefit from auditing canonical URLs before deployment so crawl budget and link authority remain focused on one authoritative page URL.',
    ],
  },
  howToUse: {
    heading: 'How to use the Canonical Tag Generator',
    steps: [
      {
        step: 1,
        title: 'Enter the preferred canonical URL',
        description:
          'Type or paste the exact authoritative HTTPS URL that search engines should index and display in search results.',
      },
      {
        step: 2,
        title: 'Optionally paste a duplicate or variant page URL',
        description:
          'Enter the current page URL (for example a trailing-slash mismatch or cross-domain syndication copy) to check for trailing-slash conflicts or cross-domain flags.',
      },
      {
        step: 3,
        title: 'Review automated URL diagnostics',
        description:
          'Check any red errors or amber warnings alerting you to relative paths, utm_* parameters, gclid/fbclid tokens, HTTP schemes, or #anchor fragments.',
      },
      {
        step: 4,
        title: 'Apply the suggested cleaned URL if tracking params exist',
        description:
          'If query tracking parameters were detected, click Use Stripped Canonical URL to produce a clean canonical URL automatically.',
      },
      {
        step: 5,
        title: 'Copy the HTML tag or HTTP Link header',
        description:
          'Copy the <link rel="canonical"> element for HTML pages, or copy the HTTP Link header when configuring canonicals on PDF downloads and non-HTML files.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'An ecommerce manager inspects a product URL copied from an email campaign link that accidentally kept tracking parameters and a trailing-slash mismatch.',
    input: {
      'Entered Canonical URL': 'https://example.com/shoes/trail-runner?utm_source=email&gclid=123#reviews',
      'Current Page URL': 'https://example.com/shoes/trail-runner/',
    },
    output: {
      'Detected Diagnostics': 'Tracking parameters (utm_source, gclid), #reviews fragment, and trailing slash mismatch',
      'Stripped Clean URL': 'https://example.com/shoes/trail-runner',
      'HTML Output': '<link rel="canonical" href="https://example.com/shoes/trail-runner" />',
    },
    explanation:
      'Stripping transient tracking tokens and hash fragments ensures link equity from tagged campaign clicks consolidates cleanly onto one permanent product URL.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Always write full absolute URLs including https://: Relative canonical paths like <link rel="canonical" href="/about"> are ambiguous across subdomains and protocols.',
      'Include self-referencing canonical tags on unique pages: Pointing every clean page to itself defends against external scrapers or unexpected query strings appended in social shares.',
      'Never include paginated pages pointing all pages back to Page 1: Category page 2 and page 3 should self-canonicalize rather than pointing to page 1 so deeper items remain discoverable.',
      'Keep trailing slashes consistent across canonicals, internal links, and sitemaps: Mixing /blog and /blog/ across internal navigation forces search engines to pick one arbitrarily.',
      'Use HTTP Link headers for PDF files: Since PDFs lack an HTML <head>, send Link: <https://example.com/doc.pdf>; rel="canonical" in server response headers.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'What is the difference between a canonical tag and a 301 redirect?',
        answer:
          'A 301 redirect permanently forwards visitors and search bots away from a retired URL to its new destination. By contrast, a rel="canonical" link tag leaves both URLs accessible to visitors—such as UTM-tagged links or filtered catalog views—while instructing search engines which single authoritative URL should receive indexing credit.',
      },
      {
        question: 'Should a canonical URL strip utm_source and fbclid query parameters?',
        answer:
          'Yes, analytics campaign tags and paid advertising click IDs identify where traffic originated rather than representing unique page content. Stripping utm_source, fbclid, and gclid parameters inside your canonical URL stops thousands of parameterized share links from fragmenting link signals and duplicating identical pages in search indexes.',
      },
      {
        question: 'Do hash fragments like #pricing belong inside canonical tags?',
        answer:
          'No, search engines treat URL hash fragments like #pricing or #reviews as client-side browser scroll anchors rather than distinct server pages. Leaving hash fragments inside a canonical URL adds zero SEO benefit, violates standard canonical formatting rules, and can cause automated URL matchers to warn about malformed canonical tags.',
      },
      {
        question: 'Is rel="canonical" a strict directive or a hint to Google?',
        answer:
          'Google treats rel="canonical" as a strong hint rather than an absolute rule. Reinforcing your chosen canonical URL with consistent internal anchor links, clean HTTPS redirects, XML sitemap entries, and matching Open Graph og:url metadata helps crawlers honor your declared canonical URL reliably without overriding it.',
      },
      {
        question: 'When should I use the HTTP Link header canonical format?',
        answer:
          'Sending a canonical URL inside the HTTP Link response header behaves identically to HTML link elements in Google Search. Because downloadable PDF whitepapers, CSV reports, and binary documents have no HTML head section, configuring the HTTP Link header lets your server consolidate credit back to your primary landing page.',
      },
      {
        question: 'Can canonical tags point across different domains?',
        answer:
          'Yes, cross-domain canonicalization is widely supported when republishing press releases, partner guides, or syndicated articles across external websites. Pointing the syndicated copy’s rel="canonical" link back to the original publisher’s HTTPS URL tells Google which domain published the authoritative source and prevents duplicate competition.',
      },
      {
        question: 'Should every unique indexable page include a self-referencing canonical tag?',
        answer:
          'Yes, adding a self-referencing canonical tag on every clean URL protects your site whenever external sites append tracking parameters, uppercase paths, or mixed trailing slashes to backlinks. Self-referencing canonicals make your preferred HTTPS URL format explicit across crawlers without changing how real visitors browse your pages.',
      },
      {
        question: 'Does trailing-slash inconsistency cause duplicate canonical warnings?',
        answer:
          'Yes, mixing URLs with and without trailing slashes across canonical tags, sitemaps, and navigation links creates two technically distinct paths on most web servers. Choose one consistent convention site-wide and enforce 301 redirects from the alternate format so canonical tags always resolve cleanly onto the matching final URL.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Redirect Generator',
        path: '/redirect-generator',
        description: 'Build server-side 301 redirects when consolidating retired or duplicate paths permanently.',
      },
      {
        name: 'Meta Tag Generator',
        path: '/meta-tag-generator',
        description: 'Generate canonical tags alongside HTML titles, meta descriptions, and robots directives.',
      },
      {
        name: 'UTM Builder',
        path: '/utm-builder',
        description: 'Create clean tagged campaign URLs without polluting your underlying canonical structure.',
      },
      {
        name: 'Hreflang Tag Generator',
        path: '/hreflang-tag-generator',
        description: 'Coordinate multilingual alternate annotations alongside localized canonical tags.',
      },
    ],
  },
};
