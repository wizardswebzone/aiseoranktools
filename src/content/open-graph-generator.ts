import { ToolSeoContent } from './types';

export const openGraphGeneratorContent: ToolSeoContent = {
  toolName: 'Open Graph & Social Card Generator',
  path: '/open-graph-generator',
  whatIs: {
    heading: 'What is the Open Graph & Social Card Generator?',
    paragraphs: [
      'The Open Graph & Social Card Generator creates properly escaped Open Graph (<meta property="og:*">) and X / Twitter Card (<meta name="twitter:*">) HTML markup while rendering live visual previews for Facebook, LinkedIn, X (Twitter), and WhatsApp. Without explicit Open Graph tags, messaging apps and social networks guess which headline, snippet, and random page image to display when a link is shared.',
      'This client-side builder outputs complete head markup covering og:type, og:url, og:title, og:description, og:image, og:image:alt, og:site_name, og:locale, and twitter:card properties, flagging relative URLs or overly long titles that risk clipping across mobile social feeds.',
    ],
  },
  howToUse: {
    heading: 'How to use the Open Graph & Social Card Generator',
    steps: [
      {
        step: 1,
        title: 'Fill in social card title, description, and page URL',
        description:
          'Enter a clear share headline (ideally under 65–70 characters), a concise 1–2 sentence description, and the full HTTPS canonical URL of your page.',
      },
      {
        step: 2,
        title: 'Provide your og:image URL and alt description',
        description:
          'Paste the absolute HTTPS link to your 1200×630px social preview graphic along with descriptive og:image:alt text for accessibility.',
      },
      {
        step: 3,
        title: 'Choose og:type, site name, and Twitter Card layout',
        description:
          'Select article or website for og:type, enter your brand site_name, choose summary_large_image or summary for X, and optionally add @site and @creator handles.',
      },
      {
        step: 4,
        title: 'Inspect all four live platform card previews',
        description:
          'Switch between or compare the Facebook, LinkedIn, X (Twitter), and WhatsApp card mockups to see how titles wrap, domains appear, and thumbnails crop.',
      },
      {
        step: 5,
        title: 'Copy the generated HTML markup into your <head>',
        description:
          'Fix any URL or length warnings highlighted below the form, then click Copy Open Graph Tags to paste the snippet directly into your page template.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A SaaS engineering blog wants a consistent 1200×630 link card across LinkedIn, X, Facebook, and WhatsApp group chats when publishing a release post.',
    input: {
      'og:title': 'Zero-Downtime Database Migrations Checklist',
      'og:description': 'Practical expand-and-contract deployment steps for safe schema changes on live production traffic.',
      'og:url': 'https://example.com/blog/zero-downtime-migrations',
      'og:image': 'https://example.com/images/migrations-card.png',
      'twitter:card': 'summary_large_image',
    },
    output: {
      'Generated Block': '11 clean Open Graph + Twitter Card <meta> tags',
      'Displayed Host Label': 'example.com',
      'Validation': 'All URLs absolute HTTPS; title length within social card bounds',
    },
    explanation:
      'All four platforms receive unified title, summary, and image metadata without falling back to sidebar logos or cropped body text.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Use a 1200×630px (1.91:1 aspect ratio) image for og:image: This landscape ratio avoids awkward cropping across Facebook, LinkedIn, and X summary_large_image cards.',
      'Never use relative paths for og:image or og:url: Social crawlers fetch images externally and require a complete https:// domain URL.',
      'Avoid WebP-only images if older messaging apps fail to render them: Standard PNG or JPEG files under 5 MB remain the most widely supported formats across WhatsApp and legacy link unfurlers.',
      'Remember WhatsApp caches link previews aggressively: WhatsApp prioritizes tiny fast-loading images (ideally under 300 KB–600 KB) and caches previews per URL.',
      'Distinguish property="..." (Open Graph) from name="..." (Twitter): Open Graph strictly uses property="og:title" while Twitter cards use name="twitter:card".',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'What is the difference between Open Graph tags and SEO meta tags?',
        answer:
          'Standard HTML title and meta description tags target organic search snippets on Google and Bing, whereas Open Graph and Twitter meta properties govern how links render inside Facebook feeds, LinkedIn posts, X timelines, Slack workspaces, and WhatsApp chats when readers share your URLs socially.',
      },
      {
        question: 'Do I still need twitter:* tags if I already have Open Graph tags?',
        answer:
          'Yes, include at minimum the twitter:card tag set to summary_large_image alongside optional @site and @creator handles. While X falls back to og:title, og:description, and og:image when dedicated Twitter tags are omitted, twitter:card explicitly controls whether X displays a wide hero image or a tiny square thumbnail.',
      },
      {
        question: 'Why does WhatsApp sometimes fail to show my og:image thumbnail?',
        answer:
          'WhatsApp enforces strict download size ceilings and rapid request timeouts when fetching og:image files for link previews. Make sure your preview image is served publicly over HTTPS without login walls, uses widely compatible JPEG or PNG formats, and stays cleanly under 500 KB for reliable rendering.',
      },
      {
        question: 'What image dimensions work best across Facebook, LinkedIn, and X?',
        answer:
          'A single 1200 by 630 pixel image matching a 1.91:1 landscape aspect ratio works cleanly across Facebook, LinkedIn, X summary_large_image cards, Slack, and WhatsApp link previews. Keeping critical text or logos centered inside safe inner margins prevents accidental edge cropping across mobile card containers.',
      },
      {
        question: 'How do I refresh an outdated social card preview after updating tags?',
        answer:
          'Social platforms aggressively cache fetched Open Graph metadata for several days after someone first shares a URL. After deploying updated tags on your server, paste the link into the Meta Sharing Debugger or LinkedIn Post Inspector and trigger a fresh scrape so platforms update stored thumbnails immediately.',
      },
      {
        question: 'Does Open Graph metadata directly boost Google rankings?',
        answer:
          'Open Graph properties are not direct algorithmic ranking signals in Google Search, yet compelling share cards noticeably increase click-through rates and referral engagement across social feeds and messaging apps. Higher social visibility also encourages natural editorial mentions and backlinks from readers who discover your content.',
      },
      {
        question: 'Why should og:image:alt be added alongside og:image?',
        answer:
          'Adding og:image:alt provides accessible descriptive text for screen-reader users browsing social feeds across Facebook, LinkedIn, Mastodon, and X. Whenever social networks fail to load or render an image on slow mobile connections, clear alt text communicates what the shared graphic depicts without leaving an empty box.',
      },
      {
        question: 'Should og:url match my HTML canonical link tag?',
        answer:
          'Yes, always set og:url to the exact same clean, parameter-free canonical HTTPS URL listed in your HTML rel="canonical" link tag. Keeping both values identical ensures social share counts, Facebook Likes, and LinkedIn engagement metrics consolidate onto one permanent URL rather than splitting across UTM-tagged links.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Open Graph Checker',
        path: '/open-graph-checker',
        description: 'Inspect live Open Graph and Twitter Card tags fetched from any published webpage URL.',
      },
      {
        name: 'Meta Tag Generator',
        path: '/meta-tag-generator',
        description: 'Build combined SEO head tags including robots, canonical, viewport, and Open Graph.',
      },
      {
        name: 'Canonical Tag Generator',
        path: '/canonical-tag-generator',
        description: 'Align your og:url value with a clean, tracking-free rel="canonical" link tag.',
      },
      {
        name: 'Image Alt Text Generator',
        path: '/image-alt-text-generator',
        description: 'Draft accessible alt descriptions tailored for images and visual indexing.',
      },
    ],
  },
};
