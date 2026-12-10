import { ToolSeoContent } from './types';

export const wordCounterContent: ToolSeoContent = {
  toolName: 'Word Counter & Online Reading Time Tool',
  path: '/word-counter',
  whatIs: {
    heading: 'What is our Word Counter & Online Word Count Tool?',
    paragraphs: [
      'Our free word counter is a Unicode-safe writing and SEO metric calculator running directly inside your browser for instant word count online without uploading drafts. Whether you are checking essay targets, social character ceilings, ad headlines, or podcast scripts, this words counter measures total words, characters with and without spaces, sentences, paragraphs, average word length, and reading time simultaneously.',
      'Unlike naive whitespace splitters that miscount emojis, accented characters, or non-Latin text, the counter matches Google Docs and Microsoft Word rules while using Intl.Segmenter grapheme and word boundaries, ensuring accurate word count results for English, Spanish, French, German, Arabic, Urdu, and multi-codepoint emojis.',
      'Content marketers, students, translators, and editors rely on consistent word counts when meeting strict publication briefs, meta snippet thresholds, and narrated script runtime budgets without installing plugins or sending confidential text to external servers.',
    ],
  },
  howToUse: {
    heading: 'How to use the Word Counter for accurate word count results',
    steps: [
      {
        step: 1,
        title: 'Type or paste your text into the editor',
        description:
          'Write directly in the clean distraction-free text box or paste an existing draft from Google Docs, Word, Notion, or your CMS.',
      },
      {
        step: 2,
        title: 'Monitor word and character counters live',
        description:
          'Check top-level metric cards for total words, characters including spaces, and characters excluding spaces in real time as you edit.',
      },
      {
        step: 3,
        title: 'Review sentence, paragraph, and word-length totals',
        description:
          'Verify paragraph pacing and average word length to confirm sections remain scannable for web and mobile readers.',
      },
      {
        step: 4,
        title: 'Check estimated reading and speaking times',
        description:
          'Use reading time (calculated at 238 words per minute) for blog headers and speaking time (130 words per minute) for video scripts and presentations.',
      },
      {
        step: 5,
        title: 'Copy summary metrics or text',
        description:
          'Click Copy Summary to copy the complete tabular statistics report for invoices, editorial trackers, or assignment submissions.',
      },
    ],
  },
  example: {
    heading: 'Word Counter Metrics Example',
    scenario:
      'A content writer prepares a 450-word product onboarding script that must fit inside a 3.5-minute narrated walkthrough video while double-checking character limits.',
    input: {
      'Draft Sample': '3 paragraphs, 28 sentences, 450 words with standard spacing',
    },
    output: {
      Words: '450',
      'Characters (with spaces)': '2,840',
      'Characters (without spaces)': '2,395',
      'Reading Time (~238 WPM)': '1 min 54 sec',
      'Speaking Time (~130 WPM)': '3 min 28 sec',
    },
    explanation:
      'Because spoken narration runs significantly slower than silent reading, checking speaking time at 130 WPM confirms the script fits the 3.5-minute video pacing cleanly.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes when checking word count online',
    items: [
      'Check characters WITH spaces for ad platforms and social posts: X, LinkedIn, Google Ads headlines, and meta descriptions count whitespace and punctuation inside character caps.',
      'Keep web paragraphs compact (2–4 sentences): Large unbroken walls of text raise bounce rates on mobile screens even when total word count is appropriate.',
      'Remember reading vs speaking pace: Web readers read roughly 238 WPM, whereas clear voiceover or webinar narration typically averages 120–140 WPM.',
      'Strip hidden trailing spaces before publishing: Clicking Trim Extra Whitespace tidies copied drafts before pasting into character-capped CMS fields.',
      'Focus on completeness over padding word count: Expanding an answer just to hit an arbitrary word number adds fluff that dilutes clarity.',
    ],
  },
  faqs: {
    heading: 'Word Counter Frequently Asked Questions',
    items: [
      {
        question: 'How many pages is 1,000 words?',
        answer:
          'A 1,000-word document fills roughly 2 pages single-spaced or 4 pages double-spaced when typed in a standard 12-point font such as Times New Roman or Arial with one-inch margins. Headings, bulleted lists, wide tables, or embedded images can push the layout to five pages, so paste your draft into our word counter first to verify exact length.',
      },
      {
        question: 'How does this word counter match Google Docs and Microsoft Word?',
        answer:
          'Our words counter follows the same tokenization conventions used by Google Docs and Microsoft Word so hyphenated compounds and contractions each count as one word, standalone numbers count as words, and emojis are excluded from word totals. Checking your word count online here gives consistent numbers before exporting final essays or client deliverables.',
      },
      {
        question: 'How does the counter calculate reading time and speaking time?',
        answer:
          'Silent reading time divides your total word count by 238 words per minute, reflecting standard adult reading speed research, while speaking time divides words by 130 words per minute for natural narration. Both estimates update instantaneously inside your browser as you edit paragraphs, making script timing fast and predictable.',
      },
      {
        question: 'How are emojis and non-Latin scripts counted in character totals?',
        answer:
          'Character totals use Intl.Segmenter grapheme segmentation so multi-codepoint emojis, family sequences, and combined diacritics in Arabic or Urdu each count as a single visible character rather than multiple raw UTF-16 code units. Both characters with spaces and characters without spaces update simultaneously in real time.',
      },
      {
        question: 'Does the online word counter upload or store my text?',
        answer:
          'No, everything you type or paste runs strictly inside your own browser tab using client-side TypeScript. Zero text is sent across the network or stored on any server, keeping confidential contracts, unreleased articles, and personal academic assignments completely private even if you temporarily lose internet connectivity.',
      },
      {
        question: 'How many words should an SEO blog post or landing page have?',
        answer:
          'Google does not enforce a minimum or maximum word count for ranking, because helpfulness depends on search intent rather than raw length. Concise utility guides often succeed around 500 to 800 words, while deep tutorials or comparison reviews typically require 1,200 to 2,200 words to answer follow-up questions thoroughly.',
      },
      {
        question: 'Why do characters with spaces and without spaces both matter?',
        answer:
          'Search title tags, meta descriptions, social captions, and SMS gateways enforce strict limits based on characters including spaces and punctuation. By contrast, many localization agencies, publishing houses, and freelance translation contracts calculate billing using characters excluding spaces, so seeing both metrics side by side saves manual recalculation.',
      },
      {
        question: 'Is there a word limit on how much text I can paste?',
        answer:
          'There is no artificial word cap inside this free word counter, and full manuscripts, theses, or multi-chapter transcripts of 20,000 words or more compute in milliseconds on modern devices. Once finished measuring your draft, you can copy the full statistics table to your clipboard with one click.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Character Counter',
        path: '/character-counter',
        description: 'Check exact character limits for Google titles, meta descriptions, SMS, and social bios.',
      },
      {
        name: 'Keyword Density Checker',
        path: '/keyword-density-checker',
        description: 'Break your text down into 1-word, 2-word, and 3-word phrase frequency tables.',
      },
      {
        name: 'Title & Meta Length Checker',
        path: '/title-meta-length-checker',
        description: 'Check Google pixel width and character limits for titles and meta descriptions.',
      },
      {
        name: 'Content Audit',
        path: '/content-audit',
        description: 'Compute Flesch readability grade, target keyword density, and heading counts.',
      },
    ],
  },
};
