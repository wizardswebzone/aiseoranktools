import { ToolSeoContent } from './types';

export const textSummarizerContent: ToolSeoContent = {
  toolName: 'AI Text Summarizer',
  path: '/text-summarizer',
  whatIs: {
    heading: 'What is the AI Text Summarizer?',
    paragraphs: [
      'The AI Text Summarizer distills long articles, whitepapers, academic papers, meeting transcripts, and technical post-mortems into a crisp one-sentence TL;DR takeaway, structured key-point bullet lists, and tight executive summary paragraphs.',
      'Researchers, product managers, students, and content strategists routinely face 2,000-to-3,500-word documents when they only have sixty seconds to capture core arguments, engineering trade-offs, and next steps. Legacy extractive summarizers merely slice every fourth sentence out of context—producing disjointed paragraphs that still take minutes to decipher. Instead, our Gemini-powered summarizer synthesizes primary claims faithfully into clear human language without inventing external statistics.',
      'Tailor every brief to your audience using two dedicated controls: Output Format (Key Bullets, Executive Paragraph, or Both) and Target Summary Length (Short ~15–20%, Medium ~25–35%, or Detailed ~40–50%). Right below the output, deterministic server code calculates exact original vs. summary word counts, percentage length reduction, and estimated reading minutes saved.',
      'Use Copy Summary or Download `.txt` to move clean executive briefs directly into Notion memos, email digests, or study flashcards, or click Regenerate anytime for a fresh angle. Pairing condensed summaries with our Word Counter helps teams enforce strict newsletter character budgets or executive memo length ceilings consistently.',
    ],
  },
  howToUse: {
    heading: 'How to use the AI Text Summarizer',
    steps: [
      {
        step: 1,
        title: 'Paste the article, paper, or transcript (40 – 15,000 chars)',
        description:
          'Drop long prose drafts, meeting notes, or research excerpts directly into the input box; live counters track characters and words.',
      },
      {
        step: 2,
        title: 'Choose Output Format and Summary Length',
        description:
          'Select Both (Bullets + Paragraph), Bullets only, or Paragraph only alongside Short, Medium, or Detailed compression depth.',
      },
      {
        step: 3,
        title: 'Click Summarize Text',
        description:
          'Generate a crisp one-sentence TL;DR callout, scannable key takeaways, cohesive prose summary, and verified compression percentages.',
      },
      {
        step: 4,
        title: 'Copy brief, export .txt, or Regenerate',
        description:
          'Copy the formatted brief in one click, download as a plain-text file for your archive, or switch target length and regenerate.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'An engineering lead needs the critical SEO and crawl-budget findings from a 1,400-word e-commerce site audit summarized before an afternoon roadmap review.',
    input: {
      Source: '1,400-word technical audit covering faceted navigation crawl bloat',
      Settings: 'Format: Both (Bullets + Paragraph) • Length: Medium',
    },
    output: {
      Summary: 'One focused TL;DR sentence + 4 crisp action bullets + 62-word executive paragraph.',
      Compression: '90%+ word reduction • ~5.8 minutes of reading time saved.',
    },
    explanation:
      'Leading with a one-sentence TL;DR callout above scannable bullets lets stakeholders grasp the primary engineering fix in ten seconds before deciding whether to read supporting paragraphs.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Choose Detailed (~40–50%) depth when summarizing legal agreements, scientific methods, or compliance manuals where subtle qualifying caveats matter.',
      'Pick Short + Bullets when pulling crisp highlights for Slack standups, podcast show notes, or executive Monday morning emails.',
      'Need to summarize a 20-page PDF report? Extract clean text completely inside your browser first via our PDF to Text tool, then paste chapters cleanly here.',
      'Avoid summarizing ultra-short two-sentence snippets—abstractive summarization adds maximum value on 300+ word reports, transcripts, and essays.',
      'Strip navigation menus, cookie notices, and repetitive comment threads before pasting copied webpage text so every bullet focuses cleanly on real substance.',
      'Always verify critical dates, contract figures, and technical thresholds directly against the source document before circulating external memos.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'How are the compression percentage and minutes saved calculated?',
        answer:
          'After Gemini returns the structured JSON summary, deterministic server code counts words in your original text versus the generated output at an average 225-words-per-minute reading pace. This guarantees exact reduction percentages and estimated reading minutes saved without relying on AI guesswork.',
      },
      {
        question: 'Can I generate both key bullets and a paragraph summary together?',
        answer:
          'Yes, selecting "Both" in the Output Format menu returns a highlighted one-sentence TL;DR takeaway, an ordered bulleted list of main arguments, and a cohesive executive prose paragraph together inside one response so you can reuse whichever format fits your brief.',
      },
      {
        question: 'How long can my submitted article or transcript be?',
        answer:
          'You can summarize between 40 and 15,000 characters in a single submission—roughly 2,200 to 2,600 words of English prose, meeting transcripts, or research excerpts. For even longer multi-chapter whitepapers, extract sections locally with PDF to Text first and summarize chapter by chapter.',
      },
      {
        question: 'Does the summarizer invent claims not present in my source text?',
        answer:
          'No, strict server-side grounding rules keep every single TL;DR sentence, bullet takeaway, and summary paragraph anchored strictly inside your submitted document. The summarization model is explicitly instructed never to fabricate outside statistics, author names, product benchmarks, or unsupported external factual claims.',
      },
      {
        question: 'What is the fastest way to summarize a local PDF document?',
        answer:
          'Run your document through our browser-based PDF to Text Extractor first so the raw PDF stays strictly on your device, copy the clean extracted transcript, and paste sections directly into this Text Summarizer to generate crisp bullet takeaways in seconds.',
      },
      {
        question: 'Can I change depth from Short to Detailed and Regenerate?',
        answer:
          'Yes, switch Output Format or Target Summary Length anytime between Short (~15–20%), Medium (~25–35%), and Detailed (~40–50%), then click Summarize Text or Regenerate to bypass temporary caches and produce a fresh synthesis pass tuned cleanly to your preferred executive depth.',
      },
      {
        question: 'Are articles or private meeting transcripts stored on your servers?',
        answer:
          'No, submitted text is transmitted securely over HTTPS strictly to generate your structured summary response inside temporary request memory. Private transcripts and articles are never published, indexed by crawlers, shared publicly, or stored permanently in personal user accounts or archival databases.',
      },
      {
        question: 'Can I export or copy the finished summary for Notion or email?',
        answer:
          'Yes, click Copy Summary to place your one-sentence TL;DR takeaway, key bullet points, and executive prose paragraph cleanly onto your clipboard for Notion, Google Docs, or Slack messages, or click Download .txt to archive the formatted brief directly to disk.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'PDF to Text Extractor',
        path: '/pdf-to-text',
        description: 'Extract clean plain text from PDF whitepapers locally before summarizing.',
      },
      {
        name: 'Word Counter',
        path: '/word-counter',
        description: 'Measure word count, reading time, and paragraph counts directly in browser.',
      },
      {
        name: 'Article Rewriter',
        path: '/article-rewriter',
        description: 'Turn rough research notes or outdated posts into structured Markdown articles.',
      },
      {
        name: 'Paraphrasing Tool',
        path: '/paraphrasing-tool',
        description: 'Rephrase key bullet takeaways across six editorial voice modes.',
      },
    ],
  },
};

export const articleRewriterContent: ToolSeoContent = {
  toolName: 'AI Article Rewriter',
  path: '/article-rewriter',
  whatIs: {
    heading: 'What is the AI Article Rewriter?',
    paragraphs: [
      'The AI Article Rewriter revitalizes outdated blog posts, flat product comparisons, and rough first drafts into fresh, structured Markdown articles featuring clear H2 subheadings, natural target-keyword integration, and an improved headline suggestion.',
      'Refreshing decaying evergreen content is consistently one of the highest-return organic traffic workflows available to publishers. Older tutorials lose clicks not because the topic stopped mattering, but because dense walls of 2021 text lack clear subheadings, scannable checklists, and modern phrasing. Rewriting an entire 1,200-word post from scratch manually often stalls editorial calendars for days.',
      'Our server-side Gemini rewriter modernizes flow cleanly while anchoring factual points inside your submitted draft rather than inventing phony statistics. Optionally add a Target Keyword and pick your preferred editorial tone (Informative SEO, Authoritative, Conversational Blog, or Technical Tutorial). Immediately after generation, deterministic server code verifies the exact character length of the suggested headline, total word count, reading minutes, and exact target-keyword match count across the rewritten body.',
      'With dedicated one-click Copy Title, Copy Markdown, `.md` file download, and Structural Notes explaining readability upgrades, publishing teams can paste structured copy straight into WordPress, Ghost, Webflow, or headless Markdown repositories.',
    ],
  },
  howToUse: {
    heading: 'How to use the AI Article Rewriter',
    steps: [
      {
        step: 1,
        title: 'Paste your existing article or rough notes (40 – 15,000 chars)',
        description:
          'Copy the outdated blog body or rough outline draft into the article editor, trimming out unrelated navigation menus or footer links first.',
      },
      {
        step: 2,
        title: 'Add optional Target Keyword and Editorial Tone',
        description:
          'Type your focus search phrase (optional) and pick Informative SEO, Authoritative, Conversational Blog, or Technical Tutorial voice.',
      },
      {
        step: 3,
        title: 'Click Rewrite Article',
        description:
          'Gemini produces a sharpened title suggestion, structured Markdown copy using ## H2 subheadings, and a checklist of SEO/readability upgrades.',
      },
      {
        step: 4,
        title: 'Inspect keyword count, export .md, or audit headlines',
        description:
          'Check live word and keyword-match counts, copy or download the Markdown file, or test alternative angles via Regenerate.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'An SEO content editor updates an unformatted wall-of-text tutorial about refreshing decaying blog traffic so readers can scan action steps immediately.',
    input: {
      Draft: 'Single dense paragraph covering traffic decay, old screenshots, and internal links',
      Settings: 'Target Keyword: content refresh • Tone: Informative SEO',
    },
    output: {
      SuggestedTitle: 'How to Refresh Outdated Blog Articles to Recover Organic Traffic (62 chars)',
      Structure: 'Two focused ## H2 sections, numbered action list, and natural target-keyword integration verified in code.',
    },
    explanation:
      'Breaking sprawling prose under purposeful H2 subheadings and numbered steps transforms high-bounce walls of text into scannable reference pages while integrating the target phrase organically.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Clean raw web page scrapes before pasting: Remove sidebar widgets, newsletter popups, and related-post footers so the rewriter spends 100% of its budget on article quality.',
      'Pair refreshed Markdown copy with genuine updates before hitting publish—add updated 2026 product screenshots, recent case data, and fresh internal links.',
      'Keep an eye on the Target Keyword counter: Natural prose typically includes a primary term once in the headline/intro plus a couple natural variations, never stuffed artificially into every sentence.',
      'Test your suggested headline inside our SERP Snippet Preview tool to confirm desktop and mobile pixel widths stay safe from truncation.',
      'Use Heading Structure Checker once published to verify your H1 -> H2 -> H3 hierarchy renders cleanly without skipped levels.',
      'Click Regenerate if you want a sharper tutorial framing or a completely different structural breakdown of the same source notes.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Does the Article Rewriter fabricate fake statistics or external sources?',
        answer:
          'No, the server system prompt strictly forbids inventing unsupported statistics, fake expert quotes, or nonexistent external case studies. Every rewritten paragraph stays grounded closely inside your submitted source draft while upgrading editorial readability, clear section H2 subheadings, and natural sentence pacing.',
      },
      {
        question: 'Why does the output format subheadings using ## Markdown syntax?',
        answer:
          'Standard ## Markdown headers paste seamlessly into WordPress Gutenberg, Ghost, Notion, Webflow, GitHub docs, and modern CMS platforms as semantic H2 subheadings rather than plain bold paragraphs—making multi-section blog refreshes faster and much cleaner to format, inspect, and publish online.',
      },
      {
        question: 'How is the Target Keyword match count verified?',
        answer:
          'Right after Gemini returns the structured article rewrite, deterministic server TypeScript code runs a case-insensitive word-boundary regex count across the finished body copy. This guarantees exact keyword-occurrence metrics and accurate headline character counts rather than rough language-model guesswork or estimation.',
      },
      {
        question: 'Can I refresh product category descriptions or landing pages with this tool?',
        answer:
          'Yes, choose Conversational Blog or Authoritative editorial tone and paste existing product, service, or feature descriptions into the editor. The tool transforms dense walls of copy into crisp, scannable benefit sections with structured H2 subheadings ready for high-converting modern landing pages.',
      },
      {
        question: 'How is Article Rewriter different from Paraphrasing Tool?',
        answer:
          'Article Rewriter restructures full multi-section blog posts complete with an SEO headline suggestion, ## Markdown subheadings, and verified target-keyword occurrence counting. By contrast, Paraphrasing Tool generates Primary and Alternate paragraph rewrites across six focused sentence-voice modes for shorter text blocks.',
      },
      {
        question: 'Can I download the rewritten output as a Markdown file?',
        answer:
          'Yes, click Download .md at the top or bottom of the results panel to save your # Title and ## H2 subheading sections straight to disk, or use dedicated one-click Copy Title and Copy Markdown buttons for fast CMS pasting.',
      },
      {
        question: 'Are unpublished drafts stored when refreshing an article here?',
        answer:
          'No, article drafts and target keywords are transmitted securely over HTTPS strictly to generate your structured Markdown rewrite inside temporary server memory and are never published publicly, shared with third parties, indexed by crawlers, or stored inside permanent user databases.',
      },
      {
        question: 'Should I check the suggested headline length before publishing?',
        answer:
          'Yes, inspect the exact headline character readout shown directly beside your suggested title and test it inside our SERP Snippet Preview tool to confirm both desktop and mobile Google pixel widths avoid awkward mid-word truncation inside live search results pages.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'SERP Snippet Preview',
        path: '/serp-snippet-preview',
        description: 'Test rewritten article titles against Google desktop and mobile pixel limits.',
      },
      {
        name: 'Keyword Density Checker',
        path: '/keyword-density-checker',
        description: 'Inspect 1-, 2-, and 3-word phrase frequency across your rewritten draft.',
      },
      {
        name: 'AI Content Detector',
        path: '/ai-content-detector',
        description: 'Check finished drafts for uniform phrasing patterns before publishing.',
      },
      {
        name: 'Heading Structure Checker',
        path: '/heading-structure-checker',
        description: 'Audit your H1, H2, and H3 hierarchy cleanly without skipped levels.',
      },
    ],
  },
};

export const aiEssayWriterContent: ToolSeoContent = {
  toolName: 'AI Essay Writer',
  path: '/ai-essay-writer',
  whatIs: {
    heading: 'What is the AI Essay Writer?',
    paragraphs: [
      'The AI Essay Writer generates structured academic essay drafts and research outlines—complete with a focused title, an explicit two-part thesis statement, organized multi-section body arguments, counterargument nuance, and a practical source-verification checklist.',
      'Blank-page paralysis often hits students and researchers hardest when balancing strict structural expectations across Argumentative, Expository, Persuasive, Analytical, Compare & Contrast, or Narrative formats. Dumping a featureless single-block answer hides the architectural bones of good writing: how a thesis makes a falsifiable claim, how each body section advances one distinct sub-claim, and where counterarguments strengthen credibility.',
      'Instead of generating generic fluff or inventing phony author citations, this tool separates your draft into a dedicated Working Thesis Statement, cleanly titled multi-paragraph sections, and a Source Verification & Revision Checklist pinpointing exact places where you should insert peer-reviewed studies, historical primary sources, or real datasets.',
      'Choose Essay Style, Academic Level (High School, Undergraduate, or Graduate / Professional), and Target Length (Short ~400w, Medium ~700w, or Long ~1,000w), inspect deterministic word and reading-time totals, copy full text or download `.txt`, or regenerate fresh thesis framing cleanly. Treating the structured draft as an iterative outline strengthens critical reasoning while preserving full scholarly ownership of cited sources.',
    ],
  },
  howToUse: {
    heading: 'How to use the AI Essay Writer',
    steps: [
      {
        step: 1,
        title: 'Enter your essay topic or assignment prompt',
        description:
          'Type a clear question, policy debate, or analytical lens (5 to 400 characters) specifying exact scope constraints.',
      },
      {
        step: 2,
        title: 'Pick Essay Style, Academic Level, and Length',
        description:
          'Choose from six structural formats alongside High School, Undergraduate, or Graduate / Professional rigor and Short, Medium, or Long budgets.',
      },
      {
        step: 3,
        title: 'Click Generate Essay Draft',
        description:
          'Receive a structured title, focused Working Thesis Statement, multi-section prose draft, and actionable source verification checklist.',
      },
      {
        step: 4,
        title: 'Revise with real sources, proofread, and export',
        description:
          'Replace recommended evidence slots with verified library sources and personal analysis, run Grammar Checker, and copy or download `.txt`.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'An undergraduate public-policy student needs a structured Argumentative outline and study draft examining what infrastructure urban transit fleets need when switching to electric buses.',
    input: {
      Topic: 'Grid infrastructure requirements for electrifying urban municipal bus fleets',
      Settings: 'Argumentative • Undergraduate • Medium (~700w)',
    },
    output: {
      Thesis: 'Specific claim tying zero-emission reliability to overnight depot battery storage and rate planning.',
      Sections: 'Introduction, Depot Peak-Load Analysis, Cold-Weather Range Counterargument, and Conclusion + 3 research reminders.',
    },
    explanation:
      'Separating the working thesis box, structured section headings, and specific citation reminders teaches strong argumentative structure while keeping academic ownership squarely with the writer.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Treat generated essay drafts strictly as study scaffolding and structural outlines—never turn in raw automated prose unedited without independent verification and your own analysis.',
      'Narrow broad one-word topics before generating: "Climate policy" produces generic themes, whereas "Congestion pricing impacts on Stockholm bus ridership" drives sharp section arguments.',
      'Evaluate the Working Thesis Statement first: If the core claim feels vague or non-arguable, refine your prompt with a "why" or "how" angle and click Regenerate.',
      'Never leave evidence placeholders unbacked—follow every item inside the Revision Checklist to locate real peer-reviewed papers, government datasets, or assigned readings.',
      'Adjust transitional topic sentences in your own authentic voice so paragraphs flow naturally between specific course terminology and primary quotes.',
      'Pass your final edited essay through our Grammar Checker using US or UK dialect rules before exporting.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Does the AI Essay Writer invent fake academic citations or statistics?',
        answer:
          'No, the server system prompt explicitly forbids fabricating bogus author names, imaginary journal publication dates, or fake percentage metrics. Instead, our Revision & Source Verification Checklist highlights concrete analytical claims where you should insert verified peer-reviewed studies or real primary library sources.',
      },
      {
        question: 'Which essay structures and academic levels are supported?',
        answer:
          'You can choose from Argumentative, Expository, Persuasive, Analytical, Compare & Contrast, or Narrative formats calibrated cleanly across High School, Undergraduate, and Graduate or Professional academic writing expectations so vocabulary depth, scholarly tone, and counterargument structure fit your specific course assignment requirements.',
      },
      {
        question: 'Are word count and reading time numbers measured accurately?',
        answer:
          'Yes, deterministic server and browser TypeScript code runs directly across the assembled essay title, working thesis statement, and body paragraphs to compute exact word, sentence, paragraph, and 238 words-per-minute reading-time totals accurately without relying on rough language model estimation errors.',
      },
      {
        question: 'How long are Short, Medium, and Long essay drafts?',
        answer:
          'Short targets roughly 350 to 450 words for concise focused responses, Medium targets 600 to 800 words organized across 4 to 5 distinct body sections, and Long expands smoothly toward 900 to 1,200 words with deeper counterargument analysis and nuance.',
      },
      {
        question: 'Can I regenerate a stronger thesis angle for the same prompt?',
        answer:
          'Yes, clicking Regenerate explicitly skips temporary response caches to formulate a brand-new Working Thesis Statement and an alternate supporting argument structure. This lets students compare competing thesis hooks and organizational study outlines cleanly before drafting their own complete final papers.',
      },
      {
        question: 'How should students use an AI Essay Writer responsibly?',
        answer:
          'Use generated essay drafts strictly as structural outlines to overcome blank-page paralysis, compare thesis framing options, organize section flow, and build clear academic research checklists. Afterward, revise thoroughly in your own authentic voice and cite verified peer-reviewed library sources independently.',
      },
      {
        question: 'Can I download my essay outline or copy it to Google Docs?',
        answer:
          'Yes, click Copy Essay Draft to move the formatted essay title, working thesis statement, and structured body sections straight onto your clipboard for Google Docs or Microsoft Word, or click Download .txt to archive the complete study outline safely on your device.',
      },
      {
        question: 'Are assignment prompts or generated drafts saved publicly?',
        answer:
          'No, essay prompts and draft outlines transfer securely over HTTPS strictly to generate your structured study draft inside temporary server memory and are never published publicly, indexed by search engines, shared with external parties, or stored permanently in user profiles.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Grammar Checker',
        path: '/grammar-checker',
        description: 'Proofread final revised essays cleanly for US or UK English accuracy.',
      },
      {
        name: 'Paraphrasing Tool',
        path: '/paraphrasing-tool',
        description: 'Refine individual topic sentences across Academic or Concise modes.',
      },
      {
        name: 'Word Counter',
        path: '/word-counter',
        description: 'Check exact final word limits and reading duration locally.',
      },
      {
        name: 'AI Humanizer',
        path: '/ai-humanizer',
        description: 'Replace stiff academic phrasing with natural human cadence before revising.',
      },
    ],
  },
};
