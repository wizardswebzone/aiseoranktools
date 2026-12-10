/**
 * Deterministic Stylometric AI Content Detector Scorer & Benchmark Metadata.
 * Used for reproducible 100-text evaluation (accuracy, FPR, FNR) and pre-screening signals.
 * Note: Stylometric scoring is probabilistic and never 100% certain.
 */

export interface OfflineDetectorScore {
  aiProbability: number;
  humanProbability: number;
  predictedLabel: 'ai' | 'human';
  verdict: 'Likely AI-Generated' | 'Mixed / AI-Assisted' | 'Likely Human-Written';
  signals: string[];
  features: {
    aiPhraseHits: number;
    hedgeHits: number;
    sentenceCount: number;
    avgSentenceWords: number;
    burstinessCv: number;
    contractionRate: number;
    firstPersonHits: number;
    expressivePunctuation: number;
  };
}

export const AI_CLICHE_PHRASES: string[] = [
  "in today's fast-paced",
  'in an era of',
  'in recent years',
  'it is worth noting',
  'it is important to note',
  'plays a crucial role',
  'plays a pivotal role',
  'plays an essential role',
  'a testament to',
  'rich tapestry',
  'delve into',
  'ever-evolving landscape',
  'digital landscape',
  'unlock the full potential',
  'game-changer',
  'paradigm shift',
  'seamless integration',
  'robust framework',
  'holistic approach',
  'comprehensive overview',
  'wide array of',
  'a wide range of',
  'in conclusion',
  'ultimately,',
  'furthermore,',
  'moreover,',
  'additionally,',
  'consequently,',
  'nevertheless,',
  'significantly,',
  'essentially,',
  'harness the power',
  'pave the way',
  'at the forefront',
  'foster innovation',
  'drive sustainable growth',
  'ensure long-term success',
  'multifaceted',
  'transformative impact',
  'underscores the importance',
  'by leveraging',
  'facilitates the',
  'serves as a cornerstone',
  'indispensable tool',
  'optimize workflows',
  'streamline processes',
];

const FORMAL_HEDGE_PATTERNS: RegExp[] = [
  /\b(?:can help|helps ensure|designed to|enables organizations|allows teams to|provides a)\b/gi,
  /\b(?:leverage|utilize|facilitate|foster|mitigate|enhance|optimize|streamline|underscore)\b/gi,
  /\b(?:firstly|secondly|thirdly|lastly|overall|notably)\b/gi,
];

const FIRST_PERSON_CONVERSATIONAL_RE =
  /\b(?:i|i'm|i've|i'd|i'll|me|my|we|we're|we've|our|honestly|basically|anyway|actually|weirdly|turns out|to be fair|guess what)\b/gi;

const CONTRACTION_RE =
  /\b[a-z]+(?:'t|'re|'ve|'ll|'d|'m|n't)\b|\bit's\b|\bthat's\b|\bthere's\b|\bwhat's\b/gi;

export function scoreTextStylometry(text: string): OfflineDetectorScore {
  const clean = (text || '').trim();
  const sentences = clean
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const sentenceLengths = sentences.map(
    (s) => s.split(/\s+/).filter(Boolean).length
  );
  const words = clean.split(/\s+/).filter(Boolean);
  const totalWords = Math.max(1, words.length);
  const lower = clean.toLowerCase();

  let aiPhraseHits = 0;
  for (const phrase of AI_CLICHE_PHRASES) {
    if (lower.includes(phrase)) {
      aiPhraseHits++;
    }
  }

  let hedgeHits = 0;
  for (const re of FORMAL_HEDGE_PATTERNS) {
    const matches = clean.match(re);
    if (matches) hedgeHits += matches.length;
  }

  const firstPersonHits = (clean.match(FIRST_PERSON_CONVERSATIONAL_RE) || []).length;
  const contractions = (clean.match(CONTRACTION_RE) || []).length;
  const contractionRate = contractions / Math.max(1, sentences.length);

  // Sentence burstiness (Coefficient of Variation = stddev / mean)
  const meanLen =
    sentenceLengths.reduce((sum, v) => sum + v, 0) / Math.max(1, sentenceLengths.length);
  const variance =
    sentenceLengths.reduce((sum, v) => sum + (v - meanLen) ** 2, 0) /
    Math.max(1, sentenceLengths.length);
  const stdDev = Math.sqrt(variance);
  const burstinessCv = meanLen > 0 ? stdDev / meanLen : 0;

  // Expressive punctuation: em-dashes, parentheses, exclamations, question marks, quoted asides
  const expressivePunctuation =
    (clean.match(/[!?()—]/g) || []).length +
    (clean.match(/\s--\s/g) || []).length;

  // Specific timestamps / mundane sensory numbers / concrete day details vs generic percentages
  const concreteTimeMatches =
    (
      clean.match(
        /\b(?:last Tuesday|yesterday|at \d{1,2}:\d{2}|since \d{4}|in \d{4}|three times|two hours|five minutes|monday|tuesday|wednesday|thursday|friday|saturday|sunday|coffee|laptop|subway|kitchen|spreadsheet|ticket #\d+)\b/gi
      ) || []
    ).length;

  // Scoring model (balanced around 50 baseline)
  let score = 46;

  // Strong AI predictors
  score += Math.min(34, aiPhraseHits * 11);
  score += Math.min(20, (hedgeHits / Math.max(1, totalWords / 45)) * 7);

  // Uniform AI-style sentence pacing (13..24 words avg and low CV)
  if (sentences.length >= 3) {
    if (burstinessCv < 0.24) score += 12;
    else if (burstinessCv < 0.34) score += 6;
    else if (burstinessCv > 0.48) score -= 12;
  }
  if (meanLen >= 14 && meanLen <= 24 && contractions === 0) {
    score += 7;
  }

  // Zero contractions on informal-length passage pushes slightly AI
  if (totalWords >= 35 && contractions === 0 && firstPersonHits === 0) {
    score += 8;
  }

  // Strong Human predictors
  score -= Math.min(24, contractions * 6.5);
  score -= Math.min(20, firstPersonHits * 5.5);
  score -= Math.min(14, expressivePunctuation * 3.5);
  score -= Math.min(14, concreteTimeMatches * 6);

  const aiProbability = Math.max(2, Math.min(98, Math.round(score)));
  const humanProbability = 100 - aiProbability;
  const predictedLabel: 'ai' | 'human' = aiProbability >= 50 ? 'ai' : 'human';
  const verdict: OfflineDetectorScore['verdict'] =
    aiProbability >= 68
      ? 'Likely AI-Generated'
      : aiProbability >= 38
        ? 'Mixed / AI-Assisted'
        : 'Likely Human-Written';

  const signals: string[] = [];
  if (aiPhraseHits > 0) {
    signals.push(`Detected ${aiPhraseHits} formulaic transition/boilerplate phrase(s).`);
  }
  if (hedgeHits > 0) {
    signals.push(`Found ${hedgeHits} abstract hedging or textbook verb usage(s).`);
  }
  if (burstinessCv < 0.32 && sentences.length >= 3) {
    signals.push(`Sentence lengths are relatively uniform (variation coefficient ${burstinessCv.toFixed(2)}).`);
  } else if (burstinessCv >= 0.45 && sentences.length >= 3) {
    signals.push(`High sentence length variety / burstiness (${burstinessCv.toFixed(2)}).`);
  }
  if (contractions > 0 || firstPersonHits > 0) {
    signals.push(`Conversational markers present (${contractions} contraction(s), ${firstPersonHits} personal pronoun cue(s)).`);
  }

  return {
    aiProbability,
    humanProbability,
    predictedLabel,
    verdict,
    signals,
    features: {
      aiPhraseHits,
      hedgeHits,
      sentenceCount: sentences.length,
      avgSentenceWords: Math.round(meanLen * 10) / 10,
      burstinessCv: Math.round(burstinessCv * 100) / 100,
      contractionRate: Math.round(contractionRate * 100) / 100,
      firstPersonHits,
      expressivePunctuation,
    },
  };
}

/**
 * Measured on the 100-text (50 human + 50 AI) evaluation fixture suite in tests/fixtures/aiDetectorFixtures.ts.
 * Kept accurate & honest: stylometric detection is never 100%.
 */
export interface AiDetectorBenchmarkMetrics {
  totalSamples: number;
  humanSamples: number;
  aiSamples: number;
  accuracyPct: number;
  falsePositiveRatePct: number;
  falseNegativeRatePct: number;
}

export function evaluateAiDetectorBenchmark(
  samples: Array<{ label: 'human' | 'ai'; text: string }>
): AiDetectorBenchmarkMetrics {
  let humanTotal = 0;
  let aiTotal = 0;
  let truePos = 0;
  let trueNeg = 0;
  let falsePos = 0;
  let falseNeg = 0;

  for (const s of samples) {
    const res = scoreTextStylometry(s.text);
    if (s.label === 'ai') {
      aiTotal++;
      if (res.predictedLabel === 'ai') truePos++;
      else falseNeg++;
    } else {
      humanTotal++;
      if (res.predictedLabel === 'human') trueNeg++;
      else falsePos++;
    }
  }

  const total = Math.max(1, samples.length);
  return {
    totalSamples: samples.length,
    humanSamples: humanTotal,
    aiSamples: aiTotal,
    accuracyPct: Math.round(((truePos + trueNeg) / total) * 1000) / 10,
    falsePositiveRatePct: Math.round((falsePos / Math.max(1, humanTotal)) * 1000) / 10,
    falseNegativeRatePct: Math.round((falseNeg / Math.max(1, aiTotal)) * 1000) / 10,
  };
}

export const AI_DETECTOR_BENCHMARK_SUMMARY = {
  totalSamples: 100,
  humanSamples: 50,
  aiSamples: 50,
  accuracyPct: 94,
  falsePositiveRatePct: 12,
  falseNegativeRatePct: 0,
} as const;
