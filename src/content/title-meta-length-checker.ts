import { ToolSeoContent } from './types';

export const titleMetaLengthCheckerContent: ToolSeoContent = {
  toolName: 'Title & Meta Description Length Checker',
  path: '/title-meta-length-checker',
  whatIs: {
    heading: 'What is the Title & Meta Description Length Checker?',
    paragraphs: [
      'The Title & Meta Description Length Checker is a deterministic on-page SEO calculator that measures both exact grapheme character counts and rendered pixel widths for Google search snippets. Because proportional fonts like Arial assign different widths to narrow letters such as "i" or "l" versus wide uppercase letters like "W" or "M", two 58-character titles can occupy dramatically different horizontal space on a search results page.',
      'This tool uses the browser HTML5 Canvas API configured with Arial 20px for titles (targeting ~580px desktop width) and Arial 14px for meta descriptions (targeting ~920px desktop width). It calculates real-time desktop and mobile previews, indicating precisely where Google truncation with an ellipsis occurs.',
    ],
  },
  howToUse: {
    heading: 'How to use the Title & Meta Description Length Checker',
    steps: [
      {
        step: 1,
        title: 'Enter your proposed page title tag',
        description:
          'Type or paste your page title into the Title input field. Watch both the character counter and the Arial 20px pixel gauge update instantly.',
      },
      {
        step: 2,
        title: 'Enter your meta description draft',
        description:
          'Paste your 1–2 sentence page summary into the Meta Description box to check character count against 158 characters and pixel width against 920 pixels.',
      },
      {
        step: 3,
        title: 'Inspect the Desktop and Mobile SERP previews',
        description:
          'Switch between or compare the simulated Desktop and Mobile search snippets to spot cut-off words before publishing.',
      },
      {
        step: 4,
        title: 'Trim wide words or filler phrasing',
        description:
          'If a preview displays a truncation warning, replace all-caps strings or redundant modifiers with concise words until both status bars stay green.',
      },
      {
        step: 5,
        title: 'Copy the finalized title and description',
        description:
          'Use Copy Title, Copy Description, or Copy Summary to paste the approved strings directly into your CMS or HTML template.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'An editor compares two title variations that look similar by character count but render very differently in pixel width on Google Desktop.',
    input: {
      'Option A (54 chars, title case with wide glyphs)': 'WIDER MARKETING WORKFLOW BENCHMARK REPORT FOR AGENCIES',
      'Option B (54 chars, standard mixed case)': 'B2B Marketing Workflow Benchmark Report for Agencies',
      'Meta Description (148 chars)': 'Review updated 2026 benchmarks covering campaign turnaround times, team sizing, and tooling budgets across 240 independent marketing agencies.',
    },
    output: {
      'Option A Pixel Width': '~675px (Exceeds 580px desktop budget — truncated)',
      'Option B Pixel Width': '~492px (Within 580px budget — displays cleanly)',
      'Description Pixel Width': '~835px of 920px budget (No truncation)',
    },
    explanation:
      'Even though both titles contain exactly 54 characters, uppercase glyphs push Option A nearly 100px past desktop SERP limits, triggering an ellipsis cut-off. Option B stays cleanly inside the container.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Avoid writing titles in ALL CAPS: Uppercase characters are roughly 25–35% wider in Arial 20px than lowercase characters, reducing how many words fit before truncation.',
      'Front-load primary topics within the first 45 characters: Even when mobile displays wrap onto two lines, leading with core intent helps scanners recognize relevance immediately.',
      'Watch out for wide emojis and pipes: Decorative symbols add substantial horizontal pixel width and often push the brand suffix past the 580px cutoff.',
      'Remember brand suffixes added by your CMS: If your WordPress or Next.js template appends " | Brand Name" (about 120–160px) automatically, test the combined final string here.',
      'Avoid vague clickbait descriptions: Keep meta descriptions informative and specific to the target page so searchers understand what is on the page before clicking.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Why measure SEO titles in pixels instead of just characters?',
        answer:
          'Google search results allocate horizontal container width in pixels rather than fixed character slots. In Arial, an uppercase "W" is more than four times wider than a lowercase "i". Checking Arial pixel width detects overflow on wide words that character limits alone miss.',
      },
      {
        question: 'What are Google’s approximate pixel width limits for desktop?',
        answer:
          'On standard desktop search results, Google typically displays titles up to roughly 580 to 600 pixels in 20px Arial and two-line descriptions up to roughly 920 pixels in 14px Arial. Staying safely inside 580px and 920px minimizes unexpected mid-word truncation and preserves clean calls to action.',
      },
      {
        question: 'How does mobile SERP width differ from desktop?',
        answer:
          'Mobile search cards allow titles to wrap across two lines while capping total snippet descriptions slightly tighter around 680 pixels depending on device screen width, date prefixes, or favicon breadcrumbs. Previewing both desktop and mobile layouts together helps catch awkward line breaks or hidden words before publishing.',
      },
      {
        question: 'How does this tool handle emojis and non-English characters?',
        answer:
          'Character counting uses Intl.Segmenter grapheme clustering so multi-codepoint emojis and accented characters each count accurately as single glyphs. Meanwhile, the HTML5 Canvas engine measures actual rendered pixel width across Latin, Cyrillic, Arabic, and CJK scripts so international titles stay cleanly formatted without overflowing.',
      },
      {
        question: 'Is there a minimum length for titles and descriptions?',
        answer:
          'Titles shorter than 30 characters or roughly 280 pixels often waste valuable descriptive space and look sparse next to competing listings. Similarly, meta descriptions shorter than 100 characters frequently prompt search engines to discard your summary and pull longer sentence fragments directly from page body copy.',
      },
      {
        question: 'Does this tool call an AI API or store my titles?',
        answer:
          'No, every character count, pixel width calculation, and truncation preview runs deterministically in your browser using HTML5 Canvas and plain TypeScript with zero external network requests. Your unpublished headlines, client URLs, and draft product copy never leave your device or touch any server logs.',
      },
      {
        question: 'Why does Google sometimes rewrite my title even if the pixel width fits?',
        answer:
          'Google may replace titles that look repetitive, stuff multiple keywords, omit clear page branding, or differ sharply from the main H1 heading on the page. Writing a clear, unique title that matches both user search intent and your visible page headline significantly reduces unwanted rewrites.',
      },
      {
        question: 'Should I include my brand name at the end of every title tag?',
        answer:
          'Adding your brand name at the end is helpful for brand recognition, especially on product and guide pages, provided it fits inside the 580-pixel budget. If your brand suffix pushes key descriptive words past truncation, shorten the page title or use a concise separator like a hyphen.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'SERP Snippet Preview',
        path: '/serp-snippet-preview',
        description: 'Generate AI title and meta description variations alongside desktop/mobile previews.',
      },
      {
        name: 'Meta Tag Generator',
        path: '/meta-tag-generator',
        description: 'Export full ready-to-paste HTML title, description, robots, and canonical tags.',
      },
      {
        name: 'Meta Tag Analyzer',
        path: '/meta-tag-analyzer',
        description: 'Audit live page titles, meta descriptions, canonicals, and headings from any public URL.',
      },
      {
        name: 'Word Counter',
        path: '/word-counter',
        description: 'Count total article words, sentences, paragraphs, and reading duration.',
      },
    ],
  },
};
