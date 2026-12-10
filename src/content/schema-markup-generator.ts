import { ToolSeoContent } from './types';
import { SCHEMA_TYPE_COUNT } from '../utils/schemaCatalogCount';

const SCHEMA_COUNT = SCHEMA_TYPE_COUNT;

export const schemaMarkupGeneratorContent: ToolSeoContent = {
  toolName: 'Schema Markup Generator',
  path: '/schema-markup-generator',
  whatIs: {
    heading: 'What is the Schema Markup Generator?',
    paragraphs: [
      `The Schema Markup Generator is a free JSON-LD structured data builder that supports ${SCHEMA_COUNT} core Schema.org types directly in your browser. Whether you publish editorial articles, run an e-commerce store, manage a local clinic or restaurant, post job openings, or host events, structured data communicates explicit facts to Google Search, Bing, and AI answer engines.`,
      'As you edit properties, the tool outputs pretty-printed JSON-LD wrapped in a script tag alongside a plain-TypeScript built-in validator checking JSON parsing, https://schema.org context, Google required and recommended properties, absolute URLs, ISO 8601 dates and durations, and numeric prices with currency codes.',
    ],
  },
  howToUse: {
    heading: 'How to use the Schema Markup Generator',
    steps: [
      {
        step: 1,
        title: `Choose one of the ${SCHEMA_COUNT} supported Schema.org types`,
        description:
          'Select Article/BlogPosting, Product, LocalBusiness, Organization, Person, BreadcrumbList, Event, Recipe, VideoObject, JobPosting, SoftwareApplication, Course, WebSite, FAQPage, or HowTo.',
      },
      {
        step: 2,
        title: 'Complete the type-specific form fields',
        description:
          'Enter matching page details using absolute https:// URLs, ISO 8601 dates (YYYY-MM-DD), ISO durations (PT15M), and numeric prices paired with 3-letter ISO currency codes.',
      },
      {
        step: 3,
        title: 'Optionally draft fields from a page description with AI',
        description:
          'Describe your page in the optional AI Auto-Fill panel to generate a draft summary, then review every value before clicking Apply Draft to update the form and JSON-LD output.',
      },
      {
        step: 4,
        title: 'Inspect the built-in red error and amber warning checks',
        description:
          'Review field-level errors and recommendations in real time to verify required Google documentation properties before copying or downloading.',
      },
      {
        step: 5,
        title: 'Copy, download .json, and verify externally',
        description:
          'Copy the formatted <script type="application/ld+json"> tag or download the standalone .json file, then click Test in Google or Validate on schema.org.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'An independent electronics store wants Product JSON-LD markup for a wireless mechanical keyboard with Offer pricing and an AggregateRating.',
    input: {
      'Schema Type': 'Product',
      Name: 'StudioPro Mechanical Keyboard',
      'Offer Price / Currency': '129.99 / USD',
      'Aggregate Rating': '4.8 from 142 reviews',
      'Product Image URL': 'https://example.com/images/studiopro-keyboard.jpg',
    },
    output: {
      '@context': 'https://schema.org',
      '@type': 'Product',
      'Built-in Validator': 'Passed (0 errors, 0 warnings)',
      Export: 'Pretty-printed JSON-LD script + downloadable schema-product.json',
      'Verification Links': 'Google Rich Results Test & Schema.org Validator ready',
    },
    explanation:
      'Generating numeric Offer pricing, an ISO 4217 currency code, an availability URL, and nested AggregateRating fields makes the page eligible for rich merchant product enhancements without editing theme templates by hand.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Match visible page content strictly: Never add ratings, prices, salaries, or event dates to JSON-LD unless visitors can clearly read those exact facts on the webpage.',
      'Always use absolute https:// URLs: Relative links like /logo.png or /product fail structured data validation—include the full domain protocol and path.',
      'Format dates and durations using ISO 8601: Use YYYY-MM-DD (or YYYY-MM-DDTHH:mm:ssZ) for dates and strings like PT25M for cooking or video durations.',
      'Keep prices as numbers paired with currency: Output numeric Offer prices (e.g., 49.99) alongside 3-letter ISO currency codes such as USD, EUR, or GBP.',
      'Understand FAQPage and HowTo limits: Google no longer shows FAQ or HowTo rich results for most websites, though the markup remains useful for AI search engines and entity understanding.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Does adding JSON-LD schema guarantee Google rich results?',
        answer:
          'No structured data markup can guarantee rich result appearances in search results. Clean, valid JSON-LD satisfies technical eligibility rules documented by Google, while search ranking systems still evaluate overall content quality, query intent, site trust, and visible page accuracy before deciding whether to render enhanced search cards.',
      },
      {
        question: 'Which Schema.org types does this generator support?',
        answer:
          `This builder supports ${SCHEMA_COUNT} dedicated Schema.org types with custom field forms and live checks: Article or BlogPosting, Product, LocalBusiness including Restaurant and Dentist subtypes, Organization, Person, BreadcrumbList, Event, Recipe, VideoObject, JobPosting, SoftwareApplication, Course, WebSite, FAQPage, and HowTo markup ready for validation.`,
      },
      {
        question: 'Should I still add FAQPage or HowTo schema today?',
        answer:
          'Google no longer displays expandable FAQ or HowTo rich results for most commercial websites outside select authoritative health and government domains. However, publishing clean FAQPage and HowTo JSON-LD still helps AI answer engines, voice assistants, and semantic search crawlers extract your question-and-answer structure reliably.',
      },
      {
        question: 'Does AI auto-fill overwrite my current JSON-LD automatically?',
        answer:
          'No, the optional AI auto-fill helper generates a temporary draft summary from your page description and displays proposed values for manual inspection. Your active structured data fields and final JSON-LD code never change unless you deliberately review the draft and click Apply Draft inside the editor.',
      },
      {
        question: 'How does the built-in validator check my markup?',
        answer:
          'Our built-in validator runs deterministic TypeScript rules locally inside your browser without sending markup to AI APIs. It verifies strict JSON syntax, valid https://schema.org context formatting, required and recommended Google documentation properties, absolute URLs, ISO 8601 dates or durations, and numeric prices paired with currency codes.',
      },
      {
        question: 'What is the difference between Test in Google and Validate on schema.org?',
        answer:
          'Google Rich Results Test evaluates whether your JSON-LD meets Google-specific eligibility rules for enhanced search features like product ratings or events. Meanwhile, the official Schema.org Validator verifies general vocabulary conformance across all Schema.org entities, including types like Organization, Person, or WebSite without Google rich cards.',
      },
      {
        question: 'Where should I paste the generated JSON-LD script in my website HTML?',
        answer:
          'Paste the complete application/ld+json script block either inside the HTML head element or near the end of your page body. Google parses JSON-LD identically from either location, though keeping structured data in head templates makes site-wide maintenance and server-side rendering checks easier across frameworks.',
      },
      {
        question: 'Can one webpage include multiple Schema.org JSON-LD blocks?',
        answer:
          'Yes, a single page can include multiple distinct JSON-LD scripts or a unified @graph array—such as pairing BlogPosting with BreadcrumbList and FAQPage—provided each markup block accurately describes content that human visitors can read directly on that specific URL without hidden or deceptive claims.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'SERP Snippet Preview',
        path: '/serp-snippet-preview',
        description: 'Preview desktop and mobile title pixel lengths and meta descriptions before publishing.',
      },
      {
        name: 'Meta Tag Analyzer',
        path: '/meta-tag-analyzer',
        description: 'Inspect live URL JSON-LD blocks, title pixel width, canonicals, and robots headers.',
      },
      {
        name: 'Robots.txt & Sitemap Generator',
        path: '/robots-txt-sitemap-generator',
        description: 'Generate robots.txt crawl directives and valid XML sitemaps for your structured pages.',
      },
      {
        name: 'Content Outline Generator',
        path: '/content-outline-generator',
        description: 'Plan structured article headings and Q&A sections before marking up your pages.',
      },
    ],
  },
};
