import { describe, expect, it, vi } from 'vitest';
import { Type } from '@google/genai';
import { z } from 'zod';
import {
  extractPreservedEntities,
  findMissingPreservedEntities,
} from '../aiPreservation';
import { generateWithPreservationRetry } from '../../../server/aiWritingService';

describe('AI Writing Preservation Validator & Temperature 0.3 Retry Logic', () => {
  it('extracts URLs, emails, numbers/currencies, direct quotes, and proper names accurately', () => {
    const source =
      'Dr. Elena Vance reviewed https://aiseoranktools.com/audit on March 14, 2026 and noted "keep H1 tags unique" after SEO throughput rose 34.5% to $1,450.';
    const entities = extractPreservedEntities(source);

    expect(entities.urls).toContain('https://aiseoranktools.com/audit');
    expect(entities.numbers).toEqual(expect.arrayContaining(['14', '2026', '34.5%', '$1,450']));
    expect(entities.quotes).toContain('keep H1 tags unique');
    expect(entities.names.some((n) => n.includes('Elena Vance'))).toBe(true);
    expect(entities.names).toContain('SEO');
  });

  it('detects missing numbers, URLs, quotes, or proper names and allows comma-stripped numbers', () => {
    const source =
      'At Acme Corp, $2,500 saved 18% on crawl budget at https://example.com/crawl with "clean canonicals".';
    const goodRewrite =
      'Acme Corp cut crawl costs by $2500 and saved 18% via https://example.com/crawl using "clean canonicals".';
    const droppedRewrite =
      'The company lowered crawl expenses significantly using better canonical links.';

    expect(findMissingPreservedEntities(source, goodRewrite)).toEqual([]);
    const missing = findMissingPreservedEntities(source, droppedRewrite);
    expect(missing).toEqual(
      expect.arrayContaining(['https://example.com/crawl', '$2,500', '18%', '"clean canonicals"', 'Acme Corp'])
    );
  });

  it('uses temperature 0.3, validates with Zod, and regenerates ONCE when entities are missing', async () => {
    const sourceText =
      'Sarah Jenkins tested https://example.org/benchmark and measured a 42% speedup in 2026 with "zero errors".';
    const zodSchema = z.object({ rewritten: z.string().min(1) });
    const responseSchema = { type: Type.OBJECT, properties: { rewritten: { type: Type.STRING } } };

    const callJsonFn = vi
      .fn()
      .mockResolvedValueOnce({
        rewritten: 'The author ran a benchmark test and observed a major speedup with great reliability.',
      })
      .mockResolvedValueOnce({
        rewritten:
          'Sarah Jenkins ran https://example.org/benchmark in 2026 and recorded a 42% speedup with "zero errors".',
      });

    const result = await generateWithPreservationRetry({
      prompt: 'Paraphrase faithfully.',
      responseSchema,
      zodSchema,
      sourceText,
      extractOutputText: (r) => r.rewritten,
      temperature: 0.3,
      callJsonFn,
    });

    expect(callJsonFn).toHaveBeenCalledTimes(2);
    expect(callJsonFn.mock.calls[0][3]).toEqual({ temperature: 0.3 });
    expect(callJsonFn.mock.calls[1][3]).toEqual({ temperature: 0.3 });
    expect(callJsonFn.mock.calls[1][0]).toContain('CRITICAL PRESERVATION CORRECTION');
    expect(result.retried).toBe(true);
    expect(result.missingBeforeRetry.length).toBeGreaterThan(0);
    expect(result.missingAfterRetry).toEqual([]);
    expect(result.data.rewritten).toContain('42%');
    expect(result.data.rewritten).toContain('https://example.org/benchmark');
  });

  it('does NOT retry when first response at temperature 0.3 preserves all entities', async () => {
    const sourceText = 'Google Search Console tracked 1,200 clicks on https://site.test/guide.';
    const zodSchema = z.object({ summary: z.string().min(1) });
    const responseSchema = { type: Type.OBJECT, properties: { summary: { type: Type.STRING } } };

    const callJsonFn = vi.fn().mockResolvedValueOnce({
      summary: 'Google Search Console recorded 1200 clicks on https://site.test/guide.',
    });

    const result = await generateWithPreservationRetry({
      prompt: 'Summarize.',
      responseSchema,
      zodSchema,
      sourceText,
      extractOutputText: (r) => r.summary,
      temperature: 0.3,
      callJsonFn,
    });

    expect(callJsonFn).toHaveBeenCalledTimes(1);
    expect(result.retried).toBe(false);
    expect(result.missingAfterRetry).toEqual([]);
  });
});
