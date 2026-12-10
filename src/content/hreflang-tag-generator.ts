import { ToolSeoContent } from './types';

export const hreflangTagGeneratorContent: ToolSeoContent = {
  toolName: 'Hreflang Tag & Multilingual Sitemap Generator',
  path: '/hreflang-tag-generator',
  whatIs: {
    heading: 'What is the Hreflang Tag Generator?',
    paragraphs: [
      'The Hreflang Tag Generator is a technical internationalization (i18n) utility that builds syntactically accurate hreflang annotations in both HTML <link rel="alternate"> format and XML sitemap <xhtml:link> format. Multilingual and multi-regional websites rely on hreflang signals so Google and Bing serve the appropriate language or country page to searchers rather than showing an English page to Spanish-speaking visitors or mixing up US, UK, and Canadian URLs.',
      'Unlike basic snippet formatters, this generator validates every language code against the official ISO 639-1 list, validates every country code against ISO 3166-1 alpha-2 (catching common mistakes such as "UK" instead of "GB"), enforces absolute URLs, catches duplicate codes, and checks whether the current page URL is included for reciprocal self-referencing.',
    ],
  },
  howToUse: {
    heading: 'How to use the Hreflang Tag Generator',
    steps: [
      {
        step: 1,
        title: 'Add language, optional region, and URL rows',
        description:
          'Enter a 2-letter ISO 639-1 language code (such as "en", "es", "fr", "de"), an optional 2-letter ISO 3166-1 region code (such as "US", "GB", "MX"), and the full HTTPS page URL for each locale.',
      },
      {
        step: 2,
        title: 'Configure your x-default fallback URL',
        description:
          'Provide an x-default URL pointing to your global language-selector page or default English homepage so unmatched visitor locales receive a clean fallback.',
      },
      {
        step: 3,
        title: 'Specify Current Page URL for self-reference verification',
        description:
          'Enter the URL of the page where these tags will be placed so the validator confirms reciprocal self-referencing is present inside your cluster.',
      },
      {
        step: 4,
        title: 'Switch between HTML Link Tags and XML Sitemap output',
        description:
          'Choose HTML <link> tags for small sites embedding annotations inside <head>, or choose XML Sitemap format with xhtml:link entries for large multilingual catalogs.',
      },
      {
        step: 5,
        title: 'Copy tags or download the XML sitemap snippet',
        description:
          'Review any validation errors or warnings, then click Copy Tags to paste directly into your site templates or sitemap generator.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'An ecommerce store operates separate English pricing pages for the United States, United Kingdom, and Germany plus an international fallback selector.',
    input: {
      'Row 1': 'en-US -> https://example.com/en-us/pricing',
      'Row 2': 'en-GB -> https://example.com/en-gb/pricing',
      'Row 3': 'de -> https://example.com/de/pricing',
      'x-default': 'https://example.com/pricing',
      'Self-Reference Page': 'https://example.com/en-us/pricing',
    },
    output: {
      'HTML Tags': '4 <link rel="alternate" hreflang="..." /> tags',
      'XML Sitemap': 'Full <urlset> with 3 <url> blocks containing 4 <xhtml:link> children each',
      'Validation Status': 'Valid ISO 639-1 / ISO 3166-1 codes; reciprocal self-reference confirmed',
    },
    explanation:
      'Notice how "de" targets German speakers worldwide without restricting to DE, while "en-GB" accurately uses ISO code GB rather than the invalid country code UK.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Always use GB instead of UK for the United Kingdom: ISO 3166-1 assigns "GB" to Great Britain and Northern Ireland; Google treats "en-UK" as an invalid country code.',
      'Ensure every URL includes a reciprocal self-referencing tag: Each page in an hreflang group must link to all alternate URLs AND back to itself.',
      'Never use underscores like en_US inside hreflang attributes: Standard BCP 47 syntax requires hyphens (en-US), whereas underscores (en_US) are meant for og:locale tags.',
      'Avoid pointing hreflang tags to redirected or non-canonical URLs: Hreflang targets should always return HTTP 200 and match the page’s own self-referencing canonical tag.',
      'Use XML sitemaps for sites with dozens of country locales: Moving 25+ alternate links per page into an XML sitemap keeps HTML <head> weight lean.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'What is the difference between en and en-US in hreflang?',
        answer:
          'Writing hreflang="en" targets all English-speaking searchers globally regardless of country, whereas hreflang="en-US" narrows targeting specifically to English speakers located in the United States. Combining regional variants like en-US, en-GB, and en-AU alongside a broader language or x-default fallback gives international search visitors accurate currency and spelling.',
      },
      {
        question: 'Why is self-referencing hreflang mandatory?',
        answer:
          'Search engines require bidirectional confirmation across alternate language URLs to verify ownership and prevent unverified cross-site linking. Every localized page must include hreflang entries pointing both to all sibling language versions and back to itself, while each sibling page mirrors that exact cluster in return.',
      },
      {
        question: 'Can I target a country alone without a language code (e.g. hreflang="US")?',
        answer:
          'No, the hreflang specification accepts standalone two-letter ISO 639-1 language codes like "es" or combined language-region pairs like "es-US", never standalone country codes. Entering "US", "GB", or "FR" without a preceding language code fails standard validation and causes crawlers to ignore the annotation completely.',
      },
      {
        question: 'When should I use HTML hreflang tags versus an XML xhtml:link sitemap?',
        answer:
          'Both implementation methods carry identical weight in Google Search and international Bing indexing. Embedding HTML link elements inside page headers works cleanly for small sites supporting two to five locales, whereas XML sitemaps with xhtml:link blocks scale smoothly for large multilingual stores without bloating HTML page weight.',
      },
      {
        question: 'What does hreflang="x-default" signify to search engines?',
        answer:
          'The special x-default attribute designates a fallback URL served whenever a searcher’s browser language or geographic location does not match any of your explicit language-region annotations. Websites commonly point x-default toward a global country-selector page or their primary international English homepage for clean visitor routing.',
      },
      {
        question: 'Does this tool check codes completely offline in my browser?',
        answer:
          'Yes, the complete ISO 639-1 language registry, ISO 3166-1 alpha-2 country code list, duplicate language-region checks, absolute URL checks, and reciprocal self-reference validation run deterministically in plain TypeScript inside your browser. Draft multilingual sitemaps never touch external servers or APIs during formatting.',
      },
      {
        question: 'Why does en-UK fail hreflang validation instead of en-GB?',
        answer:
          'BCP 47 language tags pull region codes strictly from the official ISO 3166-1 alpha-2 standard, which assigns "GB" to the United Kingdom rather than "UK". Writing hreflang="en-UK" is a common international SEO error that causes automated parsers to drop United Kingdom regional targeting completely.',
      },
      {
        question: 'Should each localized hreflang URL also carry its own self-referencing canonical?',
        answer:
          'Yes, every localized URL in an hreflang group should include a self-referencing rel="canonical" link tag pointing to itself rather than consolidating to the English homepage. Pointing canonicals from French or German pages back to English tells Google to drop the translated URLs from the index.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Canonical Tag Generator',
        path: '/canonical-tag-generator',
        description: 'Confirm every localized URL carries an accurate self-referencing canonical URL.',
      },
      {
        name: 'Robots.txt & Sitemap Generator',
        path: '/robots-txt-sitemap-generator',
        description: 'Build standard XML sitemaps and crawler directives for your site architecture.',
      },
      {
        name: 'Meta Tag Analyzer',
        path: '/meta-tag-analyzer',
        description: 'Fetch live localized pages to audit deployed hreflang tags and canonical headers.',
      },
      {
        name: 'Meta Tag Generator',
        path: '/meta-tag-generator',
        description: 'Create localized HTML titles, meta descriptions, and content-language tags.',
      },
    ],
  },
};
