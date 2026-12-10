import { ToolSeoContent } from './types';

export const aiContentDetectorContent: ToolSeoContent = {
  toolName: 'AI Checker & AI Content Detector',
  path: '/ai-content-detector',
  whatIs: {
    heading: 'What is our Free AI Checker & AI Content Detector?',
    paragraphs: [
      'Our free AI checker is an editorial AI content detector built to inspect essays, landing pages, blog articles, and marketing copy for automated writing patterns. Whether you need a quick ChatGPT detector for incoming guest drafts or a transparent AI detector to review your own articles before publishing, the analyzer highlights predictable phrasing, low sentence burstiness, and formulaic transitions sentence by sentence.',
      'Human writers naturally alternate between brisk seven-word observations, mid-length narrative sentences, and longer explanatory clauses packed with specific numbers, dates, or sensory observations. By contrast, unedited model drafts tend to smooth every sentence toward an identical average length while linking ideas with repetitive openers like "Furthermore," "Moreover," or "It is essential to note."',
      'Unlike black-box detectors that return a mysterious single percentage score with zero explanation, our AI checker pairs probabilistic AI vs. human likelihood estimates with a highlighted sentence-by-sentence breakdown and concrete writing signals.',
      'Crucially, automated AI detection signals never constitute 100% mathematical proof of authorship. Formal legal briefs, non-native English academic writing, standardized compliance handbooks, and templated corporate copy sometimes trigger false-positive signals, so every report frames findings transparently alongside code-measured word counts and sentence metrics.',
    ],
  },
  howToUse: {
    heading: 'How to run an AI Detector & ChatGPT Detector Scan',
    steps: [
      {
        step: 1,
        title: 'Paste the article, essay, or draft text',
        description:
          'Enter at least 40 characters (300 to 1,200 words yields the strongest cross-paragraph rhythm diagnostics) of prose directly into the input box.',
      },
      {
        step: 2,
        title: 'Click Analyze Content Patterns',
        description:
          'Our server-side Gemini evaluator reviews lexical predictability, repetitive transitions, and sentence cadence across your passage without storing drafts permanently.',
      },
      {
        step: 3,
        title: 'Review probability split and sentence cards',
        description:
          'Check the overall AI-Pattern vs. Human-Flow ratio, verdict label, observed linguistic signals, and color-coded sentence highlights explaining each flag.',
      },
      {
        step: 4,
        title: 'Copy findings or refine highlighted passages',
        description:
          'Copy or download the full `.txt` audit summary for editorial QA notes, or paste stiff paragraphs into our AI Humanizer or Paraphrasing Tool to strengthen natural voice.',
      },
    ],
  },
  example: {
    heading: 'AI Content Detector Review Example',
    scenario:
      'A managing editor receives a contributed guest blog post whose introduction reads overly smooth and formulaic compared to the writer’s detailed product walkthrough later in the draft.',
    input: {
      Passage: '740-word SaaS security guest article draft covering audit trails',
      Goal: 'Identify template-heavy sections before publishing without unfairly rejecting human case studies',
    },
    output: {
      'Signal Score': '54% AI-pattern likelihood • Verdict: Mixed / AI-Assisted',
      Highlight: 'Opening three sentences flagged for predictable framing ("In recent years", "Furthermore"); migration case-study scored strongly human-like.',
    },
    explanation:
      'Sentence-level highlights pinpoint the exact opening paragraphs that rely on generic filler phrasing. Instead of discarding the entire article, the editor asks the contributor to open with the real November migration incident and specific Search Console timeline.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes when using an AI Content Detector',
    items: [
      'Avoid scanning isolated one-sentence snippets: Short 25-word excerpts lack cross-paragraph rhythm context; paste at least two substantial paragraphs (250+ words) for clearer cadence signals.',
      'Never treat any AI probability score as infallible proof of misconduct: Formal ESL writing, technical API docs, and legal disclaimers share even cadence patterns with automated prose.',
      'Focus on the "Reason" note on each flagged sentence rather than chasing a 0% score—fixing "Overused transition phrase" or "Broad generalization" improves human readability immediately.',
      'Replace sweeping introductory throat-clearing ("In today’s rapidly changing landscape") with dated benchmarks, concrete tools, screenshots, or firsthand quotes from subject-matter experts.',
      'Compare mixed-score sections against your brand voice guidelines before shipping: Often trimming two predictable filler sentences cuts perceived robotic tone in half.',
      'Use the Regenerate action after making substantial paragraph edits if you want a fresh diagnostic pass across the updated wording.',
    ],
  },
  faqs: {
    heading: 'AI Checker & AI Detector Frequently Asked Questions',
    items: [
      {
        question: 'Can an AI checker guarantee with 100% certainty whether text was written by AI?',
        answer:
          'No AI detector can deliver 100% forensic proof of authorship because probability signals evaluate writing patterns rather than hidden watermarks. Our AI checker highlights sentence uniformity, cliché transitions, and generic framing strictly as transparent editorial indicators to support human review.',
      },
      {
        question: 'Does this ChatGPT detector work on GPT, Claude, and Gemini drafts?',
        answer:
          'Yes, because large language models share statistical habits—such as symmetrical sentence lengths, predictable contrast pairs, and abstract connective phrases—our ChatGPT detector evaluates those shared linguistic patterns across ChatGPT, Claude, Gemini, and similar text generators without relying on brittle vendor-specific watermarks.',
      },
      {
        question: 'Why does human-written technical or formal copy sometimes trigger an AI detector?',
        answer:
          'Technical specifications, compliance handbooks, legal disclosures, and formal ESL academic prose naturally employ neutral vocabulary and steady sentence rhythm. Sentence-by-sentence notes explain exactly why any line flagged inside the report so editors never rely blindly on a raw percentage score.',
      },
      {
        question: 'How many words should I paste into the AI content detector for clear signals?',
        answer:
          'The input box accepts anywhere from 40 to 12,000 characters per scan, though submitting 200 to 1,200 words provides meaningful paragraph-to-paragraph burstiness comparisons and dramatically lowers random false-positive swings that commonly happen when scanning isolated one-sentence or twenty-word text snippets.',
      },
      {
        question: 'Are my unpublished essays or client drafts saved when using the AI checker?',
        answer:
          'No, pasted text is transmitted securely over HTTPS strictly for immediate evaluation and is never stored in permanent user databases, published publicly, or reused. Temporary cryptographic response hashes expire automatically in memory without exposing private client copy or unpublished manuscripts.',
      },
      {
        question: 'What does a Mixed or AI-Assisted verdict mean inside the AI content detector?',
        answer:
          'A Mixed verdict indicates that certain opening paragraphs or summary blocks rely heavily on templated language-model transitions while other sections contain concrete project numbers, real dates, personal observations, firsthand product examples, and varied human sentence pacing throughout the body of the article.',
      },
      {
        question: 'How can I fix highlighted sections that sound overly robotic?',
        answer:
          'Vary consecutive sentence lengths intentionally, trim hollow filler introductions, layer in real product metrics or specific dates, and rewrite stiff paragraphs using our companion AI Humanizer or Paraphrasing Tool to restore a crisp, conversational editorial voice that human readers trust.',
      },
      {
        question: 'Is this free AI checker available without accounts or daily paywalls?',
        answer:
          'Yes, our free AI checker runs cleanly without user logins, paid subscriptions, or restrictive per-word credit paywalls, giving content editors, marketers, educators, and students instant sentence-level analysis, clear signal notes, and downloadable plain-text .txt audit reports directly inside the browser.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'AI Humanizer',
        path: '/ai-humanizer',
        description: 'Rewrite robotic sentences into natural editorial prose while keeping facts intact.',
      },
      {
        name: 'Grammar Checker',
        path: '/grammar-checker',
        description: 'Polish grammar, punctuation, and clarity cleanly before publishing.',
      },
      {
        name: 'Paraphrasing Tool',
        path: '/paraphrasing-tool',
        description: 'Rephrase repetitive sections across six natural writing modes.',
      },
      {
        name: 'Word Counter',
        path: '/word-counter',
        description: 'Check exact word count, sentences, and reading time before running scans.',
      },
    ],
  },
};

export const aiHumanizerContent: ToolSeoContent = {
  toolName: 'AI Humanizer & Natural Rewriter',
  path: '/ai-humanizer',
  whatIs: {
    heading: 'What is our AI Humanizer to Humanize AI Text?',
    paragraphs: [
      'Our free AI humanizer turns stiff, predictable, or ceremonial drafts into natural human writing without changing core facts or inventing statistics. Whether you want to humanize AI text for newsletters, blog posts, student essays, or landing pages, this online humanizer removes repetitive transition clichés while introducing natural variation in sentence pacing.',
      'Raw language-model drafts share glaring stylistic giveaways that experienced readers and search evaluators recognize immediately: empty opening platitudes ("In today’s fast-paced digital landscape"), mechanical transition chains ("Moreover," "Furthermore," "Additionally"), hollow buzzwords, and identical three-part sentences stacked paragraph after paragraph.',
      'By choosing your desired editorial tone (Conversational, Editorial, Academic, Business Casual, or Storytelling) paired with Rewrite Depth (Light Polish, Balanced, or Deep Rewrite), you steer exactly how lightly or thoroughly our humanizer restructures stiff clauses.',
      'Alongside the rewritten copy, the tool computes objective before-and-after word counts, sentence counts, and average sentence lengths, and lists specific Improvements Applied so editors see every structural fix.',
    ],
  },
  howToUse: {
    heading: 'How to Humanize AI Drafts with our Free Humanizer',
    steps: [
      {
        step: 1,
        title: 'Paste your rough draft (20 to 10,000 characters)',
        description:
          'Drop stiff AI drafts, robotic support replies, or overly dense corporate paragraphs into the source editor.',
      },
      {
        step: 2,
        title: 'Pick Target Voice and Rewrite Depth',
        description:
          'Select Conversational, Editorial, Academic, Business Casual, or Storytelling tone alongside Light Polish, Balanced, or Deep Rewrite depth.',
      },
      {
        step: 3,
        title: 'Click Humanize Text',
        description:
          'Our server-side Gemini editor removes repetitive transition clichés and balances sentence cadence while Zod schemas ensure structured, clean output.',
      },
      {
        step: 4,
        title: 'Review edit notes, Regenerate, or export',
        description:
          'Compare word and sentence-length metrics, read Improvements Applied, click Regenerate for another rhythm pass, or copy/download the finished copy.',
      },
    ],
  },
  example: {
    heading: 'Humanize AI Text Example',
    scenario:
      'A SaaS lifecycle marketer receives an automated onboarding email paragraph stuffed with buzzwords and wants a warm, clear Editorial rewrite ready for real customers.',
    input: {
      Draft: 'In today’s fast-paced digital landscape, leveraging automated analytics workflows is paramount for sustainable growth. Moreover, delving into user signals optimizes funnel outcomes.',
      Settings: 'Tone: Editorial • Strength: Balanced',
    },
    output: {
      Rewritten: 'Teams grow faster when weekly analytics reports run automatically. Watching where users hesitate inside signup flows shows you exactly which screen to fix first.',
      Metrics: 'Sentence variation lifted (9 words followed by 17 words) with zero cliché transitions.',
    },
    explanation:
      'Removing hollow abstractions ("fast-paced digital landscape", "paramount for sustainable growth") in favor of concrete cause-and-effect prose communicates the exact operational benefit in fewer words.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes when using an AI Humanizer',
    items: [
      'Match editorial tone intentionally to your medium: Use Conversational or Storytelling for creator newsletters and social essays, and Editorial or Academic for long-form guides and reports.',
      'Start with Balanced strength when you want noticeable cadence improvements without drifting far from your original paragraph order or terminology.',
      'Always layer real product screenshots, proprietary benchmarks, dates, or firsthand lessons onto humanized copy—voice polish works best when paired with real substance.',
      'Avoid "synonym-spinner" traps that swap simple clear words ("use", "help") for bizarre obscure synonyms ("utilize", "facilitate")—good human writing is usually simpler and sharper, not fancier.',
      'Inspect technical names, pricing numbers, and compliance disclaimers carefully after Deep Rewrite passes to guarantee exact wording remains compliant.',
      'Check finished multi-paragraph copy with our Grammar Checker whenever you splice manual edits back into the humanized draft.',
    ],
  },
  faqs: {
    heading: 'AI Humanizer Frequently Asked Questions',
    items: [
      {
        question: 'Does this AI humanizer alter factual claims or invent numbers?',
        answer:
          'No, strict instructions preserve your core factual claims, statistics, and product details while improving active verbs, flow, and sentence cadence. Instead of fabricating fake citations or imaginary case studies, our humanizer focuses purely on stripping robotic clichés and awkward passive filler.',
      },
      {
        question: 'How is an AI humanizer different from a legacy article spinner?',
        answer:
          'Legacy word spinners blindly swap normal terms for awkward obscure synonyms and often break grammar rules completely. By contrast, when you humanize AI text here, full clauses get restructured naturally across varied sentence lengths so readers hear an authentic, readable human cadence.',
      },
      {
        question: 'What is the difference between Light Polish, Balanced, and Deep Rewrite?',
        answer:
          'Light Polish fixes glaring boilerplate transitions while leaving your original sentence ordering intact; Balanced improves flow, active phrasing, and rhythm evenly across paragraphs; Deep Rewrite thoroughly reshapes dense robotic paragraphs into crisp, natural human prose matching your chosen editorial tone.',
      },
      {
        question: 'Which writing tones can I choose when I humanize AI drafts?',
        answer:
          'You can switch between Conversational, Editorial, Academic, Business Casual, and Storytelling tones depending on your intended audience. Choosing the right editorial voice ensures email updates feel warm, scholarly papers stay disciplined, and blog guides read naturally from start to finish.',
      },
      {
        question: 'Why does the humanizer show an Improvements Applied summary?',
        answer:
          'Showing specific edit notes alongside measured before-and-after word counts and average sentence lengths helps writers see exactly which repetitive clichés or uniform sentence rhythms changed. That transparency makes final manual proofreading faster, clearer, and more instructive for editorial content teams.',
      },
      {
        question: 'Can I preview an example or regenerate a different rewrite variation?',
        answer:
          'Yes, a realistic sample loads automatically without using API credits, and after submitting your own draft you can switch Target Tone or Rewrite Depth—or click Regenerate—to receive a fresh rewrite variation with brand-new sentence openings and improved pacing right away.',
      },
      {
        question: 'Are drafts pasted into the AI humanizer saved on your server?',
        answer:
          'No, submitted text is transmitted securely over HTTPS strictly to generate your humanized rewrite inside temporary server memory and is never published publicly, shared with third parties, indexed by crawlers, or permanently stored inside user profile databases once your response finishes streaming.',
      },
      {
        question: 'Should I check humanized drafts with an AI checker or grammar tool afterward?',
        answer:
          'Yes, running completed copy through our Grammar Checker ensures punctuation and dialect spelling remain crisp after manual tweaks, and scanning finished drafts with our AI Checker lets you review remaining sentence-by-sentence cadence signals and burstiness metrics right before hitting publish.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'AI Content Detector',
        path: '/ai-content-detector',
        description: 'Inspect revised drafts for lingering uniform AI phrasing patterns.',
      },
      {
        name: 'Paraphrasing Tool',
        path: '/paraphrasing-tool',
        description: 'Explore alternate sentence rewrites across six focused modes.',
      },
      {
        name: 'Grammar Checker',
        path: '/grammar-checker',
        description: 'Confirm spelling, comma placement, and style before publishing.',
      },
      {
        name: 'Article Rewriter',
        path: '/article-rewriter',
        description: 'Refresh full blog posts with structured H2 headings and target keywords.',
      },
    ],
  },
};

export const paraphrasingToolContent: ToolSeoContent = {
  toolName: 'AI Paraphrasing Tool',
  path: '/paraphrasing-tool',
  whatIs: {
    heading: 'What is the AI Paraphrasing Tool?',
    paragraphs: [
      'The AI Paraphrasing Tool rewords sentences, paragraphs, product blurbs, abstracts, and email drafts across six specialized editorial modes—Standard, Fluency, Formal, Simple, Creative, and Concise—giving writers fresh, clear expression without distorting original facts.',
      'Writers often need to adapt the exact same core information for different audiences: turning an engineering incident report into a reassuring customer status update, condensing a verbose executive memo into crisp Slack bullet points, or refreshing repetitive product catalog copy across category pages. Manual rewording across multiple tones quickly drains hours.',
      'Unlike rigid word-substitution utilities that create unnatural phrasing, our paraphraser reads complete multi-clause context and produces two distinct results simultaneously: a Primary Paraphrase aligned with your chosen mode, plus an Alternate Version with a different syntactic opening so you can pick whichever cadence fits best.',
      'You also control Synonym & Restructuring Intensity (Conservative, Balanced, or Expressive) alongside measured word-count deltas, Key Structural Changes notes, one-click Copy Active Draft, `.txt` export covering both versions, and fresh Regenerate passes. Writers commonly pair Conservative intensity with Formal mode for policy memos, or Balanced Expressiveness with Simple mode when turning heavy academic research papers into readable explainer blog posts, newsletters, or onboarding articles for broader public audiences.',
    ],
  },
  howToUse: {
    heading: 'How to use the AI Paraphrasing Tool',
    steps: [
      {
        step: 1,
        title: 'Choose one of six Paraphrase Modes',
        description:
          'Select Standard, Fluency, Formal, Simple, Creative, or Concise using the mode selector above your input box.',
      },
      {
        step: 2,
        title: 'Paste sentences or paragraphs (15 – 10,000 characters)',
        description:
          'Paste source text directly into the editor and pick Conservative, Balanced, or Expressive synonym intensity.',
      },
      {
        step: 3,
        title: 'Click Paraphrase to generate dual options',
        description:
          'Receive both a Primary Paraphrase and an Alternate Version along with measured word deltas and Key Structural Changes notes.',
      },
      {
        step: 4,
        title: 'Toggle tabs, copy, or download both versions',
        description:
          'Switch cleanly between Primary and Alternate drafts, click Regenerate for another fresh angle, or download both rewrites together as a `.txt` file.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A developer needs to convert a dense backend gateway timeout specification into clear, friendly English suitable for non-technical SaaS help center documentation.',
    input: {
      Original: 'In the event that upstream socket negotiations fail to finalize inside the configured 10-second window, an HTTP 504 gateway response is propagated back to the requesting client.',
      Settings: 'Mode: Simple • Intensity: Balanced',
    },
    output: {
      Primary: 'If our server waits longer than 10 seconds for an external connection to respond, your browser automatically receives a temporary timeout error.',
      WordDelta: 'Reduced wordiness while removing dense infrastructure jargon completely.',
    },
    explanation:
      'Simple mode unpacks passive nominal phrasing ("socket negotiations fail to finalize") into crisp conditional plain English while preserving the exact 10-second behavior detail.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Choose Conservative intensity for legal disclaimers, API contracts, or compliance statements where exact domain terms must stay anchored while only surrounding syntax improves.',
      'Pick Concise mode when tightening long FAQ paragraphs, product cards, or onboarding tooltips that push past comfortable reading length.',
      'Use Simple mode whenever explaining complex financial, medical, or engineering workflows to general first-time customers.',
      'Compare both the Primary Paraphrase and Alternate Version tabs—mixing the first sentence from Primary with a closing sentence from Alternate often yields the strongest flow.',
      'Always verify proper nouns, unit measurements, and dates manually before publishing paraphrased copy on high-stakes pages.',
      'Practice ethical writing: Paraphrasing research notes clarifies your explanation, but unique data or frameworks always deserve direct citation links.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'What does each of the six paraphrasing modes optimize for?',
        answer:
          'Standard refreshes phrasing neutrally; Fluency smooths choppy grammar and transitions; Formal adopts a polished executive register; Simple clears dense technical jargon for everyday general readers; Creative enriches natural imagery; Concise trims unnecessary wordiness cleanly without dropping any essential factual details.',
      },
      {
        question: 'Why does the tool provide both a Primary and Alternate version?',
        answer:
          'Displaying two distinct syntactic restructurings side by side lets you compare subtle tone nuances immediately. You can also blend crisp opening clauses from the Primary Paraphrase with closing lines from the Alternate Version without spending extra clicks or rewriting manually.',
      },
      {
        question: 'Will Conservative vs. Expressive intensity change my meaning?',
        answer:
          'No, your core factual meaning remains protected across every intensity setting. Conservative preserves specialized domain nouns and technical terminology closely while adjusting light grammar, whereas Expressive freely reworks entire multi-clause sentence structures into fresh natural prose without distorting original claims.',
      },
      {
        question: 'How much text can I paraphrase at one time?',
        answer:
          'You can submit between 15 and 10,000 characters per pass—roughly 1,500 to 1,800 words of continuous English prose. That capacity covers short email responses, product descriptions, landing page heroes, executive memos, and full multi-paragraph guide sections cleanly in one pass.',
      },
      {
        question: 'Does clicking Regenerate give me fresh wording or repeat the cache?',
        answer:
          'Clicking Regenerate explicitly bypasses our temporary SHA-256 response cache and instructs the server model to perform a completely fresh structural pass. That guarantees you immediately inspect genuinely new phrasing openings and alternate sentence rhythm choices without altering your original input.',
      },
      {
        question: 'When should I pick Paraphrasing Tool vs. Article Rewriter?',
        answer:
          'Pick Paraphrasing Tool for focused paragraphs, emails, or sections across six specific editorial voice modes; pick Article Rewriter when refreshing full multi-section blog posts complete with Markdown H2 subheadings, SEO headline ideas, and verified target keyword integration throughout your entire article.',
      },
      {
        question: 'Are pasted client documents or emails stored permanently?',
        answer:
          'No, submitted text is transmitted securely over HTTPS strictly to generate your Primary and Alternate paraphrased drafts inside temporary server memory. Confidential drafts are never saved into permanent user accounts, published publicly, indexed by web search crawlers, or shared elsewhere.',
      },
      {
        question: 'Can I copy both paraphrased versions or download them as text?',
        answer:
          'Yes, switch effortlessly between tabs to copy either the Primary Paraphrase or Alternate Version in one simple click onto your clipboard, or click Download .txt to export both rewrites together alongside Key Structural Changes notes for quick editorial team review.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'AI Humanizer',
        path: '/ai-humanizer',
        description: 'Smooth robotic transitions and repetitive AI sentence patterns.',
      },
      {
        name: 'Grammar Checker',
        path: '/grammar-checker',
        description: 'Inspect revised paragraphs for subtle punctuation or spelling slips.',
      },
      {
        name: 'Text Summarizer',
        path: '/text-summarizer',
        description: 'Distill long multi-page documents into concise bullets or paragraphs.',
      },
      {
        name: 'AI Content Detector',
        path: '/ai-content-detector',
        description: 'Check revised copy for repetitive AI sentence patterns before publishing.',
      },
    ],
  },
};

export const grammarCheckerContent: ToolSeoContent = {
  toolName: 'AI Grammar & Style Checker',
  path: '/grammar-checker',
  whatIs: {
    heading: 'What is the AI Grammar, Spelling & Style Checker?',
    paragraphs: [
      'The AI Grammar, Spelling & Style Checker proofreads essays, blog posts, client proposals, resumes, and documentation for grammar errors, spelling slips, punctuation mistakes, and wordy phrasing across American English (US), British English (UK), and International standards.',
      'Basic browser spellcheckers catch isolated typos using static dictionaries, yet completely miss context-dependent errors: subject-verb mismatches across long prepositional phrases, confused homophones ("there" vs. "their", "weather" vs. "whether", "its" vs. "it’s"), comma splices, missing introductory commas, and bloated wordy fillers ("due to the fact that" instead of "because").',
      'Our server-side Gemini proofreader inspects full surrounding sentence meaning cleanly, returning two synchronized views: a ready-to-copy Corrected Copy preserving your paragraph breaks, alongside an interactive category-filtered dashboard grouping every suggested change under Grammar, Spelling, Punctuation, Clarity, or Style with clear before-and-after diffs.',
      'Whether preparing an investor update in UK spelling or cleaning up a 1,500-word SEO guide in US English, code-measured issue counters, live word statistics, one-click Copy Corrected Text, and `.txt` export help teams ship clean, error-free copy confidently. Checking completed drafts as a final publication gate catches embarrassing typos before newsletters go out or articles go live.',
    ],
  },
  howToUse: {
    heading: 'How to use the Grammar Checker',
    steps: [
      {
        step: 1,
        title: 'Paste your draft text (10 to 10,000 characters)',
        description:
          'Paste plain-text emails, essays, documentation sections, or marketing drafts directly into the proofreading box.',
      },
      {
        step: 2,
        title: 'Select your target English dialect',
        description:
          'Pick American English (US), British English (UK), or International to align "-ize/-ise", "-or/-our", and quotation punctuation rules accurately.',
      },
      {
        step: 3,
        title: 'Click Check Grammar & Style',
        description:
          'Inspect categorized fix cards showing Before -> After text pairs alongside brief rule explanations and the full corrected version.',
      },
      {
        step: 4,
        title: 'Filter categories and copy clean output',
        description:
          'Use category tabs (All, Grammar, Spelling, Punctuation, Clarity, Style) to review every change intentionally, then copy or download the clean text.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A product manager drafts release notes quickly before sprint demo and accidentally includes a homophone mistake, missing introductory comma, and wordy prepositional filler.',
    input: {
      Draft: 'Their are three steps before launching. First check weather your canonical points too HTTPS.',
      Dialect: 'American English (US)',
    },
    output: {
      Corrected: 'There are three steps before launching. First, check whether your canonical points to HTTPS.',
      Fixes: '4 categorized fixes surfaced cleanly across Grammar, Punctuation, and Spelling tabs.',
    },
    explanation:
      'Context-aware proofreading catches valid dictionary words used in the wrong grammatical role ("Their" vs. "There", "weather" vs. "whether", "too" vs. "to") that red spellcheck underlines completely ignore.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Always choose Dialect before running team QA checks so multi-author articles do not mix US ("color", "analyze") and UK ("colour", "analyse") spellings on the same page.',
      'Review Clarity and Style suggestions thoughtfully rather than blindly accepting every change—keep intentional colloquial phrasing in brand headlines or quotes if it serves reader voice.',
      'Pay special attention to dangling modifiers after introductory clauses ("Running the crawl overnight, three broken redirects appeared") where context checks catch unintended subjects.',
      'Watch subtle comma splices joining two independent sentences with only a comma; splitting them or adding a conjunction makes technical explanations noticeably easier to scan.',
      'Use this Grammar Checker as the final QA step after translating images, summarizing transcripts, or paraphrasing older drafts.',
      'If your draft returns zero issues, the tool leaves your prose cleanly untouched without forcing unnecessary style edits.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Can I switch between American (US) and British (UK) English spelling?',
        answer:
          'Yes, selecting American English applies standard US spelling and punctuation norms such as "-ize" and "-or", whereas British English enforces UK rules consistently across multi-author essays, client proposals, documentation pages, and editorial guides so regional style stays uniform across every paragraph.',
      },
      {
        question: 'Why does AI grammar checking catch homophones that browser spellcheck misses?',
        answer:
          'Basic browser spellcheckers only verify whether each isolated word appears inside a static dictionary list. Because our proofreader reads syntactic context across full surrounding clauses and sentences, it catches tricky real-word homophone swaps like there/their, weather/whether, its/it’s, and affect/effect immediately.',
      },
      {
        question: 'Will this tool rewrite my personal writing voice unasked?',
        answer:
          'No, strict rules instruct the proofreader to fix verifiable grammar, spelling, punctuation, and clarity slips while preserving your personal editorial voice, natural paragraph flow, specialized industry domain terms, and intended factual meaning cleanly without introducing aggressive or unwanted stylistic rewriting.',
      },
      {
        question: 'How are detected issues categorized?',
        answer:
          'Every suggested fix sorts cleanly into Grammar, Spelling, Punctuation, Clarity, or Style with instant interactive category filter tabs positioned directly above the diff cards. This lets writers inspect mechanical spelling typos first and evaluate optional style phrasing suggestions completely separately.',
      },
      {
        question: 'What happens when I paste already clean text?',
        answer:
          'Clean passages preserve your exact original prose completely untouched inside Corrected Copy and report zero unnecessary style edits. That gives writers and editors immediate confirmation that your newsletter, cover letter, academic abstract, or blog post is polished and ready to publish.',
      },
      {
        question: 'Why are HTML angle brackets blocked in the text box?',
        answer:
          'As a security measure against markup injection, inputs intentionally reject raw HTML angle-bracket tags before processing. Simply strip angle brackets first using plain-text cleanup utilities or paste clean article prose, client emails, essays, and documentation drafts directly into the editor box.',
      },
      {
        question: 'How long of a draft can I proofread per check?',
        answer:
          'You can submit between 10 and 10,000 characters per proofreading pass (roughly up to 1,600 words of continuous English prose). That generous input range comfortably covers short cover letters, investor updates, product manuals, academic essays, and long-form SEO blog guides.',
      },
      {
        question: 'Are confidential drafts stored when checking grammar?',
        answer:
          'No, text is transmitted securely over HTTPS strictly to perform the grammar and style analysis inside ephemeral server request memory. Submitted passages are never written into permanent databases, published as public examples, shared with third parties, or saved into user profiles.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Paraphrasing Tool',
        path: '/paraphrasing-tool',
        description: 'Rewrite awkward sentences cleanly across six editorial styles.',
      },
      {
        name: 'Word Counter',
        path: '/word-counter',
        description: 'Count exact words, sentences, paragraphs, and reading time in browser.',
      },
      {
        name: 'AI Humanizer',
        path: '/ai-humanizer',
        description: 'Smooth stiff prose and repetitive transitions into natural voice.',
      },
      {
        name: 'AI Content Detector',
        path: '/ai-content-detector',
        description: 'Scan polished copy for uniform AI phrasing patterns before publishing.',
      },
    ],
  },
};
