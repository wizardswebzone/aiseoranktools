/**
 * Entity Preservation Validator for AI Writing Tools (Humanizer, Paraphraser, Grammar Checker, Summarizer).
 * Ensures critical numbers, proper names/acronyms, URLs, and direct quotes from input are preserved.
 */

export interface PreservedEntities {
  urls: string[];
  numbers: string[];
  quotes: string[];
  names: string[];
}

const STOP_CAP_WORDS = new Set([
  'The',
  'This',
  'That',
  'These',
  'Those',
  'A',
  'An',
  'In',
  'On',
  'At',
  'For',
  'From',
  'With',
  'By',
  'As',
  'To',
  'Of',
  'And',
  'But',
  'Or',
  'So',
  'Yet',
  'When',
  'While',
  'Where',
  'Why',
  'How',
  'What',
  'Which',
  'Who',
  'However',
  'Moreover',
  'Furthermore',
  'Additionally',
  'Therefore',
  'Consequently',
  'Instead',
  'Finally',
  'Although',
  'Because',
  'Since',
  'After',
  'Before',
  'During',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
  'I',
  'We',
  'You',
  'They',
  'He',
  'She',
  'It',
  'Our',
  'My',
  'Your',
  'Their',
  'Some',
  'Many',
  'Most',
  'All',
  'Each',
  'Every',
  'First',
  'Second',
  'Third',
  'Here',
  'There',
  'Now',
  'Then',
  'Yes',
  'No',
]);

function normalizeNumberToken(raw: string): string {
  return raw.replace(/,/g, '').toLowerCase().trim();
}

export function extractPreservedEntities(inputText: string): PreservedEntities {
  const text = (inputText || '').trim();
  if (!text) {
    return { urls: [], numbers: [], quotes: [], names: [] };
  }

  // 1. URLs & Email addresses
  const urlMatches =
    text.match(/(?:https?:\/\/[^\s<>"')\]]+|www\.[^\s<>"')\]]+|\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b)/gi) ||
    [];
  const urls = Array.from(
    new Set(urlMatches.map((u) => u.replace(/[.,;:!?]+$/, '')))
  );

  // Strip URLs before scanning numbers & names so URL segments don't create false positives
  let masked = text;
  for (const u of urls) {
    masked = masked.split(u).join(' ');
  }

  // 2. Quoted phrases ("..." or “...”) of length 2..80
  const quotes: string[] = [];
  const quoteRe = /["“]([^"”\n]{2,80})["”]/g;
  let qm: RegExpExecArray | null;
  while ((qm = quoteRe.exec(masked)) !== null) {
    const inner = qm[1].trim();
    if (inner.length >= 2 && /[A-Za-z0-9\p{L}]/u.test(inner)) {
      quotes.push(inner);
    }
  }

  // 3. Numbers, currencies, percentages, metrics (e.g. $19.99, 42.5%, 2026, 1,250)
  const numMatches =
    masked.match(/(?:[$€£¥]?\d+(?:,\d{3})*(?:\.\d+)?%?)/g) || [];
  const seenNumNorms = new Set<string>();
  const numbers: string[] = [];
  for (const rawNum of numMatches) {
    const norm = normalizeNumberToken(rawNum);
    if (!norm || seenNumNorms.has(norm)) continue;
    seenNumNorms.add(norm);
    numbers.push(rawNum);
  }

  // 4. Proper names, brands, and acronyms (multi-word capitalized sequences, camelCase brands, or mid-sentence capitalized tokens)
  const namesSet = new Set<string>();
  // Multi-word capitalized phrases anywhere in sentence
  const multiCapRe = /\b([A-Z][a-zA-Z0-9'-]+(?:\s+(?:of|the|for|&)?\s*[A-Z][a-zA-Z0-9'-]+)+)\b/g;
  let mm: RegExpExecArray | null;
  while ((mm = multiCapRe.exec(masked)) !== null) {
    const words = mm[1].trim().split(/\s+/);
    while (words.length > 0 && STOP_CAP_WORDS.has(words[0])) {
      words.shift();
    }
    if (words.length >= 2) {
      namesSet.add(words.join(' '));
    }
  }

  // All-caps acronyms (>= 2 chars, e.g., SEO, API, HTTPS, NASA)
  const acronymRe = /\b([A-Z]{2,10})\b/g;
  let am: RegExpExecArray | null;
  while ((am = acronymRe.exec(masked)) !== null) {
    const acr = am[1];
    if (acr !== 'AI' && acr !== 'OR' && acr !== 'IN' && acr !== 'ON' && acr !== 'TO' && acr !== 'OF' && acr !== 'IT' && acr !== 'IS' && acr !== 'AS') {
      namesSet.add(acr);
    } else if (acr === 'AI') {
      namesSet.add('AI');
    }
  }

  // Mid-sentence single capitalized names (not preceded by sentence terminator / start of text)
  const sentences = masked.split(/(?<=[.!?])\s+|\n+/);
  for (const sent of sentences) {
    const tokens = sent.trim().split(/\s+/);
    for (let i = 1; i < tokens.length; i++) {
      const cleaned = tokens[i].replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9'-]+$/g, '');
      if (
        cleaned.length >= 2 &&
        /^[A-Z][a-zA-Z0-9'-]*$/.test(cleaned) &&
        !STOP_CAP_WORDS.has(cleaned)
      ) {
        // Avoid duplicating if already covered by a multi-word name
        const covered = Array.from(namesSet).some((n) => n.includes(cleaned));
        if (!covered) {
          namesSet.add(cleaned);
        }
      }
    }
  }

  return {
    urls,
    numbers,
    quotes: Array.from(new Set(quotes)),
    names: Array.from(namesSet),
  };
}

/**
 * Check which entities from `inputText` are absent in `outputText`.
 */
export function findMissingPreservedEntities(inputText: string, outputText: string): string[] {
  const entities = extractPreservedEntities(inputText);
  const out = outputText || '';
  const outLower = out.toLowerCase();
  const outDigitsNormalized = outLower.replace(/,/g, '');
  const missing: string[] = [];

  for (const url of entities.urls) {
    const stripped = url.toLowerCase().replace(/^https?:\/\//, '');
    if (!outLower.includes(url.toLowerCase()) && !outLower.includes(stripped)) {
      missing.push(url);
    }
  }

  for (const num of entities.numbers) {
    const norm = normalizeNumberToken(num);
    const bareDigits = norm.replace(/^[$€£¥]/, '').replace(/%$/, '');
    if (!outDigitsNormalized.includes(norm) && !outDigitsNormalized.includes(bareDigits)) {
      missing.push(num);
    }
  }

  for (const q of entities.quotes) {
    if (!outLower.includes(q.toLowerCase())) {
      missing.push(`"${q}"`);
    }
  }

  for (const name of entities.names) {
    if (!outLower.includes(name.toLowerCase())) {
      missing.push(name);
    }
  }

  return missing;
}

export function buildPreservationRetryInstruction(missingEntities: string[]): string {
  if (missingEntities.length === 0) return '';
  return `\nCRITICAL PRESERVATION CORRECTION: Your previous draft dropped important factual entities from the source text. You MUST retain ALL of the following exact numbers, names, URLs, and quotes in your JSON output: ${missingEntities.join(', ')}.`;
}
