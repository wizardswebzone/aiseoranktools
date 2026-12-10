import { ToolSeoContent } from './types';

export const llmsTxtGeneratorContent: ToolSeoContent = {
  toolName: 'llms.txt File Generator & Validator',
  path: '/llms-txt-generator',
  whatIs: {
    heading: 'What is the llms.txt File Generator & Validator?',
    paragraphs: [
      'The llms.txt File Generator & Validator is a browser-based Markdown utility built around the llmstxt.org specification. While robots.txt tells crawlers which paths are disallowed and sitemap.xml lists raw indexable URLs, a root /llms.txt file provides AI systems, coding assistants, and LLM retrieval agents with a concise, curated map of your website’s highest-value documentation, guides, and API references in clean Markdown.',
      'In addition to an interactive structured builder covering the required # Title H1 heading, > Blockquote summary, optional overview notes, and categorized ## Section link lists, this tool includes a dedicated Validator tab that audits any pasted llms.txt file against llmstxt.org formatting rules.',
    ],
  },
  howToUse: {
    heading: 'How to use the llms.txt File Generator & Validator',
    steps: [
      {
        step: 1,
        title: 'Choose Generator Mode or Validator Mode',
        description:
          'Use Builder Mode to construct a brand-new /llms.txt file from structured form fields, or switch to Validator Mode to audit an existing llms.txt file.',
      },
      {
        step: 2,
        title: 'Enter your site name (H1) and summary blockquote',
        description:
          'Provide your exact brand or product name for the single H1 title and write a 1–2 sentence factual overview for the > blockquote line directly underneath.',
      },
      {
        step: 3,
        title: 'Add categorized ## Sections and Markdown links',
        description:
          'Create topical sections (such as Documentation, API Reference, Guides, or Pricing) and add [Link Title](https://...) items with brief descriptions.',
      },
      {
        step: 4,
        title: 'Optionally include secondary links under ## Optional',
        description:
          'Place changelogs, release notes, or secondary archive links inside the dedicated ## Optional section per llmstxt.org convention.',
      },
      {
        step: 5,
        title: 'Download or copy llms.txt to your website root',
        description:
          'Run the built-in validator to confirm zero syntax errors, then click Copy llms.txt or Download llms.txt and host the file at https://yourdomain.com/llms.txt.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A developer platform publishes an /llms.txt index so AI coding assistants and LLM web agents find quickstart guides, SDK references, and changelogs cleanly without scraping navigation clutter.',
    input: {
      'H1 Site Name': 'CloudMetrics API',
      'Blockquote Summary': 'Lightweight event ingestion and real-time analytics API for web apps.',
      'Section 1 (Core Docs)': 'Quickstart, Authentication, Rate Limits',
      'Optional Section': 'Changelog',
    },
    output: {
      'Generated Structure': '# CloudMetrics API\n> Lightweight event ingestion...\n\n## Core Docs\n- [Quickstart](https://example.com/docs/quickstart): 5-minute setup guide',
      'Validation Result': 'Valid llmstxt.org structure (1 H1, summary present, 2 sections, 4 valid links)',
    },
    explanation:
      'Presenting a concise Markdown index lets LLM context windows ingest essential documentation structure immediately instead of parsing raw HTML sidebars and footers.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Include exactly one # Title H1 at the top of the file: Multiple H1 headings violate the llmstxt.org schema and make document parsing ambiguous.',
      'Keep the > blockquote summary concise and factual: Avoid promotional buzzwords; describe what the platform or site provides in 1–2 clear sentences.',
      'Format every resource using standard Markdown links: Always write `- [Title](https://example.com/path): short note` rather than bare plain-text URLs.',
      'Curate high-signal pages rather than dumping thousands of links: Unlike sitemap.xml, llms.txt works best as a compact human-readable table of contents.',
      'Serve llms.txt as plain UTF-8 text at the root domain (/llms.txt): Ensure your web framework does not redirect or wrap it in an HTML shell.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'What is the purpose of an llms.txt file?',
        answer:
          'An llms.txt file is a standardized Markdown file hosted at the root of a website (/llms.txt) that gives large language models and AI assistants a concise summary and curated index of priority pages, helping retrieval agents find documentation and core guides cleanly without scraping noisy HTML navigation menus.',
      },
      {
        question: 'Does llms.txt replace robots.txt or XML sitemaps?',
        answer:
          'No, robots.txt governs crawler access permissions, and sitemap.xml lists every indexable URL for search engines like Google and Bing. An llms.txt file complements both standards by offering AI assistants and coding tools a curated Markdown table of contents summarizing your highest-signal pages in human-readable form.',
      },
      {
        question: 'What is the ## Optional section for in llms.txt?',
        answer:
          'Per the llmstxt.org convention, resources grouped under a `## Optional` heading mark secondary documentation—such as historical changelogs, release archives, or background essays—that AI retrieval agents can safely omit when working inside tight token budgets while keeping essential quickstart guides prioritized near the top.',
      },
      {
        question: 'Can I paste an existing llms.txt file to check for errors?',
        answer:
          'Yes, switch to the Validate Existing llms.txt tab, paste any Markdown content, and run instant specification validation locally. The checker inspects single H1 heading compliance, blockquote summary presence, non-empty section headers, valid Markdown link formatting, and properly structured absolute or root-relative URLs.',
      },
      {
        question: 'Should links inside llms.txt point to HTML pages or .md files?',
        answer:
          'Either works cleanly depending on how your site is built. Pointing to clean Markdown mirrors—such as `/docs/api.md`—saves tokens when available, whereas linking canonical HTTPS documentation URLs ensures every standard browser or LLM web crawler can fetch the exact published page cleanly without 404s.',
      },
      {
        question: 'Does generating or validating llms.txt send data to an AI model?',
        answer:
          'No, both the Markdown builder and the llmstxt.org compliance validator execute deterministically in plain TypeScript directly inside your browser session. Draft documentation structures, internal site maps, and unreleased product links stay strictly private on your device without external API requests or telemetry.',
      },
      {
        question: 'Why should an llms.txt file contain only one H1 heading?',
        answer:
          'The llmstxt.org format uses the opening `# Title` line as the canonical project or brand identifier followed immediately by the blockquote summary. Adding extra H1 lines inside the body breaks document hierarchy for automated Markdown parsers; organize categorized resource lists using `## Section` H2 headings instead.',
      },
      {
        question: 'Where should I host llms.txt and what Content-Type should it return?',
        answer:
          'Upload the file directly to your site root so it resolves cleanly at `https://yourdomain.com/llms.txt` with HTTP 200 status and `text/plain` or `text/markdown` MIME headers. Verify your single-page app router or CDN rewrites do not wrap `/llms.txt` inside a generic HTML fallback page.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Robots.txt & Sitemap Generator',
        path: '/robots-txt-sitemap-generator',
        description: 'Generate search crawler directives and XML sitemaps alongside /llms.txt.',
      },
      {
        name: 'Sitemap Validator',
        path: '/sitemap-validator',
        description: 'Validate XML sitemap URLs and syntax before linking resources for crawlers.',
      },
      {
        name: 'Schema Markup Generator',
        path: '/schema-markup-generator',
        description: 'Add machine-readable JSON-LD structured data to complement Markdown AI indexing.',
      },
      {
        name: 'Heading Structure Checker',
        path: '/heading-structure-checker',
        description: 'Verify clean H1–H6 outlines across the HTML pages referenced in your llms.txt.',
      },
    ],
  },
};
