import { ToolSeoContent } from './types';

export const keywordDensityCheckerContent: ToolSeoContent = {
  toolName: 'Keyword Density & Phrase Frequency Checker',
  path: '/keyword-density-checker',
  whatIs: {
    heading: 'What is the Keyword Density & Phrase Frequency Checker?',
    paragraphs: [
      'The Keyword Density & Phrase Frequency Checker is an on-page writing utility that tokenizes any article, landing page draft, or product description into 1-word, 2-word, and 3-word phrases directly inside your browser. For each term or multi-word phrase, it computes exact occurrence count and percentage density relative to total word count.',
      'Unlike basic single-word counters, multi-word n-gram analysis reveals whether secondary topics, sub-phrases, or unintended filler expressions dominate your draft. With a stop-word toggle and live in-text keyword highlighting, writers can visually locate every instance of any chosen phrase to balance repetition before publishing.',
    ],
  },
  howToUse: {
    heading: 'How to use the Keyword Density Checker',
    steps: [
      {
        step: 1,
        title: 'Paste your draft text or article copy',
        description:
          'Copy your article body, landing page text, or product copy into the main text editor. Word count and phrase tables calculate immediately with no submit button needed.',
      },
      {
        step: 2,
        title: 'Toggle stop-word filtering on or off',
        description:
          'Leave English stop-word filtering enabled to filter out common connectors ("the", "and", "with", "for"), or turn it off when inspecting exact-match multi-word phrases containing prepositions.',
      },
      {
        step: 3,
        title: 'Switch between 1-Word, 2-Word, and 3-Word tabs',
        description:
          'Inspect unigrams, bigrams, and trigrams separately to audit both single terms and natural 2–3 word subtopic phrases across your text.',
      },
      {
        step: 4,
        title: 'Click any phrase or enter a custom highlight query',
        description:
          'Select any row in the frequency table or type a target term in the Highlight box to illuminate every exact occurrence inside the readable text preview panel.',
      },
      {
        step: 5,
        title: 'Copy report or export phrase metrics to CSV',
        description:
          'Use Copy Density Summary or Export CSV to save the 1/2/3-word distribution metrics for editorial review or client briefs.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'An editor reviews a 420-word technical guide on image compression to confirm that key multi-word concepts appear naturally without repeating any single phrase excessively.',
    input: {
      'Draft Length': '420 words',
      'Stop-Word Filter': 'Enabled',
      'Selected Highlight Phrase': 'image compression',
    },
    output: {
      'Top 1-Word Term': 'image — 14 occurrences (3.33%)',
      'Top 2-Word Phrase': 'image compression — 6 occurrences (2.86%)',
      'Top 3-Word Phrase': 'lossless image compression — 3 occurrences (2.14%)',
    },
    explanation:
      'Because bigram density accounts for two words per match ((6 * 2) / 420 = 2.86%), the editor confirms balanced topical focus and spots paragraphs where replacing repeated occurrences with "asset optimization" improves flow.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Do not chase an arbitrary "magic percentage": Modern search systems evaluate topical completeness and natural language rather than rigid 2.0% density targets.',
      'Inspect 2-word and 3-word phrases as carefully as single words: Unintentional repetition often hides in bigrams ("best software", "free tool") that only stand out in n-gram tables.',
      'Check highlighted clusters for visual bunching: Clicking a top phrase lets you see if five mentions are packed into a single opening paragraph instead of spread across sections.',
      'Use the stop-word toggle intentionally: Keep stop words hidden while reviewing themes, then toggle them on briefly if your target phrase includes words like "for" or "with".',
      'Review plural and root variants together: Notice when singular and plural forms split occurrences across two rows in the unigram table.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'How is multi-word keyword density percentage calculated?',
        answer:
          'For an N-word phrase occurring K times inside a document containing W total words, density percentage equals ((K × N) / W) × 100. Multiplying raw occurrences by the number of words in the phrase accurately reflects what proportion of your entire article consists of that repeated multi-word expression.',
      },
      {
        question: 'What are stop words and why filter them by default?',
        answer:
          'Stop words are frequent grammatical connectors such as "the", "and", "of", "in", "for", and "that" that carry little subject meaning on their own. Filtering them out stops common function words from dominating frequency tables so your actual topic nouns and multi-word concepts surface immediately at the top.',
      },
      {
        question: 'Is there an ideal keyword density percentage for SEO?',
        answer:
          'There is no official Google density quota or fixed target percentage. In real editorial publishing, well-written articles naturally keep main one-word and two-word phrases around 0.5% to 2.5%. Higher concentrations frequently signal awkward phrasing or forced repetition that hurts reader engagement and triggers spam quality signals.',
      },
      {
        question: 'Does the highlighter match partial substrings inside longer words?',
        answer:
          'No, highlight matching respects strict Unicode word boundaries so searching for a short term like "seo" highlights standalone occurrences without falsely marking unrelated substrings buried inside longer words. This ensures your visual scan shows true phrase spacing and paragraph clustering rather than noisy partial letter matches.',
      },
      {
        question: 'Can I audit non-English drafts or accented text?',
        answer:
          'Yes, word tokenization uses Unicode letter and number matching so accented European languages, Cyrillic words, and hyphenated expressions are counted reliably across scripts. Keep in mind that the built-in stop-word filter list specifically targets common English function words, so disable the toggle when auditing other languages.',
      },
      {
        question: 'Does this tool send my unpublished content to any API?',
        answer:
          'No, n-gram tokenization, frequency counting, density percentages, CSV export generation, and in-text keyword highlighting execute entirely inside your browser memory using plain TypeScript. Unpublished manuscripts, client briefs, and confidential product copy never leave your device or touch external servers during analysis.',
      },
      {
        question: 'Why inspect 2-word and 3-word phrases alongside single keywords?',
        answer:
          'Single-word frequencies miss multi-word habits, such as repeating "best project software" or "easy setup guide" in every subheading. Auditing bigrams and trigrams highlights both valuable long-tail subtopics you cover thoroughly and repetitive transitional filler phrases that editors can vary to make prose read smoothly.',
      },
      {
        question: 'How can I fix over-optimized paragraphs without losing topical relevance?',
        answer:
          'Click any high-frequency term in the table to view where mentions cluster inside the text preview, then replace redundant exact-match occurrences with natural pronouns, synonyms, and related entity concepts. Covering supporting user questions naturally satisfies search intent without repeating identical keywords mechanically across consecutive sentences.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Content Audit',
        path: '/content-audit',
        description: 'Run Flesch reading ease scoring and heading checks alongside primary keyword checks.',
      },
      {
        name: 'Keyword Research Tool',
        path: '/keyword-research',
        description: 'Discover low-competition keywords and intent clusters to expand your topical vocabulary.',
      },
      {
        name: 'Word Counter',
        path: '/word-counter',
        description: 'Inspect character counts, sentence totals, and reading or speaking duration.',
      },
      {
        name: 'Heading Structure Checker',
        path: '/heading-structure-checker',
        description: 'Audit your page HTML H1–H6 hierarchy for skipped levels or duplicate H1 tags.',
      },
    ],
  },
};
