import { ToolSeoContent } from './types';

export const metaDescriptionGeneratorContent: ToolSeoContent = {
  toolName: 'Meta Description Generator',
  path: '/meta-description-generator',
  whatIs: {
    heading: 'What is the Meta Description Generator?',
    paragraphs: [
      'The Meta Description Generator writes 5 search-focused meta descriptions enforced strictly between 140 and 155 characters, ensuring your target keyword appears naturally in every variation while calculating exact desktop Arial 14px pixel widths. Although meta descriptions are not a direct ranking signal, they serve as your organic ad copy on Google Search results pages—persuading searchers that your page holds the exact answer they need.',
      'Large language models are notoriously unreliable at counting characters on their own. To solve that accuracy problem, our backend measures every drafted description in TypeScript using grapheme-aware counting and canvas/Arial width metrics. If an initial AI batch falls outside 140 to 155 characters or drops the keyword, the server automatically regenerates and deterministically refines boundaries so every displayed card stays right inside the target envelope.',
    ],
  },
  howToUse: {
    heading: 'How to use the Meta Description Generator',
    steps: [
      {
        step: 1,
        title: 'Summarize your web page or article content',
        description:
          'Provide a clear 1 to 2 sentence summary of what visitors find on the page (for example, "A technical checklist covering XML sitemaps, canonical tags, and Core Web Vitals fixes").',
      },
      {
        step: 2,
        title: 'Enter the exact target keyword',
        description:
          'Input your primary focus keyword so Google highlights matching terms in bold when searchers query that phrase.',
      },
      {
        step: 3,
        title: 'Select your page type',
        description:
          'Specify whether the page is an educational guide, product page, service landing page, or interactive tool so copy matches reader intent.',
      },
      {
        step: 4,
        title: 'Generate and review exact character and pixel bars',
        description:
          'Click Generate Descriptions or Regenerate to create 5 options strictly measured between 140 and 155 characters and well under Google’s 920-pixel desktop cutoff.',
      },
      {
        step: 5,
        title: 'Copy the HTML meta tag or raw text',
        description:
          'Copy the plain description text for Yoast, Rank Math, Shopify, or Webflow, or copy the full ready-to-paste HTML <meta name="description"> tag.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'An ecommerce store is optimizing a category landing page for ergonomic standing desks.',
    input: {
      'Page Summary': 'Electric dual-motor standing desks with memory presets, cable trays, and 5-year frame warranty',
      'Target Keyword': 'ergonomic standing desk',
      'Page Type': 'Product Category Page',
    },
    output: {
      'Variation 1 (148 chars)': 'Shop dual-motor ergonomic standing desk models with height presets, cable trays, and quiet frames built for home offices and studios today.',
      'Measured Width': '824px / 920px desktop limit',
      'Keyword Included': 'Yes ("ergonomic standing desk")',
    },
    explanation:
      'Fitting cleanly within 140 to 155 characters ensures both desktop and mobile snippets present the core product differentiators cleanly without awkward mid-word truncation.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Stay between 140 and 155 characters to prevent Google truncation while using available visual real estate effectively.',
      'Include the primary keyword naturally once: Google bolds matching query words inside snippet previews, drawing searchers’ eyes directly to your listing.',
      'Avoid duplicating identical meta descriptions across multiple pages: Every indexable URL should receive unique copy summarizing that specific page.',
      'Lead with active value rather than generic site boilerplate: Tell users what they can compare, learn, calculate, or inspect on the page.',
      'Never wrap quotes unnecessarily inside HTML content attributes: Double quotes break naive HTML meta tags unless escaped cleanly as HTML entities.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Why enforce meta descriptions strictly between 140 and 155 characters?',
        answer:
          'Descriptions under 120 characters leave valuable search snippet space unused, whereas copy stretching beyond 155–160 characters or roughly 920 pixels frequently gets cut off with ellipses on desktop and mobile results. Keeping descriptions right inside 140–155 characters preserves clean call-to-action endings.',
      },
      {
        question: 'How does the tool guarantee exact length accuracy if AI miscounts?',
        answer:
          'Every candidate drafted by Gemini is measured deterministically in TypeScript using grapheme counting and width checks. If initial options fall outside the 140–155 character window or drop your keyword, the server automatically triggers a tightening pass and verifies word-boundary limits mathematically.',
      },
      {
        question: 'What is Google desktop pixel width for meta descriptions?',
        answer:
          'Google renders desktop search descriptions in 14px Arial across approximately 920 total pixels spanning roughly two lines. Staying comfortably under 920 pixels alongside 140 to 155 characters prevents visual truncation even when wide characters like M, W, or capital letters dominate.',
      },
      {
        question: 'Does Google always show my custom meta description?',
        answer:
          'Google displays your custom meta description whenever it accurately summarizes the searcher’s query and visible page content, though search engines sometimes dynamically pull a more relevant on-page sentence if a visitor searches a hyper-specific long-tail question answered deeper inside your article.',
      },
      {
        question: 'Can I copy full HTML <meta> tags from this generator?',
        answer:
          'Yes, alongside clean plain-text copy buttons built for WordPress SEO plugins like Yoast or Rank Math, every variation card provides a convenient one-click option to copy a properly escaped HTML <meta name="description"> tag ready to paste straight into custom static site templates.',
      },
      {
        question: 'Is there any limit on regenerating variations?',
        answer:
          'Standard fair-use rate limits apply per session so fast iterative copywriting tests run smoothly without server interruption. Clicking Regenerate explicitly skips temporary SHA-256 response caches and asks our server for a fresh batch of 5 new descriptions without repeating earlier phrasing.',
      },
      {
        question: 'Should I include my primary target keyword in the meta description?',
        answer:
          'Yes, weaving your primary target keyword naturally once into the meta description reassures searchers your webpage matches their exact search intent closely, and Google frequently bolds matching query words inside live desktop and mobile search snippets to draw eyes and lift clicks.',
      },
      {
        question: 'Are page summaries sent here stored or shared publicly?',
        answer:
          'No, submitted page summaries, page categories, and target keywords are transmitted securely over HTTPS strictly to generate your 5 tailored meta descriptions inside temporary server memory and are never published, indexed by search engines, shared externally, or stored in personal user databases.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Title & Meta Length Checker',
        path: '/title-meta-length-checker',
        description: 'Inspect pixel widths and live mobile/desktop truncation interactively as you edit.',
      },
      {
        name: 'SERP Snippet Preview',
        path: '/serp-snippet-preview',
        description: 'Pair titles and descriptions inside an interactive Google search snippet simulator.',
      },
      {
        name: 'Blog Title Generator',
        path: '/blog-title-generator',
        description: 'Draft 10 matching article headlines across how-to, list, question, and comparison styles.',
      },
      {
        name: 'Meta Tag Generator',
        path: '/meta-tag-generator',
        description: 'Generate complete head meta tags including robots, viewport, and Open Graph markup.',
      },
    ],
  },
};
