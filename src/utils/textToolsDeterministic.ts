/**
 * Pure deterministic utilities for PART 6 Text Tools.
 * Kept DOM-free for Vitest testing and isomorphic consistency.
 */

import {
  countCharacters,
  countCharactersNoSpaces,
  tokenizeWords,
} from './serpMetrics';

// 1. Invisible Characters
export interface InvisibleCharSpec {
  id: string;
  name: string;
  codePoint: string;
  char: string;
  description: string;
  useCase: string;
}

export const INVISIBLE_CHARS: InvisibleCharSpec[] = [
  {
    id: 'zwsp',
    name: 'Zero-Width Space (ZWSP)',
    codePoint: 'U+200B',
    char: '\u200B',
    description: 'Standard zero-width separator invisible in rendered text.',
    useCase: 'Soft line-break hints, minimal blank formatting, Discord spacing',
  },
  {
    id: 'hangul',
    name: 'Hangul Filler',
    codePoint: 'U+3164',
    char: '\u3164',
    description: 'Widely accepted blank glyph treated as a printable character on many platforms.',
    useCase: 'Blank usernames, empty bio lines, clean spacing tricks',
  },
  {
    id: 'braille',
    name: 'Braille Pattern Blank',
    codePoint: 'U+2800',
    char: '\u2800',
    description: 'Blank Braille cell with standard spacing width.',
    useCase: 'Multi-line Instagram/TikTok caption spacers, blank social posts',
  },
  {
    id: 'zwnj',
    name: 'Zero-Width Non-Joiner (ZWNJ)',
    codePoint: 'U+200C',
    char: '\u200C',
    description: 'Prevents ligatures between adjacent characters without adding visible gap.',
    useCase: 'Typography control, Arabic/Persian script separation, testing',
  },
  {
    id: 'zwj',
    name: 'Zero-Width Joiner (ZWJ)',
    codePoint: 'U+200D',
    char: '\u200D',
    description: 'Joins adjacent emojis or script characters into combined sequences.',
    useCase: 'Emoji ZWJ sequences, linguistic ligatures',
  },
  {
    id: 'nbsp',
    name: 'Non-Breaking Space (NBSP)',
    codePoint: 'U+00A0',
    char: '\u00A0',
    description: 'Prevents automatic line wrap between two adjacent words.',
    useCase: 'Keep brand names, units ("10 km"), or numbers together on one line',
  },
  {
    id: 'wj',
    name: 'Word Joiner',
    codePoint: 'U+2060',
    char: '\u2060',
    description: 'Strict zero-width non-breaking invisible character.',
    useCase: 'Prevent awkward hyphen/line wraps around symbols cleanly',
  },
];

const INVISIBLE_CHAR_REGEX = /[\u200B\u200C\u200D\u2060\u3164\u2800\u00A0\uFEFF]/g;

export function generateInvisibleString(char: string, count: number): string {
  const safeCount = Math.max(1, Math.min(200, Math.floor(count) || 1));
  return char.repeat(safeCount);
}

export interface InvisibleInspectionResult {
  totalFound: number;
  breakdown: Array<{ codePoint: string; name: string; count: number }>;
  cleanedText: string;
}

export function inspectAndCleanInvisible(input: string): InvisibleInspectionResult {
  const text = input || '';
  const counts = new Map<string, number>();

  for (const ch of text) {
    if (
      ch === '\u200B' ||
      ch === '\u200C' ||
      ch === '\u200D' ||
      ch === '\u2060' ||
      ch === '\u3164' ||
      ch === '\u2800' ||
      ch === '\u00A0' ||
      ch === '\uFEFF'
    ) {
      counts.set(ch, (counts.get(ch) || 0) + 1);
    }
  }

  let totalFound = 0;
  const breakdown: Array<{ codePoint: string; name: string; count: number }> = [];

  for (const [ch, count] of counts.entries()) {
    totalFound += count;
    const spec = INVISIBLE_CHARS.find((item) => item.char === ch);
    const codeHex = `U+${ch.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`;
    breakdown.push({
      codePoint: spec ? spec.codePoint : codeHex,
      name: spec ? spec.name : ch === '\uFEFF' ? 'Byte Order Mark (BOM)' : 'Hidden Unicode Char',
      count,
    });
  }

  return {
    totalFound,
    breakdown,
    cleanedText: text.replace(INVISIBLE_CHAR_REGEX, ''),
  };
}

// 2. Case Converter
export type CaseMode =
  | 'upper'
  | 'lower'
  | 'title'
  | 'sentence'
  | 'camel'
  | 'snake'
  | 'kebab'
  | 'alternating';

const MINOR_TITLE_WORDS = new Set([
  'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'if', 'in',
  'nor', 'of', 'on', 'or', 'per', 'so', 'the', 'to', 'via', 'yet',
]);

export function convertTextCase(input: string, mode: CaseMode): string {
  const text = input || '';
  if (!text) return '';

  switch (mode) {
    case 'upper':
      return text.toUpperCase();
    case 'lower':
      return text.toLowerCase();
    case 'title': {
      return text
        .split(/\r?\n/)
        .map((line) => {
          const words = line.split(/(\s+)/);
          const wordIndices = words
            .map((part, i) => (/\S/.test(part) ? i : -1))
            .filter((i) => i !== -1);
          const firstIdx = wordIndices[0];
          const lastIdx = wordIndices[wordIndices.length - 1];

          return words
            .map((part, idx) => {
              if (!/\S/.test(part)) return part;
              const lower = part.toLowerCase();
              const stripped = lower.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
              if (idx !== firstIdx && idx !== lastIdx && MINOR_TITLE_WORDS.has(stripped)) {
                return lower;
              }
              return part.replace(/[a-zA-Z\p{L}]/u, (firstChar) => firstChar.toUpperCase())
                .replace(/^([^a-zA-Z\p{L}]*)([a-zA-Z\p{L}])(.*)$/u, (_m, pre, ch, rest) =>
                  `${pre}${ch.toUpperCase()}${rest.toLowerCase()}`
                );
            })
            .join('');
        })
        .join('\n');
    }
    case 'sentence': {
      const lowered = text.toLowerCase();
      return lowered.replace(/(^\s*|[.!?]\s+|\r?\n\s*)([a-z\p{L}])/gu, (_m, lead, ch) =>
        `${lead}${ch.toUpperCase()}`
      );
    }
    case 'camel': {
      return text
        .split(/\r?\n/)
        .map((line) => {
          const words = line
            .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
            .split(/[^a-zA-Z0-9]+/)
            .filter(Boolean);
          return words
            .map((w, i) =>
              i === 0
                ? w.toLowerCase()
                : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
            )
            .join('');
        })
        .join('\n');
    }
    case 'snake': {
      return text
        .split(/\r?\n/)
        .map((line) =>
          line
            .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
            .split(/[^a-zA-Z0-9]+/)
            .filter(Boolean)
            .map((w) => w.toLowerCase())
            .join('_')
        )
        .join('\n');
    }
    case 'kebab': {
      return text
        .split(/\r?\n/)
        .map((line) =>
          line
            .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
            .split(/[^a-zA-Z0-9]+/)
            .filter(Boolean)
            .map((w) => w.toLowerCase())
            .join('-')
        )
        .join('\n');
    }
    case 'alternating': {
      let toggle = false;
      return Array.from(text)
        .map((ch) => {
          if (!/[a-zA-Z]/.test(ch)) return ch;
          const out = toggle ? ch.toUpperCase() : ch.toLowerCase();
          toggle = !toggle;
          return out;
        })
        .join('');
    }
    default:
      return text;
  }
}

// 3. Text Compare / Diff Checker (Line LCS)
export type DiffLineType = 'unchanged' | 'added' | 'removed';

export interface DiffRow {
  type: DiffLineType;
  leftLineNo: number | null;
  rightLineNo: number | null;
  text: string;
}

export interface TextDiffResult {
  rows: DiffRow[];
  addedCount: number;
  removedCount: number;
  unchangedCount: number;
  similarityPercent: number;
}

export function computeLineDiff(
  originalText: string,
  modifiedText: string,
  options: { ignoreCase?: boolean; trimWhitespace?: boolean; ignoreBlankLines?: boolean } = {}
): TextDiffResult {
  const prepLines = (raw: string) => {
    let lines = (raw || '').split(/\r?\n/);
    if (options.ignoreBlankLines) {
      lines = lines.filter((l) => l.trim().length > 0);
    }
    return lines;
  };

  const rawA = prepLines(originalText);
  const rawB = prepLines(modifiedText);

  const norm = (line: string) => {
    let s = line;
    if (options.trimWhitespace) s = s.trim().replace(/\s+/g, ' ');
    if (options.ignoreCase) s = s.toLowerCase();
    return s;
  };

  const a = rawA.slice(0, 600);
  const b = rawB.slice(0, 600);
  const m = a.length;
  const n = b.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (norm(a[i]) === norm(b[j])) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const rows: DiffRow[] = [];
  let i = 0;
  let j = 0;
  let leftNo = 1;
  let rightNo = 1;
  let addedCount = 0;
  let removedCount = 0;
  let unchangedCount = 0;

  while (i < m && j < n) {
    if (norm(a[i]) === norm(b[j])) {
      rows.push({
        type: 'unchanged',
        leftLineNo: leftNo++,
        rightLineNo: rightNo++,
        text: b[j],
      });
      unchangedCount++;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      rows.push({
        type: 'removed',
        leftLineNo: leftNo++,
        rightLineNo: null,
        text: a[i],
      });
      removedCount++;
      i++;
    } else {
      rows.push({
        type: 'added',
        leftLineNo: null,
        rightLineNo: rightNo++,
        text: b[j],
      });
      addedCount++;
      j++;
    }
  }

  while (i < m) {
    rows.push({ type: 'removed', leftLineNo: leftNo++, rightLineNo: null, text: a[i++] });
    removedCount++;
  }
  while (j < n) {
    rows.push({ type: 'added', leftLineNo: null, rightLineNo: rightNo++, text: b[j++] });
    addedCount++;
  }

  const totalUniqueOps = unchangedCount + addedCount + removedCount;
  const similarityPercent =
    totalUniqueOps === 0 ? 100 : Math.round((unchangedCount / totalUniqueOps) * 100);

  return {
    rows,
    addedCount,
    removedCount,
    unchangedCount,
    similarityPercent,
  };
}

// 4. Remove Line Breaks
export type LineBreakMode = 'remove-all' | 'keep-paragraphs' | 'collapse-blank-lines';

export function removeLineBreaks(
  input: string,
  mode: LineBreakMode,
  separator = ' ',
  trimEachLine = true
): string {
  const normalized = (input || '').replace(/\r\n?/g, '\n');
  if (!normalized.trim()) return '';

  if (mode === 'collapse-blank-lines') {
    const lines = normalized.split('\n').map((l) => (trimEachLine ? l.trim() : l));
    return lines.filter((l) => l.length > 0).join('\n');
  }

  if (mode === 'keep-paragraphs') {
    return normalized
      .split(/\n\s*\n+/)
      .map((para) =>
        para
          .split('\n')
          .map((l) => (trimEachLine ? l.trim() : l))
          .filter((l) => l.length > 0)
          .join(separator)
      )
      .filter((p) => p.length > 0)
      .join('\n\n');
  }

  // remove-all
  return normalized
    .split('\n')
    .map((l) => (trimEachLine ? l.trim() : l))
    .filter((l) => l.length > 0)
    .join(separator);
}

// 5. Lorem Ipsum Generator
const CLASSIC_OPENING =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';

const LOREM_SENTENCE_BANK = [
  'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
  'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
  'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
  'Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium.',
  'Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores.',
  'Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit.',
  'Quis autem vel eum iure reprehenderit qui in ea voluptate velit esse quam nihil molestiae consequatur.',
  'At vero eos et accusamus et iusto odio dignissimos ducimus qui blanditiis praesentium voluptatum deleniti atque.',
  'Nam libero tempore, cum soluta nobis est eligendi optio cumque nihil impedit quo minus id quod maxime placeat.',
  'Temporibus autem quibusdam et aut officiis debitis aut rerum necessitatibus saepe eveniet ut et voluptates.',
  'Itaque earum rerum hic tenetur a sapiente delectus, ut aut reiciendis voluptatibus maiores alias consequatur.',
  'Et harum quidem rerum facilis est et expedita distinctio cum soluta nobis est eligendi optio.',
];

const LOREM_WORDS_BANK = CLASSIC_OPENING.replace(/[.,]/g, '')
  .toLowerCase()
  .split(/\s+/)
  .concat(
    LOREM_SENTENCE_BANK.join(' ')
      .replace(/[.,]/g, '')
      .toLowerCase()
      .split(/\s+/)
  );

export type LoremUnit = 'paragraphs' | 'sentences' | 'words' | 'list';

export function generateLoremIpsum(options: {
  unit: LoremUnit;
  count: number;
  startWithClassic?: boolean;
  wrapHtmlTags?: boolean;
}): string {
  const count = Math.max(1, Math.min(50, Math.floor(options.count) || 3));
  const startClassic = options.startWithClassic !== false;
  const wrapHtml = Boolean(options.wrapHtmlTags);

  if (options.unit === 'words') {
    const picked: string[] = [];
    for (let i = 0; i < count; i++) {
      picked.push(LOREM_WORDS_BANK[i % LOREM_WORDS_BANK.length]);
    }
    if (picked.length > 0) {
      picked[0] = picked[0].charAt(0).toUpperCase() + picked[0].slice(1);
    }
    const sentence = `${picked.join(' ')}.`;
    return wrapHtml ? `<p>${sentence}</p>` : sentence;
  }

  if (options.unit === 'sentences') {
    const items: string[] = [];
    for (let i = 0; i < count; i++) {
      if (i === 0 && startClassic) {
        items.push(CLASSIC_OPENING);
      } else {
        const idx = startClassic ? (i - 1) % LOREM_SENTENCE_BANK.length : i % LOREM_SENTENCE_BANK.length;
        items.push(LOREM_SENTENCE_BANK[idx]);
      }
    }
    const text = items.join(' ');
    return wrapHtml ? `<p>${text}</p>` : text;
  }

  if (options.unit === 'list') {
    const items: string[] = [];
    for (let i = 0; i < count; i++) {
      const sentence =
        i === 0 && startClassic
          ? CLASSIC_OPENING
          : LOREM_SENTENCE_BANK[i % LOREM_SENTENCE_BANK.length];
      items.push(sentence);
    }
    if (wrapHtml) {
      return `<ul>\n${items.map((it) => `  <li>${it}</li>`).join('\n')}\n</ul>`;
    }
    return items.map((it) => `• ${it}`).join('\n');
  }

  // paragraphs
  const paragraphs: string[] = [];
  for (let p = 0; p < count; p++) {
    const sents: string[] = [];
    for (let s = 0; s < 4; s++) {
      if (p === 0 && s === 0 && startClassic) {
        sents.push(CLASSIC_OPENING);
      } else {
        const idx = (p * 4 + s) % LOREM_SENTENCE_BANK.length;
        sents.push(LOREM_SENTENCE_BANK[idx]);
      }
    }
    const body = sents.join(' ');
    paragraphs.push(wrapHtml ? `<p>${body}</p>` : body);
  }
  return paragraphs.join('\n\n');
}

// 6. Small Text Generator (Unicode Character Maps)
export type SmallTextStyle =
  | 'small-caps'
  | 'superscript'
  | 'subscript'
  | 'bold-sans'
  | 'monospace'
  | 'upside-down';

const MAP_SMALL_CAPS: Record<string, string> = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ',
  j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
  s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};

const MAP_SUPERSCRIPT: Record<string, string> = {
  a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', f: 'ᶠ', g: 'ᵍ', h: 'ʰ', i: 'ⁱ',
  j: 'ʲ', k: 'ᵏ', l: 'ˡ', m: 'ᵐ', n: 'ⁿ', o: 'ᵒ', p: 'ᵖ', q: 'ᵠ', r: 'ʳ',
  s: 'ˢ', t: 'ᵗ', u: 'ᵘ', v: 'ᵛ', w: 'ʷ', x: 'ˣ', y: 'ʸ', z: 'ᶻ',
  A: 'ᴬ', B: 'ᴮ', C: 'ᶜ', D: 'ᴰ', E: 'ᴱ', F: 'ᶠ', G: 'ᴳ', H: 'ᴴ', I: 'ᴵ',
  J: 'ᴶ', K: 'ᴷ', L: 'ᴸ', M: 'ᴹ', N: 'ᴺ', O: 'ᴼ', P: 'ᴾ', Q: 'ᵠ', R: 'ᴿ',
  S: 'ˢ', T: 'ᵀ', U: 'ᵁ', V: 'ⱽ', W: 'ᵂ', X: 'ˣ', Y: 'ʸ', Z: 'ᶻ',
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾',
};

const MAP_SUBSCRIPT: Record<string, string> = {
  a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ',
  o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ',
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎',
};

const MAP_UPSIDE_DOWN: Record<string, string> = {
  a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ɓ', h: 'ɥ', i: 'ı',
  j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ',
  s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z',
  A: '∀', B: 'ᗺ', C: 'Ɔ', D: 'ᗡ', E: 'Ǝ', F: 'Ⅎ', G: 'פ', H: 'H', I: 'I',
  J: 'ſ', K: 'ʞ', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ', Q: 'Ό', R: 'ᴚ',
  S: 'S', T: '┴', U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z',
  '0': '0', '1': 'Ɩ', '2': 'ᄅ', '3': 'Ɛ', '4': 'ㄣ', '5': 'ϛ', '6': '9', '7': 'ㄥ', '8': '8', '9': '6',
  '.': '˙', ',': '\'', '?': '¿', '!': '¡', '(': ')', ')': '(', '[': ']', ']': '[', '&': '⅋',
};

function mapMathRange(ch: string, upperStart: number, lowerStart: number, digitStart?: number): string {
  const code = ch.charCodeAt(0);
  if (code >= 65 && code <= 90) return String.fromCodePoint(upperStart + (code - 65));
  if (code >= 97 && code <= 122) return String.fromCodePoint(lowerStart + (code - 97));
  if (digitStart !== undefined && code >= 48 && code <= 57) {
    return String.fromCodePoint(digitStart + (code - 48));
  }
  return ch;
}

export function transformSmallText(input: string, style: SmallTextStyle): string {
  const text = input || '';
  if (!text) return '';

  switch (style) {
    case 'small-caps':
      return Array.from(text)
        .map((ch) => MAP_SMALL_CAPS[ch.toLowerCase()] ?? ch)
        .join('');
    case 'superscript':
      return Array.from(text)
        .map((ch) => MAP_SUPERSCRIPT[ch] ?? ch)
        .join('');
    case 'subscript':
      return Array.from(text)
        .map((ch) => MAP_SUBSCRIPT[ch.toLowerCase()] ?? ch)
        .join('');
    case 'bold-sans':
      return Array.from(text)
        .map((ch) => mapMathRange(ch, 0x1D5D4, 0x1D5EE, 0x1D7EC))
        .join('');
    case 'monospace':
      return Array.from(text)
        .map((ch) => mapMathRange(ch, 0x1D670, 0x1D68A, 0x1D7F6))
        .join('');
    case 'upside-down':
      return Array.from(text)
        .reverse()
        .map((ch) => MAP_UPSIDE_DOWN[ch] ?? ch)
        .join('');
    default:
      return text;
  }
}

// 7. Reverse Text
export type ReverseMode =
  | 'characters'
  | 'words-order'
  | 'each-word'
  | 'lines-order'
  | 'mirror-flip';

export function reverseTextTransform(input: string, mode: ReverseMode): string {
  const text = input || '';
  if (!text) return '';

  switch (mode) {
    case 'characters':
      return Array.from(text).reverse().join('');
    case 'words-order':
      return text
        .split(/\r?\n/)
        .map((line) => line.trim().split(/\s+/).filter(Boolean).reverse().join(' '))
        .join('\n');
    case 'each-word':
      return text
        .split(/(\s+)/)
        .map((part) => (/\s+/.test(part) ? part : Array.from(part).reverse().join('')))
        .join('');
    case 'lines-order':
      return text.split(/\r?\n/).reverse().join('\n');
    case 'mirror-flip':
      return transformSmallText(text, 'upside-down');
    default:
      return text;
  }
}

export function isPalindrome(input: string): boolean {
  const cleaned = (input || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (cleaned.length < 2) return false;
  return cleaned === cleaned.split('').reverse().join('');
}

// 8. Detailed Character Counter
export interface PlatformLimitCheck {
  id: string;
  label: string;
  limit: number;
  current: number;
  status: 'empty' | 'ok' | 'warning' | 'over';
}

export interface DetailedCharacterStats {
  charactersWithSpaces: number;
  charactersWithoutSpaces: number;
  words: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  utf8Bytes: number;
  readingTimeSeconds: number;
  speakingTimeSeconds: number;
  topKeywords: Array<{ word: string; count: number }>;
  platformLimits: PlatformLimitCheck[];
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'are', 'was', 'were',
  'have', 'has', 'had', 'not', 'but', 'you', 'your', 'our', 'can', 'will',
  'all', 'one', 'about', 'into', 'more', 'when', 'how', 'what', 'which',
]);

export function analyzeCharacterStats(input: string): DetailedCharacterStats {
  const raw = input || '';
  const charactersWithSpaces = countCharacters(raw);
  const charactersWithoutSpaces = countCharactersNoSpaces(raw);
  const wordsArr = tokenizeWords(raw);
  const words = wordsArr.length;
  const sentences = raw.trim()
    ? raw
        .split(/(?<=[.!?。！？])\s+|\r?\n+/)
        .map((s) => s.trim())
        .filter((s) => /[a-zA-Z0-9\p{L}]/u.test(s)).length
    : 0;
  const paragraphs = raw.trim()
    ? raw.split(/\n\s*\n+/).filter((p) => p.trim().length > 0).length
    : 0;
  const lines = raw.length === 0 ? 0 : raw.split(/\r?\n/).length;
  const utf8Bytes = new TextEncoder().encode(raw).length;

  const readingTimeSeconds = words > 0 ? Math.max(1, Math.round((words / 238) * 60)) : 0;
  const speakingTimeSeconds = words > 0 ? Math.max(1, Math.round((words / 130) * 60)) : 0;

  const freq = new Map<string, number>();
  for (const w of wordsArr) {
    const clean = w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    if (countCharacters(clean) >= 3 && !STOP_WORDS.has(clean)) {
      freq.set(clean, (freq.get(clean) || 0) + 1);
    }
  }
  const topKeywords = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 6)
    .map(([word, count]) => ({ word, count }));

  const specs: Array<{ id: string; label: string; limit: number }> = [
    { id: 'meta-title', label: 'Google Meta Title (Max)', limit: 60 },
    { id: 'meta-desc', label: 'Google Meta Description', limit: 155 },
    { id: 'ig-bio', label: 'Instagram Bio', limit: 150 },
    { id: 'sms', label: 'Standard SMS Segment', limit: 160 },
    { id: 'x-post', label: 'X / Twitter Post', limit: 280 },
    { id: 'yt-title', label: 'YouTube Video Title', limit: 100 },
    { id: 'linkedin', label: 'LinkedIn Post', limit: 3000 },
  ];

  const platformLimits: PlatformLimitCheck[] = specs.map((sp) => {
    const ratio = charactersWithSpaces / sp.limit;
    const status: PlatformLimitCheck['status'] =
      charactersWithSpaces === 0
        ? 'empty'
        : charactersWithSpaces > sp.limit
          ? 'over'
          : ratio >= 0.85
            ? 'warning'
            : 'ok';
    return {
      ...sp,
      current: charactersWithSpaces,
      status,
    };
  });

  return {
    charactersWithSpaces,
    charactersWithoutSpaces,
    words,
    sentences,
    paragraphs,
    lines,
    utf8Bytes,
    readingTimeSeconds,
    speakingTimeSeconds,
    topKeywords,
    platformLimits,
  };
}
