import { splitSentencesForAnalysis } from './readabilityAnalyzer';
import { countCharacters, countCharactersNoSpaces, tokenizeWords } from './serpMetrics';

export type SentenceKind = 'declarative' | 'question' | 'exclamation' | 'other';

export interface AnalyzedSentence {
  index: number;
  text: string;
  words: number;
  characters: number;
  charactersNoSpaces: number;
  kind: SentenceKind;
}

export interface SentenceAnalysisResult {
  totalSentences: number;
  totalWords: number;
  totalCharacters: number;
  averageWordsPerSentence: number;
  averageCharsPerSentence: number;
  shortestSentence: AnalyzedSentence | null;
  longestSentence: AnalyzedSentence | null;
  declarativeCount: number;
  questionCount: number;
  exclamationCount: number;
  otherCount: number;
  sentences: AnalyzedSentence[];
}

function classifySentenceKind(sentence: string): SentenceKind {
  const trimmed = sentence.replace(/["'”’)\]]+$/g, '').trim();
  if (trimmed.endsWith('?') || trimmed.endsWith('؟') || trimmed.endsWith('？')) {
    return 'question';
  }
  if (trimmed.endsWith('!') || trimmed.endsWith('！')) {
    return 'exclamation';
  }
  if (trimmed.endsWith('.') || trimmed.endsWith('۔') || trimmed.endsWith('。')) {
    return 'declarative';
  }
  return 'other';
}

export function analyzeSentences(text: string): SentenceAnalysisResult {
  const rawSentences = splitSentencesForAnalysis(text);
  if (rawSentences.length === 0) {
    return {
      totalSentences: 0,
      totalWords: 0,
      totalCharacters: 0,
      averageWordsPerSentence: 0,
      averageCharsPerSentence: 0,
      shortestSentence: null,
      longestSentence: null,
      declarativeCount: 0,
      questionCount: 0,
      exclamationCount: 0,
      otherCount: 0,
      sentences: [],
    };
  }

  let totalWords = 0;
  let totalChars = 0;
  let declarativeCount = 0;
  let questionCount = 0;
  let exclamationCount = 0;
  let otherCount = 0;
  let shortestSentence: AnalyzedSentence | null = null;
  let longestSentence: AnalyzedSentence | null = null;

  const analyzed: AnalyzedSentence[] = rawSentences.map((sent, idx) => {
    const words = tokenizeWords(sent).length;
    const characters = countCharacters(sent);
    const charactersNoSpaces = countCharactersNoSpaces(sent);
    const kind = classifySentenceKind(sent);

    totalWords += words;
    totalChars += characters;
    if (kind === 'declarative') declarativeCount++;
    else if (kind === 'question') questionCount++;
    else if (kind === 'exclamation') exclamationCount++;
    else otherCount++;

    const item: AnalyzedSentence = {
      index: idx + 1,
      text: sent,
      words,
      characters,
      charactersNoSpaces,
      kind,
    };

    if (!shortestSentence || item.words < shortestSentence.words) {
      shortestSentence = item;
    }
    if (!longestSentence || item.words > longestSentence.words) {
      longestSentence = item;
    }

    return item;
  });

  const count = analyzed.length;
  return {
    totalSentences: count,
    totalWords,
    totalCharacters: countCharacters(text),
    averageWordsPerSentence: Number((totalWords / count).toFixed(1)),
    averageCharsPerSentence: Number((totalChars / count).toFixed(1)),
    shortestSentence,
    longestSentence,
    declarativeCount,
    questionCount,
    exclamationCount,
    otherCount,
    sentences: analyzed,
  };
}
