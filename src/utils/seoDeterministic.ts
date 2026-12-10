/**
 * Deterministic SEO calculation engine (plain TypeScript — zero AI dependencies).
 * Works identically in browser (DOM Canvas) and Node.js / Vitest environments.
 */

import { BRAND_NAME } from '../config';
import {
  countCharacters,
  countCharactersNoSpaces,
  tokenizeWords,
  countWords,
} from './serpMetrics';

export {
  SERP_TITLE_MAX_CHARS,
  SERP_TITLE_MAX_PX,
  SERP_TITLE_FONT,
  SERP_DESC_MAX_CHARS,
  SERP_DESC_MAX_PX,
  SERP_DESC_FONT,
  estimateArialWidthPx,
  measureTextPixels,
  measureTitleMetrics,
  measureDescriptionMetrics,
  enforceMaxTitleLength,
  countCharacters,
  countCharactersNoSpaces,
  tokenizeWords,
  countWords,
  generateSlug,
  escapeCsvCell,
  buildCsv,
  downloadCsvFile,
  type TextMeasureFn,
  type SerpLengthMetrics,
} from './serpMetrics';

/**
 * Keyword Density & Content Audit Metrics
 */
const ENGLISH_STOP_WORDS = new Set([
  'the', 'and', 'a', 'to', 'of', 'in', 'is', 'that', 'it', 'for', 'as', 'with', 'was', 'on', 'at',
  'by', 'this', 'an', 'be', 'or', 'from', 'are', 'your', 'you', 'can', 'will', 'not', 'have', 'has',
  'more', 'when', 'how', 'what', 'which', 'their', 'about', 'into', 'than', 'they', 'we', 'our',
]);

export function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface KeywordDensityEntry {
  word: string;
  count: number;
  percentage: number;
}

export interface TargetKeywordDensity {
  keyword: string;
  count: number;
  percentage: number;
  status: 'optimal' | 'over_optimized' | 'low' | 'absent';
  isOptimal: boolean;
  isOverOptimized: boolean;
}

export interface HeadingItem {
  level: 1 | 2 | 3 | 4 | 5 | 6;
  tag: 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6';
  text: string;
  source: 'markdown' | 'html';
}

export interface HeadingStructureResult {
  h1Count: number;
  h2Count: number;
  h3Count: number;
  h4Count: number;
  h5Count: number;
  h6Count: number;
  totalHeadings: number;
  headings: HeadingItem[];
  issues: string[];
  isValidHierarchy: boolean;
}

/**
 * Parse both Markdown (#, ##, ###...) and HTML (<h1>..<h6>) headings and inspect hierarchy.
 */
export function analyzeHeadingStructure(text: string): HeadingStructureResult {
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  const headings: HeadingItem[] = [];

  if (!text || !text.trim()) {
    return {
      h1Count: 0,
      h2Count: 0,
      h3Count: 0,
      h4Count: 0,
      h5Count: 0,
      h6Count: 0,
      totalHeadings: 0,
      headings: [],
      issues: [],
      isValidHierarchy: true,
    };
  }

  // Strip fenced code blocks before parsing Markdown headings
  const withoutCodeBlocks = text.replace(/```[\s\S]*?```/g, '');
  const lines = withoutCodeBlocks.split(/\r?\n/);

  for (const line of lines) {
    const mdMatch = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*$/);
    if (mdMatch) {
      const level = mdMatch[1].length as 1 | 2 | 3 | 4 | 5 | 6;
      const cleanText = mdMatch[2].replace(/<[^>]+>/g, '').trim();
      if (cleanText) {
        counts[level]++;
        headings.push({
          level,
          tag: `H${level}` as HeadingItem['tag'],
          text: cleanText,
          source: 'markdown',
        });
      }
      continue;
    }

    // Check inline HTML headings on this line
    const htmlRegex = /<h([1-6])(?:\s[^>]*)?>([\s\S]*?)<\/h\1>/gi;
    let htmlMatch: RegExpExecArray | null;
    while ((htmlMatch = htmlRegex.exec(line)) !== null) {
      const level = Number(htmlMatch[1]) as 1 | 2 | 3 | 4 | 5 | 6;
      const cleanText = htmlMatch[2].replace(/<[^>]+>/g, '').trim();
      if (cleanText) {
        counts[level]++;
        headings.push({
          level,
          tag: `H${level}` as HeadingItem['tag'],
          text: cleanText,
          source: 'html',
        });
      }
    }
  }

  const issues: string[] = [];
  if (headings.length > 0 && counts[1] === 0) {
    issues.push('Subheadings detected without an H1 heading.');
  }
  if (counts[1] > 1) {
    issues.push(`Multiple H1 headings detected (${counts[1]}). Use a single H1 per page.`);
  }
  for (let i = 1; i < headings.length; i++) {
    const prev = headings[i - 1].level;
    const curr = headings[i].level;
    if (curr - prev > 1) {
      issues.push(`Skipped heading level: ${headings[i - 1].tag} followed directly by ${headings[i].tag}.`);
    }
  }

  return {
    h1Count: counts[1],
    h2Count: counts[2],
    h3Count: counts[3],
    h4Count: counts[4],
    h5Count: counts[5],
    h6Count: counts[6],
    totalHeadings: headings.length,
    headings,
    issues,
    isValidHierarchy: issues.length === 0,
  };
}

/**
 * Compute deterministic keyword density (both top single terms and exact/multi-word target phrase).
 */
export function analyzeKeywordDensity(
  text: string,
  targetKeyword: string = '',
  topN: number = 8
): {
  totalWords: number;
  topWords: KeywordDensityEntry[];
  target: TargetKeywordDensity | null;
} {
  const words = tokenizeWords(text);
  const totalWords = words.length;

  if (totalWords === 0) {
    return {
      totalWords: 0,
      topWords: [],
      target: targetKeyword.trim()
        ? {
            keyword: targetKeyword.trim(),
            count: 0,
            percentage: 0,
            status: 'absent',
            isOptimal: false,
            isOverOptimized: false,
          }
        : null,
    };
  }

  const frequencyMap: Record<string, number> = {};
  for (const w of words) {
    const lower = w.toLowerCase();
    const charLen = countCharacters(lower);
    if (charLen > 2 && !ENGLISH_STOP_WORDS.has(lower)) {
      frequencyMap[lower] = (frequencyMap[lower] || 0) + 1;
    }
  }

  const topWords = Object.entries(frequencyMap)
    .map(([word, count]) => ({
      word,
      count,
      percentage: Number(((count / totalWords) * 100).toFixed(2)),
    }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
    .slice(0, topN);

  const cleanTarget = targetKeyword.trim();
  if (!cleanTarget) {
    return { totalWords, topWords, target: null };
  }

  // Tokenize target phrase; fall back to literal match for punctuation/emoji queries (e.g. "c++")
  const targetTokens = tokenizeWords(cleanTarget).map((t) => t.toLowerCase());
  const normalizedWords = words.map((w) => w.toLowerCase());
  let count = 0;

  if (targetTokens.length > 0 && /^[\p{L}\p{N}\s'’-]+$/u.test(cleanTarget)) {
    const phraseLen = targetTokens.length;
    for (let i = 0; i <= normalizedWords.length - phraseLen; i++) {
      let matched = true;
      for (let j = 0; j < phraseLen; j++) {
        if (normalizedWords[i + j] !== targetTokens[j]) {
          matched = false;
          break;
        }
      }
      if (matched) {
        count++;
        i += phraseLen - 1; // Non-overlapping phrase count
      }
    }
  } else {
    const regex = new RegExp(`(?<!\\p{L}|\\p{N})${escapeRegex(cleanTarget)}(?!\\p{L}|\\p{N})`, 'giu');
    const matches = text.match(regex);
    count = matches ? matches.length : 0;
  }

  const phraseWordMultiplier = Math.max(1, targetTokens.length || 1);
  const percentage = Number((((count * phraseWordMultiplier) / totalWords) * 100).toFixed(2));
  const isOverOptimized = percentage > 3.0;
  const isOptimal = percentage >= 1.0 && percentage <= 2.8;
  const status: TargetKeywordDensity['status'] =
    count === 0
      ? 'absent'
      : isOverOptimized
      ? 'over_optimized'
      : isOptimal
      ? 'optimal'
      : 'low';

  return {
    totalWords,
    topWords,
    target: {
      keyword: cleanTarget,
      count,
      percentage,
      status,
      isOptimal,
      isOverOptimized,
    },
  };
}

/**
 * Full deterministic content audit metrics (words, chars, reading time, Flesch score, headings, density).
 */
export function computeContentAudit(text: string, targetKeyword: string = '') {
  const rawText = (text || '').trim();
  const headingAnalysis = analyzeHeadingStructure(text || '');

  if (!rawText) {
    return {
      words: 0,
      characters: 0,
      charactersNoSpaces: 0,
      paragraphs: 0,
      sentences: 0,
      readingTimeMinutes: 0,
      fleschScore: 0,
      fleschGrade: 'N/A',
      keywordDensity: [],
      targetKeywordStats: targetKeyword.trim()
        ? {
            keyword: targetKeyword.trim(),
            count: 0,
            percentage: 0,
            status: 'absent' as const,
            isOptimal: false,
            isOverOptimized: false,
          }
        : null,
      h1Count: 0,
      h2Count: 0,
      h3Count: 0,
      headingAnalysis,
    };
  }

  const wordsArray = tokenizeWords(rawText);
  const totalWords = wordsArray.length;
  const characters = countCharacters(rawText);
  const charactersNoSpaces = countCharactersNoSpaces(rawText);
  const paragraphs = rawText.split(/\n+/).filter((p) => p.trim().length > 0).length;
  const sentences = Math.max(1, (rawText.match(/[.!?。！？]+(?:\s|$)/g) || []).length);
  const readingTimeMinutes = totalWords > 0 ? Math.ceil(totalWords / 238) : 0;

  let syllables = 0;
  for (const w of wordsArray) {
    const word = w.toLowerCase();
    const len = countCharacters(word);
    if (len <= 3) {
      syllables += 1;
      continue;
    }
    const match = word.replace(/(?:[^laeiouy]|ed|es|e)$/, '').match(/[aeiouy]{1,2}/g);
    syllables += match ? match.length : 1;
  }

  let flesch =
    totalWords > 0
      ? 206.835 - 1.015 * (totalWords / sentences) - 84.6 * (syllables / totalWords)
      : 0;
  flesch = Math.max(0, Math.min(100, Math.round(flesch)));

  let fleschGrade = 'Standard (8th-9th Grade)';
  if (flesch >= 90) fleschGrade = 'Very Easy (5th Grade)';
  else if (flesch >= 80) fleschGrade = 'Easy (6th Grade)';
  else if (flesch >= 70) fleschGrade = 'Fairly Easy (7th Grade)';
  else if (flesch >= 60) fleschGrade = 'Standard (8th-9th Grade)';
  else if (flesch >= 50) fleschGrade = 'Fairly Difficult (High School)';
  else if (flesch >= 30) fleschGrade = 'Difficult (College)';
  else fleschGrade = 'Very Confusing / Academic';

  const density = analyzeKeywordDensity(rawText, targetKeyword);

  return {
    words: totalWords,
    characters,
    charactersNoSpaces,
    paragraphs,
    sentences,
    readingTimeMinutes,
    fleschScore: flesch,
    fleschGrade,
    keywordDensity: density.topWords,
    targetKeywordStats: density.target,
    h1Count: headingAnalysis.h1Count,
    h2Count: headingAnalysis.h2Count,
    h3Count: headingAnalysis.h3Count,
    headingAnalysis,
  };
}

/**
 * Deterministic Robots.txt generator & RFC 9309 rule tester
 */
export interface RobotsTxtConfig {
  siteUrl: string;
  allowAdminAjax?: boolean;
  protectWooCommerce?: boolean;
  blockSearchQueries?: boolean;
  protectWpIncludes?: boolean;
  sitemapFilename?: string;
  customDisallows?: string[];
  customAllows?: string[];
}

export function normalizeBaseUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return 'https://example.com';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function generateRobotsTxt(config: RobotsTxtConfig): string {
  const cleanUrl = normalizeBaseUrl(config.siteUrl);
  const sitemapFilename = (config.sitemapFilename || 'sitemap.xml').replace(/^\/+/, '');

  const lines: string[] = [
    '# Production-Ready robots.txt',
    `# Generated by ${BRAND_NAME}`,
    '',
    'User-agent: *',
    'Disallow: /admin/',
    'Disallow: /wp-admin/',
  ];

  if (config.allowAdminAjax) {
    lines.push('Allow: /admin/ajax');
    lines.push('Allow: /wp-admin/admin-ajax.php');
  }

  if (config.protectWpIncludes) {
    lines.push('Disallow: /private/');
    lines.push('Disallow: /wp-includes/');
    lines.push('Allow: /wp-includes/js/');
    lines.push('Allow: /wp-includes/css/');
  }

  if (config.blockSearchQueries) {
    lines.push('Disallow: /?s=');
    lines.push('Disallow: /*?s=');
    lines.push('Disallow: /search/');
  }

  if (config.protectWooCommerce) {
    lines.push('Disallow: /cart/');
    lines.push('Disallow: /checkout/');
    lines.push('Disallow: /my-account/');
    lines.push('Disallow: /account/');
  }

  if (config.customDisallows?.length) {
    for (const rule of config.customDisallows) {
      const clean = rule.trim();
      if (clean) lines.push(`Disallow: ${clean.startsWith('/') ? clean : '/' + clean}`);
    }
  }

  if (config.customAllows?.length) {
    for (const rule of config.customAllows) {
      const clean = rule.trim();
      if (clean) lines.push(`Allow: ${clean.startsWith('/') ? clean : '/' + clean}`);
    }
  }

  lines.push('');
  lines.push('Allow: /uploads/');
  lines.push('Allow: /assets/');
  lines.push('Allow: /wp-content/uploads/');
  lines.push('');
  lines.push(`Sitemap: ${cleanUrl}/${sitemapFilename}`);

  return lines.join('\n') + '\n';
}

interface ParsedDirective {
  type: 'allow' | 'disallow';
  pattern: string;
}

interface AgentGroup {
  agents: string[];
  rules: ParsedDirective[];
}

function robotsPatternToRegex(pattern: string): RegExp {
  const endAnchored = pattern.endsWith('$');
  const core = endAnchored ? pattern.slice(0, -1) : pattern;
  const escaped = core
    .split('*')
    .map((part) => escapeRegex(part))
    .join('.*');
  return new RegExp(`^${escaped}${endAnchored ? '$' : ''}`);
}

/**
 * Evaluate whether a URL/path is allowed for a given User-agent per Google robots.txt rules:
 * - Specific user-agent block overrides wildcard `*` block.
 * - Longest matching pattern wins; if Allow and Disallow match with equal length, Allow wins.
 */
export function testRobotsRule(
  robotsTxt: string,
  targetInput: string,
  userAgent: string = 'Googlebot'
): {
  allowed: boolean;
  matchedRule: string | null;
  matchedAgent: string | null;
  testedPath: string;
  reason: string;
} {
  // Normalize target path from path or full URL
  let testedPath = (targetInput || '/').trim();
  if (/^https?:\/\//i.test(testedPath)) {
    try {
      const parsed = new URL(testedPath);
      testedPath = `${parsed.pathname || '/'}${parsed.search || ''}`;
    } catch {
      testedPath = '/';
    }
  }
  if (!testedPath.startsWith('/')) {
    testedPath = `/${testedPath}`;
  }

  // robots.txt itself is always crawlable
  if (testedPath === '/robots.txt') {
    return {
      allowed: true,
      matchedRule: null,
      matchedAgent: null,
      testedPath,
      reason: 'The /robots.txt file itself is always accessible to crawlers.',
    };
  }

  const groups: AgentGroup[] = [];
  let currentGroup: AgentGroup | null = null;
  let sawNonAgentDirective = false;

  const lines = (robotsTxt || '').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;

    const field = line.slice(0, colonIdx).trim().toLowerCase();
    const value = line.slice(colonIdx + 1).trim();

    if (field === 'user-agent') {
      if (!currentGroup || sawNonAgentDirective) {
        currentGroup = { agents: [], rules: [] };
        groups.push(currentGroup);
        sawNonAgentDirective = false;
      }
      if (value) currentGroup.agents.push(value.toLowerCase());
    } else if (field === 'allow' || field === 'disallow') {
      if (!currentGroup) continue;
      sawNonAgentDirective = true;
      if (field === 'disallow' && value === '') {
        // Empty Disallow means no paths disallowed by this line
        continue;
      }
      if (value) {
        currentGroup.rules.push({ type: field, pattern: value });
      }
    }
  }

  const targetAgent = (userAgent || '*').toLowerCase().trim();
  // Exact/prefix user-agent match takes precedence over '*'
  const specificGroups = groups.filter((g) =>
    g.agents.some((a) => a !== '*' && (a === targetAgent || targetAgent.includes(a)))
  );
  const matchingGroups =
    specificGroups.length > 0
      ? specificGroups
      : groups.filter((g) => g.agents.includes('*'));

  if (matchingGroups.length === 0) {
    return {
      allowed: true,
      matchedRule: null,
      matchedAgent: null,
      testedPath,
      reason: 'No matching User-agent rules found; crawling is allowed by default.',
    };
  }

  let bestRule: ParsedDirective | null = null;
  let bestAgent: string = specificGroups.length > 0 ? userAgent : '*';

  for (const group of matchingGroups) {
    for (const rule of group.rules) {
      const regex = robotsPatternToRegex(rule.pattern);
      if (regex.test(testedPath)) {
        if (!bestRule) {
          bestRule = rule;
          bestAgent = group.agents[0] || bestAgent;
        } else {
          const ruleLen = rule.pattern.length;
          const bestLen = bestRule.pattern.length;
          if (ruleLen > bestLen || (ruleLen === bestLen && rule.type === 'allow' && bestRule.type === 'disallow')) {
            bestRule = rule;
            bestAgent = group.agents[0] || bestAgent;
          }
        }
      }
    }
  }

  if (!bestRule) {
    return {
      allowed: true,
      matchedRule: null,
      matchedAgent: bestAgent,
      testedPath,
      reason: `No Disallow rule matched "${testedPath}" for ${bestAgent}; crawling is allowed.`,
    };
  }

  const allowed = bestRule.type === 'allow';
  const directiveLabel = `${bestRule.type === 'allow' ? 'Allow' : 'Disallow'}: ${bestRule.pattern}`;
  return {
    allowed,
    matchedRule: directiveLabel,
    matchedAgent: bestAgent,
    testedPath,
    reason: allowed
      ? `Allowed by "${directiveLabel}" under User-agent: ${bestAgent}.`
      : `Blocked by "${directiveLabel}" under User-agent: ${bestAgent}.`,
  };
}

/**
 * Deterministic XML Sitemap generator with strict XML entity escaping.
 */
export interface SitemapUrlEntry {
  loc: string;
  lastmod?: string;
  changefreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: string | number;
}

export function escapeXml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateSitemapXml(
  baseUrl: string,
  entries: SitemapUrlEntry[]
): string {
  const cleanBase = normalizeBaseUrl(baseUrl);
  const seen = new Set<string>();
  const urlBlocks: string[] = [];

  for (const entry of entries) {
    const rawLoc = (entry.loc || '').trim();
    if (!rawLoc) continue;
    const fullLoc = /^https?:\/\//i.test(rawLoc)
      ? rawLoc
      : `${cleanBase}${rawLoc.startsWith('/') ? rawLoc : '/' + rawLoc}`;

    if (seen.has(fullLoc)) continue;
    seen.add(fullLoc);

    const priorityNum =
      entry.priority !== undefined ? Math.min(1, Math.max(0, Number(entry.priority))) : undefined;
    const priorityStr =
      priorityNum !== undefined && !Number.isNaN(priorityNum) ? priorityNum.toFixed(1) : undefined;

    const inner: string[] = [`    <loc>${escapeXml(fullLoc)}</loc>`];
    if (entry.lastmod) {
      inner.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
    }
    if (entry.changefreq) {
      inner.push(`    <changefreq>${escapeXml(entry.changefreq)}</changefreq>`);
    }
    if (priorityStr !== undefined) {
      inner.push(`    <priority>${escapeXml(priorityStr)}</priority>`);
    }

    urlBlocks.push(`  <url>\n${inner.join('\n')}\n  </url>`);
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urlBlocks,
    '</urlset>',
  ].join('\n');
}

/**
 * Deterministic JSON-LD Syntax & Schema Structure Validator (Google Structured Data rules)
 */
export interface JsonLdValidationIssue {
  severity: 'error' | 'warning';
  field: string;
  message: string;
}

export interface JsonLdValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  issues: JsonLdValidationIssue[];
  parsedType: string | null;
}

export function isValidAbsoluteHttpUrl(value: unknown, allowSearchTemplate = false): boolean {
  if (typeof value !== 'string') return false;
  let trimmed = value.trim();
  if (!trimmed) return false;
  if (allowSearchTemplate) {
    trimmed = trimmed.replace(/\{[^}]+\}/g, 'search_query');
  }
  try {
    const parsed = new URL(trimmed);
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function isValidIso8601Date(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  const match = trimmed.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/
  );
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1) return false;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day > daysInMonth) return false;
  if (match[4] !== undefined) {
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    const second = match[6] !== undefined ? Number(match[6]) : 0;
    if (hour > 23 || minute > 59 || second > 59) return false;
  }
  return true;
}

export function isValidIso8601Duration(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (!/^P(?:\d+Y)?(?:\d+M)?(?:\d+W)?(?:\d+D)?(?:T(?:\d+H)?(?:\d+M)?(?:\d+(?:\.\d+)?S)?)?$/.test(trimmed)) {
    return false;
  }
  return /\d/.test(trimmed);
}

const LOCAL_BUSINESS_TYPES = new Set([
  'LocalBusiness',
  'Restaurant',
  'Dentist',
  'Plumber',
  'Attorney',
  'AutoRepair',
  'Bakery',
  'BeautySalon',
  'Electrician',
  'FitnessCenter',
  'HVACBusiness',
  'MedicalClinic',
  'RealEstateAgent',
  'RoofingContractor',
  'Store',
]);

const ORGANIZATION_TYPES = new Set([
  'Organization',
  'Corporation',
  'OnlineStore',
  'EducationalOrganization',
  'NGO',
]);

export function validateJsonLdSyntax(input: string | Record<string, unknown>): JsonLdValidationResult {
  const issues: JsonLdValidationIssue[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];

  const addError = (field: string, message: string) => {
    issues.push({ severity: 'error', field, message });
    errors.push(`[${field}] ${message}`);
  };

  const addWarning = (field: string, message: string) => {
    issues.push({ severity: 'warning', field, message });
    warnings.push(`[${field}] ${message}`);
  };

  let obj: any = input;

  if (typeof input === 'string') {
    const trimmed = input
      .trim()
      .replace(/^<script[^>]*type=["']application\/ld\+json["'][^>]*>/i, '')
      .replace(/<\/script>$/i, '')
      .trim();

    if (!trimmed) {
      addError('json', 'JSON-LD input is empty.');
      return { valid: false, errors, warnings, issues, parsedType: null };
    }

    try {
      obj = JSON.parse(trimmed);
    } catch (err: any) {
      addError('json', `Invalid JSON syntax: ${err?.message || 'Unable to parse JSON'}`);
      return { valid: false, errors, warnings, issues, parsedType: null };
    }
  }

  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    addError('root', 'JSON-LD root must be a JSON object.');
    return { valid: false, errors, warnings, issues, parsedType: null };
  }

  const contextVal = typeof obj['@context'] === 'string' ? obj['@context'].trim() : '';
  if (!contextVal) {
    addError('@context', 'Missing required "@context" field (expected "https://schema.org").');
  } else if (contextVal !== 'https://schema.org') {
    addError('@context', `"@context" must be "https://schema.org" (found "${contextVal}").`);
  }

  const rawType = obj['@type'];
  const parsedType = Array.isArray(rawType) ? String(rawType[0] || '') : typeof rawType === 'string' ? rawType.trim() : '';
  if (!parsedType) {
    addError('@type', 'Missing required "@type" property.');
  }

  const checkUrlField = (field: string, val: unknown, required = false, allowTemplate = false) => {
    if (val === undefined || val === null || String(val).trim() === '') {
      if (required) {
        addError(field, `Missing required "${field}" absolute URL.`);
      }
      return;
    }
    if (Array.isArray(val)) {
      if (val.length === 0 && required) {
        addError(field, `"${field}" must contain at least one absolute URL.`);
        return;
      }
      val.forEach((item, idx) => {
        if (!isValidAbsoluteHttpUrl(item, allowTemplate)) {
          addError(`${field}[${idx}]`, `Must be a valid absolute URL starting with https:// or http://.`);
        }
      });
      return;
    }
    if (!isValidAbsoluteHttpUrl(val, allowTemplate)) {
      addError(field, `Must be a valid absolute URL starting with https:// or http://.`);
    }
  };

  const checkIsoDateField = (field: string, val: unknown, required = false, recommendedMsg?: string) => {
    if (val === undefined || val === null || String(val).trim() === '') {
      if (required) {
        addError(field, `Missing required "${field}" in ISO 8601 format (YYYY-MM-DD).`);
      } else if (recommendedMsg) {
        addWarning(field, recommendedMsg);
      }
      return;
    }
    if (!isValidIso8601Date(val)) {
      addError(field, `Invalid ISO 8601 date "${String(val)}". Use YYYY-MM-DD or YYYY-MM-DDTHH:mm:ssZ.`);
    }
  };

  const checkIsoDurationField = (field: string, val: unknown, recommendedMsg?: string) => {
    if (val === undefined || val === null || String(val).trim() === '') {
      if (recommendedMsg) addWarning(field, recommendedMsg);
      return;
    }
    if (!isValidIso8601Duration(val)) {
      addError(field, `Invalid ISO 8601 duration "${String(val)}". Example: PT15M or PT1H30M.`);
    }
  };

  const checkPriceOffer = (offer: any, prefix = 'offers', requirePrice = true) => {
    if (!offer || typeof offer !== 'object') {
      addError(prefix, `"${prefix}" must be a Schema.org Offer object.`);
      return;
    }
    const price = offer.price;
    if (price === undefined || price === null || price === '') {
      if (requirePrice) {
        addError(`${prefix}.price`, 'Offer is missing numeric "price".');
      } else {
        addWarning(`${prefix}.price`, 'Offer should include numeric "price".');
      }
    } else if (typeof price === 'number') {
      if (!Number.isFinite(price) || price < 0) {
        addError(`${prefix}.price`, 'Offer "price" must be a non-negative finite number.');
      }
    } else if (typeof price === 'string' && /^\d+(?:\.\d+)?$/.test(price.trim())) {
      addWarning(`${prefix}.price`, 'Offer "price" should be a JSON number rather than a quoted string.');
    } else {
      addError(`${prefix}.price`, `Offer "price" must be a valid number with currency (found "${String(price)}").`);
    }

    const currency = offer.priceCurrency;
    if (!currency || !String(currency).trim()) {
      addWarning(`${prefix}.priceCurrency`, 'Offer is missing 3-letter ISO 4217 "priceCurrency" (e.g. USD).');
    } else if (!/^[A-Z]{3}$/.test(String(currency).trim())) {
      addError(`${prefix}.priceCurrency`, `"priceCurrency" must be a 3-letter uppercase ISO 4217 code (e.g. USD, EUR, GBP).`);
    }

    if (offer.url) {
      checkUrlField(`${prefix}.url`, offer.url);
    }
    if (offer.priceValidUntil) {
      checkIsoDateField(`${prefix}.priceValidUntil`, offer.priceValidUntil);
    }
  };

  if (parsedType === 'FAQPage') {
    if (!Array.isArray(obj.mainEntity) || obj.mainEntity.length === 0) {
      addError('mainEntity', 'FAQPage requires a non-empty "mainEntity" array of Question objects.');
    } else {
      obj.mainEntity.forEach((item: any, idx: number) => {
        if (!item || typeof item !== 'object') {
          addError(`mainEntity[${idx}]`, `FAQPage item #${idx + 1} must be an object.`);
          return;
        }
        if (!item.name || !String(item.name).trim()) {
          addError(`mainEntity[${idx}].name`, `FAQPage item #${idx + 1} is missing question "name".`);
        }
        if (!item.acceptedAnswer || !String(item.acceptedAnswer.text || '').trim()) {
          addError(`mainEntity[${idx}].acceptedAnswer.text`, `FAQPage item #${idx + 1} is missing "acceptedAnswer.text".`);
        }
      });
    }
  } else if (parsedType === 'Article' || parsedType === 'BlogPosting' || parsedType === 'NewsArticle') {
    if (!obj.headline || !String(obj.headline).trim()) {
      addError('headline', `${parsedType} requires a non-empty "headline".`);
    } else if (String(obj.headline).length > 110) {
      addWarning('headline', 'Article "headline" exceeds Google’s recommended 110 character limit.');
    }
    if (!obj.image) {
      addWarning('image', `${parsedType} should include an absolute "image" URL for rich card eligibility.`);
    } else {
      checkUrlField('image', obj.image);
    }
    if (obj.url) checkUrlField('url', obj.url);
    if (!obj.author || (typeof obj.author === 'object' && !obj.author.name)) {
      addWarning('author.name', `${parsedType} should include an "author" with a "name".`);
    } else if (obj.author?.url) {
      checkUrlField('author.url', obj.author.url);
    }
    if (!obj.publisher || !obj.publisher.name) {
      addWarning('publisher.name', `${parsedType} should include a "publisher" organization name.`);
    } else if (obj.publisher.logo?.url) {
      checkUrlField('publisher.logo.url', obj.publisher.logo.url);
    }
    checkIsoDateField('datePublished', obj.datePublished, false, `${parsedType} should include "datePublished" in ISO-8601 format.`);
    if (obj.dateModified) checkIsoDateField('dateModified', obj.dateModified);
    if (!obj.description || !String(obj.description).trim()) {
      addWarning('description', `${parsedType} benefits from a concise "description".`);
    }
  } else if (parsedType === 'Product') {
    if (!obj.name || !String(obj.name).trim()) {
      addError('name', 'Product requires a non-empty "name".');
    }
    if (!obj.image) {
      addWarning('image', 'Product should include a high-resolution absolute "image" URL.');
    } else {
      checkUrlField('image', obj.image);
    }
    if (!obj.description || !String(obj.description).trim()) {
      addWarning('description', 'Product should include a clear "description".');
    }
    if (!obj.brand?.name) {
      addWarning('brand.name', 'Product should specify a "brand.name".');
    }
    if (!obj.offers && !obj.aggregateRating && !obj.review) {
      addWarning('offers', 'Product should include at least one of "offers", "aggregateRating", or "review".');
    }
    if (obj.offers) {
      checkPriceOffer(obj.offers, 'offers', false);
      if (!obj.offers.availability) {
        addWarning('offers.availability', 'Product "offers" should include "availability" (e.g. https://schema.org/InStock).');
      }
    }
    if (obj.aggregateRating) {
      const rv = Number(obj.aggregateRating.ratingValue);
      const rc = Number(obj.aggregateRating.reviewCount ?? obj.aggregateRating.ratingCount);
      if (!Number.isFinite(rv) || rv <= 0 || rv > 5) {
        addError('aggregateRating.ratingValue', 'ratingValue must be a number between 1 and 5.');
      }
      if (!Number.isFinite(rc) || rc <= 0) {
        addError('aggregateRating.reviewCount', 'reviewCount must be a positive integer.');
      }
    }
    if (obj.review) {
      const rev = Array.isArray(obj.review) ? obj.review[0] : obj.review;
      if (rev && (!rev.author?.name || !rev.reviewRating?.ratingValue)) {
        addError('review', 'Review requires both "author.name" and "reviewRating.ratingValue".');
      }
    }
  } else if (LOCAL_BUSINESS_TYPES.has(parsedType)) {
    if (!obj.name || !String(obj.name).trim()) {
      addError('name', `${parsedType} requires a non-empty "name".`);
    }
    if (!obj.address || typeof obj.address !== 'object') {
      addError('address', `${parsedType} requires a PostalAddress "address" object.`);
    } else {
      if (!obj.address.streetAddress || !String(obj.address.streetAddress).trim()) {
        addError('address.streetAddress', 'PostalAddress requires "streetAddress".');
      }
      if (!obj.address.addressLocality || !String(obj.address.addressLocality).trim()) {
        addError('address.addressLocality', 'PostalAddress requires city "addressLocality".');
      }
      if (!obj.address.addressCountry || !String(obj.address.addressCountry).trim()) {
        addError('address.addressCountry', 'PostalAddress requires "addressCountry".');
      }
      if (!obj.address.postalCode) {
        addWarning('address.postalCode', 'Recommended to include "postalCode" in address.');
      }
    }
    if (obj.url) checkUrlField('url', obj.url);
    else addWarning('url', 'Recommended to include your official business "url".');
    if (obj.image) checkUrlField('image', obj.image);
    else addWarning('image', 'Recommended to include a business storefront or logo "image" URL.');
    if (!obj.telephone) addWarning('telephone', 'Recommended to include business "telephone".');
    if (!obj.openingHoursSpecification && !obj.openingHours) {
      addWarning('openingHoursSpecification', 'Recommended to include business opening hours.');
    }
    if (!obj.priceRange) {
      addWarning('priceRange', 'Recommended to include "priceRange" (e.g. "$$").');
    }
    if (obj.sameAs) checkUrlField('sameAs', obj.sameAs);
  } else if (ORGANIZATION_TYPES.has(parsedType)) {
    if (!obj.name || !String(obj.name).trim()) {
      addError('name', `${parsedType} requires a non-empty "name".`);
    }
    checkUrlField('url', obj.url, true);
    if (obj.logo) checkUrlField('logo', typeof obj.logo === 'object' ? obj.logo.url : obj.logo);
    else addWarning('logo', 'Google recommends providing an absolute "logo" URL for Organization rich features.');
    if (obj.foundingDate) checkIsoDateField('foundingDate', obj.foundingDate);
    if (obj.sameAs) checkUrlField('sameAs', obj.sameAs);
    else addWarning('sameAs', 'Recommended to include social/Wikipedia "sameAs" profile URLs.');
    if (!obj.description) addWarning('description', 'Recommended to include an organization "description".');
  } else if (parsedType === 'Person') {
    if (!obj.name || !String(obj.name).trim()) {
      addError('name', 'Person requires a non-empty "name".');
    }
    if (obj.url) checkUrlField('url', obj.url);
    else addWarning('url', 'Recommended to include a canonical profile "url".');
    if (obj.image) checkUrlField('image', obj.image);
    if (obj.sameAs) checkUrlField('sameAs', obj.sameAs);
    else addWarning('sameAs', 'Recommended to include "sameAs" social/author links.');
    if (!obj.jobTitle) addWarning('jobTitle', 'Recommended to include "jobTitle".');
  } else if (parsedType === 'BreadcrumbList') {
    if (!Array.isArray(obj.itemListElement) || obj.itemListElement.length === 0) {
      addError('itemListElement', 'BreadcrumbList requires a non-empty "itemListElement" array.');
    } else {
      obj.itemListElement.forEach((el: any, idx: number) => {
        if (!el || typeof el !== 'object') {
          addError(`itemListElement[${idx}]`, `Breadcrumb item #${idx + 1} must be an object.`);
          return;
        }
        if (typeof el.position !== 'number' || el.position < 1) {
          addError(`itemListElement[${idx}].position`, `Breadcrumb item #${idx + 1} requires a numeric "position" >= 1.`);
        }
        if (!el.name || !String(el.name).trim()) {
          addError(`itemListElement[${idx}].name`, `Breadcrumb item #${idx + 1} requires "name".`);
        }
        const isLast = idx === obj.itemListElement.length - 1;
        if (!el.item) {
          if (!isLast) {
            addError(`itemListElement[${idx}].item`, `Breadcrumb item #${idx + 1} requires an absolute "item" URL.`);
          } else {
            addWarning(`itemListElement[${idx}].item`, 'Final breadcrumb item should include an absolute "item" URL.');
          }
        } else {
          checkUrlField(`itemListElement[${idx}].item`, el.item, true);
        }
      });
    }
  } else if (parsedType === 'Event') {
    if (!obj.name || !String(obj.name).trim()) {
      addError('name', 'Event requires a non-empty "name".');
    }
    checkIsoDateField('startDate', obj.startDate, true);
    if (obj.endDate) checkIsoDateField('endDate', obj.endDate);
    else addWarning('endDate', 'Google recommends specifying an ISO 8601 "endDate".');
    if (!obj.location || typeof obj.location !== 'object') {
      addError('location', 'Event requires a Place or VirtualLocation "location".');
    } else {
      const locations = Array.isArray(obj.location) ? obj.location : [obj.location];
      if (locations.length === 0) {
        addError('location', 'Event "location" array cannot be empty.');
      } else {
        locations.forEach((loc: any, idx: number) => {
          const locPrefix = Array.isArray(obj.location) ? `location[${idx}]` : 'location';
          if (!loc || typeof loc !== 'object') {
            addError(locPrefix, 'Event location item must be a Place or VirtualLocation object.');
          } else if (loc['@type'] === 'VirtualLocation') {
            checkUrlField(`${locPrefix}.url`, loc.url, true);
          } else if (!loc.name || !String(loc.name).trim()) {
            addError(`${locPrefix}.name`, 'Physical Event location requires venue "name".');
          }
        });
      }
    }
    if (obj.url) checkUrlField('url', obj.url);
    if (obj.image) checkUrlField('image', obj.image);
    else addWarning('image', 'Recommended to include an Event "image" URL.');
    if (!obj.description) addWarning('description', 'Recommended to include an Event "description".');
    if (obj.offers) checkPriceOffer(obj.offers, 'offers', true);
    else addWarning('offers', 'Recommended to include ticket "offers" with numeric price and currency.');
    if (!obj.organizer?.name) addWarning('organizer.name', 'Recommended to include an "organizer" name.');
  } else if (parsedType === 'Recipe') {
    if (!obj.name || !String(obj.name).trim()) {
      addError('name', 'Recipe requires a non-empty "name".');
    }
    checkUrlField('image', obj.image, true);
    if (!Array.isArray(obj.recipeIngredient) || obj.recipeIngredient.length === 0) {
      addWarning('recipeIngredient', 'Google recommends a non-empty "recipeIngredient" list.');
    }
    if (!Array.isArray(obj.recipeInstructions) || obj.recipeInstructions.length === 0) {
      addWarning('recipeInstructions', 'Google recommends at least one "recipeInstructions" step.');
    }
    if (!obj.author?.name) addWarning('author.name', 'Recommended to include recipe "author.name".');
    checkIsoDurationField('prepTime', obj.prepTime, 'Recommended to include ISO 8601 "prepTime" (e.g. PT15M).');
    checkIsoDurationField('cookTime', obj.cookTime, 'Recommended to include ISO 8601 "cookTime" (e.g. PT30M).');
    if (obj.totalTime) checkIsoDurationField('totalTime', obj.totalTime);
    if (!obj.recipeYield) addWarning('recipeYield', 'Recommended to include "recipeYield" (e.g. "4 servings").');
    if (!obj.description) addWarning('description', 'Recommended to include a recipe "description".');
  } else if (parsedType === 'VideoObject') {
    if (!obj.name || !String(obj.name).trim()) {
      addError('name', 'VideoObject requires a non-empty "name".');
    }
    checkUrlField('thumbnailUrl', obj.thumbnailUrl, true);
    checkIsoDateField('uploadDate', obj.uploadDate, true);
    if (!obj.description || !String(obj.description).trim()) {
      addWarning('description', 'Google recommends a non-empty video "description".');
    }
    if (!obj.contentUrl && !obj.embedUrl) {
      addWarning('contentUrl', 'Recommended to provide either "contentUrl" or "embedUrl" (absolute URL).');
    }
    if (obj.contentUrl) checkUrlField('contentUrl', obj.contentUrl);
    if (obj.embedUrl) checkUrlField('embedUrl', obj.embedUrl);
    checkIsoDurationField('duration', obj.duration, 'Recommended to include ISO 8601 "duration" (e.g. PT5M30S).');
  } else if (parsedType === 'JobPosting') {
    if (!obj.title || !String(obj.title).trim()) {
      addError('title', 'JobPosting requires a non-empty "title".');
    }
    if (!obj.description || !String(obj.description).trim()) {
      addError('description', 'JobPosting requires a non-empty "description".');
    }
    checkIsoDateField('datePosted', obj.datePosted, true);
    if (!obj.hiringOrganization || !obj.hiringOrganization.name) {
      addError('hiringOrganization.name', 'JobPosting requires "hiringOrganization.name".');
    } else if (obj.hiringOrganization.sameAs) {
      checkUrlField('hiringOrganization.sameAs', obj.hiringOrganization.sameAs);
    }
    if (obj.jobLocationType !== 'TELECOMMUTE' && (!obj.jobLocation || !obj.jobLocation.address?.addressCountry)) {
      addError('jobLocation', 'JobPosting requires "jobLocation.address" unless "jobLocationType" is "TELECOMMUTE".');
    }
    checkIsoDateField('validThrough', obj.validThrough, false, 'Google strongly recommends setting an expiration "validThrough" ISO 8601 date.');
    if (!obj.employmentType) addWarning('employmentType', 'Recommended to specify "employmentType" (e.g. FULL_TIME).');
    if (obj.baseSalary) {
      const val = obj.baseSalary.value;
      const min = val?.minValue ?? val?.value;
      if (min !== undefined && (typeof min !== 'number' || min < 0)) {
        addError('baseSalary.value', 'Salary value must be a non-negative number.');
      }
      if (!obj.baseSalary.currency || !/^[A-Z]{3}$/.test(String(obj.baseSalary.currency))) {
        addError('baseSalary.currency', 'Salary requires a 3-letter ISO 4217 "currency" (e.g. USD).');
      }
    } else {
      addWarning('baseSalary', 'Recommended to include "baseSalary" range with currency and unitText.');
    }
  } else if (parsedType === 'SoftwareApplication') {
    if (!obj.name || !String(obj.name).trim()) {
      addError('name', 'SoftwareApplication requires a non-empty "name".');
    }
    if (!obj.offers) {
      addError('offers', 'SoftwareApplication requires an "offers" object (use price 0 for free apps).');
    } else {
      checkPriceOffer(obj.offers, 'offers', true);
    }
    if (obj.url) checkUrlField('url', obj.url);
    if (!obj.applicationCategory) addWarning('applicationCategory', 'Recommended to specify "applicationCategory" (e.g. BusinessApplication).');
    if (!obj.operatingSystem) addWarning('operatingSystem', 'Recommended to specify "operatingSystem" (e.g. Web, Windows, iOS).');
    if (!obj.aggregateRating && !obj.review) {
      addWarning('aggregateRating', 'Google recommends including "aggregateRating" or "review" on SoftwareApplication.');
    }
  } else if (parsedType === 'Course') {
    if (!obj.name || !String(obj.name).trim()) {
      addError('name', 'Course requires a non-empty "name".');
    }
    if (!obj.description || !String(obj.description).trim()) {
      addError('description', 'Course requires a non-empty "description".');
    }
    if (!obj.provider || !obj.provider.name) {
      addError('provider.name', 'Course requires "provider.name".');
    } else if (obj.provider.sameAs) {
      checkUrlField('provider.sameAs', obj.provider.sameAs);
    }
    if (obj.url) checkUrlField('url', obj.url);
    if (obj.offers) checkPriceOffer(obj.offers, 'offers', false);
    else addWarning('offers', 'Recommended to include "offers" pricing/category for Course markup.');
    if (!obj.hasCourseInstance) {
      addWarning('hasCourseInstance', 'Recommended to include "hasCourseInstance" describing delivery mode (online/onsite).');
    }
  } else if (parsedType === 'WebSite') {
    if (!obj.name || !String(obj.name).trim()) {
      addError('name', 'WebSite requires a non-empty "name".');
    }
    checkUrlField('url', obj.url, true);
    if (!obj.potentialAction) {
      addWarning('potentialAction', 'Include a SearchAction "potentialAction" for site search box eligibility.');
    } else {
      const action = obj.potentialAction;
      if (action['@type'] !== 'SearchAction') {
        addError('potentialAction.@type', 'WebSite potentialAction "@type" must be "SearchAction".');
      }
      const targetUrl = typeof action.target === 'object' ? action.target?.urlTemplate : action.target;
      checkUrlField('potentialAction.target', targetUrl, true, true);
      if (typeof targetUrl === 'string' && !targetUrl.includes('{search_term_string}')) {
        addWarning('potentialAction.target', 'SearchAction target should contain "{search_term_string}" placeholder.');
      }
      if (!action['query-input']) {
        addWarning('potentialAction.query-input', 'SearchAction should define "query-input" (e.g. "required name=search_term_string").');
      }
    }
  } else if (parsedType === 'HowTo') {
    if (!obj.name || !String(obj.name).trim()) {
      addError('name', 'HowTo requires a non-empty "name".');
    }
    if (!Array.isArray(obj.step) || obj.step.length === 0) {
      addError('step', 'HowTo requires a non-empty "step" array.');
    } else {
      obj.step.forEach((step: any, idx: number) => {
        if (!step || (!step.text && !step.name)) {
          addError(`step[${idx}]`, `HowTo step #${idx + 1} must include "name" or "text".`);
        }
        if (step?.url) checkUrlField(`step[${idx}].url`, step.url);
      });
    }
    if (obj.image) checkUrlField('image', obj.image);
    if (obj.totalTime) checkIsoDurationField('totalTime', obj.totalTime);
    else addWarning('totalTime', 'Recommended to include ISO 8601 "totalTime" (e.g. PT20M).');
    if (obj.estimatedCost) {
      const costVal = obj.estimatedCost.value;
      if (costVal !== undefined && (typeof costVal !== 'number' || costVal < 0)) {
        addError('estimatedCost.value', 'estimatedCost "value" must be a non-negative number.');
      }
      if (!obj.estimatedCost.currency || !/^[A-Z]{3}$/.test(String(obj.estimatedCost.currency))) {
        addError('estimatedCost.currency', 'estimatedCost requires a 3-letter ISO 4217 "currency".');
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    issues,
    parsedType: parsedType || null,
  };
}
