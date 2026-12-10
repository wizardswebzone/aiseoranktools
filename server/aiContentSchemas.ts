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

function requiredText(minLen: number, maxLen: number, label: string) {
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

function optionalText(maxLen: number, label: string, fallback = '') {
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

const cleanAiStr = (max = 500) =>
  z.string().transform((s) => sanitizeOutputText(s).slice(0, max));

// --- Request Input Schemas ---

export const youtubeTagsInputSchema = z.object({
  topic: requiredText(2, 140, 'Video title or topic'),
  keywords: optionalText(160, 'Main keyword'),
  regenerate: z.boolean().optional().default(false),
  turnstileToken: optionalTurnstileToken,
});

export const youtubeTitlesInputSchema = z.object({
  topic: requiredText(2, 140, 'Video topic'),
  keyword: requiredText(2, 80, 'Main keyword'),
  regenerate: z.boolean().optional().default(false),
  turnstileToken: optionalTurnstileToken,
});

export const youtubeDescriptionInputSchema = z.object({
  title: requiredText(2, 160, 'Video title'),
  topic: optionalText(400, 'Video summary or key takeaways'),
  keyword: optionalText(80, 'Main keyword'),
  chaptersCount: z.number().int().min(3).max(12).optional().default(5),
  regenerate: z.boolean().optional().default(false),
  turnstileToken: optionalTurnstileToken,
});

export const youtubeHashtagsInputSchema = z.object({
  topic: requiredText(2, 140, 'Video topic or title'),
  niche: optionalText(80, 'Channel niche'),
  regenerate: z.boolean().optional().default(false),
  turnstileToken: optionalTurnstileToken,
});

export const blogTitlesInputSchema = z.object({
  topic: requiredText(2, 160, 'Blog topic'),
  keyword: optionalText(80, 'Primary keyword'),
  audience: optionalText(80, 'Target audience'),
  regenerate: z.boolean().optional().default(false),
  turnstileToken: optionalTurnstileToken,
});

export const metaDescriptionsInputSchema = z.object({
  topic: requiredText(2, 220, 'Page topic or summary'),
  keyword: requiredText(2, 80, 'Target keyword'),
  pageType: optionalText(60, 'Page type', 'Guide / Article'),
  regenerate: z.boolean().optional().default(false),
  turnstileToken: optionalTurnstileToken,
});

export const faqGenerateInputSchema = z.object({
  topic: requiredText(2, 200, 'Topic or product'),
  audience: optionalText(100, 'Audience'),
  count: z.number().int().min(3).max(12).optional().default(6),
  regenerate: z.boolean().optional().default(false),
  turnstileToken: optionalTurnstileToken,
});

export const questionKeywordsInputSchema = z.object({
  seedKeyword: requiredText(2, 100, 'Seed keyword'),
  audience: optionalText(80, 'Audience or market'),
  regenerate: z.boolean().optional().default(false),
  turnstileToken: optionalTurnstileToken,
});

export const keywordClusterInputSchema = z.object({
  keywordsText: z
    .string({ message: 'Please paste at least 2 keywords to cluster.' })
    .transform((v) => v.replace(CONTROL_CHARS_RE, '').trim())
    .refine((v) => !HTML_ANGLE_RE.test(v), {
      message: 'Keywords cannot contain HTML angle brackets (< or >).',
    })
    .refine((v) => v.length >= 3 && v.length <= 25000, {
      message: 'Keywords input must be between 3 and 25,000 characters.',
    }),
  regenerate: z.boolean().optional().default(false),
  turnstileToken: optionalTurnstileToken,
});

// --- Gemini @google/genai Response Schemas ---

export const GEMINI_YT_TAGS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    tags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Up to 30 concise comma-ready YouTube video tags without # symbols.',
    },
  },
  required: ['tags'],
};

export const GEMINI_YT_TITLES_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    titles: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Exactly 10 clickable YouTube video titles under 68 characters with the main keyword near the start.',
    },
  },
  required: ['titles'],
};

export const GEMINI_YT_DESCRIPTION_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    hook: { type: Type.STRING },
    summary: { type: Type.STRING },
    timestamps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          time: { type: Type.STRING },
          label: { type: Type.STRING },
        },
        required: ['time', 'label'],
      },
    },
    linksSection: { type: Type.ARRAY, items: { type: Type.STRING } },
    hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ['hook', 'summary', 'timestamps', 'linksSection', 'hashtags'],
};

export const GEMINI_YT_HASHTAGS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    hashtags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '15 relevant YouTube hashtags starting with # without spaces.',
    },
  },
  required: ['hashtags'],
};

export const GEMINI_BLOG_TITLES_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    titles: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          style: {
            type: Type.STRING,
            enum: ['how-to', 'list', 'question', 'comparison'],
          },
        },
        required: ['title', 'style'],
      },
    },
  },
  required: ['titles'],
};

export const GEMINI_META_DESCRIPTIONS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    descriptions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Exactly 5 SEO meta descriptions strictly between 140 and 155 characters including the target keyword.',
    },
  },
  required: ['descriptions'],
};

export const GEMINI_FAQ_GEN_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    faqs: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          answer: { type: Type.STRING },
        },
        required: ['question', 'answer'],
      },
    },
  },
  required: ['faqs'],
};

export const GEMINI_QUESTION_KW_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          group: {
            type: Type.STRING,
            enum: ['who', 'what', 'why', 'how', 'can', 'vs'],
          },
          intent: {
            type: Type.STRING,
            enum: ['Informational', 'Commercial', 'Transactional', 'Navigational'],
          },
        },
        required: ['question', 'group', 'intent'],
      },
    },
  },
  required: ['questions'],
};

export const GEMINI_KEYWORD_CLUSTER_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    clusters: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          clusterName: { type: Type.STRING },
          topic: { type: Type.STRING },
          primaryIntent: {
            type: Type.STRING,
            enum: ['Informational', 'Commercial', 'Transactional', 'Navigational'],
          },
          keywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          targetPage: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              slug: { type: Type.STRING },
              pageType: { type: Type.STRING },
            },
            required: ['title', 'slug', 'pageType'],
          },
        },
        required: ['clusterName', 'topic', 'primaryIntent', 'keywords', 'targetPage'],
      },
    },
  },
  required: ['clusters'],
};

// --- Zod Response Output Validation Schemas ---

export const ytTagsOutputSchema = z.object({
  tags: z.array(cleanAiStr(80)).min(3).max(40),
});

export const ytTitlesOutputSchema = z.object({
  titles: z.array(cleanAiStr(140)).min(3).max(15),
});

export const ytDescriptionOutputSchema = z.object({
  hook: cleanAiStr(500),
  summary: cleanAiStr(1200),
  timestamps: z
    .array(
      z.object({
        time: cleanAiStr(20),
        label: cleanAiStr(120),
      })
    )
    .min(2)
    .max(15),
  linksSection: z.array(cleanAiStr(160)).min(1).max(8),
  hashtags: z.array(cleanAiStr(60)).min(2).max(15),
});

export const ytHashtagsOutputSchema = z.object({
  hashtags: z.array(cleanAiStr(60)).min(3).max(20),
});

export const blogTitlesOutputSchema = z.object({
  titles: z
    .array(
      z.object({
        title: cleanAiStr(160),
        style: z.enum(['how-to', 'list', 'question', 'comparison']),
      })
    )
    .min(4)
    .max(15),
});

export const metaDescriptionsOutputSchema = z.object({
  descriptions: z.array(cleanAiStr(240)).min(3).max(8),
});

export const faqGenOutputSchema = z.object({
  faqs: z
    .array(
      z.object({
        question: cleanAiStr(240),
        answer: cleanAiStr(900),
      })
    )
    .min(2)
    .max(15),
});

export const questionKwOutputSchema = z.object({
  questions: z
    .array(
      z.object({
        question: cleanAiStr(200),
        group: z.enum(['who', 'what', 'why', 'how', 'can', 'vs']),
        intent: z.enum(['Informational', 'Commercial', 'Transactional', 'Navigational']),
      })
    )
    .min(6)
    .max(36),
});

export const keywordClusterOutputSchema = z.object({
  clusters: z
    .array(
      z.object({
        clusterName: cleanAiStr(120),
        topic: cleanAiStr(120),
        primaryIntent: z.enum(['Informational', 'Commercial', 'Transactional', 'Navigational']),
        keywords: z.array(cleanAiStr(160)).min(1).max(200),
        targetPage: z.object({
          title: cleanAiStr(140),
          slug: cleanAiStr(120),
          pageType: cleanAiStr(80),
        }),
      })
    )
    .min(1)
    .max(60),
});
