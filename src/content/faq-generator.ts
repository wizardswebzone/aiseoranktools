import { ToolSeoContent } from './types';
import { SCHEMA_TYPE_COUNT } from '../utils/schemaCatalogCount';

export const faqGeneratorContent: ToolSeoContent = {
  toolName: 'FAQ Generator',
  path: '/faq-generator',
  whatIs: {
    heading: 'What is the FAQ Generator?',
    paragraphs: [
      'The FAQ Generator creates clear, self-contained questions and factual answers for any product, service, or educational topic, paired with an optional Schema.org FAQPage JSON-LD generator checked automatically for syntax validity. Helpful FAQ sections reduce pre-purchase friction, address common reader objections cleanly, and make your content easier for both human visitors and conversational AI search engines to parse and cite.',
      'Whenever you enable the FAQPage JSON-LD option, our TypeScript builder converts your generated or edited Q&As into pretty-printed structured data complete with a clear notice explaining Google’s current FAQ rich result eligibility alongside its ongoing value for AI search systems.',
    ],
  },
  howToUse: {
    heading: 'How to use the FAQ Generator',
    steps: [
      {
        step: 1,
        title: 'Enter your product, service, or article topic',
        description:
          'Describe the subject clearly (e.g., "Cloud Backup Encryption for Small Law Firms" or "Indoor Hydroponic Herb Gardening").',
      },
      {
        step: 2,
        title: 'Optionally specify your target audience and count',
        description:
          'Add who the FAQ serves—such as "first-time homebuyers" or "IT admins"—and choose between 3 and 12 Q&A pairs.',
      },
      {
        step: 3,
        title: 'Generate or Regenerate tailored Q&As',
        description:
          'Click Generate FAQs to create concise, practical questions and factual answers written for real visitors.',
      },
      {
        step: 4,
        title: 'Toggle optional FAQPage JSON-LD output',
        description:
          'Switch on the FAQPage JSON-LD option to view and verify the syntax-checked Schema.org <script type="application/ld+json"> snippet generated from those exact questions.',
      },
      {
        step: 5,
        title: 'Copy Markdown, HTML, or JSON-LD code',
        description:
          'Copy Q&As in plain Markdown for docs/CMS editors or copy the complete JSON-LD script block to embed in your page template.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A SaaS onboarding page wants 6 clear support and pricing questions ready for visitors and AI search crawlers.',
    input: {
      'Topic': 'Team password manager migration and SSO setup',
      'Audience': 'IT managers at 20–200 person companies',
      'FAQ Count': '6 questions',
    },
    output: {
      'Sample Question': 'How long does migrating vault entries from CSV or competing managers take?',
      'Sample Answer': 'Standard CSV or native vault imports complete in minutes, while rolling out SSO and team groups typically takes under an hour.',
      'Optional Schema Output': 'Verified Schema.org FAQPage JSON-LD with matching mainEntity items',
    },
    explanation:
      'Answering concrete implementation questions directly on the landing page removes buyer uncertainty and gives AI search engines structured question-answer pairs to cite accurately.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Ensure every JSON-LD FAQ appears visibly on the page: Schema guidelines strictly forbid hiding marked-up FAQ text from human visitors.',
      'Keep answers direct and front-loaded: Start with "Yes," "No," or the direct number in the first sentence before providing nuance.',
      'Be aware of Google’s current FAQ rich result limits: Google restricts visual FAQ accordions in organic SERPs mostly to authoritative government and health domains, yet clean FAQs still aid readers and AI search citation.',
      'Review and customize technical facts before publishing: Always verify pricing tiers, warranty lengths, or legal policy answers match your actual service terms.',
      'Avoid overly broad filler questions: Focus on genuine customer questions gathered from sales calls, support tickets, or search queries.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Does Google still show FAQ rich results in search listings?',
        answer:
          'Google narrowed visual FAQ rich result accordions primarily to well-known authoritative government and health websites. Most commercial and editorial sites no longer receive expandable FAQ dropdowns in Google SERPs, though concise FAQs remain highly valuable for human visitors and conversational AI search engines.',
      },
      {
        question: 'Is FAQPage JSON-LD still worth adding if Google limits rich results?',
        answer:
          'Yes, provided the exact same questions and factual answers appear visibly on the webpage for human readers. Clean FAQPage structured data gives unambiguous entity-question relationships that alternative search engines, voice assistants, and conversational AI answer engines can parse and cite accurately.',
      },
      {
        question: 'How is the FAQPage JSON-LD schema checked for errors?',
        answer:
          'Our deterministic TypeScript validator checks strict JSON syntax parsing, verifies that @context points cleanly to https://schema.org, confirms @type equals FAQPage, and verifies that every mainEntity Question object contains non-empty name and acceptedAnswer.text string values before you copy the script tag.',
      },
      {
        question: 'Can I copy the FAQs without schema markup?',
        answer:
          'Yes, you can copy clean Markdown or plain text directly using the top Copy buttons at any time, and simply keep the optional FAQPage JSON-LD toggle turned off whenever you only need editorial Q&A copy for Notion, Shopify, or blog articles.',
      },
      {
        question: 'How many FAQs work best on a single landing page?',
        answer:
          'Most commercial landing pages, product pages, and instructional tutorials perform cleanly with 4 to 8 focused questions addressing real pricing, compatibility, onboarding, security, and warranty objections. That balanced range gives visitors fast clarity without bloating vertical page length with repetitive filler.',
      },
      {
        question: 'Can I edit questions or remove items before copying JSON-LD?',
        answer:
          'Yes, the generated JSON-LD script block updates automatically in real time whenever you customize question phrasing, refine factual answers, remove items, or adjust Q&A order—ensuring your visible on-page FAQ section and embedded structured data script always remain 100% synchronized before deployment.',
      },
      {
        question: 'How long should each FAQ answer be for search readability?',
        answer:
          'Aim for concise 40-to-80-word answers that answer the visitor question directly in the very first sentence ("Yes," "No," or the exact metric) before adding brief helpful context so busy human readers and AI search parsers grasp the core takeaway immediately without scrolling.',
      },
      {
        question: 'Are topics and target audiences saved on your server after generating?',
        answer:
          'No, submitted product topics, draft questions, and audience notes travel securely over HTTPS strictly to generate your structured Q&A batch inside temporary server memory and are never published publicly, indexed by web crawlers, shared externally, or stored in permanent user databases.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Question Keyword Finder',
        path: '/question-keyword-finder',
        description: 'Discover real who, what, why, how, can, and vs search questions people type.',
      },
      {
        name: 'Schema Markup Generator',
        path: '/schema-markup-generator',
        description: `Create and validate ${SCHEMA_TYPE_COUNT} Schema.org JSON-LD types including Product, Article, and Event.`,
      },
      {
        name: 'Content Outline Generator',
        path: '/content-outline-generator',
        description: 'Build full H2/H3 blog article outlines paired with structured FAQ outlines.',
      },
      {
        name: 'Keyword Cluster Tool',
        path: '/keyword-cluster-tool',
        description: 'Group related customer questions and keywords cleanly by search intent.',
      },
    ],
  },
};
