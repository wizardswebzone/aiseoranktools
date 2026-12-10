import express from 'express';
import crypto from 'crypto';
import { GoogleGenAI, ThinkingLevel, Type, type Schema } from '@google/genai';
import { z } from 'zod';
import {
  checkAiRateLimit,
  enforceTurnstileAfterFiveRequests,
  hashCacheKey,
} from './security/middleware';
import { SAFE_PROMPT_SYSTEM_INSTRUCTION, wrapUntrustedInput } from './security/validation';
import {
  initSseResponse,
  isSseRequest,
  sendSseDone,
  sendSseError,
  writeSseEvent,
} from './sseHelper';
import { detectFileMagicType, MAX_FILE_SIZE_BYTES } from '../src/utils/fileValidation';
import { IMAGE_GEN_STYLES } from '../src/utils/imageTools';

class ImageAiLruCache {
  private readonly maxEntries = 300;
  private readonly ttlMs = 24 * 60 * 60 * 1000;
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

const translationCache = new ImageAiLruCache();

let sharedClient: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI | null {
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

const imageTranslatorInputSchema = z.object({
  imageBase64: z.string().min(32).max(15_000_000),
  mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp']),
  targetLanguage: z.string().trim().min(2).max(60),
  regenerate: z.boolean().optional().default(false),
  turnstileToken: z.string().optional(),
});

const imageTranslatorOutputSchema = z.object({
  detectedSourceLanguage: z.string().min(1).max(80),
  originalText: z.string().max(25000),
  translatedText: z.string().max(25000),
  segments: z
    .array(
      z.object({
        original: z.string().max(1500),
        translated: z.string().max(1500),
        context: z.string().max(200).optional(),
      })
    )
    .max(50),
  notes: z.string().max(1000).optional(),
});

const GEMINI_IMAGE_TRANSLATOR_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    detectedSourceLanguage: { type: Type.STRING },
    originalText: { type: Type.STRING },
    translatedText: { type: Type.STRING },
    segments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          original: { type: Type.STRING },
          translated: { type: Type.STRING },
          context: { type: Type.STRING },
        },
        required: ['original', 'translated'],
      },
    },
    notes: { type: Type.STRING },
  },
  required: ['detectedSourceLanguage', 'originalText', 'translatedText', 'segments'],
};

const textToImageInputSchema = z.object({
  prompt: z.string().trim().min(3, 'Enter a descriptive prompt (at least 3 characters).').max(1200),
  style: z.string().trim().max(60).optional().default('none'),
  aspectRatio: z.enum(['1:1', '16:9', '4:3', '3:4', '9:16']).optional().default('1:1'),
  avoid: z.string().trim().max(400).optional().default(''),
  turnstileToken: z.string().optional(),
});

export async function handleImageTranslatorPost(req: express.Request, res: express.Response) {
  const sse = isSseRequest(req);
  const rateCheck = checkAiRateLimit(req);
  if (!rateCheck.allowed) {
    return res.status(429).json({ error: rateCheck.message });
  }

  const parsedInput = imageTranslatorInputSchema.safeParse(req.body || {});
  if (!parsedInput.success) {
    return res.status(400).json({
      error: 'Invalid request payload. Upload a PNG, JPEG, or WebP image and select a target language.',
    });
  }

  const turnstileCheck = await enforceTurnstileAfterFiveRequests(
    req,
    res,
    parsedInput.data.turnstileToken
  );
  if (!turnstileCheck.allowed) {
    return res.status(turnstileCheck.status || 403).json(turnstileCheck.payload);
  }

  // Strip any accidental data URI prefix
  const cleanBase64 = parsedInput.data.imageBase64.replace(/^data:[^;]+;base64,/i, '').trim();
  let binaryBuf: Buffer;
  try {
    binaryBuf = Buffer.from(cleanBase64, 'base64');
  } catch {
    return res.status(400).json({ error: 'Malformed base64 image data.' });
  }

  if (binaryBuf.length === 0 || binaryBuf.length > MAX_FILE_SIZE_BYTES) {
    return res.status(400).json({ error: 'Image must be non-empty and under 10 MB.' });
  }

  // Real binary magic-byte inspection on server
  const detectedMagic = detectFileMagicType(new Uint8Array(binaryBuf.subarray(0, 16)));
  if (detectedMagic !== 'png' && detectedMagic !== 'jpeg' && detectedMagic !== 'webp') {
    return res.status(400).json({
      error: 'Image signature check failed. Only valid PNG, JPEG, or WebP files are accepted.',
    });
  }

  const canonicalMime =
    detectedMagic === 'jpeg'
      ? 'image/jpeg'
      : detectedMagic === 'webp'
        ? 'image/webp'
        : 'image/png';

  const imgDigest = crypto.createHash('sha256').update(binaryBuf).digest('hex');
  const cacheKey = hashCacheKey('image-translator', imgDigest, parsedInput.data.targetLanguage);

  if (!parsedInput.data.regenerate) {
    const cached = translationCache.get<Record<string, unknown>>(cacheKey);
    if (cached) {
      const payload = { ...cached, cached: true };
      if (sse) return sendSseDone(res, payload);
      return res.json(payload);
    }
  }

  const ai = getAiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
    });
  }

  const promptText = `Inspect all visible text in this image carefully (labels, headings, UI buttons, signs, captions, paragraphs).
Target output language: ${wrapUntrustedInput('targetLanguage', parsedInput.data.targetLanguage)}.

Instructions:
1. Identify the primary source language inside the image.
2. Transcribe the visible original text in logical top-to-bottom reading order inside "originalText".
3. Provide a natural, accurate translation of the full content into ${parsedInput.data.targetLanguage} inside "translatedText".
4. Break distinct lines, blocks, or callouts into "segments" with optional visual context (e.g., "Heading", "Button", "Caption").
5. If no readable text exists in the image, state "None detected" in detectedSourceLanguage and empty strings for originalText/translatedText with a short note in "notes".${
    parsedInput.data.regenerate
      ? '\n6. Refine phrasing cleanly to ensure natural idioms in the target language.'
      : ''
  }`;

  if (sse) {
    initSseResponse(res);
    writeSseEvent(res, { type: 'status', message: 'Reading and translating image text...' });
  }

  try {
    const models = [
      { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
      { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
    ];
    let lastError: any = null;
    for (const cfg of models) {
      try {
        const genConfig: Record<string, any> = {
          systemInstruction: SAFE_PROMPT_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: GEMINI_IMAGE_TRANSLATOR_SCHEMA,
        };
        if (cfg.thinkingLevel) {
          genConfig.thinkingConfig = { thinkingLevel: cfg.thinkingLevel };
        }
        const contentsPayload = {
          parts: [
            {
              inlineData: {
                mimeType: canonicalMime,
                data: cleanBase64,
              },
            },
            { text: promptText },
          ],
        };

        let rawOutput = '';
        if (sse) {
          const stream = await ai.models.generateContentStream({
            model: cfg.model,
            contents: contentsPayload,
            config: genConfig,
          });
          for await (const chunk of stream) {
            const delta = chunk.text || '';
            if (delta) {
              rawOutput += delta;
              writeSseEvent(res, { type: 'chunk', delta, partialText: rawOutput });
            }
          }
        } else {
          const response = await ai.models.generateContent({
            model: cfg.model,
            contents: contentsPayload,
            config: genConfig,
          });
          rawOutput = response.text || '';
        }

        const rawText = rawOutput.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        if (!rawText) continue;

        const parsedJson = JSON.parse(rawText);
        const checked = imageTranslatorOutputSchema.safeParse(parsedJson);
        if (!checked.success) continue;

        const resultPayload = {
          success: true,
          targetLanguage: parsedInput.data.targetLanguage,
          ...checked.data,
          dataSource: 'AI estimate',
          generatedAt: new Date().toISOString(),
          cached: false,
        };

        translationCache.set(cacheKey, resultPayload);
        if (sse) return sendSseDone(res, resultPayload);
        return res.json(resultPayload);
      } catch (err: any) {
        lastError = err;
        const msg = String(err?.message || err || '');
        if (/PERMISSION_DENIED|API_KEY_INVALID|403|401/i.test(msg)) {
          throw err;
        }
      }
    }

    if (lastError) {
      throw lastError;
    }
    if (sse) return sendSseError(res, 502, 'Gemini Vision returned an empty response.');
    return res.status(502).json({ error: 'Gemini Vision returned an empty response.' });
  } catch (err: any) {
    const msg = String(err?.message || err || '');
    if (/PERMISSION_DENIED|API_KEY_INVALID|403|401/i.test(msg)) {
      if (sse) {
        return sendSseError(res, 403, 'Gemini API key check failed. Verify GEMINI_API_KEY in Settings > Secrets.');
      }
      return res.status(403).json({
        error: 'Gemini API key check failed. Verify GEMINI_API_KEY in Settings > Secrets.',
      });
    }
    if (sse) {
      return sendSseError(res, 502, 'Unable to translate image text right now. Please try again in a moment.');
    }
    return res.status(502).json({
      error: 'Unable to translate image text right now. Please try again in a moment.',
    });
  }
}

export async function handleTextToImagePost(req: express.Request, res: express.Response) {
  const sse = isSseRequest(req);
  const rateCheck = checkAiRateLimit(req);
  if (!rateCheck.allowed) {
    return res.status(429).json({ error: rateCheck.message });
  }

  const parsedInput = textToImageInputSchema.safeParse(req.body || {});
  if (!parsedInput.success) {
    return res.status(400).json({
      error: parsedInput.error.issues[0]?.message || 'Invalid image generation prompt.',
    });
  }

  const turnstileCheck = await enforceTurnstileAfterFiveRequests(
    req,
    res,
    parsedInput.data.turnstileToken
  );
  if (!turnstileCheck.allowed) {
    return res.status(turnstileCheck.status || 403).json(turnstileCheck.payload);
  }

  const ai = getAiClient();
  if (!ai) {
    return res.status(503).json({
      error:
        'GEMINI_API_KEY is not configured. Image generation requires a billing-enabled Gemini API key in Settings > Secrets.',
    });
  }

  const styleObj = IMAGE_GEN_STYLES.find((s) => s.id === parsedInput.data.style);
  const styleSuffix = styleObj?.suffix ? `, Style: ${styleObj.suffix}` : '';
  const avoidClause = parsedInput.data.avoid
    ? `. Avoid including: ${parsedInput.data.avoid}`
    : '';
  const finalPrompt = `${parsedInput.data.prompt}${styleSuffix}${avoidClause}`;

  if (sse) {
    initSseResponse(res);
    writeSseEvent(res, { type: 'status', message: 'Generating image with Gemini Vision...' });
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite-image',
      contents: {
        parts: [{ text: finalPrompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: parsedInput.data.aspectRatio,
        },
      },
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    let imageDataUrl: string | null = null;
    let modelNotes = '';

    for (const part of parts) {
      if (part.inlineData?.data) {
        const mime = part.inlineData.mimeType || 'image/png';
        imageDataUrl = `data:${mime};base64,${part.inlineData.data}`;
      } else if (part.text) {
        modelNotes += (modelNotes ? '\n' : '') + part.text;
      }
    }

    if (!imageDataUrl) {
      const msg =
        modelNotes ||
        'The model did not return an image asset for that prompt. Try rephrasing cleanly.';
      if (sse) return sendSseError(res, 502, msg);
      return res.status(502).json({ error: msg });
    }

    const payload = {
      success: true,
      imageDataUrl,
      aspectRatio: parsedInput.data.aspectRatio,
      style: styleObj?.label || 'Natural / Default',
      notes: modelNotes,
      model: 'gemini-3.1-flash-lite-image',
      generatedAt: new Date().toISOString(),
    };
    if (sse) return sendSseDone(res, payload);
    return res.json(payload);
  } catch (err: any) {
    const msg = String(err?.message || err || '');
    if (/RESOURCE_EXHAUSTED|429|quota|billing|paid|PERMISSION_DENIED|403/i.test(msg)) {
      const errMsg =
        'Text-to-Image generation (gemini-3.1-flash-lite-image) requires a billing-enabled Gemini API key in Settings > Secrets (~$0.034 per generated 1K image on Pay-As-You-Go; failed calls incur $0). All browser image, PDF, text, and standard SEO tools remain active.';
      if (sse) return sendSseError(res, 402, errMsg, { paidKeyRequired: true });
      return res.status(402).json({
        error: errMsg,
        paidKeyRequired: true,
      });
    }
    const fallbackErr = msg || 'Image generation failed. Please adjust your prompt or try again.';
    if (sse) return sendSseError(res, 502, fallbackErr);
    return res.status(502).json({ error: fallbackErr });
  }
}

const ocrAiInputSchema = z.object({
  imageBase64: z.string().min(32).max(15_000_000),
  mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp']),
  language: z.string().trim().min(2).max(40).optional().default('eng'),
  turnstileToken: z.string().optional(),
});

const ocrAiOutputSchema = z.object({
  text: z.string().max(40000),
  detectedLanguage: z.string().min(1).max(80),
  confidenceEstimate: z.number().min(0).max(100),
  notes: z.string().max(1000).optional(),
});

const GEMINI_OCR_AI_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    text: { type: Type.STRING },
    detectedLanguage: { type: Type.STRING },
    confidenceEstimate: { type: Type.NUMBER },
    notes: { type: Type.STRING },
  },
  required: ['text', 'detectedLanguage', 'confidenceEstimate'],
};

const ocrAiCache = new ImageAiLruCache();

export async function handleOcrAiPost(req: express.Request, res: express.Response) {
  const sse = isSseRequest(req);
  const rateCheck = checkAiRateLimit(req);
  if (!rateCheck.allowed) {
    return res.status(429).json({ error: rateCheck.message });
  }

  const parsedInput = ocrAiInputSchema.safeParse(req.body || {});
  if (!parsedInput.success) {
    return res.status(400).json({
      error: 'Invalid OCR request. Upload a valid PNG, JPEG, or WebP image.',
    });
  }

  const turnstileCheck = await enforceTurnstileAfterFiveRequests(
    req,
    res,
    parsedInput.data.turnstileToken
  );
  if (!turnstileCheck.allowed) {
    return res.status(turnstileCheck.status || 403).json(turnstileCheck.payload);
  }

  const cleanBase64 = parsedInput.data.imageBase64.replace(/^data:[^;]+;base64,/i, '').trim();
  let binaryBuf: Buffer;
  try {
    binaryBuf = Buffer.from(cleanBase64, 'base64');
  } catch {
    return res.status(400).json({ error: 'Malformed base64 image data.' });
  }

  if (binaryBuf.length === 0 || binaryBuf.length > MAX_FILE_SIZE_BYTES) {
    return res.status(400).json({ error: 'Image must be non-empty and under 10 MB.' });
  }

  const detectedMagic = detectFileMagicType(new Uint8Array(binaryBuf.subarray(0, 16)));
  if (detectedMagic !== 'png' && detectedMagic !== 'jpeg' && detectedMagic !== 'webp') {
    return res.status(400).json({
      error: 'Image signature check failed. Only valid PNG, JPEG, or WebP files are accepted.',
    });
  }

  const canonicalMime =
    detectedMagic === 'jpeg'
      ? 'image/jpeg'
      : detectedMagic === 'webp'
        ? 'image/webp'
        : 'image/png';

  const imgDigest = crypto.createHash('sha256').update(binaryBuf).digest('hex');
  const cacheKey = hashCacheKey('ocr-ai', imgDigest, parsedInput.data.language);
  const cached = ocrAiCache.get<Record<string, unknown>>(cacheKey);
  if (cached) {
    const payload = { ...cached, cached: true };
    if (sse) return sendSseDone(res, payload);
    return res.json(payload);
  }

  const ai = getAiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server for enhanced AI OCR.',
    });
  }

  const promptText = `Transcribe all readable text visible in this image with maximum character accuracy (including low-light areas, rotated/angled text, complex scripts such as Arabic or Urdu, and tabular layouts).
Hinted language code: ${wrapUntrustedInput('language', parsedInput.data.language)}.

Instructions:
1. Reproduce every visible line, heading, number, URL, and table row accurately in natural reading order in "text" without translating it or adding commentary inside "text".
2. Preserve tabular column alignment with tab or spaced separators where applicable.
3. State the detected language name in "detectedLanguage" and an honest 0-100 confidence score in "confidenceEstimate".`;

  if (sse) {
    initSseResponse(res);
    writeSseEvent(res, { type: 'status', message: 'Running Enhanced AI Vision OCR...' });
  }

  try {
    const models = [
      { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
      { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
    ];
    let lastError: any = null;
    for (const cfg of models) {
      try {
        const contentsPayload = {
          parts: [
            {
              inlineData: {
                mimeType: canonicalMime,
                data: cleanBase64,
              },
            },
            { text: promptText },
          ],
        };
        const genConfig = {
          systemInstruction: SAFE_PROMPT_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: GEMINI_OCR_AI_SCHEMA,
          thinkingConfig: { thinkingLevel: cfg.thinkingLevel },
        };

        let rawOutput = '';
        if (sse) {
          const stream = await ai.models.generateContentStream({
            model: cfg.model,
            contents: contentsPayload,
            config: genConfig,
          });
          for await (const chunk of stream) {
            const delta = chunk.text || '';
            if (delta) {
              rawOutput += delta;
              writeSseEvent(res, { type: 'chunk', delta, partialText: rawOutput });
            }
          }
        } else {
          const response = await ai.models.generateContent({
            model: cfg.model,
            contents: contentsPayload,
            config: genConfig,
          });
          rawOutput = response.text || '';
        }

        const rawText = rawOutput.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        if (!rawText) continue;

        const parsedJson = JSON.parse(rawText);
        const checked = ocrAiOutputSchema.safeParse(parsedJson);
        if (!checked.success) continue;

        const payload = {
          success: true,
          text: checked.data.text.trim(),
          detectedLanguage: checked.data.detectedLanguage,
          confidenceEstimate: Math.round(Math.min(100, Math.max(0, checked.data.confidenceEstimate))),
          notes: checked.data.notes || '',
          dataSource: 'AI estimate',
          generatedAt: new Date().toISOString(),
          cached: false,
        };

        ocrAiCache.set(cacheKey, payload);
        if (sse) return sendSseDone(res, payload);
        return res.json(payload);
      } catch (err: any) {
        lastError = err;
        const msg = String(err?.message || err || '');
        if (/PERMISSION_DENIED|API_KEY_INVALID|403|401/i.test(msg)) {
          throw err;
        }
      }
    }

    if (lastError) throw lastError;
    if (sse) return sendSseError(res, 502, 'Enhanced AI OCR returned an empty response.');
    return res.status(502).json({ error: 'Enhanced AI OCR returned an empty response.' });
  } catch (err: any) {
    const msg = String(err?.message || err || '');
    if (/PERMISSION_DENIED|API_KEY_INVALID|403|401/i.test(msg)) {
      if (sse) return sendSseError(res, 403, 'Gemini API key check failed. Verify GEMINI_API_KEY in Settings > Secrets.');
      return res.status(403).json({
        error: 'Gemini API key check failed. Verify GEMINI_API_KEY in Settings > Secrets.',
      });
    }
    if (sse) return sendSseError(res, 502, 'Unable to complete enhanced AI OCR right now. Please try again.');
    return res.status(502).json({
      error: 'Unable to complete enhanced AI OCR right now. Please try again.',
    });
  }
}

const tableExtractInputSchema = z.object({
  imageBase64: z.string().min(32).max(15_000_000),
  mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp']),
  hint: z.string().trim().max(300).optional().default(''),
  turnstileToken: z.string().optional(),
});

const tableExtractOutputSchema = z.object({
  sheetName: z.string().min(1).max(40),
  headers: z.array(z.string().max(400)).min(1).max(30),
  rows: z.array(z.array(z.string().max(1000)).max(30)).max(250),
  notes: z.string().max(600).optional(),
});

const GEMINI_TABLE_EXTRACT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    sheetName: { type: Type.STRING },
    headers: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    rows: {
      type: Type.ARRAY,
      items: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
    },
    notes: { type: Type.STRING },
  },
  required: ['sheetName', 'headers', 'rows'],
};

const tableExtractCache = new ImageAiLruCache();

export async function handleTableExtractAiPost(req: express.Request, res: express.Response) {
  const sse = isSseRequest(req);
  const rateCheck = checkAiRateLimit(req);
  if (!rateCheck.allowed) {
    return res.status(429).json({ error: rateCheck.message });
  }

  const parsedInput = tableExtractInputSchema.safeParse(req.body || {});
  if (!parsedInput.success) {
    return res.status(400).json({
      error: 'Invalid table extraction request. Upload a PNG, JPEG, or WebP image.',
    });
  }

  const turnstileCheck = await enforceTurnstileAfterFiveRequests(
    req,
    res,
    parsedInput.data.turnstileToken
  );
  if (!turnstileCheck.allowed) {
    return res.status(turnstileCheck.status || 403).json(turnstileCheck.payload);
  }

  const cleanBase64 = parsedInput.data.imageBase64.replace(/^data:[^;]+;base64,/i, '').trim();
  let binaryBuf: Buffer;
  try {
    binaryBuf = Buffer.from(cleanBase64, 'base64');
  } catch {
    return res.status(400).json({ error: 'Malformed base64 image data.' });
  }

  if (binaryBuf.length === 0 || binaryBuf.length > MAX_FILE_SIZE_BYTES) {
    return res.status(400).json({ error: 'Image must be non-empty and under 10 MB.' });
  }

  const detectedMagic = detectFileMagicType(new Uint8Array(binaryBuf.subarray(0, 16)));
  if (detectedMagic !== 'png' && detectedMagic !== 'jpeg' && detectedMagic !== 'webp') {
    return res.status(400).json({
      error: 'Image signature check failed. Only valid PNG, JPEG, or WebP files are accepted.',
    });
  }

  const canonicalMime =
    detectedMagic === 'jpeg'
      ? 'image/jpeg'
      : detectedMagic === 'webp'
        ? 'image/webp'
        : 'image/png';

  const imgDigest = crypto.createHash('sha256').update(binaryBuf).digest('hex');
  const cacheKey = hashCacheKey('table-extract-ai', imgDigest, parsedInput.data.hint || 'default');
  const cached = tableExtractCache.get<Record<string, unknown>>(cacheKey);
  if (cached) {
    const payload = { ...cached, cached: true };
    if (sse) return sendSseDone(res, payload);
    return res.json(payload);
  }

  const ai = getAiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server for AI table extraction.',
    });
  }

  const promptText = `Extract all tabular data (rows and columns) from this image accurately into spreadsheet structure.
Context hint: ${wrapUntrustedInput('hint', parsedInput.data.hint || 'Table or invoice screenshot')}.

Instructions:
1. Identify the main column headers cleanly in "headers". If the image has no explicit header row, assign descriptive labels like "Column 1", "Column 2", etc.
2. Extract every data row as a uniform array of strings in "rows", keeping numbers, currencies, percentages, and dates exact.
3. Ensure every row has the same column length as "headers" (pad empty cells with "").
4. Provide a concise Excel worksheet name (<=30 characters, no special symbols) in "sheetName".
5. If no table is present in the image, return headers: ["Content"], rows: [] with an explanation in "notes".`;

  if (sse) {
    initSseResponse(res);
    writeSseEvent(res, { type: 'status', message: 'Extracting structured table rows with Gemini Vision...' });
  }

  try {
    const models = [
      { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
      { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
    ];
    let lastError: any = null;

    for (const cfg of models) {
      try {
        const contentsPayload = {
          parts: [
            {
              inlineData: {
                mimeType: canonicalMime,
                data: cleanBase64,
              },
            },
            { text: promptText },
          ],
        };
        const genConfig = {
          systemInstruction: SAFE_PROMPT_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: GEMINI_TABLE_EXTRACT_SCHEMA,
          thinkingConfig: { thinkingLevel: cfg.thinkingLevel },
        };

        let rawOutput = '';
        if (sse) {
          const stream = await ai.models.generateContentStream({
            model: cfg.model,
            contents: contentsPayload,
            config: genConfig,
          });
          for await (const chunk of stream) {
            const delta = chunk.text || '';
            if (delta) {
              rawOutput += delta;
              writeSseEvent(res, { type: 'chunk', delta, partialText: rawOutput });
            }
          }
        } else {
          const response = await ai.models.generateContent({
            model: cfg.model,
            contents: contentsPayload,
            config: genConfig,
          });
          rawOutput = response.text || '';
        }

        const rawText = rawOutput.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        if (!rawText) continue;

        const parsedJson = JSON.parse(rawText);
        const checked = tableExtractOutputSchema.safeParse(parsedJson);
        if (!checked.success) continue;

        const colCount = Math.max(1, checked.data.headers.length);
        const normalizedRows = checked.data.rows.map((r) =>
          Array.from({ length: colCount }, (_, idx) => String(r[idx] ?? ''))
        );

        const payload = {
          success: true,
          sheetName: checked.data.sheetName.slice(0, 31) || 'Extracted Table',
          headers: checked.data.headers,
          rows: normalizedRows,
          notes: checked.data.notes || '',
          dataSource: 'AI estimate',
          generatedAt: new Date().toISOString(),
          cached: false,
        };

        tableExtractCache.set(cacheKey, payload);
        if (sse) return sendSseDone(res, payload);
        return res.json(payload);
      } catch (err: any) {
        lastError = err;
        const msg = String(err?.message || err || '');
        if (/PERMISSION_DENIED|API_KEY_INVALID|403|401/i.test(msg)) {
          throw err;
        }
      }
    }

    if (lastError) throw lastError;
    if (sse) return sendSseError(res, 502, 'Gemini Vision could not parse a table from that image.');
    return res.status(502).json({ error: 'Gemini Vision could not parse a table from that image.' });
  } catch (err: any) {
    const msg = String(err?.message || err || '');
    if (/PERMISSION_DENIED|API_KEY_INVALID|403|401/i.test(msg)) {
      if (sse) return sendSseError(res, 403, 'Gemini API key check failed. Verify GEMINI_API_KEY in Settings > Secrets.');
      return res.status(403).json({
        error: 'Gemini API key check failed. Verify GEMINI_API_KEY in Settings > Secrets.',
      });
    }
    if (sse) return sendSseError(res, 502, 'Unable to extract spreadsheet table right now. Please try again.');
    return res.status(502).json({
      error: 'Unable to extract spreadsheet table right now. Please try again.',
    });
  }
}
