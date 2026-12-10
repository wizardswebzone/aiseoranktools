import { ToolSeoContent } from './types';

export const contentOutlineGeneratorContent: ToolSeoContent = {
  toolName: 'Content Outline & FAQ Generator',
  path: '/content-outline-generator',
  whatIs: {
    heading: 'What is the Content Outline & FAQ Generator?',
    paragraphs: [
      'The Content Outline & FAQ Generator is an automated editorial planning tool built to structure comprehensive, search-optimized article blueprints and Google People Also Ask FAQ sections. High-ranking content on Google requires more than well-written paragraphs; it requires a logical heading hierarchy (H2 and H3 subsections) that systematically addresses searcher intent and covers topical entity gaps. This tool translates any seed topic or target keyphrase into a complete article architecture, specifying word count targets, guidance notes for each section, and pre-formatted FAQ blocks ready for rich snippet schema integration.',
    ],
  },
  howToUse: {
    heading: 'How to use the Content Outline & FAQ Generator',
    steps: [
      {
        step: 1,
        title: 'Input your article topic or headline idea',
        description:
          'Enter the core concept or draft title of the guide you intend to write (e.g., "How to Start an E-Commerce Business from Scratch" or "Best Email Marketing Strategies for 2026").',
      },
      {
        step: 2,
        title: 'Provide your primary focus keyphrase',
        description:
          'Specify the exact focus keyword you want the outline to target. The AI engine uses this keyword to position essential concepts in prominent H2 headings and introductory notes.',
      },
      {
        step: 3,
        title: 'Generate the structured outline hierarchy',
        description:
          'Click "Build Outline" to generate a complete structural blueprint containing search intent categorization, recommended word count, 6 to 10 logical headings, and 4 frequently asked questions.',
      },
      {
        step: 4,
        title: 'Review the People Also Ask FAQ section',
        description:
          'Inspect the generated FAQs to ensure they provide direct, authoritative answers to the most common search questions surrounding your topic.',
      },
      {
        step: 5,
        title: 'Copy as Markdown or WordPress Gutenberg Blocks',
        description:
          'Click "Copy Markdown" to paste directly into Notion, Google Docs, or Obsidian, or click "Copy HTML / Blocks" to paste pre-configured heading blocks directly into your CMS editor.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A real estate agent wants to write an authoritative guide for first-time home buyers in a competitive housing market.',
    input: {
      'Article Topic': 'First-Time Home Buyer Complete Guide',
      'Focus Keyword': 'first time home buyer checklist',
    },
    output: {
      'Recommended H1': 'The Ultimate First-Time Home Buyer Checklist for 2026',
      'Classified Intent': 'Informational & Commercial Investigation',
      'Recommended Word Count': '2,000 - 2,800 words',
      'Key H2 Subsections': '1. Financial Preparation & Credit Score Thresholds | 2. Mortgage Pre-Approval Steps | 3. Hidden Costs to Budget (Closing Costs, Inspections) | 4. Making an Offer & Negotiating | 5. Closing Day Protocol',
      'Top FAQ Question': 'How much down payment do first-time buyers actually need?',
    },
    explanation:
      'The outline organizes the buying journey sequentially, ensuring that every critical question a buyer asks is answered under clear headings, maximizing dwell time and topical depth.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Maintain strict heading hierarchy (never skip levels): Use a single H1 for the page title, H2s for major core sections, and H3s strictly for sub-points inside those H2s. Never jump from H1 directly to H3.',
      'Answer questions directly under the heading: When using question-based H2 headings, provide a direct, concise 1-to-2 sentence answer immediately beneath the heading before expanding into background details.',
      'Avoid generic headings like "Details" or "More Info": Make every heading descriptive and context-rich (e.g., "3 Essential Tools for Mobile App Debugging" instead of "Tools").',
      'Use the generated FAQs for Schema markup: Pair the generated question-and-answer pairs with Schema.org FAQPage structured data to increase your eligibility for Google rich snippets.',
      'Do not stop at the outline—expand with unique experience: An outline is your architectural framework. Fill in the sections with original case studies, screenshots, and first-hand insights to satisfy Google Helpful Content guidelines.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Why is heading hierarchy (H1, H2, H3) important for SEO?',
        answer:
          'Heading tags establish visual hierarchy for human readers and semantic structure for search engine crawlers. Google algorithms scan headings to understand the key themes and sub-topics of a page. A logical structure also helps accessibility tools and screen readers navigate your content efficiently.',
      },
      {
        question: 'How does Google choose content for "People Also Ask" boxes?',
        answer:
          'Google identifies common search questions and searches its index for pages that feature those exact questions as headings, followed by direct, authoritative paragraph answers. Structuring your FAQs clearly with concise 40-to-60-word answers dramatically increases your chances of appearing in PAA boxes.',
      },
      {
        question: 'What is topical authority and how do outlines help build it?',
        answer:
          'Topical authority describes Google perception of a website depth of knowledge in a specific niche. By creating comprehensive outlines that cover an entire topic from beginner prerequisites to advanced edge cases, you signal to search engines that your article is an exhaustive, trustworthy resource.',
      },
      {
        question: 'Can I paste the generated blocks directly into WordPress?',
        answer:
          'Yes. The "Copy HTML / Blocks" button generates official WordPress Gutenberg block comments (<!-- wp:heading --> and <!-- wp:paragraph -->). When you paste this snippet into the WordPress block editor, it automatically converts into editable native heading and paragraph blocks.',
      },
      {
        question: 'What is the ideal word count for an SEO blog post?',
        answer:
          'Ideal word count depends directly on topic complexity and search intent rather than a single fixed number. Simple definitions often succeed in 800 to 1,200 words, whereas comprehensive guides, software comparisons, and deep tutorials typically need 1,800 to 2,500 words to satisfy reader questions thoroughly.',
      },
      {
        question: 'Should I write the article myself or use AI outlines as a guide?',
        answer:
          'We recommend using the AI-generated outline as your structural roadmap, then drafting the actual text with your unique expertise, original research, personal case studies, and proprietary visuals. This combination produces the highest quality user experience and aligns with Google E-E-A-T criteria.',
      },
      {
        question: 'Can I copy the article outline in Markdown for Notion or Google Docs?',
        answer:
          'Yes, clicking "Copy Markdown" exports your entire structured heading hierarchy (# H1, ## H2, ### H3), recommended word targets, section briefing notes, and People Also Ask FAQ prompts formatted cleanly in standard Markdown ready to paste into Notion, Google Docs, or Obsidian.',
      },
      {
        question: 'How can I verify heading levels once my drafted article is published?',
        answer:
          'Paste your finished draft HTML or live webpage headings directly into our Heading Structure Checker tool to confirm you use a single clear H1, logical H2 sections, and properly nested H3 subpoints without accidentally skipping heading levels anywhere on the page.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Content Audit',
        path: '/content-audit',
        description: 'Audit your completed article draft for keyword density, reading level, and heading counts.',
      },
      {
        name: 'Schema Markup Generator',
        path: '/schema-markup-generator',
        description: 'Convert your outline FAQs into syntax-checked Schema.org JSON-LD code.',
      },
      {
        name: 'Keyword Generator',
        path: '/keyword-generator',
        description: 'Discover additional long-tail questions to incorporate into your outline subsections.',
      },
      {
        name: 'Heading Structure Checker',
        path: '/heading-structure-checker',
        description: 'Verify H1, H2, and H3 heading hierarchy once your draft is ready to publish.',
      },
    ],
  },
};
