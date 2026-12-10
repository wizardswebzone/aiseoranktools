import { ToolSeoContent } from './types';

export const keywordClusterToolContent: ToolSeoContent = {
  toolName: 'Keyword Cluster Tool',
  path: '/keyword-cluster-tool',
  whatIs: {
    heading: 'What is the Keyword Cluster Tool?',
    paragraphs: [
      'The Keyword Cluster Tool groups up to 200 pasted search keywords by semantic topic and search intent, assigning one clear target page recommendation (page title, URL slug, and page format) for every cluster. Modern SEO strategies fail when teams build separate competing pages for near-identical variations like "CRM software pricing", "best CRM cost", and "how much does CRM software cost"—splitting authority and triggering keyword cannibalization.',
      'Before sending your list to Gemini, our TypeScript parser cleans whitespace, removes case-insensitive duplicates, and enforces the 200-keyword cap accurately. After AI grouping, plain TypeScript code validates intent labels (Informational, Commercial, Transactional, or Navigational), generates normalized URL slugs, guarantees zero dropped or duplicated keywords across clusters, and packages everything for one-click CSV export.',
    ],
  },
  howToUse: {
    heading: 'How to use the Keyword Cluster Tool',
    steps: [
      {
        step: 1,
        title: 'Paste up to 200 keywords into the input box',
        description:
          'Enter keywords one per line or comma-separated—for example, exported from Search Console, Keyword Planner, or our Keyword Generator tool.',
      },
      {
        step: 2,
        title: 'Review the live unique keyword counter',
        description:
          'Watch the deterministic counter confirm unique parsed terms and verify you stay within the 200-keyword limit per run.',
      },
      {
        step: 3,
        title: 'Click Cluster Keywords or Regenerate',
        description:
          'Group keywords by shared SERP meaning and search intent. Click Regenerate if you want an alternative content architecture grouping.',
      },
      {
        step: 4,
        title: 'Inspect cluster intent and target page plans',
        description:
          'Review each cluster’s recommended page title, clean URL slug, page type (Pillar Guide, Comparison Page, or Landing Page), and grouped keywords.',
      },
      {
        step: 5,
        title: 'Export CSV for your editorial roadmap',
        description:
          'Download a structured spreadsheet mapping every cluster, primary intent, target page slug, and member keywords cleanly for team execution.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'An SEO manager pastes 35 mixed queries about technical site audits and wants to turn them into an organized content hub without cannibalizing pages.',
    input: {
      'Pasted Keywords': '20–200 keywords covering redirects, broken links, XML sitemaps, and robots.txt',
      'Deduplicated Count': '35 unique terms',
    },
    output: {
      'Cluster 1 (Technical Guide)': 'HTTP Redirects & Loop Fixes • Intent: Informational • Target: /http-redirect-chain-guide',
      'Cluster 2 (Comparison / Tool)': 'XML Sitemap Validators & Audit Steps • Intent: Commercial • Target: /xml-sitemap-validation-tools',
      'Cluster 3 (Tutorial)': 'Robots.txt Rules & Crawl Directives • Intent: Informational • Target: /robots-txt-syntax-guide',
    },
    explanation:
      'Grouping related variations under single canonical URL slugs prevents overlapping articles and shows writers exactly which secondary keywords belong on each page.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Clean obvious brand typos and unrelated languages before clustering so each bucket produces tighter, more actionable target pages.',
      'Never separate Informational and Transactional queries into the same target page unless SERPs consistently serve hybrid landing pages.',
      'Check top Google results manually for priority clusters: Real SERP overlap remains the gold standard for confirming whether two phrases warrant one page or two.',
      'Use each cluster’s secondary keywords as natural H2/H3 subheadings and FAQ prompts inside that single target page.',
      'Export the CSV roadmap directly into Notion, Airtable, or Google Sheets to assign writers and track published URLs cleanly.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'How many keywords can I cluster at once?',
        answer:
          'The Keyword Cluster Tool accepts up to 200 unique keywords per request after cleaning whitespace and removing duplicates. If you paste more than 200 terms, case-insensitive duplicates strip away first and the opening 200 unique phrases cluster cleanly with a clear counter notice.',
      },
      {
        question: 'How does keyword clustering prevent keyword cannibalization?',
        answer:
          'Keyword clustering prevents cannibalization by grouping phrases that share the exact same underlying topic and user search intent under one target URL slug and page title. This stops content teams from publishing multiple competing blog posts that split authority over identical search queries.',
      },
      {
        question: 'What happens if the AI misses one of my pasted keywords?',
        answer:
          'Our deterministic TypeScript post-processor checks every submitted keyword against the returned cluster assignments immediately after generation. If any allowed term was missed or placed twice, deterministic reconciliation restores missing items and removes duplicates so 100% of unique keywords stay accounted for.',
      },
      {
        question: 'What search intent categories does the tool assign?',
        answer:
          'Every generated keyword cluster receives one of four standard SEO search intent labels (Informational, Commercial, Transactional, or Navigational) verified deterministically in server TypeScript code so content writers know immediately whether to build an educational tutorial, product comparison, or conversion landing page.',
      },
      {
        question: 'Can I paste comma-separated keywords instead of line-by-line lists?',
        answer:
          'Yes, our input parser splits cleanly on both line breaks and commas simultaneously and automatically deduplicates repeated phrases case-insensitively before grouping. This lets you paste raw keyword exports straight from Google Search Console, Google Ads Keyword Planner, spreadsheets, or our Keyword Generator.',
      },
      {
        question: 'What columns are included when I export CSV?',
        answer:
          'The exported CSV spreadsheet contains Cluster Name, Core Topic, Primary Intent, Recommended Target Page Title, Clean Target URL Slug, Recommended Page Format, Total Keyword Count, and Grouped Member Keywords—all cleanly sanitized against spreadsheet formula injection for safe opening in Excel or Google Sheets.',
      },
      {
        question: 'Are my keyword lists stored on your servers after clustering?',
        answer:
          'No, pasted keyword lists and target ideas are transmitted securely over HTTPS strictly to generate your clustered site architecture in ephemeral memory and are never published publicly, shared with competitors, exposed to third-party trackers, or permanently stored in user databases once your browser response finishes.',
      },
      {
        question: 'What should I do after exporting my clustered target pages?',
        answer:
          'Take each cluster’s recommended page title, target URL slug, and grouped secondary keywords into our Content Outline Generator to build a structured H2/H3 article blueprint, then refine headlines and descriptions cleanly using our Blog Title Generator and SERP Snippet Preview tools.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Keyword Generator',
        path: '/keyword-generator',
        description: 'Generate long-tail keywords first, then paste them directly here to plan target pages.',
      },
      {
        name: 'Question Keyword Finder',
        path: '/question-keyword-finder',
        description: 'Uncover who, what, why, how, can, and vs questions to enrich each topic cluster.',
      },
      {
        name: 'Content Outline Generator',
        path: '/content-outline-generator',
        description: 'Turn any cluster’s target page title into an H2/H3 article blueprint.',
      },
      {
        name: 'Keyword Research',
        path: '/keyword-research',
        description: 'Check country search volumes, KD scores, and CPC metrics for priority clusters.',
      },
    ],
  },
};
