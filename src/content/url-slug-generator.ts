import { ToolSeoContent } from './types';

export const urlSlugGeneratorContent: ToolSeoContent = {
  toolName: 'URL Slug Generator & Text Transliterator',
  path: '/url-slug-generator',
  whatIs: {
    heading: 'What is the URL Slug Generator?',
    paragraphs: [
      'The URL Slug Generator is a deterministic string formatter that converts page titles, product names, and multi-language headlines into clean, lowercase, ASCII-safe URL slugs. Readable URLs help human visitors scan link previews before clicking and help developers avoid fragile percent-encoded characters (%C3%BC, %20) across CMS routes, analytics reports, and sitemaps.',
      'Going beyond basic punctuation stripping, the engine performs Unicode normalization and explicit transliteration for extended European and Cyrillic characters (turning German "ß" into "ss", Nordic "ø" into "o", "æ" into "ae", Polish "ł" into "l", and Russian/Ukrainian words into clean Latin syllables), strips emojis, supports optional stop-word removal, custom hyphen or underscore separators, word-boundary max-length capping, and multi-line bulk generation.',
      'Technical SEOs, CMS administrators, and localized storefronts use uniform URL slug generation to standardize product SKU handles, clean up imported blog titles, and maintain predictable URL taxonomies across multi-market directories.',
    ],
  },
  howToUse: {
    heading: 'How to use the URL Slug Generator',
    steps: [
      {
        step: 1,
        title: 'Choose Single Title or Bulk Multi-Line Mode',
        description:
          'Enter one article headline in Single Mode or paste dozens of product names or article titles one per line in Bulk Mode.',
      },
      {
        step: 2,
        title: 'Toggle stop-word removal as needed',
        description:
          'Enable Remove Common Stop Words to strip short filler articles and prepositions ("the", "a", "of", "in", "for", "and") for crisp, keyword-focused slugs.',
      },
      {
        step: 3,
        title: 'Configure separator, lowercase, and max length',
        description:
          'Keep standard hyphens (-) recommended for Google URLs or switch to underscores (_) for file naming, and set an optional maximum character limit that trims cleanly at word boundaries.',
      },
      {
        step: 4,
        title: 'Inspect live URL preview and transliteration output',
        description:
          'Confirm international characters, umlauts, diacritics, and emojis transform cleanly into lowercase alphanumeric URL paths.',
      },
      {
        step: 5,
        title: 'Copy slug(s) or download Bulk CSV',
        description:
          'Copy the generated slug immediately, or in Bulk Mode export a clean CSV mapping every original title to its new URL slug.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'An international publisher converts German and English headlines with emojis and stop words into clean URL paths capped at 45 characters.',
    input: {
      'Input 1 (German)': 'Straße über große Häuser in München 🇩🇪',
      'Input 2 (English + Stop Words On)': 'The Complete Guide to Technical SEO Audits for 2026',
    },
    output: {
      'Output 1': 'strasse-uber-grosse-hauser-in-munchen',
      'Output 2 (Stop Words Off)': 'the-complete-guide-to-technical-seo-audits-for-2026',
      'Output 2 (Stop Words On, Max 45)': 'complete-guide-technical-seo-audits-2026',
    },
    explanation:
      'Explicit transliteration preserves German double-s ("Straße" -> "strasse") instead of silently dropping non-ASCII characters, while stop-word stripping compacts the English path smoothly.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Always separate URL words with hyphens (-) rather than underscores (_): Search crawlers treat hyphens as clear word separators, whereas underscores often join tokens together.',
      'Avoid including years like "2026" inside evergreen guide slugs: Updating content annually is much cleaner when the URL stays /seo-checklist without breaking old links.',
      'Never change published slugs without adding a 301 redirect: Changing a live URL path discards accumulated bookmarks and external links unless a 301 redirect forwards traffic.',
      'Keep slugs concise (roughly 3–6 words): Shorter URLs share cleanly in emails, QR codes, and social posts without ugly truncation.',
      'Use lowercase consistently: Web servers on Linux treat /Blog-Post and /blog-post as separate URLs, which can create accidental duplicate routes.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Does removing stop words from URL slugs help SEO?',
        answer:
          'Removing filler words such as "the", "and", "of", or "for" rarely changes search rankings directly, yet shorter keyword-focused slugs look cleaner inside search snippets, fit comfortably in mobile browser bars, and reduce accidental line wrapping when teammates share links across email, Slack, or documentation.',
      },
      {
        question: 'Why does transliteration handle characters like ß, ø, and ł specially?',
        answer:
          'Standard Unicode NFD decomposition strips accents on letters like é or ü, yet fails on ligatures and stroked characters such as German ß, Nordic ø, æ, or Polish ł. Explicit transliteration tables map those characters cleanly into readable ASCII equivalents like ss, o, ae, and l rather than dropping letters.',
      },
      {
        question: 'Should I use hyphens or underscores in website URLs?',
        answer:
          'Google’s official URL structure guidelines explicitly recommend hyphens over underscores in webpage URLs because search crawlers recognize hyphens as clean word separators, whereas underscores often join neighboring tokens into a single string. Use underscores primarily when generating local programming variables, analytics keys, or asset filenames.',
      },
      {
        question: 'How does max length trimming avoid cutting words in half?',
        answer:
          'Instead of slicing a URL string abruptly at an arbitrary character offset like 50, our formatter evaluates tokens word by word and drops any trailing term that would exceed your chosen limit. This guarantees clean, complete words without awkward half-word endings on every generated slug.',
      },
      {
        question: 'Can I generate slugs for hundreds of product titles at once?',
        answer:
          'Yes, switch to Bulk Mode, paste your product titles, blog headlines, or category labels one per line, and generate standardized slugs in a single instant pass. Afterwards, download a clean two-column CSV pairing every original title with its transliterated URL slug for CMS import.',
      },
      {
        question: 'Does any text I paste get sent to a remote backend?',
        answer:
          'No, Unicode transliteration, character normalization, stop-word filtering, word-boundary trimming, and bulk CSV generation execute completely locally inside your browser using deterministic TypeScript functions. Unpublished product catalogs, editorial calendars, and client site URLs remain strictly private on your device without external server transmission.',
      },
      {
        question: 'Should I put dates or years inside evergreen URL slugs?',
        answer:
          'No, omitting years like 2026 from evergreen URL paths keeps links timeless when you refresh an article annually. Hosting a checklist at /seo-audit rather than /seo-audit-2026 preserves accumulated backlinks, social shares, and bookmarks without forcing 301 redirects every January when you update your content.',
      },
      {
        question: 'What should I do if I change an already published URL slug?',
        answer:
          'Whenever you shorten or rename a live URL slug that has already been indexed or shared externally, configure a permanent 301 redirect from the legacy URL to the new slug immediately. Updating internal links and XML sitemaps at the same time prevents 404 crawl errors.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Redirect Generator',
        path: '/redirect-generator',
        description: 'Map legacy URLs cleanly to your new shortened slugs with 301 redirect rules.',
      },
      {
        name: 'SERP Snippet Preview',
        path: '/serp-snippet-preview',
        description: 'Preview how your new slug appears inside desktop and mobile Google search cards.',
      },
      {
        name: 'Canonical Tag Generator',
        path: '/canonical-tag-generator',
        description: 'Output clean self-referencing canonical tags for finalized URL slugs.',
      },
      {
        name: 'UTM Builder',
        path: '/utm-builder',
        description: 'Append campaign tracking parameters and generate QR codes for your clean URLs.',
      },
    ],
  },
};
