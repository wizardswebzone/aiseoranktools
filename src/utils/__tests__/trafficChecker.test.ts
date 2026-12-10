import { describe, expect, it, vi } from 'vitest';
import {
  InvalidDomainError,
  MAX_TRAFFIC_CHECKS_PER_DAY,
  ONE_DAY_MS,
  SEVEN_DAYS_MS,
  TrafficDailyRateLimiter,
  TrafficEstimateCache,
  normalizeAndValidateDomain,
  validateDomainWithDns,
} from '../../../server/traffic/validation';
import {
  TrafficEstimatorService,
  computePlusMinus30Range,
} from '../../../server/traffic/service';
import { DataForSeoTrafficProvider } from '../../../server/traffic/dataForSeoProvider';
import { SimilarwebTrafficProvider } from '../../../server/traffic/similarwebProvider';
import { websiteTrafficCheckerContent } from '../../content/website-traffic-checker';

describe('Website Traffic Checker - Domain validation & SSRF protection', () => {
  it('normalizes valid public domains and strips URL schemes, www, paths, and ports', () => {
    expect(normalizeAndValidateDomain('example.com')).toBe('example.com');
    expect(normalizeAndValidateDomain('https://www.Shopify.com/pricing?ref=1#top')).toBe('shopify.com');
    expect(normalizeAndValidateDomain('http://blog.bbc.co.uk:8080/news')).toBe('blog.bbc.co.uk');
  });

  it('blocks raw IPv4, IPv6, localhost, integer/hex IPs, and private/local TLDs', () => {
    const invalidInputs = [
      '',
      '127.0.0.1',
      '8.8.8.8',
      '192.168.1.1',
      '10.0.0.5',
      'http://169.254.169.254/latest/meta-data/',
      '[::1]',
      '2001:4860:4860::8888',
      '0x7f000001',
      '2130706433',
      'localhost',
      'sub.localhost',
      'printer.local',
      'db.internal',
      'singlelabel',
    ];

    for (const input of invalidInputs) {
      expect(() => normalizeAndValidateDomain(input)).toThrow(InvalidDomainError);
    }
  });

  it('rejects hostnames that resolve via DNS to private or loopback IPs', async () => {
    const fakeLookup = vi.fn(async () => [{ address: '127.0.0.1', family: 4 }]) as any;
    await expect(validateDomainWithDns('sneaky-rebind.com', fakeLookup)).rejects.toThrow(
      InvalidDomainError
    );
  });

  it('accepts hostnames whose DNS records resolve strictly to public IPs', async () => {
    const fakeLookup = vi.fn(async () => [{ address: '93.184.216.34', family: 4 }]) as any;
    await expect(validateDomainWithDns('example.com', fakeLookup)).resolves.toBe('example.com');
  });
});

describe('Website Traffic Checker - 7-day Cache & 10/day Rate Limiter', () => {
  it('caches per normalized domain + country for 7 days and expires cleanly', () => {
    const cache = new TrafficEstimateCache();
    const t0 = 1_700_000_000_000;
    const basePayload = {
      available: true,
      domain: 'example.com',
      countryCode: 'ww',
      countryName: 'Worldwide',
      cached: false,
      fetchedAt: new Date(t0).toISOString(),
      sources: ['DataForSEO Labs'],
      estimatedVisitsRange: computePlusMinus30Range(10000),
      organicVisits: 9500,
      paidVisits: 500,
      organicSharePercent: 95,
      paidSharePercent: 5,
      organicKeywordsCount: 1200,
      trend: [],
      topKeywords: [],
      topPages: [],
      topCountries: [],
    };

    cache.set('example.com', 'ww', basePayload, t0);

    // Hit inside 7 days
    const hit = cache.get('EXAMPLE.COM', 'ww', t0 + SEVEN_DAYS_MS - 1000);
    expect(hit).toBeDefined();
    expect(hit?.cached).toBe(true);
    expect(hit?.estimatedVisitsRange).toEqual({ low: 7000, mid: 10000, high: 13000 });

    // Country isolation
    expect(cache.get('example.com', 'us', t0 + 1000)).toBeUndefined();

    // Expired at 7 days
    expect(cache.get('example.com', 'ww', t0 + SEVEN_DAYS_MS + 1)).toBeUndefined();
  });

  it('enforces a strict limit of 10 checks per IP per 24 hours', () => {
    const limiter = new TrafficDailyRateLimiter(MAX_TRAFFIC_CHECKS_PER_DAY, ONE_DAY_MS);
    const t0 = 1_700_000_000_000;

    for (let i = 0; i < 10; i++) {
      const check = limiter.consume('203.0.113.5', 1, t0 + i * 1000);
      expect(check.allowed).toBe(true);
      expect(check.remaining).toBe(9 - i);
    }

    const blocked = limiter.consume('203.0.113.5', 1, t0 + 20_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);

    // Different IP is independent
    expect(limiter.consume('198.51.100.7', 1, t0 + 20_000).allowed).toBe(true);

    // Resets after 24 hours
    expect(limiter.consume('203.0.113.5', 1, t0 + ONE_DAY_MS + 1).allowed).toBe(true);
  });
});

describe('Website Traffic Checker - Provider Integration & ±30% Range Math', () => {
  it('returns unavailable cleanly (never Gemini/fake data) when no provider credentials exist', async () => {
    const unconfiguredDf = new DataForSeoTrafficProvider({ login: '', password: '' });
    const unconfiguredSw = new SimilarwebTrafficProvider({ apiKey: '' });

    const service = new TrafficEstimatorService({
      primaryProvider: unconfiguredDf,
      secondaryProvider: unconfiguredSw,
      dnsValidator: async (d) => normalizeAndValidateDomain(d),
    });

    expect(service.hasConfiguredProvider()).toBe(false);
    const res = await service.estimateDomain({
      rawDomain: 'example.com',
      countryCode: 'ww',
      clientIp: '203.0.113.10',
    });

    expect(res.statusCode).toBe(200);
    expect(res.payload.available).toBe(false);
    expect(res.payload.message).toMatch(/Traffic data temporarily unavailable/i);
    expect(res.payload.estimatedVisitsRange).toEqual({ low: 0, mid: 0, high: 0 });
  });

  it('combines DataForSEO Labs SEO metrics and optional Similarweb engagement metrics cleanly', async () => {
    const mockDfFetch = vi.fn(async (url: string) => {
      if (url.includes('domain_rank_overview')) {
        return new Response(
          JSON.stringify({
            tasks: [
              {
                status_code: 20000,
                result: [
                  {
                    items: [
                      {
                        location_code: 2840,
                        metrics: {
                          organic: { etv: 40000, count: 1500 },
                          paid: { etv: 10000, count: 40 },
                        },
                      },
                      {
                        location_code: 2826,
                        metrics: {
                          organic: { etv: 10000, count: 600 },
                          paid: { etv: 0, count: 0 },
                        },
                      },
                    ],
                  },
                ],
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url.includes('historical_rank_overview')) {
        return new Response(
          JSON.stringify({
            tasks: [
              {
                status_code: 20000,
                result: [
                  {
                    items: [
                      { year: 2026, month: 9, metrics: { organic: { etv: 48000 }, paid: { etv: 9000 } } },
                      { year: 2026, month: 10, metrics: { organic: { etv: 50000 }, paid: { etv: 10000 } } },
                    ],
                  },
                ],
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url.includes('ranked_keywords')) {
        return new Response(
          JSON.stringify({
            tasks: [
              {
                status_code: 20000,
                result: [
                  {
                    items: [
                      {
                        keyword_data: {
                          keyword: 'seo audit software',
                          keyword_info: { search_volume: 12000 },
                        },
                        ranked_serp_element: {
                          serp_item: { rank_group: 2, etv: 2400, url: 'https://example.com/audit' },
                        },
                      },
                    ],
                  },
                ],
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url.includes('relevant_pages')) {
        return new Response(
          JSON.stringify({
            tasks: [
              {
                status_code: 20000,
                result: [
                  {
                    items: [
                      {
                        page_address: 'https://example.com/audit',
                        metrics: { organic: { etv: 8500, count: 140 } },
                      },
                    ],
                  },
                ],
              },
            ],
          }),
          { status: 200 }
        );
      }
      return new Response('{}', { status: 404 });
    }) as any;

    const mockSwFetch = vi.fn(async (url: string) => {
      if (url.includes('/visits')) {
        return new Response(
          JSON.stringify({ visits: [{ date: '2026-10-01', visits: 100000 }] }),
          { status: 200 }
        );
      }
      if (url.includes('/bounce-rate')) {
        return new Response(JSON.stringify({ bounce_rate: [{ bounce_rate: 0.425 }] }), { status: 200 });
      }
      if (url.includes('/pages-per-visit')) {
        return new Response(JSON.stringify({ pages_per_visit: [{ pages_per_visit: 3.45 }] }), { status: 200 });
      }
      if (url.includes('/average-visit-duration')) {
        return new Response(
          JSON.stringify({ average_visit_duration: [{ average_visit_duration: 195 }] }),
          { status: 200 }
        );
      }
      if (url.includes('/overview-share')) {
        return new Response(
          JSON.stringify({
            overview: [
              { source_type: 'Direct', share: 0.35 },
              { source_type: 'Organic Search', share: 0.5 },
              { source_type: 'Paid Search', share: 0.1 },
              { source_type: 'Social', share: 0.05 },
            ],
          }),
          { status: 200 }
        );
      }
      return new Response('{}', { status: 404 });
    }) as any;

    const service = new TrafficEstimatorService({
      primaryProvider: new DataForSeoTrafficProvider({
        login: 'user',
        password: 'secret',
        fetchImpl: mockDfFetch,
      }),
      secondaryProvider: new SimilarwebTrafficProvider({
        apiKey: 'sw_key',
        fetchImpl: mockSwFetch,
      }),
      dnsValidator: async (d) => normalizeAndValidateDomain(d),
    });

    const outcome = await service.estimateDomain({
      rawDomain: 'https://example.com/pricing',
      countryCode: 'ww',
      clientIp: '203.0.113.20',
    });

    expect(outcome.payload.available).toBe(true);
    expect(outcome.payload.domain).toBe('example.com');
    expect(outcome.payload.sources).toEqual(['DataForSEO Labs', 'Similarweb Panel & Engagement']);
    expect(outcome.payload.estimatedVisitsRange).toEqual({
      low: 70000,
      mid: 100000,
      high: 130000,
    });
    expect(outcome.payload.organicVisits).toBe(50000);
    expect(outcome.payload.paidVisits).toBe(10000);
    expect(outcome.payload.organicKeywordsCount).toBe(2100);
    expect(outcome.payload.topKeywords[0]).toMatchObject({
      keyword: 'seo audit software',
      position: 2,
      searchVolume: 12000,
      estimatedTraffic: 2400,
    });
    expect(outcome.payload.topPages[0]).toMatchObject({
      url: 'https://example.com/audit',
      estimatedTraffic: 8500,
      keywordsCount: 140,
    });
    expect(outcome.payload.topCountries[0]).toMatchObject({
      countryCode: 'us',
      countryName: 'United States',
    });
    expect(outcome.payload.engagement).toEqual({
      bounceRate: 42.5,
      pagesPerVisit: 3.45,
      avgVisitDurationSeconds: 195,
    });
    expect(outcome.payload.channels?.organicSearch).toBe(50);

    // Second call uses 7-day cache without counting against daily rate limit
    const cachedOutcome = await service.estimateDomain({
      rawDomain: 'example.com',
      countryCode: 'ww',
      clientIp: '203.0.113.20',
    });
    expect(cachedOutcome.payload.cached).toBe(true);
    expect(cachedOutcome.rateRemaining).toBe(9);
  });
});

describe('Website Traffic Checker - SEO Guide & 8-Question FAQ requirements', () => {
  it('contains at least 900 words and all 8 required FAQ questions', () => {
    const c = websiteTrafficCheckerContent;
    const textChunks: string[] = [
      c.whatIs.heading,
      ...c.whatIs.paragraphs,
      c.howToUse.heading,
      ...c.howToUse.steps.flatMap((s) => [s.title, s.description]),
      c.example.scenario,
      c.example.explanation,
      ...c.tipsAndMistakes.items,
      ...c.faqs.items.flatMap((f) => [f.question, f.answer]),
    ];
    const words = textChunks.join(' ').trim().split(/\s+/).filter(Boolean);
    expect(words.length).toBeGreaterThanOrEqual(900);

    expect(c.faqs.items.length).toBe(8);
    const questions = c.faqs.items.map((f) => f.question);
    expect(questions).toContain('How can I check website traffic for free?');
    expect(questions).toContain('How accurate are website traffic checkers?');
    expect(questions).toContain('How much traffic does a website get?');
    expect(questions).toContain("Can I see a competitor's Google Analytics?");
  });
});
