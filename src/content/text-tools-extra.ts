import { ToolSeoContent } from './types';

export const readabilityCheckerContent: ToolSeoContent = {
  toolName: 'Readability Checker',
  path: '/readability-checker',
  whatIs: {
    heading: 'What is the Free Readability Checker?',
    paragraphs: [
      'The Free Readability Checker measures how clear, accessible, and scannable your writing is using proven deterministic formulas computed purely inside your browser: Flesch Reading Ease, Flesch-Kincaid Grade Level, Gunning Fog Index, Automated Readability Index (ARI), long-sentence detection, and passive voice highlights.',
      'Instead of relying on subjective AI guesses or vague quality scores, our engine tokenizes words accurately, splits sentences using Unicode Intl.Segmenter rules, counts English syllables deterministically, and flags exact sentences exceeding your chosen word limit alongside passive auxiliary-plus-participle constructions.',
      'Reviewers, technical writers, marketers, and students get instant live feedback on every revision without sending confidential drafts or unpublished articles to third-party servers.',
    ],
  },
  howToUse: {
    heading: 'How to Check Text Readability in 3 Steps',
    steps: [
      {
        step: 1,
        title: 'Paste or type your article draft',
        description:
          'Drop a blog intro, landing page, documentation guide, or essay into the editor. Metrics calculate live as you type.',
      },
      {
        step: 2,
        title: 'Adjust your long-sentence limit',
        description:
          'Choose a 20, 25, 30, or 35-word threshold depending on whether you write concise marketing copy or formal reports.',
      },
      {
        step: 3,
        title: 'Shorten flagged lines and fix passive voice',
        description:
          'Inspect highlighted long sentences and passive clauses below, revise directly in the box, and copy the readability report.',
      },
    ],
  },
  example: {
    heading: 'Readability Analysis Example',
    scenario:
      'An SEO editor reviews a 450-word SaaS onboarding guide before publishing to make sure busy visitors can skim instructions easily on mobile.',
    input: {
      Draft: 'SaaS onboarding guide (450 words, 22 sentences)',
      Threshold: 'Flag sentences over 25 words',
    },
    output: {
      Scores: 'Flesch Reading Ease 64.2 (Standard / Plain English), Grade Level 8.4',
      Flags: '2 long sentences identified (>25 words) and 1 passive clause highlighted',
    },
    explanation:
      'Splitting those two 34-word sentences lifts Flesch Reading Ease above 70 without dumbing down technical accuracy.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes when improving readability',
    items: [
      'Target a Flesch Reading Ease between 60 and 75 (roughly US Grade 7–9) for general web articles, tutorials, and product pages.',
      'Fix flagged Long Sentences first—splitting a single 35-word sentence in half typically improves clarity faster than swapping out big vocabulary words.',
      'Do not panic if a technical acronym or domain term pushes Gunning Fog up slightly; focus instead on keeping sentence structure active and direct.',
      'Audit passive constructions carefully: passive voice is completely fine when the action recipient matters most ("Your request was approved"), but active voice reads crisper elsewhere.',
      'Pair Readability Checker with our Sentence Counter and Word Counter to balance pacing and word targets cleanly.',
    ],
  },
  faqs: {
    heading: 'Readability Checker Frequently Asked Questions',
    items: [
      {
        question: 'What is a good Flesch Reading Ease score for web articles and blogs?',
        answer:
          'Most high-performing web content, guides, and newsletters score between 60 and 75 on the Flesch Reading Ease scale, which equals plain English accessible to general readers without effort. Legal contracts or medical papers naturally sit lower around 30 to 50 due to technical terminology.',
      },
      {
        question: 'How are Flesch-Kincaid Grade Level and Gunning Fog calculated?',
        answer:
          'Both formulas weigh two core variables deterministically: average words per sentence and lexical complexity—measured via average syllables per word in Flesch-Kincaid or percentage of three-syllable complex words in Gunning Fog. Shortening nested sentences and swapping dense jargon for concrete everyday verbs immediately lowers both grade-level metrics.',
      },
      {
        question: 'Does Readability Checker avoid flagging normal adjectives as passive voice?',
        answer:
          'Yes, naive checkers wrongly flag phrases like "is ready", "are important", or "was happy" as passive verbs. Our rule matcher filters out dozens of common participial and predicate adjectives so highlighted results focus cleanly on genuine passive auxiliary plus past-participle constructions.',
      },
      {
        question: 'Does this Readability Checker include plagiarism checking?',
        answer:
          'No, scanning plagiarism against billions of live web pages requires an external commercial crawl index, whereas this tool focuses 100 percent on deterministic local writing clarity: Flesch Reading Ease, US grade levels, long-sentence flagging, and passive voice highlights directly inside your browser without uploading drafts.',
      },
      {
        question: 'Are my drafts or confidential manuscripts uploaded during analysis?',
        answer:
          'No, syllable counting, sentence splitting, passive detection, and grade-level equations run synchronously inside your browser JavaScript engine with zero network calls. Unpublished blog articles, client briefs, internal company memos, legal drafts, and academic essays never leave your computer or smartphone.',
      },
      {
        question: 'What is the Automated Readability Index (ARI) and when is it useful?',
        answer:
          'Instead of estimating syllables, ARI computes a US grade equivalent from average characters per word and average words per sentence. Because character counts never vary across irregular English spellings, ARI gives consistent estimates on technical documentation packed with acronyms and code symbols.',
      },
      {
        question: 'What counts as a long sentence in web writing?',
        answer:
          'On smartphone viewports, any sentence exceeding 25 words wraps across four to five lines and demands heavy working memory from readers. Leaving the threshold selector at 25 words—or tightening to 20 words for marketing landing pages—helps keep blog paragraphs crisp and easy to skim.',
      },
      {
        question: 'How can I review sentence length variety across my entire draft?',
        answer:
          'Open our companion Sentence Counter tool to inspect a clean line-by-line table listing every individual sentence in your text alongside its exact word count, grapheme character length, shortest sentence, longest sentence, sentence types, and average pacing across paragraphs without any server uploads.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Sentence Counter',
        path: '/sentence-counter',
        description: 'Inspect word counts and types for every individual sentence in a table.',
      },
      {
        name: 'Word Counter',
        path: '/word-counter',
        description: 'Track exact words, characters, paragraphs, and reading time at 238 WPM.',
      },
      {
        name: 'Grammar Checker',
        path: '/grammar-checker',
        description: 'Catch spelling errors, agreement slips, and punctuation issues quickly.',
      },
      {
        name: 'Online Notepad',
        path: '/online-notepad',
        description: 'Draft and autosave edited articles privately in your browser.',
      },
    ],
  },
};

export const sentenceCounterContent: ToolSeoContent = {
  toolName: 'Sentence Counter',
  path: '/sentence-counter',
  whatIs: {
    heading: 'What is the Free Sentence Counter?',
    paragraphs: [
      'The Free Sentence Counter counts exact sentences in any pasted essay, article, speech, or social draft using Unicode Intl.Segmenter sentence boundaries—and breaks down statements, questions, exclamations, average words per sentence, shortest sentence, and longest sentence in an easy-to-scan table.',
      'Naive period counters break completely on decimals like "3.14", URLs like "example.com", abbreviations like "Dr. Smith", or Urdu/Arabic punctuation. By pairing Intl.Segmenter awareness with clean token rules, you get trustworthy sentence counts across multi-paragraph drafts directly inside your browser.',
      'Use the per-sentence inspection table at the bottom to spot monotonous sentence rhythm or run-on lines instantly.',
    ],
  },
  howToUse: {
    heading: 'How to Count Sentences Online in 3 Steps',
    steps: [
      {
        step: 1,
        title: 'Paste or write your text',
        description:
          'Type or paste any essay, email, or script into the text area. Metrics recalculate instantaneously on every keystroke.',
      },
      {
        step: 2,
        title: 'Review headline sentence KPIs',
        description:
          'Check total sentences, word total, average words per sentence, plus statement, question, and exclamation counts.',
      },
      {
        step: 3,
        title: 'Inspect shortest, longest & sentence-by-sentence table',
        description:
          'Compare your shortest vs. longest line and review individual word and character counts across every numbered sentence.',
      },
    ],
  },
  example: {
    heading: 'Sentence Counter Analysis Example',
    scenario:
      'A college student checks a 5-paragraph application essay to verify sentence pacing and check whether any run-on sentences slipped through.',
    input: {
      Text: '485-word personal statement draft',
      Check: 'Intl.Segmenter boundary detection + per-sentence table',
    },
    output: {
      Counts: '28 sentences (25 statements, 2 questions, 1 exclamation), Avg 17.3 words',
      Extremes: 'Shortest: 5 words | Longest: 38 words (highlighted clearly)',
    },
    explanation:
      'Seeing the 38-word outlier beside the 5-word sentence makes pacing edits effortless before submission.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes when counting sentences',
    items: [
      'Vary sentence lengths intentionally—pairing crisp 6-word punchlines alongside 18-word explanations keeps readers engaged far better than twenty identical 15-word lines.',
      'Check the Longest Sentence card whenever a paragraph feels breathless; breaking anything past 30 words improves mobile scannability immediately.',
      'Include terminal periods, question marks, or exclamation marks on closing lines so sentence intent classifies cleanly between declarative, question, and exclamation.',
      'Avoid trusting regex tools that simply count dots (.), since numbers like "$19.99" and domains like "v2.example.org" inflate naive sentence totals.',
      'Click Copy Sentence Stats to grab a formatted summary block for editorial briefs or classroom assignments.',
    ],
  },
  faqs: {
    heading: 'Sentence Counter Frequently Asked Questions',
    items: [
      {
        question: 'How does Sentence Counter avoid splitting URLs or decimals like 3.14?',
        answer:
          'Rather than blindly splitting at every period character, our analyzer shields decimal values like $19.99, email addresses, and domain names like docs.example.com before invoking JavaScript Intl.Segmenter sentence boundary rules so technical tokens remain cleanly inside their surrounding sentence instead of inflating counts.',
      },
      {
        question: 'Does Sentence Counter distinguish between statements, questions, and exclamations?',
        answer:
          'Yes, every detected sentence inspects its trailing punctuation—supporting standard Latin marks alongside Arabic and Urdu question and full-stop glyphs—to tally declarative statements, direct questions, and exclamations accurately inside both the summary cards and row by row inside the breakdown table.',
      },
      {
        question: 'Why does Sentence Counter highlight the shortest and longest sentence?',
        answer:
          'Good writing breathes through sentence contrast: too many short fragments sound choppy, while stacked 35-word clauses exhaust readers quickly. Seeing your exact shortest and longest sentence side by side lets you spot monotonous pacing and break up dense run-on lines immediately.',
      },
      {
        question: 'Does Sentence Counter work in Urdu, Arabic, and European languages?',
        answer:
          'Yes, Unicode Intl.Segmenter segmentation handles Latin scripts alongside right-to-left Urdu and Arabic sentence terminators cleanly inside modern browsers. Combined with our Unicode-aware word tokenizer and grapheme counter, hyphenated compounds, decimals, URLs, and multilingual letters are tallied accurately across every row.',
      },
      {
        question: 'Is my pasted text sent to a server when counting sentences?',
        answer:
          'No, every calculation executes purely locally inside your browser memory as you type with zero server calls. Private legal contracts, personal journal entries, academic essays, medical notes, and confidential client emails never cross the network or get stored anywhere externally.',
      },
      {
        question: 'What is an ideal average words per sentence for web readability?',
        answer:
          'Clear journalism, how-to tutorials, and product landing pages typically average between 14 and 20 words per sentence across mobile and desktop screens. If your draft average climbs past 24 words, consider splitting complex nested clauses into shorter, cleaner standalone sentences.',
      },
      {
        question: 'Can I also check Flesch Reading Ease and passive voice on the same draft?',
        answer:
          'Yes, open our companion Readability Checker whenever you want deterministic Flesch Reading Ease scores, Flesch-Kincaid Grade Level, Gunning Fog Index, Automated Readability Index, customizable long-sentence word thresholds, and active versus passive voice highlights computed privately inside your local web browser.',
      },
      {
        question: 'How do I count total words, characters with/without spaces, and reading time?',
        answer:
          'Switch to our Word Counter or Character Counter tools anytime you need detailed reading-time estimates calculated at 238 words per minute, speaking time estimates at 130 words per minute, paragraph totals, UTF-8 byte sizes, or exact social media character budgets.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Readability Checker',
        path: '/readability-checker',
        description: 'Score Flesch reading ease, grade level, and passive voice constructions.',
      },
      {
        name: 'Word Counter',
        path: '/word-counter',
        description: 'Measure exact words, characters, paragraphs, and reading time.',
      },
      {
        name: 'Character Counter',
        path: '/character-counter',
        description: 'Track grapheme characters with/without spaces and UTF-8 bytes.',
      },
      {
        name: 'Remove Line Breaks',
        path: '/remove-line-breaks',
        description: 'Clean awkward PDF line wraps before inspecting true sentence flow.',
      },
    ],
  },
};

export const onlineNotepadContent: ToolSeoContent = {
  toolName: 'Online Notepad',
  path: '/online-notepad',
  whatIs: {
    heading: 'What is the Free Browser Online Notepad?',
    paragraphs: [
      'The Free Online Notepad is a fast, distraction-free plain-text scratchpad that automatically saves multiple notes right inside your browser localStorage—no login, no cloud sync account, and no waiting for heavy office suites to load.',
      'Create separate tabs for meeting minutes, code snippets, outlines, or daily to-dos, rename titles freely, toggle monospace coding font or browser spellcheck, run instant Find & Replace across a note, and track live word, character, line, and reading-time metrics as you write.',
      'When you are ready to archive or share a draft, copy everything in one click or export cleanly as standard .txt or Markdown .md files.',
    ],
  },
  howToUse: {
    heading: 'How to Write & Save Notes in Online Notepad in 4 Steps',
    steps: [
      {
        step: 1,
        title: 'Start typing immediately',
        description:
          'Begin writing in the active Scratchpad Note tab—every keystroke saves automatically to local browser storage.',
      },
      {
        step: 2,
        title: 'Manage multiple note tabs',
        description:
          'Click + New Note to organize distinct drafts, edit note titles inline, or close finished tabs safely.',
      },
      {
        step: 3,
        title: 'Use Find & Replace, Mono Font & Spellcheck',
        description:
          'Toggle Find & Replace to swap terms globally, enable Mono Font for code blocks, or turn spellcheck on or off.',
      },
      {
        step: 4,
        title: 'Download .txt / .md or copy to clipboard',
        description:
          'Export any note cleanly as a .txt file or .md Markdown document, or copy the full note text in one click.',
      },
    ],
  },
  example: {
    heading: 'Online Notepad Workflow Example',
    scenario:
      'A writer drafts three separate client email templates during research without opening a word processor and exports the final approved note as Markdown.',
    input: {
      Tabs: 'Tab 1: "Welcome Sequence", Tab 2: "Webinar Follow-up"',
      Edits: 'Global Find & Replace switching "[Company]" -> "Acme Corp"',
    },
    output: {
      Persistence: 'Saved cleanly inside browser localStorage across page reloads',
      Export: 'welcome-sequence.md downloaded with 412 words / 1 min read',
    },
    explanation:
      'Tab separation plus Find & Replace streamlines quick copy iteration without cluttering local folders with temporary files.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes when using a browser notepad',
    items: [
      'Export important long-term documents as .txt or .md backups regularly—because notes live privately inside browser localStorage, clearing browser site data or opening Incognito windows removes local notes.',
      'Use Mono Font mode whenever drafting JSON snippets, SQL queries, Markdown tables, or CSV lines so columns align evenly.',
      'Press Find & Replace before publishing templates to swap placeholder company names or URLs across the whole note in one click.',
      'Note that Online Notepad stores everything locally on your exact device and browser profile rather than syncing automatically to another computer.',
      'Ready to export formatted pages from your plain notes? Copy your finished draft straight into our Text to PDF converter.',
    ],
  },
  faqs: {
    heading: 'Online Notepad Frequently Asked Questions',
    items: [
      {
        question: 'Where are my Online Notepad notes saved and are they private?',
        answer:
          'Every note saves exclusively inside your own browser localStorage on your current device rather than traveling across the internet. No external server, cloud database, analytics script, or user account ever reads, transmits, or stores your private meeting notes, outlines, or personal drafts.',
      },
      {
        question: 'Will my notes stay saved if I close or refresh the browser tab?',
        answer:
          'Yes, closing the browser tab, refreshing the page, quitting the browser, or rebooting your computer keeps all saved note tabs intact inside standard non-private browser profiles. Only clearing browser site data manually or browsing inside Incognito mode wipes localStorage upon exit.',
      },
      {
        question: 'Can I create multiple notes or switch between drafts?',
        answer:
          'Yes, click the + New Note button above the editor toolbar to keep separate scratchpads organized cleanly across multiple interactive tabs. You can give each note tab its own custom filename title, write independently, and export each tab individually as .txt or .md.',
      },
      {
        question: 'Does Online Notepad work offline if my internet connection drops?',
        answer:
          'Yes, once the page has loaded inside your browser tab, typing, switching note tabs, running Find and Replace, tracking live word and character counts, localStorage autosaving, copying to clipboard, and downloading .txt or .md files all continue working without an internet connection.',
      },
      {
        question: 'How do I convert my Online Notepad draft into a formatted PDF?',
        answer:
          'Click Copy Note at the bottom of your note metrics bar, open our companion Text to PDF converter, paste your plain draft, choose preferred font family, font size, margins, and paper size, and download a clean A4 or US Letter PDF in seconds.',
      },
      {
        question: 'Can I toggle monospace font and spellcheck while editing?',
        answer:
          'Yes, click the Mono Font and Spellcheck toolbar toggles right beside the editable note title field anytime you want. Switching to monospace makes inspecting source code, server logs, JSON snippets, or ASCII tables crisp, while disabling spellcheck removes distracting red underlines inside technical syntax.',
      },
      {
        question: 'What happens if localStorage is disabled in strict privacy mode?',
        answer:
          'If a strict enterprise browser policy, storage quota limit, or private Incognito lock restricts localStorage writes, Online Notepad catches the exception safely without crashing, displays a clear Session-only badge, and keeps all editing, word counters, clipboard copy, and downloads running smoothly.',
      },
      {
        question: 'Are there character limits or daily usage caps in Online Notepad?',
        answer:
          'There are zero artificial limits, paywalls, or daily caps imposed by our editor—modern desktop and mobile browsers allocate roughly 5 MB of localStorage per origin, which comfortably holds millions of words of plain text across dozens of separate scratchpad note tabs.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Text to PDF',
        path: '/text-to-pdf',
        description: 'Convert plain notepad drafts into paginated A4 or Letter PDF documents.',
      },
      {
        name: 'Word Counter',
        path: '/word-counter',
        description: 'Inspect detailed sentence, paragraph, and speaking-time statistics.',
      },
      {
        name: 'Text Compare',
        path: '/text-compare',
        description: 'Diff two versions of a note side by side with exact line highlights.',
      },
      {
        name: 'Readability Checker',
        path: '/readability-checker',
        description: 'Check Flesch reading ease, long sentences, and passive voice on drafts.',
      },
    ],
  },
};
