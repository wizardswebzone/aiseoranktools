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
  aiHumanizerInputSchema,
  aiHumanizerOutputSchema,
  articleRewriteInputSchema,
  articleRewriteOutputSchema,
  contentDetectorInputSchema,
  contentDetectorOutputSchema,
  essayWriteInputSchema,
  essayWriteOutputSchema,
  GEMINI_AI_HUMANIZER_SCHEMA,
  GEMINI_ARTICLE_REWRITE_SCHEMA,
  GEMINI_CONTENT_DETECTOR_SCHEMA,
  GEMINI_ESSAY_WRITE_SCHEMA,
  GEMINI_GRAMMAR_CHECK_SCHEMA,
  GEMINI_PARAPHRASE_SCHEMA,
  GEMINI_SUMMARIZE_SCHEMA,
  grammarCheckInputSchema,
  grammarCheckOutputSchema,
  paraphraseInputSchema,
  paraphraseOutputSchema,
  summarizeInputSchema,
  summarizeOutputSchema,
} from './aiWritingSchemas';
import {
  assembleEssayText,
  computeSummaryCompression,
  countKeywordMatches,
  measureTextMetrics,
  normalizeAiDetectorResult,
  normalizeGrammarReport,
} from '../src/utils/aiWritingDeterministic';
import {
  buildPreservationRetryInstruction,
  findMissingPreservedEntities,
} from '../src/utils/aiPreservation';

class WritingLruCache {
  private readonly maxEntries = 1500;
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
    this.cache.set(key, { data, expiresAt: Date.now() + this.ttlMs });
  }
}

const writingCache = new WritingLruCache();

let sharedClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  if (!sharedClient) {
    sharedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return sharedClient;
}

class GeminiServiceError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type WritingChunkCallback = (delta: string, partialText: string) => void;

interface GenerateWritingJsonOptions {
  temperature?: number;
  onChunk?: WritingChunkCallback;
}

async function generateWritingJson<T>(
  prompt: string,
  responseSchema: Schema,
  zodSchema: z.ZodType<T>,
  options: GenerateWritingJsonOptions = {}
): Promise<T> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new GeminiServiceError(
      503,
      'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable live AI writing generation.'
    );
  }

  // Per gemini-api guidelines: never pass custom `temperature` to gemini-4-hydrogen.
  const hasCustomTemp = typeof options.temperature === 'number';
  const modelConfigs: Array<{ model: string; thinkingLevel?: ThinkingLevel; timeoutMs: number }> =
    hasCustomTemp
      ? [
          { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, timeoutMs: 25000 },
          { model: 'gemini-2.5-flash', timeoutMs: 25000 },
        ]
      : [
          { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 12000 },
          { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, timeoutMs: 25000 },
        ];

  let lastError: any = null;

  for (const cfg of modelConfigs) {
    try {
      const genConfig: Record<string, any> = {
        systemInstruction: SAFE_PROMPT_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema,
      };
      if (cfg.thinkingLevel) {
        genConfig.thinkingConfig = { thinkingLevel: cfg.thinkingLevel };
      }
      if (hasCustomTemp && !cfg.model.startsWith('gemini-4')) {
        genConfig.temperature = options.temperature;
      }

      const runModel = async (): Promise<string> => {
        if (options.onChunk) {
          const stream = await ai.models.generateContentStream({
            model: cfg.model,
            contents: prompt,
            config: genConfig,
          });
          let fullText = '';
          for await (const chunk of stream) {
            const delta = chunk.text || '';
            if (delta) {
              fullText += delta;
              options.onChunk(delta, fullText);
            }
          }
          return fullText;
        }

        const response = await ai.models.generateContent({
          model: cfg.model,
          contents: prompt,
          config: genConfig,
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
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || err || '');
      if (/PERMISSION_DENIED|API_KEY_INVALID|403|401/i.test(msg)) {
        throw new GeminiServiceError(
          403,
          'Gemini API key check failed. Please verify GEMINI_API_KEY in Settings > Secrets.'
        );
      }
      if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
        throw new GeminiServiceError(
          429,
          'Gemini API rate or quota limit reached temporarily. Please wait a moment or check your billing quota in Settings > Secrets.'
        );
      }
    }
  }

  throw new GeminiServiceError(
    502,
    lastError?.message
      ? `Unable to generate structured response right now (${String(lastError.message).slice(0, 120)}).`
      : 'AI writing service returned an invalid structure. Please try again.'
  );
}

/**
 * Generates validated JSON at the requested temperature (default 0.3) and verifies that all
 * numbers, proper names, URLs, and quotes from `sourceText` remain in the generated output.
 * Automatically regenerates ONCE if any entity was dropped.
 */
export async function generateWithPreservationRetry<T>(params: {
  prompt: string;
  responseSchema: Schema;
  zodSchema: z.ZodType<T>;
  sourceText: string;
  extractOutputText: (result: T) => string;
  temperature?: number;
  onChunk?: WritingChunkCallback;
  callJsonFn?: (
    prompt: string,
    responseSchema: Schema,
    zodSchema: z.ZodType<T>,
    options: GenerateWritingJsonOptions
  ) => Promise<T>;
}): Promise<{ data: T; retried: boolean; missingBeforeRetry: string[]; missingAfterRetry: string[] }> {
  const temp = params.temperature ?? 0.3;
  const invoke =
    params.callJsonFn ||
    ((p, rs, zs, opts) => generateWritingJson(p, rs, zs, opts));

  const first = await invoke(params.prompt, params.responseSchema, params.zodSchema, {
    temperature: temp,
    onChunk: params.onChunk,
  });
  const missingFirst = findMissingPreservedEntities(
    params.sourceText,
    params.extractOutputText(first)
  );

  if (missingFirst.length === 0) {
    return { data: first, retried: false, missingBeforeRetry: [], missingAfterRetry: [] };
  }

  const retryPrompt = `${params.prompt}${buildPreservationRetryInstruction(missingFirst)}`;
  try {
    const second = await invoke(retryPrompt, params.responseSchema, params.zodSchema, {
      temperature: temp,
      onChunk: params.onChunk,
    });
    const missingSecond = findMissingPreservedEntities(
      params.sourceText,
      params.extractOutputText(second)
    );
    const chosen = missingSecond.length <= missingFirst.length ? second : first;
    return {
      data: chosen,
      retried: true,
      missingBeforeRetry: missingFirst,
      missingAfterRetry: missingSecond.length <= missingFirst.length ? missingSecond : missingFirst,
    };
  } catch {
    return {
      data: first,
      retried: true,
      missingBeforeRetry: missingFirst,
      missingAfterRetry: missingFirst,
    };
  }
}

function variationNote(regenerate: boolean): string {
  return regenerate
    ? '\nVariation Note: Produce a fresh rewrite/perspective distinct from standard cliché wording while staying truthful to user input.'
    : '';
}

async function runGuardedWritingEndpoint<TInput extends { regenerate?: boolean; turnstileToken?: string }>(
  req: express.Request,
  res: express.Response,
  inputSchema: z.ZodType<TInput>,
  cachePrefix: string,
  cachePartsFn: (input: TInput) => string[],
  generatorFn: (input: TInput, onChunk?: WritingChunkCallback) => Promise<Record<string, unknown>>
) {
  const sse = isSseRequest(req);
  const parsedInput = inputSchema.safeParse(req.body || {});
  if (!parsedInput.success) {
    const firstIssue = parsedInput.error.issues[0]?.message || 'Invalid input parameters.';
    return res.status(400).json({ error: firstIssue });
  }

  const input = parsedInput.data;
  const cacheKey = hashCacheKey(cachePrefix, ...cachePartsFn(input));

  if (!input.regenerate) {
    const cached = writingCache.get<Record<string, unknown>>(cacheKey);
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
    writeSseEvent(res, { type: 'status', message: 'Processing text with AI...' });
    try {
      const result = await generatorFn(input, (delta, partialText) => {
        writeSseEvent(res, { type: 'chunk', delta, partialText });
      });
      writingCache.set(cacheKey, result);
      return sendSseDone(res, result);
    } catch (err: any) {
      if (err instanceof GeminiServiceError) {
        return sendSseError(res, err.status, err.message);
      }
      return sendSseError(
        res,
        502,
        'Unable to complete AI writing request right now. Please try again.'
      );
    }
  }

  try {
    const result = await generatorFn(input);
    writingCache.set(cacheKey, result);
    return res.json(result);
  } catch (err: any) {
    if (err instanceof GeminiServiceError) {
      return res.status(err.status).json({ error: err.message });
    }
    return res.status(502).json({
      error: 'Unable to complete AI writing request right now. Please try again.',
    });
  }
}

export async function handleContentDetectorPost(req: express.Request, res: express.Response) {
  return runGuardedWritingEndpoint(
    req,
    res,
    contentDetectorInputSchema,
    'ai-content-detect',
    (i) => [i.text],
    async (input, onChunk) => {
      const prompt = `Analyze the following text for linguistic signals commonly associated with AI-generated vs. human-written prose (sentence length variance / burstiness, repetitive boilerplate transitions, symmetrical list structures, specific lived details vs. vague generalizations).
Do NOT claim certainty—provide a fair probabilistic estimate and analyze each sentence accurately.
Text: ${wrapUntrustedInput('text', input.text)}${variationNote(input.regenerate)}`;

      const aiData = await generateWritingJson(
        prompt,
        GEMINI_CONTENT_DETECTOR_SCHEMA,
        contentDetectorOutputSchema,
        { onChunk }
      );
      const normalized = normalizeAiDetectorResult(aiData, input.text);
      return {
        ...normalized,
        dataSource: 'AI estimate',
        generatedAt: new Date().toISOString(),
      };
    }
  );
}

export async function handleAiHumanizerPost(req: express.Request, res: express.Response) {
  return runGuardedWritingEndpoint(
    req,
    res,
    aiHumanizerInputSchema,
    'ai-humanize',
    (i) => [i.text, i.tone, i.strength],
    async (input, onChunk) => {
      const prompt = `Rewrite the provided passage so it reads naturally like attentive human editorial writing while keeping every factual claim accurate.
Requirements:
- Tone: ${wrapUntrustedInput('tone', input.tone)}
- Rewrite depth: ${wrapUntrustedInput('strength', input.strength)}
- Remove overused AI transitions ("In today's fast-paced world", "Moreover", "Delve", "Testament", "Tapestry") and vary sentence lengths organically.
- Preserve paragraph structure cleanly without adding invented facts or statistics.
- List 3–5 specific improvements made in "improvementsApplied".
Source text: ${wrapUntrustedInput('text', input.text)}${variationNote(input.regenerate)}`;

      const { data: aiData } = await generateWithPreservationRetry({
        prompt,
        responseSchema: GEMINI_AI_HUMANIZER_SCHEMA,
        zodSchema: aiHumanizerOutputSchema,
        sourceText: input.text,
        extractOutputText: (d) => d.humanizedText,
        temperature: 0.3,
        onChunk,
      });
      return {
        humanizedText: aiData.humanizedText.trim(),
        improvementsApplied: aiData.improvementsApplied,
        originalMetrics: measureTextMetrics(input.text),
        rewrittenMetrics: measureTextMetrics(aiData.humanizedText),
        dataSource: 'AI estimate',
        generatedAt: new Date().toISOString(),
      };
    }
  );
}

export async function handleParaphrasePost(req: express.Request, res: express.Response) {
  return runGuardedWritingEndpoint(
    req,
    res,
    paraphraseInputSchema,
    'ai-paraphrase',
    (i) => [i.text, i.mode, i.intensity],
    async (input, onChunk) => {
      const prompt = `Paraphrase the following passage accurately in the requested mode without distorting its meaning. Preserve all numbers, proper names, URLs, and direct quotes cleanly.
Mode: ${wrapUntrustedInput('mode', input.mode)}
Vocabulary variation intensity: ${wrapUntrustedInput('intensity', input.intensity)}
Provide:
1. "paraphrasedText": primary clean rewrite matching the requested mode.
2. "alternateVersion": a second distinct structural variation in the same mode.
3. "keyChanges": 3–5 concise notes describing structural and clarity improvements.
Source text: ${wrapUntrustedInput('text', input.text)}${variationNote(input.regenerate)}`;

      const { data: aiData } = await generateWithPreservationRetry({
        prompt,
        responseSchema: GEMINI_PARAPHRASE_SCHEMA,
        zodSchema: paraphraseOutputSchema,
        sourceText: input.text,
        extractOutputText: (d) => d.paraphrasedText,
        temperature: 0.3,
        onChunk,
      });
      return {
        paraphrasedText: aiData.paraphrasedText.trim(),
        alternateVersion: aiData.alternateVersion.trim(),
        keyChanges: aiData.keyChanges,
        originalMetrics: measureTextMetrics(input.text),
        rewrittenMetrics: measureTextMetrics(aiData.paraphrasedText),
        dataSource: 'AI estimate',
        generatedAt: new Date().toISOString(),
      };
    }
  );
}

export async function handleGrammarCheckPost(req: express.Request, res: express.Response) {
  return runGuardedWritingEndpoint(
    req,
    res,
    grammarCheckInputSchema,
    'ai-grammar-check',
    (i) => [i.text, i.dialect],
    async (input, onChunk) => {
      const prompt = `Proofread and correct the following text using ${wrapUntrustedInput('dialect', input.dialect)} spelling, grammar, punctuation, and clarity rules. Preserve all numbers, proper names, URLs, and quoted spans verbatim.
Instructions:
- Provide the complete corrected copy in "correctedText" preserving intended voice and paragraph breaks.
- Populate "issues" with concrete edits where the original snippet differs from the suggestion, tagged cleanly as Grammar, Spelling, Punctuation, Clarity, or Style.
- If zero issues are found, keep correctedText equal to the cleaned input and return an empty issues array.
Text: ${wrapUntrustedInput('text', input.text)}${variationNote(input.regenerate)}`;

      const { data: aiData } = await generateWithPreservationRetry({
        prompt,
        responseSchema: GEMINI_GRAMMAR_CHECK_SCHEMA,
        zodSchema: grammarCheckOutputSchema,
        sourceText: input.text,
        extractOutputText: (d) => d.correctedText,
        temperature: 0.3,
        onChunk,
      });
      const report = normalizeGrammarReport(aiData, input.text);
      return {
        ...report,
        dialect: input.dialect,
        dataSource: 'AI estimate',
        generatedAt: new Date().toISOString(),
      };
    }
  );
}

export async function handleSummarizePost(req: express.Request, res: express.Response) {
  return runGuardedWritingEndpoint(
    req,
    res,
    summarizeInputSchema,
    'ai-summarize',
    (i) => [i.text, i.format, i.length],
    async (input, onChunk) => {
      const lengthGuidance =
        input.length === 'Short'
          ? 'Keep the summary concise (~15-20% of original length).'
          : input.length === 'Detailed'
            ? 'Preserve rich supporting points (~40-50% of original length).'
            : 'Aim for a balanced executive summary (~25-35% of original length).';

      const prompt = `Summarize the following source document faithfully without inventing outside claims. Retain key numbers, proper names, URLs, and direct quotes from the source text.
Output preference: ${wrapUntrustedInput('format', input.format)}
Target length: ${lengthGuidance}
Return:
1. "tldr": one crisp 1-sentence core takeaway.
2. "paragraphSummary": well-structured prose summary.
3. "keyBullets": 4–8 scannable key point bullets covering distinct takeaways.
Source text: ${wrapUntrustedInput('text', input.text)}${variationNote(input.regenerate)}`;

      const { data: aiData } = await generateWithPreservationRetry({
        prompt,
        responseSchema: GEMINI_SUMMARIZE_SCHEMA,
        zodSchema: summarizeOutputSchema,
        sourceText: input.text,
        extractOutputText: (d) => `${d.tldr} ${d.paragraphSummary} ${d.keyBullets.join(' ')}`,
        temperature: 0.3,
        onChunk,
      });

      const combinedSummary =
        input.format === 'Bullets'
          ? aiData.keyBullets.join(' ')
          : input.format === 'Paragraph'
            ? aiData.paragraphSummary
            : `${aiData.paragraphSummary} ${aiData.keyBullets.join(' ')}`;

      return {
        tldr: aiData.tldr.trim(),
        paragraphSummary: aiData.paragraphSummary.trim(),
        keyBullets: aiData.keyBullets,
        compression: computeSummaryCompression(input.text, combinedSummary),
        dataSource: 'AI estimate',
        generatedAt: new Date().toISOString(),
      };
    }
  );
}

export async function handleArticleRewritePost(req: express.Request, res: express.Response) {
  return runGuardedWritingEndpoint(
    req,
    res,
    articleRewriteInputSchema,
    'ai-article-rewrite',
    (i) => [i.articleText, i.targetKeyword, i.tone],
    async (input, onChunk) => {
      const kwClause = input.targetKeyword
        ? `Naturally incorporate the target keyword ${wrapUntrustedInput('targetKeyword', input.targetKeyword)} cleanly where contextually relevant without stuffing.`
        : 'Keep focus cohesive around the core subject.';

      const prompt = `Rewrite the full draft article below into fresh, engaging, reader-friendly Markdown prose using clean H2 (##) subheadings and concise paragraphs.
Tone: ${wrapUntrustedInput('tone', input.tone)}
${kwClause}
Do NOT invent statistics or false claims not grounded in the input.
Provide:
- "suggestedTitle": an improved headline (under 65 chars when possible).
- "rewrittenArticle": full rewritten article formatted with ## Markdown subheadings and paragraphs.
- "structuralNotes": 3–5 bullet notes explaining SEO/readability upgrades.
Article text: ${wrapUntrustedInput('articleText', input.articleText)}${variationNote(input.regenerate)}`;

      const aiData = await generateWritingJson(
        prompt,
        GEMINI_ARTICLE_REWRITE_SCHEMA,
        articleRewriteOutputSchema,
        { onChunk }
      );

      return {
        suggestedTitle: aiData.suggestedTitle.trim(),
        titleLength: aiData.suggestedTitle.trim().length,
        rewrittenArticle: aiData.rewrittenArticle.trim(),
        structuralNotes: aiData.structuralNotes,
        originalMetrics: measureTextMetrics(input.articleText),
        rewrittenMetrics: measureTextMetrics(aiData.rewrittenArticle),
        keywordMatches: countKeywordMatches(aiData.rewrittenArticle, input.targetKeyword),
        dataSource: 'AI estimate',
        generatedAt: new Date().toISOString(),
      };
    }
  );
}

export async function handleEssayWritePost(req: express.Request, res: express.Response) {
  return runGuardedWritingEndpoint(
    req,
    res,
    essayWriteInputSchema,
    'ai-essay-write',
    (i) => [i.topic, i.essayType, i.academicLevel, i.targetLength],
    async (input, onChunk) => {
      const wordTarget =
        input.targetLength === 'Short'
          ? '350 to 450 words total across 4 well-developed sections'
          : input.targetLength === 'Long'
            ? '900 to 1,200 words total across 5 to 6 well-developed sections'
            : '600 to 800 words total across 4 to 5 well-developed sections';

      const prompt = `Write a well-structured, original academic essay draft for study and editing reference.
Topic / Prompt: ${wrapUntrustedInput('topic', input.topic)}
Essay Type: ${wrapUntrustedInput('essayType', input.essayType)}
Academic Level: ${wrapUntrustedInput('academicLevel', input.academicLevel)}
Target Word Budget: ${wordTarget}

Requirements:
- Provide a clear "essayTitle" and one focused "thesisStatement".
- Organize "sections" clearly (Introduction, Supporting Body sections, Counterargument/Nuance where fitting, Conclusion).
- Avoid fabricating specific fake author studies or bogus statistical percentages—recommend where the writer should insert verified sources in "outlineTakeaways".${variationNote(input.regenerate)}`;

      const aiData = await generateWritingJson(
        prompt,
        GEMINI_ESSAY_WRITE_SCHEMA,
        essayWriteOutputSchema,
        { onChunk }
      );

      const fullEssayText = assembleEssayText(
        aiData.essayTitle,
        aiData.thesisStatement,
        aiData.sections
      );

      return {
        essayTitle: aiData.essayTitle.trim(),
        thesisStatement: aiData.thesisStatement.trim(),
        sections: aiData.sections,
        fullEssayText,
        outlineTakeaways: aiData.outlineTakeaways,
        metrics: measureTextMetrics(fullEssayText),
        dataSource: 'AI estimate',
        generatedAt: new Date().toISOString(),
      };
    }
  );
}
