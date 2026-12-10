import { describe, it, expect } from 'vitest';
import {
  AiKeywordResearchResponseSchema,
  AiSeoMetaMetricsSchema,
  AiOutlineResponseSchema,
  AiAltTagsResponseSchema,
} from '../aiSchemas';
import {
  DataForSeoKeywordProvider,
  KeywordProviderCache,
  THIRTY_DAYS_MS,
} from '../keywordData';

describe('AI JSON Schema Zod validation (rejects impossible values)', () => {
  const baseValidKeywordResearch = {
    query: 'best web hosting',
    overview: {
      primaryVolume: 27000,
      kd: 40,
      cpc: 2.45,
      intent: 'Commercial' as const,
    },
    keywordSuggestions: [
      {
        keyword: 'managed wordpress hosting',
        volume: 8400,
        kd: 35,
        cpc: 4.1,
        intent: 'Commercial' as const,
      },
    ],
    questions: [],
    relatedTerms: [],
    serpCompetitors: [],
  };

  it('accepts valid keyword research output', () => {
    const parsed = AiKeywordResearchResponseSchema.safeParse(baseValidKeywordResearch);
    expect(parsed.success).toBe(true);
  });

  it('rejects negative search volume (< 0)', () => {
    const invalid = {
      ...baseValidKeywordResearch,
      overview: { ...baseValidKeywordResearch.overview, primaryVolume: -150 },
    };
    expect(AiKeywordResearchResponseSchema.safeParse(invalid).success).toBe(false);
  });

  it('rejects impossible KD outside 0-100', () => {
    const kdLow = {
      ...baseValidKeywordResearch,
      overview: { ...baseValidKeywordResearch.overview, kd: -5 },
    };
    const kdHigh = {
      ...baseValidKeywordResearch,
      overview: { ...baseValidKeywordResearch.overview, kd: 105 },
    };
    expect(AiKeywordResearchResponseSchema.safeParse(kdLow).success).toBe(false);
    expect(AiKeywordResearchResponseSchema.safeParse(kdHigh).success).toBe(false);
  });

  it('rejects impossible CPC (< 0 or > 500)', () => {
    const cpcNeg = {
      primaryKdScore: 25,
      kdRating: 'Easy',
      estMonthlyVolume: 1200,
      avgCpc: -1.5,
      keywordMetrics: [{ keyword: 'seo', kdScore: 25, volume: 1200, cpc: 1.2 }],
    };
    const cpcHuge = {
      ...cpcNeg,
      avgCpc: 999,
    };
    expect(AiSeoMetaMetricsSchema.safeParse(cpcNeg).success).toBe(false);
    expect(AiSeoMetaMetricsSchema.safeParse(cpcHuge).success).toBe(false);
  });

  it('rejects unsupported intent enum values', () => {
    const invalid = {
      ...baseValidKeywordResearch,
      overview: { ...baseValidKeywordResearch.overview, intent: 'GuaranteedRank' },
    };
    expect(AiKeywordResearchResponseSchema.safeParse(invalid).success).toBe(false);
  });

  it('validates outline response schema and rejects empty outlines', () => {
    const valid = AiOutlineResponseSchema.safeParse({
      title: 'SEO Guide',
      searchIntent: 'Informational',
      targetWordCount: '1,800 words',
      outline: [
        { heading: 'Intro', level: 'H2', notes: 'Opening notes' },
        { heading: 'Steps', level: 'H2', notes: 'Detailed steps' },
      ],
      faqs: [{ question: 'What is SEO?', answer: 'Search engine optimization.' }],
    });
    expect(valid.success).toBe(true);

    const empty = AiOutlineResponseSchema.safeParse({
      title: 'SEO Guide',
      searchIntent: 'Informational',
      targetWordCount: '1,800 words',
      outline: [],
      faqs: [],
    });
    expect(empty.success).toBe(false);
  });

  it('enforces exactly 5 alt tags in AiAltTagsResponseSchema', () => {
    const singleImg = {
      role: 'Hero',
      title: 'Title',
      altText: 'Descriptive alt text describing the dashboard layout cleanly',
      recommendedFilename: 'seo-dashboard.webp',
      googleRankFactor: 'Matches visual queries',
      aiSearchFactor: 'Contextual image description',
      imageTypeTag: 'Hero',
      easyRankKeyword: 'seo dashboard guide',
      kdScore: 20,
      kdDifficulty: 'Easy',
      searchIntent: 'Informational',
    };
    const res4 = AiAltTagsResponseSchema.safeParse({
      topic: 'SEO',
      targetKeyword: 'seo',
      images: [singleImg, singleImg, singleImg, singleImg],
      overallStrategy: {
        geoScore: 95,
        googleImagePotential: 'High',
        aiOverviewSuitability: 'Strong',
        eeatFactor: 'Verified',
        keyAdvice: ['Tip 1'],
      },
    });
    expect(res4.success).toBe(false);
  });
});

describe('DataForSeoKeywordProvider & 30-day cache', () => {
  it('reports isConfigured() === false and returns empty map when credentials are missing', async () => {
    const provider = new DataForSeoKeywordProvider({
      login: '',
      password: '',
      cache: new KeywordProviderCache({ persistPath: null }),
    });
    expect(provider.isConfigured()).toBe(false);
    const out = await provider.fetchKeywordMetrics(['best web hosting'], 'us');
    expect(out.size).toBe(0);
  });

  it('fetches Google Ads volume/CPC and Labs KD from DataForSEO and caches for 30 days', async () => {
    let now = 1_700_000_000_000;
    let fetchCount = 0;

    const mockFetch: typeof fetch = async (input) => {
      fetchCount++;
      const url = String(input);
      if (url.includes('search_volume')) {
        return new Response(
          JSON.stringify({
            tasks: [
              {
                result: [
                  {
                    keyword: 'best web hosting',
                    search_volume: 33100,
                    cpc: 8.75,
                    competition: 'HIGH',
                    competition_index: 84,
                  },
                ],
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({
          tasks: [
            {
              result: [
                {
                  items: [{ keyword: 'best web hosting', keyword_difficulty: 62 }],
                },
              ],
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const provider = new DataForSeoKeywordProvider({
      login: 'test-login',
      password: 'test-password',
      cache: new KeywordProviderCache({ persistPath: null }),
      fetchImpl: mockFetch,
      nowFn: () => now,
    });

    expect(provider.isConfigured()).toBe(true);

    // First call hits both DataForSEO endpoints (2 fetch calls)
    const first = await provider.fetchKeywordMetrics(['Best Web Hosting'], 'us');
    expect(fetchCount).toBe(2);
    const metric = first.get('best web hosting');
    expect(metric).toBeDefined();
    expect(metric?.volume).toBe(33100);
    expect(metric?.cpc).toBe(8.75);
    expect(metric?.kd).toBe(62);
    expect(metric?.source).toBe('Data: Google Ads via DataForSEO');

    // Second call 29 days later for same keyword + country hits cache (0 extra fetch calls)
    now += 29 * 24 * 60 * 60 * 1000;
    const second = await provider.fetchKeywordMetrics(['best web hosting'], 'us');
    expect(fetchCount).toBe(2);
    expect(second.get('best web hosting')?.volume).toBe(33100);

    // Different country misses US cache and fetches fresh (2 more fetch calls)
    await provider.fetchKeywordMetrics(['best web hosting'], 'gb');
    expect(fetchCount).toBe(4);

    // After 30 days expiry on 'us', fetches fresh again
    now += THIRTY_DAYS_MS + 1000;
    await provider.fetchKeywordMetrics(['best web hosting'], 'us');
    expect(fetchCount).toBe(6);
  });
});
