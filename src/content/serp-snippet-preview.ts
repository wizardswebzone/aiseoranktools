import { ToolSeoContent } from './types';

export const serpSnippetPreviewContent: ToolSeoContent = {
  toolName: 'SERP Snippet Preview Tool',
  path: '/serp-snippet-preview',
  whatIs: {
    heading: 'What is the SERP Snippet Preview Tool?',
    paragraphs: [
      'The SERP Snippet Preview Tool is an interactive Google search simulator designed to help publishers, content creators, and developers craft click-worthy title tags and meta descriptions. Because Google search results display titles up to a strict pixel width limit (roughly 60 characters on desktop), titles that run too long are automatically truncated with an unappealing ellipsis (...). This tool simulates realistic character constraints, URL permalinks, and real-time on-page SEO scores used across desktop and mobile devices. By perfecting your snippet before publishing, you maximize organic click-through rates without guesswork.',
    ],
  },
  howToUse: {
    heading: 'How to use the SERP Snippet Preview Tool',
    steps: [
      {
        step: 1,
        title: 'Input your seed topic or target keyword',
        description:
          'Enter your primary search topic into the seed input and click "Generate SEO Suite" to automatically produce a 60-character title, meta description, URL slug, and focus keyphrase, or type your own values directly.',
      },
      {
        step: 2,
        title: 'Refine the SEO Title tag',
        description:
          'Draft a clear, compelling title. Watch the character counter to keep your text between 45 and 60 characters. Place your primary focus keyphrase near the beginning of the title where users scan first.',
      },
      {
        step: 3,
        title: 'Write a persuasive Meta Description',
        description:
          'Compose a concise summary of your page between 140 and 155 characters. Include your target keyword naturally and conclude with an active call-to-action (CTA) that encourages searchers to click your link.',
      },
      {
        step: 4,
        title: 'Toggle between Desktop and Mobile preview modes',
        description:
          'Switch the preview toggle to verify how your search snippet renders on mobile screens versus desktop displays. Mobile previews often display slightly larger typography and differing wrapping behavior.',
      },
      {
        step: 5,
        title: 'Check your real-time On-Page SEO Score',
        description:
          'Review the dynamic on-page score meter. Ensure your focus keyphrase is detected in your title, slug, and meta description, then click "Copy Formatted SEO Tags" to paste directly into your CMS or HTML head tags.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A software engineer writing a comprehensive beginner tutorial on setting up Docker containers on macOS.',
    input: {
      'Target Keyword': 'docker on mac tutorial',
      'Website URL': 'https://devtoolsguide.com',
      'URL Slug': 'docker-on-mac-tutorial-beginners',
    },
    output: {
      'Optimized Title': 'Docker on Mac: Complete 2026 Setup Guide for Beginners',
      'Title Length': '55 characters (Optimal • No truncation)',
      'Meta Description':
        'Learn how to install and configure Docker on Mac step by step. Master container commands, performance tweaks, and local development setup today.',
      'Description Length': '147 characters (Optimal 140-155)',
      'On-Page SEO Score': '95 / 100 (Optimal)',
    },
    explanation:
      'The title leads with the primary keyword, stays strictly under the 60-character truncation ceiling, and includes a freshness modifier ("2026"). The meta description summarizes the user benefit and provides a clear call to action.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Keep titles strictly under 60 characters: Search engines measure titles in pixels (around 600px), which equates to roughly 55 to 60 characters. Going over this limit causes Google to cut off the end of your title with ellipses.',
      'Place your primary keyphrase near the front: Searchers scan search results quickly in an F-shaped reading pattern. Having your keyword in the first 35 characters immediately confirms topical relevance.',
      'Avoid duplicate meta descriptions across your site: Every page on your website should have a unique, accurate summary. Reusing the exact same meta description across multiple articles harms user experience.',
      'Add numbers, current year, or brackets for higher CTR: Studies consistently demonstrate that including concrete specifics (like "[2026 Guide]" or "7 Proven Tips") increases organic click-through rates by clarifying value.',
      'Do not stuff keywords into the meta description: The meta description is not a direct numerical ranking factor; it is your search advertisement. Write for humans to earn clicks rather than cramming keywords into awkward sentences.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'What is the optimal character length for a Google title tag?',
        answer:
          'The ideal length for a Google title tag is between 50 and 60 characters (approximately 580 to 600 pixels). Titles shorter than 40 characters often miss opportunities to add context, while titles exceeding 60 characters risk getting truncated or rewritten automatically by Google search algorithms.',
      },
      {
        question: 'Does Google always use the meta description I provide?',
        answer:
          'Not always. Google uses your written meta description when it considers it an accurate, high-quality match for the searcher query. In cases where the user query targets a specific sub-topic inside your article, Google may dynamically pull a relevant sentence snippet directly from your body text instead.',
      },
      {
        question: 'Why does Google rewrite some website title tags?',
        answer:
          'Google may rewrite title tags if the original title is overly repetitive, stuffed with brand names, excessively long, or does not clearly describe the page content. Following best practices—keeping titles under 60 characters, using natural phrasing, and matching search intent—substantially reduces the likelihood of automated rewrites.',
      },
      {
        question: 'What should be included in an effective meta description?',
        answer:
          'An effective meta description should include your primary focus keyphrase in the first sentence, state the clear user transformation or benefit, highlight what makes your guide unique, and conclude with a subtle, active call-to-action such as "Learn more", "Explore options", or "Read our guide today".',
      },
      {
        question: 'How does mobile SERP snippet rendering differ from desktop?',
        answer:
          'Mobile search results feature responsive card-like layouts with distinct favicon displays and slightly larger typography. Because mobile screens vary in pixel width, keeping your essential value proposition and primary keyword in the first 50 characters ensures optimal visibility across both smartphone and desktop devices.',
      },
      {
        question: 'Does having a high on-page SEO score guarantee page one rankings?',
        answer:
          'No on-page score can guarantee specific numerical rankings. On-page optimization ensures your technical metadata is formatted correctly according to Google guidelines, making it easy for search bots to index your page. Actual rankings also depend on search competition, content depth, and backlinks.',
      },
      {
        question: 'How does Google bold keywords inside search snippets?',
        answer:
          'Google automatically highlights words inside your meta description and URL slug that match or closely relate to the user query. Including your primary topic naturally in both places makes your snippet visually stand out in crowded results, helping searchers verify relevance quickly and raising organic click-through rates.',
      },
      {
        question: 'Can I include dates or years in my SEO title tag?',
        answer:
          'Yes, adding the current year or update month works well for guides, comparisons, and tutorials where freshness influences clicks. Keep the year compact inside brackets or near the end of your title so core keywords remain visible on smaller screens without exceeding the sixty-character pixel ceiling.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Title & Meta Length Checker',
        path: '/title-meta-length-checker',
        description: 'Measure exact Arial pixel widths for desktop and mobile Google search snippets.',
      },
      {
        name: 'Schema Markup Generator',
        path: '/schema-markup-generator',
        description: 'Generate Schema.org JSON-LD structured data and check it for syntax errors.',
      },
      {
        name: 'Image Alt Text Generator',
        path: '/image-alt-text-generator',
        description: 'Create descriptive alt tags and search-optimized filenames for all accompanying article images.',
      },
      {
        name: 'Content Audit',
        path: '/content-audit',
        description: 'Audit your article draft for keyword density, heading balance, and Flesch reading ease scores.',
      },
    ],
  },
};
