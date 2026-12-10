import { describe, expect, it } from 'vitest';
import { WORD_COUNTER_FIXTURES } from '../../../tests/fixtures/wordCounterFixtures';
import { analyzeCharacterStats } from '../textToolsDeterministic';
import { computeDetailedWordCount } from '../seoToolsDeterministic';

describe('Word Counter & Character Counter Deterministic Fixtures (32 cases)', () => {
  it.each(WORD_COUNTER_FIXTURES)('$id: $label', (fixture) => {
    const wc = computeDetailedWordCount(fixture.input);
    const cc = analyzeCharacterStats(fixture.input);

    expect(wc.words).toBe(fixture.expected.words);
    expect(cc.words).toBe(fixture.expected.words);

    expect(wc.charactersWithSpaces).toBe(fixture.expected.charactersWithSpaces);
    expect(cc.charactersWithSpaces).toBe(fixture.expected.charactersWithSpaces);

    expect(wc.charactersWithoutSpaces).toBe(fixture.expected.charactersWithoutSpaces);
    expect(cc.charactersWithoutSpaces).toBe(fixture.expected.charactersWithoutSpaces);

    expect(wc.sentences).toBe(fixture.expected.sentences);
    expect(wc.paragraphs).toBe(fixture.expected.paragraphs);
    expect(cc.paragraphs).toBe(fixture.expected.paragraphs);

    expect(wc.readingTimeSeconds).toBe(fixture.expected.readingTimeSeconds);
    expect(cc.readingTimeSeconds).toBe(fixture.expected.readingTimeSeconds);
  });
});
