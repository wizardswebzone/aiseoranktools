import { ToolFaq } from './types';
import { BRAND_NAME } from '../config';
import { TOOL_COUNT } from '../seo/pages';

export interface HomeWhyPoint {
  title: string;
  description: string;
}

export const HOME_INTRO =
  `${BRAND_NAME} is an all-in-one search intelligence, writing, and productivity suite of ${TOOL_COUNT} free tools built to help publishers, creators, and webmasters grow organic visibility and work faster without subscriptions or paywalls. Client-side utilities—including image compression, format conversion, OCR, PDF merging and splitting, text formatters, and deterministic SEO validators—are processed in your browser, never uploaded. AI-powered keyword, writing, and image generation tools are sent securely to our server to generate the result, not stored.`;

export const HOME_WHY_POINTS: HomeWhyPoint[] = [
  {
    title: 'Complete Research, Content, Image, PDF & Text Coverage',
    description:
      `Eliminate tool fragmentation across ${TOOL_COUNT} utilities covering keyword exploration, SERP simulation, schema markup, YouTube SEO, AI writing, image editing, PDF workflows, and text formatting.`,
  },
  {
    title: 'Fast & Free Global Search Intelligence',
    description:
      'Access keyword suggestions, difficulty ratings, and CPC estimates across 14 international Google markets alongside AI writing and media utilities with zero subscription walls or credit cards.',
  },
  {
    title: 'Private Browser Execution & Non-Stored AI Processing',
    description:
      'Local image, PDF, text, and deterministic SEO tools are processed in your browser, never uploaded. AI-powered tools are sent securely to our server to generate the result, not stored.',
  },
  {
    title: 'Structured Outputs & Best-Practice Formatting',
    description:
      'Built around Google Search Central documentation, Schema.org JSON-LD vocabularies, and clear readability and character-length benchmarks.',
  },
];

export const HOME_FAQS: ToolFaq[] = [
  {
    question: `What is ${BRAND_NAME} and how does it help website owners?`,
    answer:
      `${BRAND_NAME} is a unified suite of ${TOOL_COUNT} free SEO, YouTube video, AI writing, image, PDF, and text utilities designed to streamline keyword research, SERP snippet previews, structured data schema generation, document workflows, and on-page content audits without logins or subscriptions.`,
  },
  {
    question: `Are all ${TOOL_COUNT} tools on ${BRAND_NAME} completely free to use?`,
    answer:
      `Yes, all ${TOOL_COUNT} optimization and productivity tools are 100% free with no registration, credit card requirements, or hidden paywalls. You can research keywords across fourteen global markets, edit PDFs or images, validate Schema.org JSON-LD, and polish content as often as needed.`,
  },
  {
    question: 'How does my data privacy work across browser tools and AI tools?',
    answer:
      'Browser-based utilities—including image compression, resizing, format conversion, local OCR, PDF merging/splitting/conversion, text counters, and deterministic SEO generators—are processed in your browser, never uploaded. AI tools and live URL checkers are sent securely to our server to generate the result, not stored.',
  },
  {
    question: 'How are search volume, keyword difficulty, and CPC calculated?',
    answer:
      'Metrics displayed across our keyword tools are AI estimates calculated using models calibrated against international search behavior, competitive indexation densities, and commercial ad bid ranges. They serve as reliable planning estimates and should be cross-referenced with Google Keyword Planner or Search Console for mission-critical campaigns.',
  },
  {
    question: `Can I embed ${BRAND_NAME} utilities into my own blog or website?`,
    answer:
      `Yes, we provide responsive, lightweight HTML iframe embed codes for every tool across our ${TOOL_COUNT}-utility suite on the Embed Tools page (/embed-tools), allowing publishers and agencies to offer interactive tools directly on their own pages.`,
    link: {
      label: 'Open Embed Tools Page',
      path: '/embed-tools',
    },
  },
  {
    question: 'Do I need coding experience or CMS plugins to use these tools?',
    answer:
      'No technical or programming expertise is required. Every utility provides guided inputs, instant previews, and one-click copy or file downloads. Generated schema markup, robots.txt directives, and meta tags can be pasted directly into any website builder or CMS.',
  },
];
