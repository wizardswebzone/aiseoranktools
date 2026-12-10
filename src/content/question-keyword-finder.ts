import { ToolSeoContent } from './types';

export const questionKeywordFinderContent: ToolSeoContent = {
  toolName: 'Question Keyword Finder',
  path: '/question-keyword-finder',
  whatIs: {
    heading: 'What is the Question Keyword Finder?',
    paragraphs: [
      'The Question Keyword Finder uncovers high-intent search questions people type around any seed keyword and organizes every query deterministically into six structured buckets: Who, What, Why, How, Can, and Comparison (Vs). Question-based keywords power Google People Also Ask accordions, Featured Snippet definitions, editorial H2/H3 subheadings, and AI answer-engine prompts where searchers phrase complete natural-language queries.',
      'Rather than dumping an unsorted list of prompts, our TypeScript classifier inspects each generated question and groups it cleanly by interrogative pattern while tagging likely search intent (Informational, Commercial, Transactional, or Navigational). You can filter by tab, copy any question group in one click, or export the full matrix to CSV.',
      'By mapping questions side by side across all six categories, content writers and marketers spot missing tutorial angles, unanswered pre-purchase objections, and head-to-head comparison opportunities before drafting a single brief.',
    ],
  },
  howToUse: {
    heading: 'How to use the Question Keyword Finder',
    steps: [
      {
        step: 1,
        title: 'Enter a broad seed keyword or topic',
        description:
          'Type a concise 1 to 4 word subject such as "email marketing", "solar panels", or "technical seo audit".',
      },
      {
        step: 2,
        title: 'Optionally narrow by target audience or industry',
        description:
          'Add context like "SaaS startups", "homeowners", or "freelancers" so question phrasing matches how your real buyers search.',
      },
      {
        step: 3,
        title: 'Click Find Questions or Regenerate',
        description:
          'Generate grouped questions across all six categories (Who, What, Why, How, Can, Vs). Click Regenerate anytime for fresh variations.',
      },
      {
        step: 4,
        title: 'Filter across question groups and intent tags',
        description:
          'Switch between "All Groups" or specific tabs like "How" and "Vs" to isolate tutorials, objection handlers, or competitor comparisons.',
      },
      {
        step: 5,
        title: 'Copy a group or export all questions to CSV',
        description:
          'Copy individual groups straight into your article outline or download a clean spreadsheet with group and intent columns.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A content strategist for a cloud accounting app is mapping out supporting articles and FAQ blocks around automated bookkeeping.',
    input: {
      'Seed Keyword': 'automated bookkeeping',
      'Audience': 'Small business owners & freelancers',
    },
    output: {
      'Who Bucket': 'Who benefits most from automated bookkeeping software?',
      'What Bucket': 'What tasks does automated bookkeeping handle accurately?',
      'How Bucket': 'How to connect bank feeds for automated bookkeeping',
      'Vs Bucket': 'Automated bookkeeping vs hiring a monthly bookkeeper',
    },
    explanation:
      'Mapping questions across all six interrogatives covers top-of-funnel learning ("What", "Why"), tutorial intent ("How"), feasibility objections ("Can"), and purchase evaluation ("Vs").',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Use "How" and "What" questions as H2 headings in guides: Placing clear user questions as headings with concise opening answers helps both readers and Featured Snippet extractors.',
      'Target "Vs" and "Can" questions on commercial landing pages: Searchers typing comparison or capability questions often sit close to a purchase decision.',
      'Avoid creating separate thin pages for near-identical phrasings: Combine closely related "What" and "Why" questions onto a single comprehensive guide instead of splitting into duplicate micro-posts.',
      'Validate search demand in Google Search Console or Keyword Research before writing dedicated articles for niche questions.',
      'Keep question phrasing natural rather than forcing awkward keyword grammar.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Why organize keyword research into Who, What, Why, How, Can, and Vs groups?',
        answer:
          'Each interrogative starter maps directly to a distinct stage of buyer understanding and editorial structure. Definitions ("What") and rationale ("Why") anchor glossary intros, "How" queries drive step-by-step tutorials, "Can" resolves capability objections, and "Vs" captures high-intent shoppers comparing competing tools.',
      },
      {
        question: 'How does the tool ensure every question lands in the right group?',
        answer:
          'After Gemini generates natural-language search questions, a deterministic TypeScript classifier inspects each question prefix and comparison markers ("vs", "versus") to route every entry cleanly into the matching Who, What, Why, How, Can, or Comparison bucket without inconsistent manual sorting or mislabeling.',
      },
      {
        question: 'Can I export the discovered questions into Google Sheets or Excel?',
        answer:
          'Yes, click "Export CSV" anytime to download a clean spreadsheet containing Question Group, Search Question, and Search Intent columns for your team. All fields are automatically sanitized against CSV formula injection so lists open safely in Google Sheets, Excel, or Notion.',
      },
      {
        question: 'How do question keywords help with AI search engines?',
        answer:
          'Conversational AI search interfaces process full natural-language questions rather than short two-word keyword fragments. Structuring H2 subheadings and direct 40-to-60-word opening answers around real customer questions makes your explanations much easier for AI search systems to extract, summarize, and cite accurately.',
      },
      {
        question: 'Can I feed these questions straight into a Keyword Cluster or FAQ workflow?',
        answer:
          'Yes, copy individual question buckets or all discovered questions with one click and paste them straight into our Keyword Cluster Tool to map unified target landing pages, or pair them directly with our FAQ Generator to build on-page Q&As and JSON-LD.',
      },
      {
        question: 'How many questions are returned per query?',
        answer:
          'Each generation run returns roughly 18 to 24 deduplicated natural-language search questions evenly balanced across all six interrogative categories. Clicking Regenerate explicitly bypasses temporary response caches to fetch fresh customer phrasings without needing to retype or alter your original seed keyword.',
      },
      {
        question: 'Should I add a Target Audience when searching question keywords?',
        answer:
          'Yes, adding a brief audience context such as "SaaS founders", "first-time homebuyers", or "freelancers" focuses generated "Who", "Can", and "Vs" queries tightly around the exact pain points, budget constraints, compliance concerns, and comparison brands your real customers actually care about.',
      },
      {
        question: 'Are my seed topics or audience prompts stored on your server?',
        answer:
          'No, submitted seed keywords and optional audience hints are sent securely over HTTPS strictly to stream grouped search questions back to your browser inside ephemeral request memory and are never published publicly, shared with competitors, indexed by crawlers, or stored permanently inside user profiles.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'FAQ Generator',
        path: '/faq-generator',
        description: 'Turn customer questions into helpful Q&A pairs and optional FAQPage JSON-LD schema.',
      },
      {
        name: 'Keyword Cluster Tool',
        path: '/keyword-cluster-tool',
        description: 'Cluster up to 200 keywords by topic and intent with suggested target pages.',
      },
      {
        name: 'Keyword Research',
        path: '/keyword-research',
        description: 'Inspect estimated volume, difficulty, CPC, and SERP competitors across 14 markets.',
      },
      {
        name: 'Content Outline Generator',
        path: '/content-outline-generator',
        description: 'Turn your top question keywords into a structured H2/H3 blog article outline.',
      },
    ],
  },
};
