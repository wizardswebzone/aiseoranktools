import { z } from 'zod';
import { Type, type Schema } from '@google/genai';
import { sanitizeOutputText } from './security/validation';

const CONTROL_CHARS_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;
const HTML_ANGLE_RE = /[<>]/;

const optionalTurnstileToken = z
  .string()
  .trim()
  .max(4096)
  .regex(/^[A-Za-z0-9._\-]*$/, 'Invalid verification token format.')
  .optional();

function requiredWritingText(minLen: number, maxLen: number, label: string) {
  return z
    .string({ message: `${label} is required.` })
    .transform((v) => v.replace(CONTROL_CHARS_RE, '').trim())
    .refine((v) => !HTML_ANGLE_RE.test(v), {
      message: `${label} cannot contain HTML angle brackets (< or >).`,
    })
    .refine((v) => v.length >= minLen && v.length <= maxLen, {
      message: `${label} must be between ${minLen} and ${maxLen} characters.`,
    });
}

function optionalWritingText(maxLen: number, label: string, fallback = '') {
  return z
    .string()
    .transform((v) => v.replace(CONTROL_CHARS_RE, '').trim())
    .refine((v) => !HTML_ANGLE_RE.test(v), {
      message: `${label} cannot contain HTML angle brackets (< or >).`,
    })
    .refine((v) => v.length <= maxLen, {
      message: `${label} must be ${maxLen} characters or fewer.`,
    })
    .optional()
    .default(fallback);
}

const cleanAiText = (max = 25000) =>
  z.string().transform((s) => sanitizeOutputText(s).slice(0, max));

// --- Request Input Schemas ---

export const contentDetectorInputSchema = z.object({
  text: requiredWritingText(40, 12000, 'Text to analyze'),
  regenerate: z.boolean().optional().default(false),
  turnstileToken: optionalTurnstileToken,
});

export const aiHumanizerInputSchema = z.object({
  text: requiredWritingText(20, 10000, 'Text to humanize'),
  tone: z
    .enum(['Conversational', 'Editorial', 'Academic', 'Business Casual', 'Storytelling'])
    .optional()
    .default('Conversational'),
  strength: z
    .enum(['Light Polish', 'Balanced', 'Deep Rewrite'])
    .optional()
    .default('Balanced'),
  regenerate: z.boolean().optional().default(false),
  turnstileToken: optionalTurnstileToken,
});

export const paraphraseInputSchema = z.object({
  text: requiredWritingText(15, 10000, 'Text to paraphrase'),
  mode: z
    .enum(['Standard', 'Fluency', 'Formal', 'Simple', 'Creative', 'Concise'])
    .optional()
    .default('Standard'),
  intensity: z
    .enum(['Conservative', 'Balanced', 'Expressive'])
    .optional()
    .default('Balanced'),
  regenerate: z.boolean().optional().default(false),
  turnstileToken: optionalTurnstileToken,
});

export const grammarCheckInputSchema = z.object({
  text: requiredWritingText(10, 10000, 'Text to check'),
  dialect: z
    .enum(['American English (US)', 'British English (UK)', 'International'])
    .optional()
    .default('American English (US)'),
  regenerate: z.boolean().optional().default(false),
  turnstileToken: optionalTurnstileToken,
});

export const summarizeInputSchema = z.object({
  text: requiredWritingText(40, 15000, 'Text to summarize'),
  format: z
    .enum(['Bullets', 'Paragraph', 'Both'])
    .optional()
    .default('Both'),
  length: z
    .enum(['Short', 'Medium', 'Detailed'])
    .optional()
    .default('Medium'),
  regenerate: z.boolean().optional().default(false),
  turnstileToken: optionalTurnstileToken,
});

export const articleRewriteInputSchema = z.object({
  articleText: requiredWritingText(40, 15000, 'Article text'),
  targetKeyword: optionalWritingText(80, 'Target keyword'),
  tone: z
    .enum(['Informative SEO', 'Authoritative', 'Conversational Blog', 'Technical Tutorial'])
    .optional()
    .default('Informative SEO'),
  regenerate: z.boolean().optional().default(false),
  turnstileToken: optionalTurnstileToken,
});

export const essayWriteInputSchema = z.object({
  topic: requiredWritingText(5, 400, 'Essay topic or prompt'),
  essayType: z
    .enum(['Argumentative', 'Expository', 'Persuasive', 'Analytical', 'Compare & Contrast', 'Narrative'])
    .optional()
    .default('Argumentative'),
  academicLevel: z
    .enum(['High School', 'Undergraduate', 'Graduate / Professional'])
    .optional()
    .default('Undergraduate'),
  targetLength: z
    .enum(['Short', 'Medium', 'Long'])
    .optional()
    .default('Medium'),
  regenerate: z.boolean().optional().default(false),
  turnstileToken: optionalTurnstileToken,
});

// --- Gemini Response Schemas ---

export const GEMINI_CONTENT_DETECTOR_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    aiProbability: {
      type: Type.INTEGER,
      description: 'Estimated likelihood from 0 to 100 that the passage exhibits typical AI-generated writing patterns.',
    },
    summary: { type: Type.STRING },
    signals: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    sentences: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          text: { type: Type.STRING },
          classification: {
            type: Type.STRING,
            enum: ['ai-pattern', 'mixed', 'human-like'],
          },
          reason: { type: Type.STRING },
        },
        required: ['text', 'classification', 'reason'],
      },
    },
  },
  required: ['aiProbability', 'summary', 'signals', 'sentences'],
};

export const GEMINI_AI_HUMANIZER_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    humanizedText: { type: Type.STRING },
    improvementsApplied: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['humanizedText', 'improvementsApplied'],
};

export const GEMINI_PARAPHRASE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    paraphrasedText: { type: Type.STRING },
    alternateVersion: { type: Type.STRING },
    keyChanges: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['paraphrasedText', 'alternateVersion', 'keyChanges'],
};

export const GEMINI_GRAMMAR_CHECK_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    correctedText: { type: Type.STRING },
    issues: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          original: { type: Type.STRING },
          suggestion: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: ['Grammar', 'Spelling', 'Punctuation', 'Clarity', 'Style'],
          },
          explanation: { type: Type.STRING },
        },
        required: ['original', 'suggestion', 'category', 'explanation'],
      },
    },
  },
  required: ['correctedText', 'issues'],
};

export const GEMINI_SUMMARIZE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    tldr: { type: Type.STRING },
    paragraphSummary: { type: Type.STRING },
    keyBullets: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['tldr', 'paragraphSummary', 'keyBullets'],
};

export const GEMINI_ARTICLE_REWRITE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    suggestedTitle: { type: Type.STRING },
    rewrittenArticle: { type: Type.STRING },
    structuralNotes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['suggestedTitle', 'rewrittenArticle', 'structuralNotes'],
};

export const GEMINI_ESSAY_WRITE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    essayTitle: { type: Type.STRING },
    thesisStatement: { type: Type.STRING },
    sections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          heading: { type: Type.STRING },
          content: { type: Type.STRING },
        },
        required: ['heading', 'content'],
      },
    },
    outlineTakeaways: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['essayTitle', 'thesisStatement', 'sections', 'outlineTakeaways'],
};

// --- Output Validation Schemas ---

export const contentDetectorOutputSchema = z.object({
  aiProbability: z.number().min(0).max(100),
  summary: cleanAiText(1500),
  signals: z.array(cleanAiText(240)).min(1).max(10),
  sentences: z
    .array(
      z.object({
        text: cleanAiText(1000),
        classification: z.enum(['ai-pattern', 'mixed', 'human-like']),
        reason: cleanAiText(300),
      })
    )
    .max(50),
});

export const aiHumanizerOutputSchema = z.object({
  humanizedText: cleanAiText(18000),
  improvementsApplied: z.array(cleanAiText(280)).min(1).max(10),
});

export const paraphraseOutputSchema = z.object({
  paraphrasedText: cleanAiText(18000),
  alternateVersion: cleanAiText(18000),
  keyChanges: z.array(cleanAiText(280)).min(1).max(10),
});

export const grammarCheckOutputSchema = z.object({
  correctedText: cleanAiText(18000),
  issues: z
    .array(
      z.object({
        original: cleanAiText(300),
        suggestion: cleanAiText(300),
        category: z.enum(['Grammar', 'Spelling', 'Punctuation', 'Clarity', 'Style']),
        explanation: cleanAiText(400),
      })
    )
    .max(50),
});

export const summarizeOutputSchema = z.object({
  tldr: cleanAiText(600),
  paragraphSummary: cleanAiText(6000),
  keyBullets: z.array(cleanAiText(500)).min(1).max(12),
});

export const articleRewriteOutputSchema = z.object({
  suggestedTitle: cleanAiText(160),
  rewrittenArticle: cleanAiText(24000),
  structuralNotes: z.array(cleanAiText(300)).min(1).max(10),
});

export const essayWriteOutputSchema = z.object({
  essayTitle: cleanAiText(180),
  thesisStatement: cleanAiText(700),
  sections: z
    .array(
      z.object({
        heading: cleanAiText(160),
        content: cleanAiText(6000),
      })
    )
    .min(3)
    .max(10),
  outlineTakeaways: z.array(cleanAiText(300)).min(1).max(8),
});
