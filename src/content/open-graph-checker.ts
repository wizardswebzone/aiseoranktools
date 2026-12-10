import { ToolSeoContent } from './types';

export const openGraphCheckerContent: ToolSeoContent = {
  toolName: 'Open Graph Checker',
  path: '/open-graph-checker',
  whatIs: {
    heading: 'What is the Open Graph & Social Link Preview Checker?',
    paragraphs: [
      'The Open Graph Checker fetches any live webpage URL, extracts its Open Graph (og:title, og:description, og:image, og:url, og:site_name, og:type) and Twitter Card (twitter:card, twitter:title, twitter:description, twitter:image) meta tags, and renders realistic link previews across Facebook, LinkedIn, X (formerly Twitter), and WhatsApp.',
      'Beyond previewing text truncation, the checker fetches the referenced og:image or twitter:image URL directly through our SSRF-safe server proxy to verify that the image actually loads with HTTP 200, uses a supported raster format (PNG, JPEG, or WebP rather than SVG), and measures real pixel dimensions from image headers to flag missing, broken, relative, or undersized thumbnails before you share the link publicly.',
      'Social messaging platforms aggressively cache link preview metadata for days or weeks after an initial crawl. Catching missing thumbnails, broken 404 image URLs, SVG assets ignored by crawlers, relative image paths, or small square logos that trigger awkwardly cropped cards prior to publishing prevents blank shares across Slack channels, email newsletters, LinkedIn feeds, X timelines, and WhatsApp chats.',
    ],
  },
  howToUse: {
    heading: 'How to use the Open Graph Checker',
    steps: [
      {
        step: 1,
        title: 'Enter the live webpage URL to preview',
        description:
          'Paste any public article, landing page, or product URL and click Inspect Link Preview.',
      },
      {
        step: 2,
        title: 'Switch between Facebook, LinkedIn, X, and WhatsApp tabs',
        description:
          'Inspect how your extracted Open Graph and Twitter Card metadata renders across all four major social feeds and messaging apps.',
      },
      {
        step: 3,
        title: 'Check the og:image diagnostic panel',
        description:
          'Verify image HTTP status, MIME content type, file byte size, and actual detected pixel width × height against the 1200×630 large-card benchmark.',
      },
      {
        step: 4,
        title: 'Copy extracted meta tags or export CSV audit',
        description:
          'Copy the formatted tag summary or export all OG and Twitter tag values to CSV, or jump straight into our Open Graph Generator to rebuild updated tags.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A marketing manager tests a blog post URL prior to promoting it on LinkedIn and WhatsApp.',
    input: {
      'Target URL': 'https://example.com/launch-post',
    },
    output: {
      'Extracted Image': 'https://example.com/media/banner.png (HTTP 200, image/png)',
      'Measured Dimensions': '600×315px (WARN — smaller than recommended 1200×630px)',
      'Facebook / LinkedIn / X / WhatsApp Cards': 'Interactive live card previews rendered with domain attribution',
    },
    explanation:
      'While the tags load cleanly, measuring the image binary header reveals it is only 600×315px, alerting the designer to swap in a 1200×630 asset for sharp Retina cards.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Always publish a 1200×630px (1.91:1 aspect ratio) PNG, JPEG, or WebP og:image: Images smaller than 200×200px are frequently rejected by Facebook and LinkedIn scrapers.',
      'Never use relative paths like /images/card.png in og:image: Social bots expect full absolute https:// URLs.',
      'Keep og:image file sizes under 5 MB (ideally under 500 KB): Oversized multi-megabyte PNGs cause WhatsApp preview crawlers to time out and drop thumbnails.',
      'Avoid SVG images for og:image: Facebook, LinkedIn, X, and WhatsApp all ignore vector SVG social cards.',
      'Include explicit og:image:width and og:image:height meta tags so first-time shares render thumbnails immediately without extra scraper passes.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'What are the ideal og:image dimensions for Facebook, LinkedIn, X, and WhatsApp?',
        answer:
          'Use a landscape image sized at 1200 by 630 pixels matching a 1.91:1 aspect ratio for universal compatibility across social feeds. That single high-resolution graphic renders sharply on Facebook posts, LinkedIn cards, X summary_large_image timelines, Slack previews, and WhatsApp chats without triggering blurry upscaling or awkward edge cropping.',
      },
      {
        question: 'How does the checker know an image’s width and height without loading the entire page in a headless browser?',
        answer:
          'Our server inspects the extracted `og:image` URL directly through our SSRF-safe proxy and parses binary image header metadata—covering PNG IHDR chunks, JPEG SOF markers, WebP VP8 frames, and GIF dimensions—deterministically in TypeScript. That gives instant pixel width, height, byte size, and MIME type verification cleanly without browser overhead.',
      },
      {
        question: 'Why does X show a small square card instead of a wide image?',
        answer:
          'X (Twitter) defaults to rendering a small compact square thumbnail whenever `<meta name="twitter:card" content="summary_large_image" />` is omitted or set simply to `summary`. Adding `summary_large_image` alongside a valid 1200x630 HTTPS image unlocks the full-width visual share card across X desktop and mobile feeds.',
      },
      {
        question: 'Why did my updated Open Graph image not show immediately on Facebook or LinkedIn?',
        answer:
          'Social platforms and messaging apps aggressively cache parsed Open Graph metadata for days after an initial URL share. Once our checker confirms your live HTML serves updated tags and a valid image, use Meta Sharing Debugger or LinkedIn Post Inspector to clear cached card data and force an immediate re-scrape.',
      },
      {
        question: 'Are external image fetches protected against SSRF?',
        answer:
          'Yes, every target webpage and `og:image` check executes strictly through our shared SSRF-hardened `safeFetch()` helper on the server. It validates URL protocols, blocks private RFC 1918 networks, loopback hosts, and cloud metadata IPs, enforces strict response size limits, and holds lookups in a temporary 1-hour cache.',
      },
      {
        question: 'Why do WhatsApp and Slack sometimes drop large PNG preview images?',
        answer:
          'Messaging apps impose tight fetch timeouts and strict file size caps—frequently timing out on multi-megabyte uncompressed PNG banners or slow image CDNs. Compressing your social preview graphic below 500 KB as an optimized PNG or JPEG ensures instant thumbnail delivery across mobile WhatsApp, Slack, and Telegram previews.',
      },
      {
        question: 'Can I use SVG files for og:image or twitter:image?',
        answer:
          'No, Facebook, LinkedIn, X, Discord, and WhatsApp scrapers ignore vector SVG URLs inside `og:image` tags and frequently fall back to blank share cards. Always export your Open Graph social share graphic as a standard raster PNG, JPEG, or widely supported WebP image hosted on an HTTPS URL.',
      },
      {
        question: 'What happens if my page uses client-side JavaScript to inject Open Graph tags?',
        answer:
          'Social link scrapers like Facebookbot, LinkedInBot, and WhatsApp fetch raw server HTML without executing client-side React or Vue hydration scripts. If your Open Graph tags appear only after JavaScript runs in the browser, share previews will stay blank until you render meta tags server-side or statically.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Open Graph Generator',
        path: '/open-graph-generator',
        description: 'Create and copy updated Open Graph and Twitter Card HTML meta tags.',
      },
      {
        name: 'Meta Tag Analyzer',
        path: '/meta-tag-analyzer',
        description: 'Run a full on-page HTML audit covering titles, canonicals, headings, alt text, and JSON-LD.',
      },
      {
        name: 'Meta Tag Generator',
        path: '/meta-tag-generator',
        description: 'Build a complete <head> meta tag block including SEO, Open Graph, and Twitter tags.',
      },
      {
        name: 'Image Compressor',
        path: '/image-compressor',
        description: 'Shrink oversized og:image PNG or JPG banners under 500 KB for fast WhatsApp previews.',
      },
    ],
  },
};
