import express from 'express';
import { GoogleGenAI, ThinkingLevel, type Schema } from '@google/genai';
import { z } from 'zod';
import {
  checkAiRateLimit,
  enforceTurnstileAfterFiveRequests,
  hashCacheKey,
} from './security/middleware';
import {
  SAFE_PROMPT_SYSTEM_INSTRUCTION,
  wrapUntrustedInput,
} from './security/validation';
import {
  initSseResponse,
  isSseRequest,
  sendSseDone,
  sendSseError,
  writeSseEvent,
} from './sseHelper';
import {
  blogTitlesInputSchema,
  blogTitlesOutputSchema,
  faqGenerateInputSchema,
  faqGenOutputSchema,
  GEMINI_BLOG_TITLES_SCHEMA,
  GEMINI_FAQ_GEN_SCHEMA,
  GEMINI_KEYWORD_CLUSTER_SCHEMA,
  GEMINI_META_DESCRIPTIONS_SCHEMA,
  GEMINI_QUESTION_KW_SCHEMA,
  GEMINI_YT_DESCRIPTION_SCHEMA,
  GEMINI_YT_HASHTAGS_SCHEMA,
  GEMINI_YT_TAGS_SCHEMA,
  GEMINI_YT_TITLES_SCHEMA,
  keywordClusterInputSchema,
  keywordClusterOutputSchema,
  metaDescriptionsInputSchema,
  metaDescriptionsOutputSchema,
  questionKeywordsInputSchema,
  questionKwOutputSchema,
  youtubeDescriptionInputSchema,
  youtubeHashtagsInputSchema,
  youtubeTagsInputSchema,
  youtubeTitlesInputSchema,
  ytDescriptionOutputSchema,
  ytHashtagsOutputSchema,
  ytTagsOutputSchema,
  ytTitlesOutputSchema,
} from './aiContentSchemas';
import {
  buildFaqPageSchemaFromItems,
  CLUSTER_MAX_KEYWORDS,
  enforceBlogTitles,
  enforceMetaDescriptions,
  enforceYouTubeTitles,
  groupQuestionKeywords,
  measureYouTubeDescription,
  normalizeKeywordClusters,
  normalizeYouTubeHashtags,
  normalizeYouTubeTags,
  parseClusterKeywordsInput,
  YOUTUBE_HASHTAG_MAX_COUNT,
  YOUTUBE_TAG_MAX_CHARS,
  YOUTUBE_TAG_MAX_COUNT,
  YOUTUBE_TITLE_MAX_CHARS,
  YOUTUBE_TITLE_MAX_COUNT,
  BLOG_TITLE_MAX_COUNT,
  META_DESC_COUNT,
  META_DESC_MIN_CHARS,
  META_DESC_MAX_CHARS,
} from '../src/utils/aiToolsDeterministic';
import { enforceMaxTitleLength, generateSlug } from '../src/utils/seoDeterministic';

// 7-day in-memory LRU cache (max 2,000 entries, privacy-preserving hashed keys)
class ToolLruCache {
  private readonly maxEntries = 2000;
  private readonly ttlMs = 7 * 24 * 60 * 60 * 1000;
  private readonly cache = new Map<string, { data: unknown; expiresAt: number }>();

  get<T>(key: string): T | null {
    const item = this.cache.get(key);
    if (!item) return null;
    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    this.cache.delete(key);
    this.cache.set(key, item);
    return item.data as T;
  }

  set(key: string, data: unknown): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxEntries) {
      const oldest = this.cache.keys().next().value;
      if (oldest) this.cache.delete(oldest);
    }
    this.cache.set(key, {
      data,
      expiresAt: Date.now() + this.ttlMs,
    });
  }
}

const contentToolsCache = new ToolLruCache();

let sharedAiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  if (!sharedAiClient) {
    sharedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return sharedAiClient;
}

type ChunkCallback = (delta: string, partialText: string) => void;

async function generateStructuredJson<T>(
  prompt: string,
  responseSchema: Schema,
  zodSchema: z.ZodType<T>,
  onChunk?: ChunkCallback
): Promise<T | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

  const modelConfigs: Array<{ model: string; thinkingLevel: ThinkingLevel; timeoutMs: number }> = [
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 12000 },
    { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, timeoutMs: 25000 },
  ];

  for (const cfg of modelConfigs) {
    try {
      const runModel = async (): Promise<string> => {
        if (onChunk) {
          const stream = await ai.models.generateContentStream({
            model: cfg.model,
            contents: prompt,
            config: {
              systemInstruction: SAFE_PROMPT_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema,
              thinkingConfig: { thinkingLevel: cfg.thinkingLevel },
            },
          });
          let fullText = '';
          for await (const chunk of stream) {
            const delta = chunk.text || '';
            if (delta) {
              fullText += delta;
              onChunk(delta, fullText);
            }
          }
          return fullText;
        }

        const response = await ai.models.generateContent({
          model: cfg.model,
          contents: prompt,
          config: {
            systemInstruction: SAFE_PROMPT_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema,
            thinkingConfig: { thinkingLevel: cfg.thinkingLevel },
          },
        });
        return response.text || '';
      };

      const rawText = (
        await Promise.race([
          runModel(),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error(`Model ${cfg.model} timed out`)), cfg.timeoutMs)
          ),
        ])
      ).trim();

      const cleanJson = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      if (!cleanJson) continue;
      const parsedJson = JSON.parse(cleanJson);
      const checked = zodSchema.safeParse(parsedJson);
      if (checked.success) {
        return checked.data;
      }
    } catch {
      continue;
    }
  }
  return null;
}

function variationInstruction(regenerate: boolean): string {
  return regenerate
    ? '\nVariation Note: Produce fresh, non-obvious angles and phrasing distinct from generic boilerplate.'
    : '';
}

async function runGuardedAiEndpoint<TInput extends { regenerate?: boolean; turnstileToken?: string }>(
  req: express.Request,
  res: express.Response,
  inputSchema: z.ZodType<TInput>,
  cachePrefix: string,
  cachePartsFn: (input: TInput) => string[],
  generatorFn: (input: TInput, onChunk?: ChunkCallback) => Promise<Record<string, unknown>>
) {
  const sse = isSseRequest(req);
  const parsedInput = inputSchema.safeParse(req.body || {});
  if (!parsedInput.success) {
    const firstIssue = parsedInput.error.issues[0]?.message || 'Invalid request input.';
    return res.status(400).json({ error: firstIssue });
  }

  const input = parsedInput.data;
  const cacheKey = hashCacheKey(cachePrefix, ...cachePartsFn(input));

  if (!input.regenerate) {
    const cached = contentToolsCache.get<Record<string, unknown>>(cacheKey);
    if (cached) {
      const cachedPayload = { ...cached, source: 'cache' };
      if (sse) {
        return sendSseDone(res, cachedPayload);
      }
      return res.json(cachedPayload);
    }
  }

  const rateLimit = checkAiRateLimit(req);
  if (!rateLimit.allowed) {
    return res.status(429).json({ error: rateLimit.message });
  }

  const turnstileCheck = await enforceTurnstileAfterFiveRequests(req, res, input.turnstileToken);
  if (!turnstileCheck.allowed) {
    return res.status(turnstileCheck.status || 403).json(turnstileCheck.payload);
  }

  if (sse) {
    initSseResponse(res);
    writeSseEvent(res, { type: 'status', message: 'Generating AI results...' });
    try {
      const result = await generatorFn(input, (delta, partialText) => {
        writeSseEvent(res, { type: 'chunk', delta, partialText });
      });
      contentToolsCache.set(cacheKey, result);
      return sendSseDone(res, result);
    } catch (err: any) {
      return sendSseError(
        res,
        502,
        String(err?.message || 'Unable to generate AI response right now.')
      );
    }
  }

  const result = await generatorFn(input);
  contentToolsCache.set(cacheKey, result);
  return res.json(result);
}

// --- Fallback Deterministic Generators (used when GEMINI_API_KEY is absent/unavailable) ---

function fallbackYouTubeTags(topic: string, keyword: string): string[] {
  const base = (keyword || topic).trim();
  const shortBase = base.split(/\s+/).slice(0, 4).join(' ');
  const seeds = [
    base,
    `${shortBase} tutorial`,
    `how to ${shortBase}`,
    `${shortBase} guide`,
    `${shortBase} tips`,
    `${shortBase} for beginners`,
    `${shortBase} 2026`,
    `best ${shortBase}`,
    `${shortBase} explained`,
    `${shortBase} workflow`,
    `${shortBase} strategy`,
    `${shortBase} checklist`,
    `learn ${shortBase}`,
    `${shortBase} step by step`,
    `${shortBase} mistakes`,
    `${shortBase} tools`,
    `${shortBase} examples`,
    `youtube ${shortBase}`,
    `${shortBase} optimization`,
    `${shortBase} walkthrough`,
    `${shortBase} basics`,
    `${shortBase} setup`,
    `${shortBase} tricks`,
    `${shortBase} review`,
    `${shortBase} course`,
    `${shortBase} training`,
    `easy ${shortBase}`,
    `fast ${shortBase}`,
    `${shortBase} best practices`,
    `${shortBase} ideas`,
  ];
  return seeds;
}

function fallbackYouTubeTitles(topic: string, keyword: string): string[] {
  const kw = keyword.trim();
  const capKw = kw.charAt(0).toUpperCase() + kw.slice(1);
  return [
    `${capKw}: Complete Beginner Walkthrough`,
    `${capKw} Explained in 10 Minutes`,
    `How to Use ${capKw} Step by Step`,
    `${capKw} Mistakes That Cost You Views`,
    `${capKw} Workflow for Better Results`,
    `7 ${capKw} Tips Nobody Tells You`,
    `${capKw} vs Traditional Methods Compared`,
    `${capKw} Checklist for Faster Setup`,
    `Why Most People Fail at ${capKw}`,
    `${capKw}: Real Examples & Practical Guide`,
  ].map((t) => enforceMaxTitleLength(t, YOUTUBE_TITLE_MAX_CHARS));
}

function fallbackYouTubeHashtags(topic: string): string[] {
  const tokens = topic
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3);
  const compact = tokens.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('') || 'YouTubeCreator';
  return [
    `#${compact}`,
    `#${compact}Tips`,
    `#${compact}Guide`,
    `#${compact}Tutorial`,
    '#YouTubeTips',
    '#YouTubeSEO',
    '#ContentCreator',
    '#VideoMarketing',
    '#YouTubeGrowth',
    '#HowToGuide',
    '#CreatorWorkflow',
    '#DigitalStrategy',
    '#SearchOptimization',
    '#YouTubeChannel',
    '#VideoStrategy',
  ];
}

// --- Exported Express Route Handlers ---

export const handleYouTubeTagsPost: express.RequestHandler = (req, res) =>
  runGuardedAiEndpoint(
    req,
    res,
    youtubeTagsInputSchema,
    'yt-tags',
    (i) => [i.topic, i.keywords],
    async (input, onChunk) => {
      const prompt = `Generate 30 high-relevance YouTube video tags for:
${wrapUntrustedInput('topic', input.topic)}
${input.keywords ? wrapUntrustedInput('main_keyword', input.keywords) : ''}
Rules:
- Return 30 concise tags (1-4 words each) mixing broad topic terms, specific long-tail queries, and viewer intent phrases.
- Keep tags short so total comma-separated length stays strictly under 500 characters.
- Do not include # symbols.${variationInstruction(input.regenerate)}`;

      const aiData = await generateStructuredJson(prompt, GEMINI_YT_TAGS_SCHEMA, ytTagsOutputSchema, onChunk);
      let normalized = normalizeYouTubeTags(
        aiData ? aiData.tags : fallbackYouTubeTags(input.topic, input.keywords),
        YOUTUBE_TAG_MAX_COUNT,
        YOUTUBE_TAG_MAX_CHARS
      );

      // Auto-regenerate once if AI returned too few usable tags after < 500 char cap
      if (aiData && normalized.tagCount < 15) {
        const retryPrompt = `Generate 25 VERY SHORT (1-2 words each) YouTube video tags for:
${wrapUntrustedInput('topic', input.topic)}
${input.keywords ? wrapUntrustedInput('main_keyword', input.keywords) : ''}
CRITICAL: Every tag must be concise so 20-25 comma-separated tags fit strictly under 480 characters total.`;
        const retryData = await generateStructuredJson(retryPrompt, GEMINI_YT_TAGS_SCHEMA, ytTagsOutputSchema, onChunk);
        if (retryData) {
          const retryNorm = normalizeYouTubeTags(retryData.tags, YOUTUBE_TAG_MAX_COUNT, YOUTUBE_TAG_MAX_CHARS);
          if (retryNorm.tagCount > normalized.tagCount) {
            normalized = retryNorm;
          }
        }
      }

      return {
        success: true,
        source: aiData ? 'ai' : 'algorithmic',
        dataSource: 'AI estimate',
        generatedAt: new Date().toISOString(),
        ...normalized,
      };
    }
  );

export const handleYouTubeTitlesPost: express.RequestHandler = (req, res) =>
  runGuardedAiEndpoint(
    req,
    res,
    youtubeTitlesInputSchema,
    'yt-titles',
    (i) => [i.topic, i.keyword],
    async (input, onChunk) => {
      const basePrompt = `Generate 10 high-CTR YouTube video titles for:
${wrapUntrustedInput('topic', input.topic)}
${wrapUntrustedInput('main_keyword', input.keyword)}
Rules:
- Produce 10 diverse titles (how-to, list, curiosity, comparison, mistake-avoidance).
- Place the main keyword near the start of each title where natural.
- CRITICAL: Keep EVERY title strictly under 68 characters so it never truncates on YouTube mobile feeds.${variationInstruction(input.regenerate)}`;

      let aiData = await generateStructuredJson(basePrompt, GEMINI_YT_TITLES_SCHEMA, ytTitlesOutputSchema, onChunk);
      let enforced = enforceYouTubeTitles(
        aiData ? aiData.titles : fallbackYouTubeTitles(input.topic, input.keyword),
        input.keyword,
        YOUTUBE_TITLE_MAX_COUNT,
        YOUTUBE_TITLE_MAX_CHARS
      );

      // Auto-regenerate once if AI broke the < 70 character rule on more than 2 titles
      if (aiData && enforced.overLimitRawCount > 2) {
        const retryPrompt = `Your previous YouTube titles exceeded 69 characters. Regenerate 10 tighter titles for:
${wrapUntrustedInput('topic', input.topic)}
${wrapUntrustedInput('main_keyword', input.keyword)}
STRICT CONSTRAINT: Count characters carefully—every single title MUST be between 35 and 67 characters total.`;
        const retryData = await generateStructuredJson(retryPrompt, GEMINI_YT_TITLES_SCHEMA, ytTitlesOutputSchema, onChunk);
        if (retryData) {
          aiData = retryData;
          enforced = enforceYouTubeTitles(
            retryData.titles,
            input.keyword,
            YOUTUBE_TITLE_MAX_COUNT,
            YOUTUBE_TITLE_MAX_CHARS
          );
        }
      }

      return {
        success: true,
        source: aiData ? 'ai' : 'algorithmic',
        dataSource: 'AI estimate',
        generatedAt: new Date().toISOString(),
        titles: enforced.items,
        maxChars: 70,
        wasAutoTrimmed: enforced.items.some((t) => t.wasTrimmed),
      };
    }
  );

export const handleYouTubeDescriptionPost: express.RequestHandler = (req, res) =>
  runGuardedAiEndpoint(
    req,
    res,
    youtubeDescriptionInputSchema,
    'yt-desc',
    (i) => [i.title, i.topic, i.keyword, String(i.chaptersCount)],
    async (input, onChunk) => {
      const prompt = `Write a ready-to-publish YouTube video description template for:
${wrapUntrustedInput('title', input.title)}
${input.topic ? wrapUntrustedInput('summary', input.topic) : ''}
${input.keyword ? wrapUntrustedInput('keyword', input.keyword) : ''}
Generate:
1. hook: 1-2 punchy opening lines above the fold featuring the keyword naturally.
2. summary: clear 1-paragraph overview of what viewers learn.
3. timestamps: ${input.chaptersCount} chapter timestamps starting with "00:00".
4. linksSection: 3 helpful resource/CTA placeholder lines (e.g., "Tools Mentioned: [Insert Link]").
5. hashtags: 4 relevant #hashtags for the end of the description.${variationInstruction(input.regenerate)}`;

      const aiData = await generateStructuredJson(
        prompt,
        GEMINI_YT_DESCRIPTION_SCHEMA,
        ytDescriptionOutputSchema,
        onChunk
      );

      const structured = aiData || {
        hook: `Learn how to get reliable results with ${input.keyword || input.title} without wasting hours on trial and error.`,
        summary: `In this step-by-step walkthrough of "${input.title}", we break down the core setup, practical workflow examples, and common mistakes to avoid so you can apply these techniques right away.`,
        timestamps: [
          { time: '00:00', label: 'Introduction & Overview' },
          { time: '01:30', label: 'Core Setup & Prerequisites' },
          { time: '04:15', label: 'Step-by-Step Walkthrough' },
          { time: '07:45', label: 'Common Mistakes to Avoid' },
          { time: '09:30', label: 'Summary & Next Steps' },
        ].slice(0, input.chaptersCount),
        linksSection: [
          'Free Checklist & Template: [Insert Resource URL]',
          'Recommended Tools: [Insert Tool Link]',
          'Subscribe for Weekly Tutorials: [Insert Channel Link]',
        ],
        hashtags: fallbackYouTubeHashtags(input.title).slice(0, 4),
      };

      const normalizedHashtags = normalizeYouTubeHashtags(structured.hashtags, 5).hashtags;
      const assembledText = [
        structured.hook.trim(),
        '',
        structured.summary.trim(),
        '',
        'TIMESTAMPS / CHAPTERS:',
        ...structured.timestamps.map((t) => `${t.time.trim()} - ${t.label.trim()}`),
        '',
        'HELPFUL LINKS & RESOURCES:',
        ...structured.linksSection.map((l) => `• ${l.trim()}`),
        '',
        normalizedHashtags.join(' '),
      ].join('\n');

      const metrics = measureYouTubeDescription(assembledText);

      return {
        success: true,
        source: aiData ? 'ai' : 'algorithmic',
        dataSource: 'AI estimate',
        generatedAt: new Date().toISOString(),
        sections: {
          ...structured,
          hashtags: normalizedHashtags,
        },
        ...metrics,
      };
    }
  );

export const handleYouTubeHashtagsPost: express.RequestHandler = (req, res) =>
  runGuardedAiEndpoint(
    req,
    res,
    youtubeHashtagsInputSchema,
    'yt-hashtags',
    (i) => [i.topic, i.niche],
    async (input, onChunk) => {
      const prompt = `Generate 15 relevant YouTube hashtags for:
${wrapUntrustedInput('topic', input.topic)}
${input.niche ? wrapUntrustedInput('niche', input.niche) : ''}
Rules:
- Return 15 focused hashtags starting with # and no internal spaces (use CamelCase for multi-word tags).
- Mix high-volume category hashtags with niche-specific discovery hashtags.${variationInstruction(input.regenerate)}`;

      const aiData = await generateStructuredJson(
        prompt,
        GEMINI_YT_HASHTAGS_SCHEMA,
        ytHashtagsOutputSchema,
        onChunk
      );

      const normalized = normalizeYouTubeHashtags(
        aiData ? aiData.hashtags : fallbackYouTubeHashtags(input.topic),
        YOUTUBE_HASHTAG_MAX_COUNT
      );

      return {
        success: true,
        source: aiData ? 'ai' : 'algorithmic',
        dataSource: 'AI estimate',
        generatedAt: new Date().toISOString(),
        ...normalized,
      };
    }
  );

export const handleBlogTitlesPost: express.RequestHandler = (req, res) =>
  runGuardedAiEndpoint(
    req,
    res,
    blogTitlesInputSchema,
    'blog-titles',
    (i) => [i.topic, i.keyword, i.audience],
    async (input, onChunk) => {
      const prompt = `Generate 10 compelling blog post titles for:
${wrapUntrustedInput('topic', input.topic)}
${input.keyword ? wrapUntrustedInput('keyword', input.keyword) : ''}
${input.audience ? wrapUntrustedInput('audience', input.audience) : ''}
Rules:
- Cover all 4 styles evenly across the 10 titles: "how-to", "list", "question", and "comparison".
- Keep titles concise, natural, and click-worthy without false promises or ranking guarantees.${variationInstruction(input.regenerate)}`;

      const aiData = await generateStructuredJson(
        prompt,
        GEMINI_BLOG_TITLES_SCHEMA,
        blogTitlesOutputSchema,
        onChunk
      );

      const kw = (input.keyword || input.topic).trim();
      const capKw = kw.charAt(0).toUpperCase() + kw.slice(1);
      const fallbackItems = [
        { title: `How to Master ${capKw} Step by Step`, style: 'how-to' },
        { title: `How to Set Up ${capKw} Without Mistakes`, style: 'how-to' },
        { title: `How to Audit and Improve ${capKw} in 30 Minutes`, style: 'how-to' },
        { title: `11 Practical ${capKw} Tips for 2026`, style: 'list' },
        { title: `7 Essential Tools for Better ${capKw}`, style: 'list' },
        { title: `9 Common ${capKw} Mistakes and Fixes`, style: 'list' },
        { title: `What Is ${capKw} and Why Does It Matter?`, style: 'question' },
        { title: `Is ${capKw} Worth Investing Time In?`, style: 'question' },
        { title: `DIY ${capKw} vs Automated Workflows: Which Fits Best?`, style: 'comparison' },
        { title: `${capKw} Old Methods vs Modern Approaches Compared`, style: 'comparison' },
      ];

      const items = enforceBlogTitles(aiData ? aiData.titles : fallbackItems, BLOG_TITLE_MAX_COUNT);

      return {
        success: true,
        source: aiData ? 'ai' : 'algorithmic',
        dataSource: 'AI estimate',
        generatedAt: new Date().toISOString(),
        titles: items,
      };
    }
  );

export const handleMetaDescriptionsPost: express.RequestHandler = (req, res) =>
  runGuardedAiEndpoint(
    req,
    res,
    metaDescriptionsInputSchema,
    'meta-descriptions',
    (i) => [i.topic, i.keyword, i.pageType],
    async (input, onChunk) => {
      const prompt = `Write 5 distinct SEO meta descriptions for:
${wrapUntrustedInput('topic', input.topic)}
${wrapUntrustedInput('target_keyword', input.keyword)}
${wrapUntrustedInput('page_type', input.pageType)}
CRITICAL CONSTRAINTS:
- Every single description MUST include "${input.keyword}" naturally.
- Every single description MUST strictly be between 142 and 153 characters total (including spaces and punctuation).${variationInstruction(input.regenerate)}`;

      let aiData = await generateStructuredJson(
        prompt,
        GEMINI_META_DESCRIPTIONS_SCHEMA,
        metaDescriptionsOutputSchema,
        onChunk
      );

      const kw = input.keyword.trim();
      const fallbackRaw = [
        `Discover practical ${kw} strategies, clear examples, and step-by-step checks to improve your pages and attract consistent organic search clicks today.`,
        `Master ${kw} with actionable templates, common mistake fixes, and proven workflows tailored for modern search visibility and higher organic CTR.`,
        `Need better results with ${kw}? Explore our complete guide featuring real-world examples, technical checklists, and simple steps you can apply today.`,
        `Compare proven ${kw} methods, inspect key optimization benchmarks, and learn how to build stronger search snippets in minutes with our guide.`,
        `Unlock clear ${kw} best practices—learn how to structure content, prevent common errors, and create helpful pages built for readers and search.`,
      ];

      let enforced = enforceMetaDescriptions(
        aiData ? aiData.descriptions : fallbackRaw,
        input.keyword,
        META_DESC_COUNT,
        META_DESC_MIN_CHARS,
        META_DESC_MAX_CHARS
      );

      // Auto-regenerate once if more than 1 AI description violated 140-155 chars or omitted keyword
      if (aiData && enforced.rawOutOfRangeCount > 1) {
        const retryPrompt = `Previous meta descriptions fell outside the 140-155 character budget or omitted the keyword.
Rewrite 5 meta descriptions for ${wrapUntrustedInput('topic', input.topic)} including exact phrase ${wrapUntrustedInput('keyword', input.keyword)}.
Count characters strictly so EVERY item is 142-153 characters including spaces.`;
        const retryData = await generateStructuredJson(
          retryPrompt,
          GEMINI_META_DESCRIPTIONS_SCHEMA,
          metaDescriptionsOutputSchema,
          onChunk
        );
        if (retryData) {
          aiData = retryData;
          enforced = enforceMetaDescriptions(
            retryData.descriptions,
            input.keyword,
            META_DESC_COUNT,
            META_DESC_MIN_CHARS,
            META_DESC_MAX_CHARS
          );
        }
      }

      return {
        success: true,
        source: aiData ? 'ai' : 'algorithmic',
        dataSource: 'AI estimate',
        generatedAt: new Date().toISOString(),
        descriptions: enforced.items,
        wasAutoAdjusted: enforced.items.some((d) => d.wasAdjusted),
      };
    }
  );

export const handleFaqGeneratePost: express.RequestHandler = (req, res) =>
  runGuardedAiEndpoint(
    req,
    res,
    faqGenerateInputSchema,
    'faq-gen',
    (i) => [i.topic, i.audience, String(i.count)],
    async (input, onChunk) => {
      const prompt = `Generate ${input.count} clear, accurate Frequently Asked Questions (questions and concise 2-3 sentence answers) for:
${wrapUntrustedInput('topic', input.topic)}
${input.audience ? wrapUntrustedInput('audience', input.audience) : ''}
Rules:
- Questions should match real user phrasing (similar to Google People Also Ask).
- Answers should be factual, self-contained, and directly usable for web pages and AI search summaries.${variationInstruction(input.regenerate)}`;

      const aiData = await generateStructuredJson(prompt, GEMINI_FAQ_GEN_SCHEMA, faqGenOutputSchema, onChunk);

      const cleanTopic = input.topic.trim();
      const fallbackFaqs = [
        {
          question: `What is ${cleanTopic} and who is it designed for?`,
          answer: `${cleanTopic} helps organizations and creators solve key workflow challenges efficiently. It is designed for teams and individuals seeking clear, practical outcomes without unnecessary complexity.`,
        },
        {
          question: `How do you get started with ${cleanTopic}?`,
          answer: `Start by defining your primary goals, gathering baseline requirements, and testing core workflows on a single project before scaling across additional pages or teams.`,
        },
        {
          question: `What are common mistakes to avoid with ${cleanTopic}?`,
          answer: `Common pitfalls include skipping initial validation, overlooking mobile usability, and failing to document configuration changes for future audits.`,
        },
        {
          question: `How much time does it take to implement ${cleanTopic}?`,
          answer: `Basic setup typically takes under an hour for straightforward projects, while comprehensive audits or multi-page deployments may take several days depending on site size.`,
        },
        {
          question: `How can you measure success with ${cleanTopic}?`,
          answer: `Track concrete performance indicators such as organic impressions, click-through rates, task completion, and error counts over time in analytics and search console reports.`,
        },
        {
          question: `Does ${cleanTopic} require specialized technical tools?`,
          answer: `While built-in CMS features cover basic configurations, dedicated diagnostic checkers and structured data validators help catch edge-case formatting errors before publishing.`,
        },
      ].slice(0, input.count);

      const faqs = (aiData ? aiData.faqs : fallbackFaqs).slice(0, input.count);
      const schemaBundle = buildFaqPageSchemaFromItems(faqs);

      return {
        success: true,
        source: aiData ? 'ai' : 'algorithmic',
        dataSource: 'AI estimate',
        generatedAt: new Date().toISOString(),
        faqs,
        faqJsonLd: schemaBundle.prettyJson,
        faqScriptTag: schemaBundle.scriptTag,
        faqJsonLdValid: schemaBundle.isValid,
      };
    }
  );

export const handleQuestionKeywordsPost: express.RequestHandler = (req, res) =>
  runGuardedAiEndpoint(
    req,
    res,
    questionKeywordsInputSchema,
    'question-kw',
    (i) => [i.seedKeyword, i.audience],
    async (input, onChunk) => {
      const prompt = `Generate 24 real-world search questions people type into Google for the seed keyword:
${wrapUntrustedInput('seed_keyword', input.seedKeyword)}
${input.audience ? wrapUntrustedInput('audience', input.audience) : ''}
Rules:
- Generate 4 questions for EACH of these 6 groups: "who", "what", "why", "how", "can", "vs" (24 total).
- Classify each question's search intent (Informational, Commercial, Transactional, Navigational).
- Keep questions natural and search-query style.${variationInstruction(input.regenerate)}`;

      const aiData = await generateStructuredJson(
        prompt,
        GEMINI_QUESTION_KW_SCHEMA,
        questionKwOutputSchema,
        onChunk
      );

      const seed = input.seedKeyword.trim();
      const fallbackRaw = [
        { question: `who uses ${seed}`, group: 'who', intent: 'Informational' },
        { question: `who is the best provider for ${seed}`, group: 'who', intent: 'Commercial' },
        { question: `who benefits most from ${seed}`, group: 'who', intent: 'Informational' },
        { question: `what is ${seed}`, group: 'what', intent: 'Informational' },
        { question: `what are the benefits of ${seed}`, group: 'what', intent: 'Informational' },
        { question: `what tools help with ${seed}`, group: 'what', intent: 'Commercial' },
        { question: `why is ${seed} important`, group: 'why', intent: 'Informational' },
        { question: `why does ${seed} fail sometimes`, group: 'why', intent: 'Informational' },
        { question: `why choose ${seed} for small teams`, group: 'why', intent: 'Commercial' },
        { question: `how does ${seed} work`, group: 'how', intent: 'Informational' },
        { question: `how to start ${seed} step by step`, group: 'how', intent: 'Informational' },
        { question: `how to audit ${seed} performance`, group: 'how', intent: 'Informational' },
        { question: `can you automate ${seed}`, group: 'can', intent: 'Commercial' },
        { question: `can beginners learn ${seed} quickly`, group: 'can', intent: 'Informational' },
        { question: `can ${seed} work for ecommerce sites`, group: 'can', intent: 'Commercial' },
        { question: `${seed} vs paid alternatives`, group: 'vs', intent: 'Commercial' },
        { question: `in-house ${seed} vs agency support`, group: 'vs', intent: 'Commercial' },
        { question: `free vs enterprise ${seed} tools`, group: 'vs', intent: 'Commercial' },
      ];

      const grouped = groupQuestionKeywords(aiData ? aiData.questions : fallbackRaw);

      return {
        success: true,
        source: aiData ? 'ai' : 'algorithmic',
        dataSource: 'AI estimate',
        generatedAt: new Date().toISOString(),
        seedKeyword: seed,
        ...grouped,
      };
    }
  );

export const handleKeywordClusterPost: express.RequestHandler = (req, res) =>
  runGuardedAiEndpoint(
    req,
    res,
    keywordClusterInputSchema,
    'keyword-cluster',
    (i) => [i.keywordsText],
    async (input, onChunk) => {
      const parsedKws = parseClusterKeywordsInput(input.keywordsText, CLUSTER_MAX_KEYWORDS);
      if (parsedKws.keywords.length < 2) {
        // Fallback single cluster gracefully if fewer than 2 unique lines
        const kw = parsedKws.keywords[0] || 'seo topic';
        return {
          success: true,
          source: 'algorithmic',
          dataSource: 'AI estimate',
          generatedAt: new Date().toISOString(),
          totalInputKeywords: parsedKws.totalParsed,
          clusteredKeywordCount: parsedKws.keywords.length,
          wasTruncated: parsedKws.wasTruncated,
          truncatedCount: parsedKws.truncatedCount,
          clusters: normalizeKeywordClusters([], parsedKws.keywords),
          fallbackKeyword: kw,
        };
      }

      const prompt = `Cluster these ${parsedKws.keywords.length} search keywords by semantic topic and search intent, and recommend ONE target page per cluster:
${wrapUntrustedInput('keywords_list', JSON.stringify(parsedKws.keywords))}
Rules:
- Group tightly related keywords targeting the same SERP topic into one cluster.
- Use exact keyword strings from the list without inventing new keywords or dropping keywords.
- Set primaryIntent to one of: Informational, Commercial, Transactional, Navigational.
- For each cluster provide targetPage: { title, slug, pageType }.${variationInstruction(input.regenerate)}`;

      const aiData = await generateStructuredJson(
        prompt,
        GEMINI_KEYWORD_CLUSTER_SCHEMA,
        keywordClusterOutputSchema,
        onChunk
      );

      let clusters;
      if (aiData) {
        clusters = normalizeKeywordClusters(aiData.clusters, parsedKws.keywords);
      } else {
        // Deterministic fallback clustering by shared root stem / intent tokens
        const buckets = new Map<string, string[]>();
        for (const kw of parsedKws.keywords) {
          const lower = kw.toLowerCase();
          let bucketKey = 'General Guide';
          if (/\b(vs|versus|best|top|review|compare|comparison)\b/.test(lower)) {
            bucketKey = 'Comparisons & Reviews';
          } else if (/\b(price|pricing|cost|buy|cheap|software|tool|service|agency)\b/.test(lower)) {
            bucketKey = 'Tools, Pricing & Solutions';
          } else if (/\b(how|what|why|who|guide|tutorial|checklist|template|examples)\b/.test(lower)) {
            bucketKey = 'Guides & How-To Tutorials';
          } else {
            const firstTwo = lower.split(/\s+/).slice(0, 2).join(' ');
            bucketKey = firstTwo.charAt(0).toUpperCase() + firstTwo.slice(1);
          }
          const arr = buckets.get(bucketKey) || [];
          arr.push(kw);
          buckets.set(bucketKey, arr);
        }

        const rawFallback = Array.from(buckets.entries()).map(([name, kws]) => {
          const intent =
            name === 'Comparisons & Reviews'
              ? 'Commercial'
              : name === 'Tools, Pricing & Solutions'
              ? 'Transactional'
              : 'Informational';
          const lead = kws[0];
          const cleanLead = lead.charAt(0).toUpperCase() + lead.slice(1);
          return {
            clusterName: name,
            topic: cleanLead,
            primaryIntent: intent,
            keywords: kws,
            targetPage: {
              title: `${cleanLead} — ${name}`,
              slug: `/${generateSlug(lead) || 'cluster'}`,
              pageType:
                intent === 'Commercial'
                  ? 'Comparison Page'
                  : intent === 'Transactional'
                  ? 'Solution / Landing Page'
                  : 'Pillar Article',
            },
          };
        });
        clusters = normalizeKeywordClusters(rawFallback, parsedKws.keywords);
      }

      return {
        success: true,
        source: aiData ? 'ai' : 'algorithmic',
        dataSource: 'AI estimate',
        generatedAt: new Date().toISOString(),
        totalInputKeywords: parsedKws.totalParsed,
        clusteredKeywordCount: parsedKws.keywords.length,
        wasTruncated: parsedKws.wasTruncated,
        truncatedCount: parsedKws.truncatedCount,
        clusters,
      };
    }
  );
