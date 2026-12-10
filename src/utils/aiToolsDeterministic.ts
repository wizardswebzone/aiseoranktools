import {
  countCharacters,
  countWords,
  enforceMaxTitleLength,
  generateSlug,
  measureDescriptionMetrics,
  measureTitleMetrics,
  validateJsonLdSyntax,
} from './seoDeterministic';

export const YOUTUBE_TAG_MAX_COUNT = 30;
export const YOUTUBE_TAG_MAX_CHARS = 500; // Strictly under 500 chars (< 500)
export const YOUTUBE_TITLE_MAX_COUNT = 10;
export const YOUTUBE_TITLE_MAX_CHARS = 69; // Strictly under 70 chars (< 70)
export const YOUTUBE_HASHTAG_MAX_COUNT = 15;
export const BLOG_TITLE_MAX_COUNT = 10;
export const META_DESC_COUNT = 5;
export const META_DESC_MIN_CHARS = 140;
export const META_DESC_MAX_CHARS = 155;
export const CLUSTER_MAX_KEYWORDS = 200;

export type SearchIntentLabel =
  | 'Informational'
  | 'Commercial'
  | 'Transactional'
  | 'Navigational';

export type BlogTitleStyle = 'how-to' | 'list' | 'question' | 'comparison';
export type QuestionGroupKey = 'who' | 'what' | 'why' | 'how' | 'can' | 'vs';

export interface YouTubeTagsNormalized {
  tags: string[];
  commaSeparated: string;
  totalChars: number;
  tagCount: number;
  maxTotalChars: number;
  wasTrimmed: boolean;
}

export interface YouTubeTitleItem {
  title: string;
  characters: number;
  keywordNearStart: boolean;
  wasTrimmed: boolean;
}

export interface YouTubeDescriptionMetrics {
  description: string;
  characters: number;
  words: number;
  lines: number;
  hashtagCount: number;
}

export interface YouTubeHashtagsNormalized {
  hashtags: string[];
  spaceSeparated: string;
  newlineSeparated: string;
  count: number;
}

export interface BlogTitleItem {
  title: string;
  style: BlogTitleStyle;
  characters: number;
  pixels: number;
}

export interface MetaDescriptionItem {
  description: string;
  characters: number;
  pixels: number;
  maxPixels: number;
  includesKeyword: boolean;
  withinRange: boolean;
  wasAdjusted: boolean;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface QuestionKeywordItem {
  question: string;
  group: QuestionGroupKey;
  intent: SearchIntentLabel;
}

export interface QuestionKeywordGroups {
  who: QuestionKeywordItem[];
  what: QuestionKeywordItem[];
  why: QuestionKeywordItem[];
  how: QuestionKeywordItem[];
  can: QuestionKeywordItem[];
  vs: QuestionKeywordItem[];
}

export interface ParsedClusterKeywords {
  keywords: string[];
  totalParsed: number;
  wasTruncated: boolean;
  truncatedCount: number;
}

export interface KeywordClusterEntry {
  clusterName: string;
  topic: string;
  primaryIntent: SearchIntentLabel;
  keywords: string[];
  targetPage: {
    title: string;
    slug: string;
    pageType: string;
  };
}

function cleanSingleLine(val: string): string {
  return String(val ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalize, deduplicate, cap at 30 tags, and enforce comma-separated length strictly under 500 characters.
 */
export function normalizeYouTubeTags(
  rawTags: string[],
  maxCount: number = YOUTUBE_TAG_MAX_COUNT,
  maxTotalChars: number = YOUTUBE_TAG_MAX_CHARS
): YouTubeTagsNormalized {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  let wasTrimmed = false;

  for (const raw of rawTags) {
    const tag = cleanSingleLine(raw)
      .replace(/^#+/, '')
      .replace(/^["']|["']$/g, '')
      .replace(/,+$/g, '')
      .trim();
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(tag);
  }

  if (cleaned.length > maxCount) {
    wasTrimmed = true;
  }
  const limited = cleaned.slice(0, maxCount);

  const selected: string[] = [];
  for (const tag of limited) {
    const candidate = selected.length === 0 ? tag : `${selected.join(', ')}, ${tag}`;
    if (countCharacters(candidate) < maxTotalChars && candidate.length < maxTotalChars) {
      selected.push(tag);
    } else {
      wasTrimmed = true;
    }
  }

  if (selected.length === 0 && limited.length > 0) {
    const truncated = Array.from(limited[0]).slice(0, Math.max(1, maxTotalChars - 1)).join('').trim();
    if (truncated) {
      selected.push(truncated);
      wasTrimmed = true;
    }
  }

  const commaSeparated = selected.join(', ');
  return {
    tags: selected,
    commaSeparated,
    totalChars: countCharacters(commaSeparated),
    tagCount: selected.length,
    maxTotalChars,
    wasTrimmed,
  };
}

/**
 * Enforce up to 10 YouTube titles strictly under 70 characters (<= 69 chars)
 * and measure keyword placement near the beginning.
 */
export function enforceYouTubeTitles(
  rawTitles: string[],
  mainKeyword: string = '',
  maxCount: number = YOUTUBE_TITLE_MAX_COUNT,
  maxChars: number = YOUTUBE_TITLE_MAX_CHARS
): { items: YouTubeTitleItem[]; overLimitRawCount: number } {
  const seen = new Set<string>();
  const items: YouTubeTitleItem[] = [];
  const cleanKw = cleanSingleLine(mainKeyword).toLowerCase();
  let overLimitRawCount = 0;

  for (const raw of rawTitles) {
    const initial = cleanSingleLine(raw).replace(/^["']|["']$/g, '');
    if (!initial) continue;

    const initialChars = countCharacters(initial);
    const exceeded = initialChars > maxChars;
    if (exceeded) {
      overLimitRawCount++;
    }

    const finalTitle = exceeded ? enforceMaxTitleLength(initial, maxChars) : initial;
    if (!finalTitle) continue;
    const key = finalTitle.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const kwIdx = cleanKw ? key.indexOf(cleanKw) : -1;
    const keywordNearStart = cleanKw ? kwIdx >= 0 && kwIdx <= 24 : false;

    items.push({
      title: finalTitle,
      characters: countCharacters(finalTitle),
      keywordNearStart,
      wasTrimmed: exceeded,
    });

    if (items.length >= maxCount) break;
  }

  return { items, overLimitRawCount };
}

/**
 * Measure exact deterministic counts on a generated YouTube video description.
 */
export function measureYouTubeDescription(rawDescription: string): YouTubeDescriptionMetrics {
  const description = String(rawDescription ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!description) {
    return {
      description: '',
      characters: 0,
      words: 0,
      lines: 0,
      hashtagCount: 0,
    };
  }

  const hashtags = description.match(/#[\p{L}\p{N}_]+/gu) || [];
  return {
    description,
    characters: countCharacters(description),
    words: countWords(description),
    lines: description.split('\n').length,
    hashtagCount: hashtags.length,
  };
}

/**
 * Normalize up to 15 YouTube hashtags with leading #, no spaces inside, and deduplication.
 */
export function normalizeYouTubeHashtags(
  rawHashtags: string[],
  maxCount: number = YOUTUBE_HASHTAG_MAX_COUNT
): YouTubeHashtagsNormalized {
  const seen = new Set<string>();
  const hashtags: string[] = [];

  for (const raw of rawHashtags) {
    const stripped = cleanSingleLine(raw).replace(/^#+/, '');
    if (!stripped) continue;

    // Join multi-word fragments cleanly into CamelCase/condensed hashtag without invalid chars
    const words = stripped
      .replace(/[^\p{L}\p{N}\s_]/gu, ' ')
      .trim()
      .split(/[\s_]+/)
      .filter(Boolean);

    if (words.length === 0) continue;
    const joined =
      words.length === 1
        ? words[0]
        : words.map((w, idx) => (idx === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1))).join('');
    const formatted = `#${joined}`;
    const key = formatted.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    hashtags.push(formatted);
    if (hashtags.length >= maxCount) break;
  }

  return {
    hashtags,
    spaceSeparated: hashtags.join(' '),
    newlineSeparated: hashtags.join('\n'),
    count: hashtags.length,
  };
}

const VALID_BLOG_STYLES = new Set<BlogTitleStyle>(['how-to', 'list', 'question', 'comparison']);

export function inferBlogTitleStyle(title: string, hint?: string): BlogTitleStyle {
  const normalizedHint = cleanSingleLine(hint || '').toLowerCase() as BlogTitleStyle;
  if (VALID_BLOG_STYLES.has(normalizedHint)) return normalizedHint;

  const lower = title.toLowerCase();
  if (/\bvs\b|versus|compared|comparison|alternative/i.test(lower)) return 'comparison';
  if (title.trim().endsWith('?') || /^(how|why|what|when|which|can|should|is|are|do)\b/i.test(lower)) {
    return lower.startsWith('how to ') ? 'how-to' : 'question';
  }
  if (/^\d+\s+|\bbest\b|\btop\s+\d+/i.test(lower)) return 'list';
  return 'how-to';
}

/**
 * Normalize and measure character & pixel lengths for generated blog titles.
 */
export function enforceBlogTitles(
  rawItems: Array<{ title: string; style?: string }>,
  maxCount: number = BLOG_TITLE_MAX_COUNT
): BlogTitleItem[] {
  const seen = new Set<string>();
  const out: BlogTitleItem[] = [];

  for (const raw of rawItems) {
    const title = cleanSingleLine(raw.title).replace(/^["']|["']$/g, '');
    if (!title) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const metrics = measureTitleMetrics(title);
    out.push({
      title,
      style: inferBlogTitleStyle(title, raw.style),
      characters: metrics.characters,
      pixels: metrics.pixels,
    });

    if (out.length >= maxCount) break;
  }

  return out;
}

/**
 * Deterministically adjust a meta description into 140–155 chars while preserving clean word boundaries.
 */
export function fitMetaDescriptionToRange(
  rawDesc: string,
  keyword: string = '',
  minChars: number = META_DESC_MIN_CHARS,
  maxChars: number = META_DESC_MAX_CHARS
): { text: string; wasAdjusted: boolean } {
  let text = cleanSingleLine(rawDesc).replace(/^["']|["']$/g, '');
  const cleanKw = cleanSingleLine(keyword);
  let wasAdjusted = false;

  if (!text) {
    text = cleanKw
      ? `Explore actionable strategies, practical examples, and proven tips for ${cleanKw} to improve visibility and attract qualified organic readers today.`
      : 'Explore actionable strategies, practical examples, and clear best practices designed to improve organic search visibility and reader engagement today.';
    wasAdjusted = true;
  }

  // Ensure keyword is present when supplied
  if (cleanKw && !text.toLowerCase().includes(cleanKw.toLowerCase())) {
    const prefix = `${cleanKw}: `;
    if (countCharacters(prefix + text) <= maxChars) {
      text = prefix + text;
    } else {
      text = `${text.replace(/[.!?]+$/, '')} for ${cleanKw}.`;
    }
    wasAdjusted = true;
  }

  const len = countCharacters(text);
  if (len > maxChars) {
    const trimmed = enforceMaxTitleLength(text, maxChars - 1);
    text = trimmed.endsWith('.') || trimmed.endsWith('!') || trimmed.endsWith('?') ? trimmed : `${trimmed}.`;
    wasAdjusted = true;
  }

  // Pad concisely if still shorter than minChars
  const suffixes = [
    ' Compare practical steps, real examples, and common mistakes to avoid today.',
    ' Learn actionable tips, workflows, and clear best practices right here.',
    ' Get step-by-step guidance built for readers.',
    ' Start optimizing today.',
  ];
  let suffixIdx = 0;
  while (countCharacters(text) < minChars && suffixIdx < suffixes.length) {
    const base = text.replace(/[.!?]+$/, '');
    const candidate = `${base}.${suffixes[suffixIdx]}`;
    if (countCharacters(candidate) <= maxChars) {
      text = candidate;
      wasAdjusted = true;
    } else {
      const remaining = maxChars - countCharacters(base) - 2;
      if (remaining > 12) {
        const extra = enforceMaxTitleLength(suffixes[suffixIdx], remaining);
        if (extra) {
          text = `${base}. ${extra}.`;
          wasAdjusted = true;
        }
      }
      break;
    }
    suffixIdx++;
  }

  // Final safety cap to <= maxChars
  if (countCharacters(text) > maxChars) {
    const cut = enforceMaxTitleLength(text, maxChars - 1);
    text = cut.endsWith('.') ? cut : `${cut}.`;
    wasAdjusted = true;
  }

  return { text, wasAdjusted };
}

/**
 * Measure and enforce 5 meta descriptions within 140–155 characters + pixel width via Arial 14px.
 */
export function enforceMetaDescriptions(
  rawDescriptions: string[],
  keyword: string = '',
  targetCount: number = META_DESC_COUNT,
  minChars: number = META_DESC_MIN_CHARS,
  maxChars: number = META_DESC_MAX_CHARS
): { items: MetaDescriptionItem[]; rawOutOfRangeCount: number } {
  const seen = new Set<string>();
  const items: MetaDescriptionItem[] = [];
  const cleanKw = cleanSingleLine(keyword).toLowerCase();
  let rawOutOfRangeCount = 0;

  for (const raw of rawDescriptions) {
    const cleanRaw = cleanSingleLine(raw).replace(/^["']|["']$/g, '');
    if (!cleanRaw) continue;

    const rawChars = countCharacters(cleanRaw);
    const hasKwRaw = !cleanKw || cleanRaw.toLowerCase().includes(cleanKw);
    if (rawChars < minChars || rawChars > maxChars || !hasKwRaw) {
      rawOutOfRangeCount++;
    }

    const fitted = fitMetaDescriptionToRange(cleanRaw, keyword, minChars, maxChars);
    const key = fitted.text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const metrics = measureDescriptionMetrics(fitted.text);
    const includesKeyword = !cleanKw || key.includes(cleanKw);
    const withinRange = metrics.characters >= minChars && metrics.characters <= maxChars;

    items.push({
      description: fitted.text,
      characters: metrics.characters,
      pixels: metrics.pixels,
      maxPixels: metrics.maxPixels,
      includesKeyword,
      withinRange,
      wasAdjusted: fitted.wasAdjusted,
    });

    if (items.length >= targetCount) break;
  }

  return { items, rawOutOfRangeCount };
}

/**
 * Build and validate a Schema.org FAQPage JSON-LD object from a list of FAQs.
 */
export function buildFaqPageSchemaFromItems(faqs: FaqItem[]): {
  jsonLd: Record<string, unknown>;
  prettyJson: string;
  scriptTag: string;
  isValid: boolean;
} {
  const cleanFaqs = faqs
    .map((f) => ({
      question: cleanSingleLine(f.question),
      answer: cleanSingleLine(f.answer),
    }))
    .filter((f) => f.question.length > 0 && f.answer.length > 0);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: cleanFaqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer,
      },
    })),
  };

  const prettyJson = JSON.stringify(jsonLd, null, 2);
  const scriptTag = `<script type="application/ld+json">\n${prettyJson}\n</script>`;
  const validation = validateJsonLdSyntax(jsonLd);

  return {
    jsonLd,
    prettyJson,
    scriptTag,
    isValid: validation.valid,
  };
}

const VALID_QUESTION_GROUPS = new Set<QuestionGroupKey>(['who', 'what', 'why', 'how', 'can', 'vs']);

export function classifyQuestionGroup(question: string, hint?: string): QuestionGroupKey {
  const lower = cleanSingleLine(question).toLowerCase();
  if (/\bvs\.?\b|\bversus\b|\bor\b.*\bbetter\b/i.test(lower)) return 'vs';
  if (/^(who|whom|whose)\b/i.test(lower)) return 'who';
  if (/^(what|which)\b/i.test(lower)) return 'what';
  if (/^why\b/i.test(lower)) return 'why';
  if (/^how\b/i.test(lower)) return 'how';
  if (/^(can|could|should|do|does|is|are|will)\b/i.test(lower)) return 'can';

  const normalizedHint = cleanSingleLine(hint || '').toLowerCase() as QuestionGroupKey;
  if (VALID_QUESTION_GROUPS.has(normalizedHint)) return normalizedHint;
  return 'what';
}

const VALID_INTENTS = new Set<SearchIntentLabel>([
  'Informational',
  'Commercial',
  'Transactional',
  'Navigational',
]);

export function normalizeIntentLabel(raw: string | undefined): SearchIntentLabel {
  const cleaned = cleanSingleLine(raw || '');
  const match = Array.from(VALID_INTENTS).find(
    (v) => v.toLowerCase() === cleaned.toLowerCase()
  );
  return match || 'Informational';
}

export function groupQuestionKeywords(
  items: Array<{ question: string; group?: string; intent?: string }>
): { groups: QuestionKeywordGroups; totalQuestions: number } {
  const groups: QuestionKeywordGroups = {
    who: [],
    what: [],
    why: [],
    how: [],
    can: [],
    vs: [],
  };
  const seen = new Set<string>();

  for (const raw of items) {
    const qText = cleanSingleLine(raw.question);
    if (!qText) continue;
    const key = qText.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const group = classifyQuestionGroup(qText, raw.group);
    const intent = normalizeIntentLabel(raw.intent);
    groups[group].push({
      question: qText,
      group,
      intent,
    });
  }

  const totalQuestions =
    groups.who.length +
    groups.what.length +
    groups.why.length +
    groups.how.length +
    groups.can.length +
    groups.vs.length;

  return { groups, totalQuestions };
}

/**
 * Parse newline- or comma-separated keywords, deduplicate case-insensitively, and cap strictly at 200.
 */
export function parseClusterKeywordsInput(
  rawText: string,
  maxKeywords: number = CLUSTER_MAX_KEYWORDS
): ParsedClusterKeywords {
  if (!rawText || !rawText.trim()) {
    return {
      keywords: [],
      totalParsed: 0,
      wasTruncated: false,
      truncatedCount: 0,
    };
  }

  const tokens = rawText
    .split(/[\r\n,]+/)
    .map((item) => cleanSingleLine(item))
    .filter(Boolean);

  const seen = new Set<string>();
  const unique: string[] = [];

  for (const kw of tokens) {
    const key = kw.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(kw);
  }

  const totalParsed = unique.length;
  const wasTruncated = totalParsed > maxKeywords;
  const keywords = unique.slice(0, maxKeywords);

  return {
    keywords,
    totalParsed,
    wasTruncated,
    truncatedCount: wasTruncated ? totalParsed - maxKeywords : 0,
  };
}

/**
 * Validate and normalize keyword clusters, guaranteeing valid slugs, intents,
 * zero duplicate keyword assignments, and ensuring all input keywords belong to a cluster.
 */
export function normalizeKeywordClusters(
  rawClusters: Array<{
    clusterName: string;
    topic?: string;
    primaryIntent?: string;
    keywords: string[];
    targetPage?: { title?: string; slug?: string; pageType?: string };
  }>,
  allowedKeywords: string[]
): KeywordClusterEntry[] {
  const allowedByLower = new Map<string, string>();
  for (const kw of allowedKeywords) {
    allowedByLower.set(kw.toLowerCase(), kw);
  }

  const assigned = new Set<string>();
  const clusters: KeywordClusterEntry[] = [];

  for (const raw of rawClusters) {
    const clusterName = cleanSingleLine(raw.clusterName) || 'General Topic';
    const topic = cleanSingleLine(raw.topic || clusterName) || clusterName;
    const primaryIntent = normalizeIntentLabel(raw.primaryIntent);

    const clusterKeywords: string[] = [];
    for (const candidate of raw.keywords || []) {
      const cleanCand = cleanSingleLine(candidate);
      if (!cleanCand) continue;
      const lower = cleanCand.toLowerCase();
      if (assigned.has(lower)) continue;
      if (allowedByLower.size > 0 && !allowedByLower.has(lower)) continue;
      assigned.add(lower);
      clusterKeywords.push(allowedByLower.get(lower) || cleanCand);
    }

    if (clusterKeywords.length === 0) continue;

    const rawPageTitle = cleanSingleLine(raw.targetPage?.title || '');
    const title = rawPageTitle || `${clusterName}: Complete Guide`;
    const slugSource = cleanSingleLine(raw.targetPage?.slug || '') || title;
    const slug = `/${generateSlug(slugSource).replace(/^\/+/, '') || 'seo-topic'}`;
    const pageType =
      cleanSingleLine(raw.targetPage?.pageType || '') ||
      (primaryIntent === 'Commercial'
        ? 'Comparison / Roundup Page'
        : primaryIntent === 'Transactional'
        ? 'Landing / Product Page'
        : primaryIntent === 'Navigational'
        ? 'Hub / Brand Resource Page'
        : 'Pillar Guide / How-To Article');

    clusters.push({
      clusterName,
      topic,
      primaryIntent,
      keywords: clusterKeywords,
      targetPage: {
        title,
        slug,
        pageType,
      },
    });
  }

  // Assign any unclustered input keywords to an "Additional Related Queries" cluster so 0 keywords are silently dropped
  const unclustered = allowedKeywords.filter((kw) => !assigned.has(kw.toLowerCase()));
  if (unclustered.length > 0) {
    const firstKw = unclustered[0];
    clusters.push({
      clusterName: 'Additional Search Queries',
      topic: 'Supporting Subtopics',
      primaryIntent: 'Informational',
      keywords: unclustered,
      targetPage: {
        title: `${firstKw.charAt(0).toUpperCase() + firstKw.slice(1)} Guide & FAQ`,
        slug: `/${generateSlug(firstKw) || 'supporting-topics'}`,
        pageType: 'Supporting FAQ / Resource Page',
      },
    });
  }

  return clusters;
}
