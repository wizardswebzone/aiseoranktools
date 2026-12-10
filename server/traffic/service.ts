import { DATAFORSEO_LOCATION_MAP } from '../keywordData';
import { DataForSeoTrafficProvider } from './dataForSeoProvider';
import { SimilarwebTrafficProvider } from './similarwebProvider';
import type {
  ProviderEstimateData,
  TrafficComparisonPayload,
  TrafficEstimatePayload,
  TrafficEstimateRange,
  TrafficEstimatorProvider,
} from './types';
import {
  InvalidDomainError,
  TrafficDailyRateLimiter,
  TrafficEstimateCache,
  validateDomainWithDns,
} from './validation';

const COUNTRY_NAME_MAP: Record<string, string> = {
  ww: 'Worldwide',
  worldwide: 'Worldwide',
  ...Object.fromEntries(
    Object.entries(DATAFORSEO_LOCATION_MAP).map(([code, v]) => [code, v.name])
  ),
};

export function resolveCountryInfo(countryCode?: string): { code: string; name: string } {
  const raw = String(countryCode || 'ww').trim().toLowerCase();
  if (!raw || raw === 'ww' || raw === 'worldwide' || raw === 'world') {
    return { code: 'ww', name: 'Worldwide' };
  }
  if (COUNTRY_NAME_MAP[raw]) {
    return { code: raw, name: COUNTRY_NAME_MAP[raw] };
  }
  return { code: 'ww', name: 'Worldwide' };
}

export function computePlusMinus30Range(midEstimate: number): TrafficEstimateRange {
  const safeMid = Math.max(0, Math.round(Number.isFinite(midEstimate) ? midEstimate : 0));
  return {
    low: Math.max(0, Math.round(safeMid * 0.7)),
    mid: safeMid,
    high: Math.max(0, Math.round(safeMid * 1.3)),
  };
}

export function mergeProviderResults(
  domain: string,
  countryCode: string,
  countryName: string,
  df: ProviderEstimateData | null,
  sw: ProviderEstimateData | null
): TrafficEstimatePayload | null {
  if (!df && !sw) {
    return null;
  }

  const sources: string[] = [];
  if (df) sources.push(df.providerLabel);
  if (sw) sources.push(sw.providerLabel);

  // If Similarweb is available, use its panel-calibrated total visits when > 0,
  // otherwise use DataForSEO search traffic estimate (organic + paid).
  const dfTotal = df ? df.estimatedMonthlyVisits : 0;
  const swTotal = sw ? sw.estimatedMonthlyVisits : 0;
  const primaryTotal = swTotal > 0 ? swTotal : dfTotal;

  const organicVisits = df ? df.organicMonthlyVisits : sw?.organicMonthlyVisits ?? 0;
  const paidVisits = df ? df.paidMonthlyVisits : sw?.paidMonthlyVisits ?? 0;
  const splitSum = organicVisits + paidVisits;
  const organicSharePercent =
    splitSum > 0 ? Number(((organicVisits / splitSum) * 100).toFixed(1)) : 100;
  const paidSharePercent =
    splitSum > 0 ? Number(((paidVisits / splitSum) * 100).toFixed(1)) : 0;

  return {
    available: true,
    domain,
    countryCode,
    countryName,
    cached: false,
    fetchedAt: new Date().toISOString(),
    sources,
    estimatedVisitsRange: computePlusMinus30Range(primaryTotal),
    organicVisits,
    paidVisits,
    organicSharePercent,
    paidSharePercent,
    organicKeywordsCount: df?.organicKeywordsCount ?? 0,
    trend: sw && sw.trend.length > 0 ? sw.trend : df?.trend ?? [],
    topKeywords: df?.topKeywords ?? [],
    topPages: df?.topPages ?? [],
    topCountries:
      sw && sw.topCountries.length > 0
        ? sw.topCountries
        : df?.topCountries ?? [],
    channels: sw?.channels,
    engagement: sw?.engagement,
  };
}

export class TrafficEstimatorService {
  private readonly primaryProvider: TrafficEstimatorProvider;
  private readonly secondaryProvider?: TrafficEstimatorProvider;
  private readonly cache: TrafficEstimateCache;
  private readonly rateLimiter: TrafficDailyRateLimiter;
  private readonly dnsValidator: (raw: string) => Promise<string>;

  constructor(options?: {
    primaryProvider?: TrafficEstimatorProvider;
    secondaryProvider?: TrafficEstimatorProvider;
    cache?: TrafficEstimateCache;
    rateLimiter?: TrafficDailyRateLimiter;
    dnsValidator?: (raw: string) => Promise<string>;
  }) {
    this.primaryProvider = options?.primaryProvider ?? new DataForSeoTrafficProvider();
    this.secondaryProvider = options?.secondaryProvider ?? new SimilarwebTrafficProvider();
    this.cache = options?.cache ?? new TrafficEstimateCache();
    this.rateLimiter = options?.rateLimiter ?? new TrafficDailyRateLimiter();
    this.dnsValidator = options?.dnsValidator ?? ((raw) => validateDomainWithDns(raw));
  }

  public hasConfiguredProvider(): boolean {
    return (
      this.primaryProvider.isConfigured() ||
      Boolean(this.secondaryProvider?.isConfigured())
    );
  }

  public getRateLimitStatus(ip: string): { remaining: number; resetAt: number } {
    return this.rateLimiter.peek(ip);
  }

  public async estimateDomain(options: {
    rawDomain: string;
    countryCode?: string;
    clientIp: string;
  }): Promise<{
    statusCode: number;
    payload: TrafficEstimatePayload;
    rateRemaining?: number;
  }> {
    const domain = await this.dnsValidator(options.rawDomain);
    const country = resolveCountryInfo(options.countryCode);

    // Check 7-day cache first so repeat lookups don't fail when keys aren't billed
    const cached = this.cache.get(domain, country.code);
    if (cached) {
      return {
        statusCode: 200,
        payload: cached,
        rateRemaining: this.rateLimiter.peek(options.clientIp).remaining,
      };
    }

    // If no third-party provider API keys are configured, return friendly unavailable response
    // and NEVER synthesize traffic numbers with Gemini or random generators.
    if (!this.hasConfiguredProvider()) {
      return {
        statusCode: 200,
        payload: {
          available: false,
          message:
            'Traffic data temporarily unavailable. No third-party traffic provider is currently configured.',
          domain,
          countryCode: country.code,
          countryName: country.name,
          cached: false,
          fetchedAt: new Date().toISOString(),
          sources: [],
          estimatedVisitsRange: { low: 0, mid: 0, high: 0 },
          organicVisits: 0,
          paidVisits: 0,
          organicSharePercent: 0,
          paidSharePercent: 0,
          organicKeywordsCount: 0,
          trend: [],
          topKeywords: [],
          topPages: [],
          topCountries: [],
        },
        rateRemaining: this.rateLimiter.peek(options.clientIp).remaining,
      };
    }

    // Enforce 10 checks per IP per day
    const rate = this.rateLimiter.consume(options.clientIp, 1);
    if (!rate.allowed) {
      throw new InvalidDomainError(
        rate.message || 'Daily rate limit reached (10 checks per day).',
        429
      );
    }

    const [primaryRes, secondaryRes] = await Promise.allSettled([
      this.primaryProvider.isConfigured()
        ? this.primaryProvider.fetchEstimate(domain, country.code)
        : Promise.resolve(null),
      this.secondaryProvider?.isConfigured()
        ? this.secondaryProvider.fetchEstimate(domain, country.code)
        : Promise.resolve(null),
    ]);

    const dfData = primaryRes.status === 'fulfilled' ? primaryRes.value : null;
    const swData = secondaryRes.status === 'fulfilled' ? secondaryRes.value : null;

    const merged = mergeProviderResults(domain, country.code, country.name, dfData, swData);
    if (!merged) {
      return {
        statusCode: 200,
        payload: {
          available: false,
          message: `Traffic data temporarily unavailable for ${domain}. The domain may have insufficient ranking or panel coverage in ${country.name}.`,
          domain,
          countryCode: country.code,
          countryName: country.name,
          cached: false,
          fetchedAt: new Date().toISOString(),
          sources: [],
          estimatedVisitsRange: { low: 0, mid: 0, high: 0 },
          organicVisits: 0,
          paidVisits: 0,
          organicSharePercent: 0,
          paidSharePercent: 0,
          organicKeywordsCount: 0,
          trend: [],
          topKeywords: [],
          topPages: [],
          topCountries: [],
        },
        rateRemaining: rate.remaining,
      };
    }

    this.cache.set(domain, country.code, merged);
    return {
      statusCode: 200,
      payload: merged,
      rateRemaining: rate.remaining,
    };
  }

  public async compareDomains(options: {
    rawDomains: string[];
    countryCode?: string;
    clientIp: string;
  }): Promise<{
    statusCode: number;
    payload: TrafficComparisonPayload;
    rateRemaining?: number;
  }> {
    const country = resolveCountryInfo(options.countryCode);
    const uniqueInput = Array.from(
      new Set(
        options.rawDomains
          .map((d) => String(d || '').trim())
          .filter(Boolean)
      )
    ).slice(0, 3);

    if (uniqueInput.length === 0) {
      throw new InvalidDomainError('Please enter at least one valid domain to compare.');
    }

    const validatedDomains: string[] = [];
    const errors: Array<{ domain: string; message: string }> = [];

    for (const raw of uniqueInput) {
      try {
        const clean = await this.dnsValidator(raw);
        if (!validatedDomains.includes(clean)) {
          validatedDomains.push(clean);
        }
      } catch (err: any) {
        errors.push({
          domain: raw,
          message: err?.message || 'Invalid domain format.',
        });
      }
    }

    if (validatedDomains.length === 0) {
      throw new InvalidDomainError(
        errors[0]?.message || 'Please enter valid public domain names.'
      );
    }

    if (!this.hasConfiguredProvider()) {
      return {
        statusCode: 200,
        payload: {
          available: false,
          message:
            'Traffic data temporarily unavailable. No third-party traffic provider is currently configured.',
          countryCode: country.code,
          countryName: country.name,
          fetchedAt: new Date().toISOString(),
          results: [],
          errors,
        },
        rateRemaining: this.rateLimiter.peek(options.clientIp).remaining,
      };
    }

    const results: TrafficEstimatePayload[] = [];
    for (const domain of validatedDomains) {
      const outcome = await this.estimateDomain({
        rawDomain: domain,
        countryCode: country.code,
        clientIp: options.clientIp,
      });
      if (outcome.payload.available) {
        results.push(outcome.payload);
      } else {
        errors.push({
          domain,
          message: outcome.payload.message || 'No traffic data returned.',
        });
      }
    }

    return {
      statusCode: 200,
      payload: {
        available: results.length > 0,
        message:
          results.length === 0
            ? errors[0]?.message || 'Traffic data temporarily unavailable.'
            : undefined,
        countryCode: country.code,
        countryName: country.name,
        fetchedAt: new Date().toISOString(),
        results,
        errors,
      },
      rateRemaining: this.rateLimiter.peek(options.clientIp).remaining,
    };
  }
}

export const defaultTrafficEstimatorService = new TrafficEstimatorService();
