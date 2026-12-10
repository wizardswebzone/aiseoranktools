import { countCharacters, tokenizeWords } from './serpMetrics';

export interface LongSentenceItem {
  index: number;
  text: string;
  wordCount: number;
}

export interface PassiveVoiceMatch {
  sentenceIndex: number;
  phrase: string;
  sentence: string;
}

export interface ReadabilityReport {
  wordCount: number;
  sentenceCount: number;
  syllableCount: number;
  complexWordCount: number;
  avgWordsPerSentence: number;
  avgSyllablesPerWord: number;
  fleschReadingEase: number;
  fleschReadingLabel: string;
  fleschKincaidGrade: number;
  automatedReadabilityIndex: number;
  gunningFogIndex: number;
  longSentences: LongSentenceItem[];
  passiveMatches: PassiveVoiceMatch[];
  passivePercentage: number;
}

const PASSIVE_AUX_REGEX = /\b(am|is|are|was|were|be|been|being|get|gets|got|gotten)\s+(?:([a-z]{2,}ly)\s+)?([a-z]{3,})\b/gi;

const NON_PASSIVE_ADJECTIVES = new Set([
  'able',
  'afraid',
  'alive',
  'alone',
  'angry',
  'anxious',
  'ashamed',
  'asleep',
  'available',
  'awake',
  'aware',
  'bad',
  'based',
  'bored',
  'busy',
  'capable',
  'certain',
  'clear',
  'close',
  'cold',
  'comfortable',
  'common',
  'complete',
  'concerned',
  'confused',
  'crowded',
  'curious',
  'dark',
  'dead',
  'deep',
  'delighted',
  'different',
  'difficult',
  'disappointed',
  'due',
  'early',
  'easy',
  'empty',
  'enough',
  'equal',
  'excited',
  'expensive',
  'familiar',
  'famous',
  'fast',
  'fine',
  'free',
  'friendly',
  'full',
  'funny',
  'glad',
  'good',
  'great',
  'happy',
  'hard',
  'healthy',
  'heavy',
  'helpful',
  'high',
  'honest',
  'hot',
  'huge',
  'hungry',
  'ill',
  'important',
  'impossible',
  'interested',
  'interesting',
  'large',
  'late',
  'lazy',
  'light',
  'likely',
  'little',
  'local',
  'long',
  'loud',
  'low',
  'lucky',
  'mad',
  'main',
  'major',
  'married',
  'modern',
  'natural',
  'near',
  'necessary',
  'nervous',
  'new',
  'nice',
  'normal',
  'obvious',
  'old',
  'open',
  'other',
  'own',
  'patient',
  'perfect',
  'pleasant',
  'polite',
  'poor',
  'popular',
  'possible',
  'present',
  'pretty',
  'private',
  'probable',
  'proud',
  'public',
  'quick',
  'quiet',
  'ready',
  'real',
  'recent',
  'responsible',
  'rich',
  'right',
  'rough',
  'round',
  'sad',
  'safe',
  'same',
  'satisfied',
  'scared',
  'serious',
  'short',
  'shy',
  'sick',
  'silent',
  'similar',
  'simple',
  'single',
  'slow',
  'small',
  'smart',
  'soft',
  'sorry',
  'special',
  'specific',
  'strange',
  'strong',
  'stupid',
  'successful',
  'sudden',
  'sure',
  'surprised',
  'sweet',
  'tall',
  'terrible',
  'thick',
  'thin',
  'thirsty',
  'tired',
  'true',
  'typical',
  'ugly',
  'unable',
  'unhappy',
  'unique',
  'useful',
  'usual',
  'various',
  'warm',
  'weak',
  'wealthy',
  'weird',
  'well',
  'wet',
  'wide',
  'wild',
  'wise',
  'wonderful',
  'worried',
  'worse',
  'worst',
  'wrong',
  'young',
]);

const IRREGULAR_PAST_PARTICIPLES = new Set([
  'arisen',
  'awoken',
  'borne',
  'beaten',
  'become',
  'begun',
  'bent',
  'bet',
  'bitten',
  'bled',
  'blown',
  'broken',
  'bred',
  'brought',
  'built',
  'burnt',
  'burst',
  'bought',
  'cast',
  'caught',
  'chosen',
  'clung',
  'come',
  'cost',
  'crept',
  'cut',
  'dealt',
  'dug',
  'done',
  'drawn',
  'dreamt',
  'driven',
  'drunk',
  'eaten',
  'fallen',
  'fed',
  'felt',
  'fought',
  'found',
  'fled',
  'flung',
  'flown',
  'forbidden',
  'forgotten',
  'forgiven',
  'frozen',
  'given',
  'gone',
  'ground',
  'grown',
  'hung',
  'had',
  'heard',
  'hidden',
  'hit',
  'held',
  'hurt',
  'kept',
  'knelt',
  'known',
  'laid',
  'led',
  'leant',
  'learnt',
  'left',
  'lent',
  'let',
  'lain',
  'lit',
  'lost',
  'made',
  'meant',
  'met',
  'paid',
  'put',
  'quit',
  'read',
  'ridden',
  'rung',
  'risen',
  'run',
  'said',
  'seen',
  'sought',
  'sold',
  'sent',
  'set',
  'sewn',
  'shaken',
  'shed',
  'shone',
  'shot',
  'shown',
  'shrunk',
  'shut',
  'sung',
  'sunk',
  'sat',
  'slept',
  'slid',
  'slung',
  'slit',
  'smelt',
  'sown',
  'spoken',
  'sped',
  'spent',
  'spilt',
  'spun',
  'spat',
  'split',
  'spoilt',
  'spread',
  'sprung',
  'stood',
  'stolen',
  'stuck',
  'stung',
  'stunk',
  'struck',
  'strung',
  'striven',
  'sworn',
  'swept',
  'swollen',
  'swum',
  'swung',
  'taken',
  'taught',
  'torn',
  'told',
  'thought',
  'thrown',
  'understood',
  'woken',
  'worn',
  'woven',
  'wept',
  'won',
  'wound',
  'withdrawn',
  'withheld',
  'written',
]);

/**
 * Deterministic English syllable counter.
 */
export function countSyllables(rawWord: string): number {
  const clean = (rawWord || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 0;
  if (clean.length <= 3) return 1;

  let w = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  w = w.replace(/^y/, '');
  const vowelGroups = w.match(/[aeiouy]{1,2}/g);
  const count = vowelGroups ? vowelGroups.length : 1;

  return Math.max(1, count);
}

export function splitSentencesForAnalysis(text: string): string[] {
  const safe = (text || '').trim();
  if (!safe) return [];

  const shielded = safe
    .replace(/https?:\/\/[^\s"'<>()[\]{}]+/gi, (m) => m.replace(/\./g, '\u2024'))
    .replace(/\bwww\.[^\s"'<>()[\]{}]+/gi, (m) => m.replace(/\./g, '\u2024'))
    .replace(/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu, (m) =>
      m.replace(/\./g, '\u2024')
    )
    .replace(/(\d)\.(\d)/g, '$1\u2024$2');

  const out: string[] = [];
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'sentence' });
    for (const seg of segmenter.segment(shielded)) {
      const restored = seg.segment.replace(/\u2024/g, '.').trim();
      if (restored && /[\p{L}\p{N}]/u.test(restored)) {
        out.push(restored);
      }
    }
  } else {
    for (const part of shielded.split(/(?<=[.!?])\s+/)) {
      const restored = part.replace(/\u2024/g, '.').trim();
      if (restored && /[\p{L}\p{N}]/u.test(restored)) {
        out.push(restored);
      }
    }
  }
  return out;
}

export function getFleschReadingLabel(score: number): string {
  if (score >= 90) return 'Very Easy (5th grade)';
  if (score >= 80) return 'Easy (6th grade)';
  if (score >= 70) return 'Fairly Easy (7th grade)';
  if (score >= 60) return 'Standard Plain English (8th–9th grade)';
  if (score >= 50) return 'Fairly Difficult (High school)';
  if (score >= 30) return 'Difficult (College level)';
  return 'Very Difficult (Graduate / Academic)';
}

function isLikelyPastParticiple(candidate: string): boolean {
  const lower = candidate.toLowerCase();
  if (NON_PASSIVE_ADJECTIVES.has(lower)) return false;
  if (IRREGULAR_PAST_PARTICIPLES.has(lower)) return true;
  if (lower.endsWith('ed') && lower.length >= 5) return true;
  if (lower.endsWith('en') && lower.length >= 5) return true;
  return false;
}

export function analyzeReadability(
  text: string,
  longSentenceThreshold = 25
): ReadabilityReport {
  const safe = (text || '').trim();
  if (!safe) {
    return {
      wordCount: 0,
      sentenceCount: 0,
      syllableCount: 0,
      complexWordCount: 0,
      avgWordsPerSentence: 0,
      avgSyllablesPerWord: 0,
      fleschReadingEase: 0,
      fleschReadingLabel: 'Enter text to analyze',
      fleschKincaidGrade: 0,
      automatedReadabilityIndex: 0,
      gunningFogIndex: 0,
      longSentences: [],
      passiveMatches: [],
      passivePercentage: 0,
    };
  }

  const words = tokenizeWords(safe);
  const wordCount = words.length;
  const sentences = splitSentencesForAnalysis(safe);
  const sentenceCount = Math.max(wordCount > 0 ? 1 : 0, sentences.length);

  let syllableCount = 0;
  let complexWordCount = 0;
  let letterAndDigitCount = 0;

  for (const w of words) {
    const syl = countSyllables(w);
    syllableCount += syl;
    if (syl >= 3 && !/(?:es|ed|ing)$/i.test(w)) {
      complexWordCount++;
    }
    const alnum = w.replace(/[^\p{L}\p{N}]/gu, '');
    letterAndDigitCount += countCharacters(alnum);
  }

  const avgWordsPerSentence = sentenceCount > 0 ? wordCount / sentenceCount : 0;
  const avgSyllablesPerWord = wordCount > 0 ? syllableCount / wordCount : 0;

  const rawFlesch =
    wordCount > 0 && sentenceCount > 0
      ? 206.835 - 1.015 * avgWordsPerSentence - 84.6 * avgSyllablesPerWord
      : 0;
  const fleschReadingEase = Number(Math.min(100, Math.max(0, rawFlesch)).toFixed(1));
  const fleschKincaidGrade =
    wordCount > 0 && sentenceCount > 0
      ? Number(
          Math.max(0, 0.39 * avgWordsPerSentence + 11.8 * avgSyllablesPerWord - 15.59).toFixed(1)
        )
      : 0;

  const automatedReadabilityIndex =
    wordCount > 0 && sentenceCount > 0
      ? Number(
          Math.max(
            0,
            4.71 * (letterAndDigitCount / wordCount) + 0.5 * avgWordsPerSentence - 21.43
          ).toFixed(1)
        )
      : 0;

  const gunningFogIndex =
    wordCount > 0 && sentenceCount > 0
      ? Number(
          Math.max(
            0,
            0.4 * (avgWordsPerSentence + 100 * (complexWordCount / wordCount))
          ).toFixed(1)
        )
      : 0;

  const longSentences: LongSentenceItem[] = [];
  const passiveMatches: PassiveVoiceMatch[] = [];
  const passiveSentenceIndexes = new Set<number>();

  sentences.forEach((sent, idx) => {
    const sWords = tokenizeWords(sent).length;
    if (sWords >= longSentenceThreshold) {
      longSentences.push({
        index: idx + 1,
        text: sent,
        wordCount: sWords,
      });
    }

    PASSIVE_AUX_REGEX.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = PASSIVE_AUX_REGEX.exec(sent)) !== null) {
      const participle = m[3] || '';
      if (isLikelyPastParticiple(participle)) {
        passiveMatches.push({
          sentenceIndex: idx + 1,
          phrase: m[0],
          sentence: sent,
        });
        passiveSentenceIndexes.add(idx + 1);
      }
    }
  });

  const passivePercentage =
    sentenceCount > 0
      ? Number(((passiveSentenceIndexes.size / sentenceCount) * 100).toFixed(1))
      : 0;

  return {
    wordCount,
    sentenceCount,
    syllableCount,
    complexWordCount,
    avgWordsPerSentence: Number(avgWordsPerSentence.toFixed(1)),
    avgSyllablesPerWord: Number(avgSyllablesPerWord.toFixed(2)),
    fleschReadingEase,
    fleschReadingLabel: getFleschReadingLabel(fleschReadingEase),
    fleschKincaidGrade,
    automatedReadabilityIndex,
    gunningFogIndex,
    longSentences,
    passiveMatches,
    passivePercentage,
  };
}
