import {
  countCharacters,
  countCharactersNoSpaces,
  countWords,
  tokenizeWords,
} from './serpMetrics';

export interface DetailedWordCountResult {
  words: number;
  charactersWithSpaces: number;
  charactersWithoutSpaces: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  avgWordLength: number;
  readingTimeSeconds: number;
  speakingTimeSeconds: number;
  readingTimeLabel: string;
  speakingTimeLabel: string;
}

export function formatDurationLabel(totalSeconds: number): string {
  if (totalSeconds <= 0) return '0 sec';
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs} sec`;
  if (secs === 0) return `${mins} min`;
  return `${mins} min ${secs} sec`;
}

export function computeDetailedWordCount(text: string): DetailedWordCountResult {
  const safe = text ?? '';
  if (!safe || !safe.trim()) {
    const charsOnlySpaces = countCharacters(safe);
    return {
      words: 0,
      charactersWithSpaces: charsOnlySpaces,
      charactersWithoutSpaces: 0,
      sentences: 0,
      paragraphs: 0,
      lines: safe ? safe.split(/\r?\n/).length : 0,
      avgWordLength: 0,
      readingTimeSeconds: 0,
      speakingTimeSeconds: 0,
      readingTimeLabel: '0 sec',
      speakingTimeLabel: '0 sec',
    };
  }

  const words = countWords(safe);
  const charactersWithSpaces = countCharacters(safe);
  const charactersWithoutSpaces = countCharactersNoSpaces(safe);
  const paragraphs = safe.split(/\n\s*\n+/).filter((p) => p.trim().length > 0).length || (safe.trim() ? 1 : 0);
  const lines = safe.split(/\r?\n/).filter((l) => l.trim().length > 0).length;

  const sentenceNormalized = safe
    .replace(/https?:\/\/[^\s"'<>()[\]{}]+/gi, 'URL')
    .replace(/\bwww\.[^\s"'<>()[\]{}]+/gi, 'URL')
    .replace(/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu, 'EMAIL')
    .replace(/(\d)\.(\d)/g, '$1_$2');
  let sentences = 0;
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'sentence' });
    for (const seg of segmenter.segment(sentenceNormalized)) {
      if (seg.segment.trim().length > 0 && /[\p{L}\p{N}]/u.test(seg.segment)) {
        sentences++;
      }
    }
  } else {
    const punctMatches = sentenceNormalized.match(/[.!?。！？]+(?:\s|$)/g);
    sentences = punctMatches ? punctMatches.length : words > 0 ? 1 : 0;
  }
  if (words > 0 && sentences === 0) sentences = 1;

  const wordTokens = tokenizeWords(safe);
  const totalWordChars = wordTokens.reduce((acc, w) => acc + countCharacters(w), 0);
  const avgWordLength = words > 0 ? Number((totalWordChars / words).toFixed(1)) : 0;

  const readingTimeSeconds = words > 0 ? Math.max(1, Math.round((words / 238) * 60)) : 0;
  const speakingTimeSeconds = words > 0 ? Math.max(1, Math.round((words / 130) * 60)) : 0;

  return {
    words,
    charactersWithSpaces,
    charactersWithoutSpaces,
    sentences,
    paragraphs,
    lines,
    avgWordLength,
    readingTimeSeconds,
    speakingTimeSeconds,
    readingTimeLabel: formatDurationLabel(readingTimeSeconds),
    speakingTimeLabel: formatDurationLabel(speakingTimeSeconds),
  };
}
