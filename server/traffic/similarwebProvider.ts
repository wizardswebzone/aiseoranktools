import type {
  CountryTrafficShare,
  EngagementMetrics,
  MonthlyTrendPoint,
  ProviderEstimateData,
  TrafficChannelsBreakdown,
  TrafficEstimatorProvider,
} from './types';

function toYearMonth(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export class SimilarwebTrafficProvider implements TrafficEstimatorProvider {
  public readonly id = 'similarweb' as const;
  public readonly label = 'Similarweb Panel & Engagement';

  private readonly apiKey?: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options?: { apiKey?: string; fetchImpl?: typeof fetch }) {
    this.apiKey = options?.apiKey;
    this.fetchImpl = options?.fetchImpl ?? fetch;
  }

  private getApiKey(): string | null {
    const key = (this.apiKey ?? process.env.SIMILARWEB_API_KEY ?? '').trim();
    return key || null;
  }

  public isConfigured(): boolean {
    return this.getApiKey() !== null;
  }

  private async getJson(url: string): Promise<any | null> {
    const res = await this.fetchImpl(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    return await res.json();
  }

  public async fetchEstimate(
    domain: string,
    countryCode: string
  ): Promise<ProviderEstimateData | null> {
    const apiKey = this.getApiKey();
    if (!apiKey) return null;

    const normalizedCountry = (countryCode || 'ww').toLowerCase().trim();
    const swCountry =
      normalizedCountry === 'ww' || normalizedCountry === 'worldwide'
        ? 'world'
        : normalizedCountry;

    // Similarweb monthly endpoints expect completed full months (ending previous month)
    const now = new Date();
    const endMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const startMonthDate = new Date(endMonthDate.getFullYear(), endMonthDate.getMonth() - 11, 1);
    const startYm = toYearMonth(startMonthDate);
    const endYm = toYearMonth(endMonthDate);

    const commonParams = `api_key=${encodeURIComponent(
      apiKey
    )}&start_date=${startYm}&end_date=${endYm}&country=${encodeURIComponent(
      swCountry
    )}&granularity=monthly&main_domain_only=false`;

    const latestParams = `api_key=${encodeURIComponent(
      apiKey
    )}&start_date=${endYm}&end_date=${endYm}&country=${encodeURIComponent(
      swCountry
    )}&granularity=monthly&main_domain_only=false`;

    const encodedDomain = encodeURIComponent(domain);
    const base = `https://api.similarweb.com/v1/website/${encodedDomain}`;

    const [visitsRes, bounceRes, pagesRes, durationRes, channelsRes, geoRes] =
      await Promise.allSettled([
        this.getJson(`${base}/total-traffic-and-engagement/visits?${commonParams}`),
        this.getJson(`${base}/total-traffic-and-engagement/bounce-rate?${latestParams}`),
        this.getJson(`${base}/total-traffic-and-engagement/pages-per-visit?${latestParams}`),
        this.getJson(`${base}/total-traffic-and-engagement/average-visit-duration?${latestParams}`),
        this.getJson(`${base}/traffic-sources/overview-share?${latestParams}`),
        swCountry === 'world'
          ? this.getJson(`${base}/geo/traffic-by-country?${latestParams}`)
          : Promise.resolve(null),
      ]);

    const visitsArr: any[] =
      visitsRes.status === 'fulfilled' && Array.isArray(visitsRes.value?.visits)
        ? visitsRes.value.visits
        : [];

    if (visitsArr.length === 0) {
      return null;
    }

    const latestVisits = Math.max(
      0,
      Math.round(Number(visitsArr[visitsArr.length - 1]?.visits ?? 0))
    );

    // Channels share breakdown
    let channels: TrafficChannelsBreakdown | undefined;
    let organicShare = 0;
    let paidShare = 0;
    if (channelsRes.status === 'fulfilled' && channelsRes.value?.overview) {
      const rawOverview = channelsRes.value.overview;
      const bySource: Record<string, number> = {};
      if (Array.isArray(rawOverview)) {
        for (const row of rawOverview) {
          const name = String(row?.source_type ?? row?.name ?? '').toLowerCase();
          const share = Number(row?.share ?? row?.value ?? 0);
          if (name) {
            bySource[name] = share <= 1 ? share * 100 : share;
          }
        }
      }
      const roundPct = (val: number) => Number(Math.max(0, Math.min(100, val)).toFixed(1));
      const direct = roundPct(bySource.direct ?? 0);
      const organicSearch = roundPct(bySource['organic search'] ?? bySource.search ?? 0);
      const paidSearch = roundPct(bySource['paid search'] ?? bySource['paid referrals'] ?? 0);
      const social = roundPct(bySource.social ?? 0);
      const referral = roundPct(bySource.referrals ?? bySource.referral ?? 0);
      const email = roundPct(bySource.mail ?? bySource.email ?? 0);
      const display = roundPct(bySource['display ads'] ?? bySource.display ?? 0);

      channels = {
        direct,
        organicSearch,
        paidSearch,
        social,
        referral,
        email,
        display,
      };
      organicShare = organicSearch / 100;
      paidShare = (paidSearch + display) / 100;
    }

    const bounceRaw =
      bounceRes.status === 'fulfilled' && Array.isArray(bounceRes.value?.bounce_rate)
        ? bounceRes.value.bounce_rate[0]?.bounce_rate
        : null;
    const pagesRaw =
      pagesRes.status === 'fulfilled' && Array.isArray(pagesRes.value?.pages_per_visit)
        ? pagesRes.value.pages_per_visit[0]?.pages_per_visit
        : null;
    const durationRaw =
      durationRes.status === 'fulfilled' &&
      Array.isArray(durationRes.value?.average_visit_duration)
        ? durationRes.value.average_visit_duration[0]?.average_visit_duration
        : null;

    const engagement: EngagementMetrics = {
      bounceRate:
        typeof bounceRaw === 'number'
          ? Number((bounceRaw <= 1 ? bounceRaw * 100 : bounceRaw).toFixed(1))
          : null,
      pagesPerVisit:
        typeof pagesRaw === 'number' ? Number(pagesRaw.toFixed(2)) : null,
      avgVisitDurationSeconds:
        typeof durationRaw === 'number' ? Math.round(durationRaw) : null,
    };

    const trend: MonthlyTrendPoint[] = visitsArr.slice(-12).map((row: any) => {
      const total = Math.max(0, Math.round(Number(row?.visits ?? 0)));
      const dateStr = String(row?.date ?? '').slice(0, 7);
      const org = organicShare > 0 ? Math.round(total * organicShare) : 0;
      const paid = paidShare > 0 ? Math.round(total * paidShare) : 0;
      return {
        month: dateStr,
        organicVisits: org,
        paidVisits: paid,
        totalVisits: total,
      };
    });

    const topCountries: CountryTrafficShare[] = [];
    if (geoRes.status === 'fulfilled' && Array.isArray(geoRes.value?.records)) {
      for (const r of geoRes.value.records.slice(0, 10)) {
        const share = Number(r?.share ?? 0);
        const sharePct = Number((share <= 1 ? share * 100 : share).toFixed(1));
        topCountries.push({
          countryCode: String(r?.country_code ?? r?.country ?? '').toLowerCase(),
          countryName: String(r?.country_name ?? r?.country ?? 'Unknown'),
          estimatedVisits: Math.round(latestVisits * (sharePct / 100)),
          sharePercent: sharePct,
        });
      }
    }

    return {
      providerId: this.id,
      providerLabel: this.label,
      fetchedAt: new Date().toISOString(),
      estimatedMonthlyVisits: latestVisits,
      organicMonthlyVisits: Math.round(latestVisits * organicShare),
      paidMonthlyVisits: Math.round(latestVisits * paidShare),
      organicKeywordsCount: 0,
      trend,
      topKeywords: [],
      topPages: [],
      topCountries,
      channels,
      engagement,
    };
  }
}
