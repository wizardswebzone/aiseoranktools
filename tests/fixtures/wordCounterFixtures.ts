export interface WordCounterFixtureCase {
  id: string;
  label: string;
  input: string;
  expected: {
    words: number;
    charactersWithSpaces: number;
    charactersWithoutSpaces: number;
    sentences: number;
    paragraphs: number;
    readingTimeSeconds: number;
  };
}

/**
 * 32 deterministic fixture cases covering Google Docs / MS Word word rules,
 * Intl.Segmenter grapheme character counting, mixed-language scripts, URLs,
 * emojis, combining diacritics, punctuation, sentences, paragraphs, and 238 WPM reading time.
 */
export const WORD_COUNTER_FIXTURES: WordCounterFixtureCase[] = [
  {
    id: 'wc-01',
    label: 'Empty string',
    input: '',
    expected: { words: 0, charactersWithSpaces: 0, charactersWithoutSpaces: 0, sentences: 0, paragraphs: 0, readingTimeSeconds: 0 },
  },
  {
    id: 'wc-02',
    label: 'Spaces and newlines only',
    input: '   \n\t  ',
    expected: { words: 0, charactersWithSpaces: 7, charactersWithoutSpaces: 0, sentences: 0, paragraphs: 0, readingTimeSeconds: 0 },
  },
  {
    id: 'wc-03',
    label: 'Single English word',
    input: 'Optimization',
    expected: { words: 1, charactersWithSpaces: 12, charactersWithoutSpaces: 12, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-04',
    label: 'Simple 5-word sentence',
    input: 'Search engines index clean HTML.',
    expected: { words: 5, charactersWithSpaces: 32, charactersWithoutSpaces: 28, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-05',
    label: 'Hyphenated compound word counts as 1 word (Google Docs / Word)',
    input: 'Well-known long-term SEO strategy.',
    expected: { words: 4, charactersWithSpaces: 34, charactersWithoutSpaces: 31, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-06',
    label: 'Multiple triple-hyphenated compounds',
    input: 'Up-to-date state-of-the-art editor-in-chief notes',
    expected: { words: 4, charactersWithSpaces: 49, charactersWithoutSpaces: 46, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-07',
    label: 'Apostrophe contractions count as 1 word each',
    input: "Don't skip what you've built; it's ready.",
    expected: { words: 7, charactersWithSpaces: 41, charactersWithoutSpaces: 35, sentences: 1, paragraphs: 1, readingTimeSeconds: 2 },
  },
  {
    id: 'wc-08',
    label: 'Integers and years count as words',
    input: 'Top 10 tools for 2026',
    expected: { words: 5, charactersWithSpaces: 21, charactersWithoutSpaces: 17, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-09',
    label: 'Currency, decimals, and percentages count as 1 word each',
    input: 'Revenue grew 14.5% to $1,250.99 per seat.',
    expected: { words: 7, charactersWithSpaces: 41, charactersWithoutSpaces: 35, sentences: 1, paragraphs: 1, readingTimeSeconds: 2 },
  },
  {
    id: 'wc-10',
    label: 'Full HTTPS URL counts as 1 word',
    input: 'Visit https://aiseoranktools.com/word-counter?tab=demo for metrics.',
    expected: { words: 4, charactersWithSpaces: 67, charactersWithoutSpaces: 64, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-11',
    label: 'Email address counts as 1 word',
    input: 'Email support@aiseoranktools.com today.',
    expected: { words: 3, charactersWithSpaces: 39, charactersWithoutSpaces: 37, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-12',
    label: 'Standalone emojis excluded from words, counted as 1 grapheme each',
    input: 'Great launch 🚀✨ today 🎉',
    expected: { words: 3, charactersWithSpaces: 23, charactersWithoutSpaces: 19, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-13',
    label: 'ZWJ family emoji & skin-tone modifier are 1 grapheme each',
    input: 'Team 👨‍👩‍👧‍👦 wins 👍🏽',
    expected: { words: 2, charactersWithSpaces: 13, charactersWithoutSpaces: 10, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-14',
    label: 'Regional indicator flag emojis count as 1 grapheme each',
    input: '🇺🇸 🇬🇧 🇵🇰 flags',
    expected: { words: 1, charactersWithSpaces: 11, charactersWithoutSpaces: 8, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-15',
    label: 'Decomposed Unicode combining acute accent (e + U+0301) is 1 grapheme',
    input: 'Cafe\u0301 menu',
    expected: { words: 2, charactersWithSpaces: 9, charactersWithoutSpaces: 8, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-16',
    label: 'Arabic sentence with harakat diacritics counts words and graphemes cleanly',
    input: 'تحسين مُحرّكات البحث.',
    expected: { words: 3, charactersWithSpaces: 19, charactersWithoutSpaces: 17, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-17',
    label: 'Urdu sentence with ZWNJ/diacritics (میری ویب سائٹ تیز ہے)',
    input: 'میری ویب سائٹ تیز ہے۔',
    expected: { words: 5, charactersWithSpaces: 21, charactersWithoutSpaces: 17, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-18',
    label: 'Mixed English and Arabic script',
    input: 'SEO تحسين المواقع 2026',
    expected: { words: 4, charactersWithSpaces: 22, charactersWithoutSpaces: 19, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-19',
    label: 'Mixed English, Spanish accents, German ß, and French accents',
    input: 'Optimización für Straße résumé',
    expected: { words: 4, charactersWithSpaces: 30, charactersWithoutSpaces: 27, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-20',
    label: 'Japanese mixed hiragana/kanji segmented cleanly',
    input: '東京と大阪',
    expected: { words: 3, charactersWithSpaces: 5, charactersWithoutSpaces: 5, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-21',
    label: 'Chinese + English mixed string with CJK full stop',
    input: 'SEO工具很好。Fast checks.',
    expected: { words: 5, charactersWithSpaces: 20, charactersWithoutSpaces: 19, sentences: 2, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-22',
    label: 'Standalone punctuation symbols excluded from word count',
    input: 'Alpha — Beta / Gamma & Delta ...',
    expected: { words: 4, charactersWithSpaces: 32, charactersWithoutSpaces: 25, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-23',
    label: 'Multiple sentences with ., !, ?',
    input: 'First sentence. Second exclamation! Third question? Fourth final.',
    expected: { words: 8, charactersWithSpaces: 65, charactersWithoutSpaces: 58, sentences: 4, paragraphs: 1, readingTimeSeconds: 2 },
  },
  {
    id: 'wc-24',
    label: 'Three paragraphs separated by blank lines',
    input: 'Paragraph one.\n\nParagraph two.\n\nParagraph three.',
    expected: { words: 6, charactersWithSpaces: 48, charactersWithoutSpaces: 41, sentences: 3, paragraphs: 3, readingTimeSeconds: 2 },
  },
  {
    id: 'wc-25',
    label: 'Single newline within text treats block as 1 paragraph but 2 sentences',
    input: 'Line one.\nLine two.',
    expected: { words: 4, charactersWithSpaces: 19, charactersWithoutSpaces: 16, sentences: 2, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-26',
    label: 'Exact 238 words = 60 seconds reading time',
    input: Array(238).fill('keyword').join(' '),
    expected: { words: 238, charactersWithSpaces: 238 * 7 + 237, charactersWithoutSpaces: 238 * 7, sentences: 1, paragraphs: 1, readingTimeSeconds: 60 },
  },
  {
    id: 'wc-27',
    label: 'Exact 476 words = 120 seconds (2 minutes) reading time',
    input: Array(476).fill('alpha').join(' '),
    expected: { words: 476, charactersWithSpaces: 476 * 5 + 475, charactersWithoutSpaces: 476 * 5, sentences: 1, paragraphs: 1, readingTimeSeconds: 120 },
  },
  {
    id: 'wc-28',
    label: 'Exact 119 words = 30 seconds reading time',
    input: Array(119).fill('rank').join(' '),
    expected: { words: 119, charactersWithSpaces: 119 * 4 + 118, charactersWithoutSpaces: 119 * 4, sentences: 1, paragraphs: 1, readingTimeSeconds: 30 },
  },
  {
    id: 'wc-29',
    label: 'Leading and trailing spaces with tabs',
    input: '   clean\tcopy\t\nhere   ',
    expected: { words: 3, charactersWithSpaces: 22, charactersWithoutSpaces: 13, sentences: 2, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-30',
    label: 'Quoted phrase and parentheses around words',
    input: 'He said ("verify carefully") before publishing.',
    expected: { words: 6, charactersWithSpaces: 47, charactersWithoutSpaces: 42, sentences: 1, paragraphs: 1, readingTimeSeconds: 2 },
  },
  {
    id: 'wc-31',
    label: 'Hindi Devanagari combining vowels + spaces',
    input: 'नमस्ते दुनिया',
    expected: { words: 2, charactersWithSpaces: 7, charactersWithoutSpaces: 6, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
  {
    id: 'wc-32',
    label: 'Mixed www URL, phone-like hyphenated digits, and emoji',
    input: 'Call 555-0199 or browse www.example.com 🚀',
    expected: { words: 5, charactersWithSpaces: 41, charactersWithoutSpaces: 36, sentences: 1, paragraphs: 1, readingTimeSeconds: 1 },
  },
];
