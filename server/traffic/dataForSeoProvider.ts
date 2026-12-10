import { DATAFORSEO_LOCATION_MAP } from '../keywordData';
import type {
  CountryTrafficShare,
  MonthlyTrendPoint,
  ProviderEstimateData,
  TopKeywordMetric,
  TopPageMetric,
  TrafficEstimatorProvider,
} from './types';

// Reverse lookup of common DataForSEO location codes to ISO country code + display name
const LOCATION_CODE_TO_COUNTRY: Record<number, { code: string; name: string }> = {
  2840: { code: 'us', name: 'United States' },
  2826: { code: 'gb', name: 'United Kingdom' },
  2124: { code: 'ca', name: 'Canada' },
  2036: { code: 'au', name: 'Australia' },
  2276: { code: 'de', name: 'Germany' },
  2250: { code: 'fr', name: 'France' },
  2356: { code: 'in', name: 'India' },
  2076: { code: 'br', name: 'Brazil' },
  2724: { code: 'es', name: 'Spain' },
  2380: { code: 'it', name: 'Italy' },
  2528: { code: 'nl', name: 'Netherlands' },
  2702: { code: 'sg', name: 'Singapore' },
  2784: { code: 'ae', name: 'United Arab Emirates' },
  2586: { code: 'pk', name: 'Pakistan' },
  2392: { code: 'jp', name: 'Japan' },
  2484: { code: 'mx', name: 'Mexico' },
  2360: { code: 'id', name: 'Indonesia' },
  2616: { code: 'pl', name: 'Poland' },
  2792: { code: 'tr', name: 'Turkey' },
  2410: { code: 'kr', name: 'South Korea' },
  2752: { code: 'se', name: 'Sweden' },
  2756: { code: 'ch', name: 'Switzerland' },
  2056: { code: 'be', name: 'Belgium' },
  2032: { code: 'ar', name: 'Argentina' },
  2170: { code: 'co', name: 'Colombia' },
  2608: { code: 'ph', name: 'Philippines' },
  2458: { code: 'my', name: 'Malaysia' },
  2764: { code: 'th', name: 'Thailand' },
  2704: { code: 'vn', name: 'Vietnam' },
  2710: { code: 'za', name: 'South Africa' },
  2566: { code: 'ng', name: 'Nigeria' },
  2818: { code: 'eg', name: 'Egypt' },
  2682: { code: 'sa', name: 'Saudi Arabia' },
};

function formatDateYmd(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export class DataForSeoTrafficProvider implements TrafficEstimatorProvider {
  public readonly id = 'dataforseo' as const;
  public readonly label = 'DataForSEO Labs';

  private readonly login?: string;
  private readonly password?: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options?: {
    login?: string;
    password?: string;
    fetchImpl?: typeof fetch;
  }) {
    this.login = options?.login;
    this.password = options?.password;
    this.fetchImpl = options?.fetchImpl ?? fetch;
  }

  private getCredentials(): { login: string; password: string } | null {
    const login = (this.login ?? process.env.DATAFORSEO_LOGIN ?? '').trim();
    const password = (this.password ?? process.env.DATAFORSEO_PASSWORD ?? '').trim();
    if (!login || !password) return null;
    return { login, password };
  }

  public isConfigured(): boolean {
    return this.getCredentials() !== null;
  }

  private async postEndpoint(endpoint: string, tasksPayload: unknown[]): Promise<any> {
    const creds = this.getCredentials();
    if (!creds) return null;
    const authToken = Buffer.from(`${creds.login}:${creds.password}`).toString('base64');

    const res = await this.fetchImpl(`https://api.dataforseo.com/v3/${endpoint}`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(tasksPayload),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      throw new Error(`DataForSEO ${endpoint} responded with HTTP ${res.status}`);
    }
    const json = await res.json();
    const task = Array.isArray(json?.tasks) ? json.tasks[0] : null;
    if (!task || (typeof task.status_code === 'number' && task.status_code >= 40000)) {
      return null;
    }
    return task.result?.[0] ?? null;
  }

  public async fetchEstimate(
    domain: string,
    countryCode: string
  ): Promise<ProviderEstimateData | null> {
    if (!this.isConfigured()) return null;

    const normalizedCountry = (countryCode || 'ww').toLowerCase().trim();
    const isWorldwide = normalizedCountry === 'ww' || normalizedCountry === 'worldwide';
    const mappedLoc = !isWorldwide
      ? DATAFORSEO_LOCATION_MAP[normalizedCountry] || DATAFORSEO_LOCATION_MAP.us
      : null;

    // 1. Domain Rank Overview (omit location_code when Worldwide to retrieve multi-country totals)
    const overviewTask: Record<string, unknown> = { target: domain };
    if (mappedLoc) {
      overviewTask.location_code = mappedLoc.locationCode;
      overviewTask.language_code = mappedLoc.languageCode;
    } else {
      overviewTask.limit = 1000;
    }

    const overviewResult = await this.postEndpoint(
      'dataforseo_labs/google/domain_rank_overview/live',
      [overviewTask]
    );

    const overviewItems: any[] = Array.isArray(overviewResult?.items) ? overviewResult.items : [];
    if (overviewItems.length === 0) {
      return null;
    }

    let organicVisits = 0;
    let paidVisits = 0;
    let organicKeywordsCount = 0;
    const countryTotals = new Map<number, number>();
    let topLocationCode = mappedLoc?.locationCode ?? 2840;
    let topLocationTraffic = -1;

    for (const item of overviewItems) {
      const orgEtv = Math.max(0, Math.round(Number(item?.metrics?.organic?.etv ?? 0)));
      const paidEtv = Math.max(0, Math.round(Number(item?.metrics?.paid?.etv ?? 0)));
      const orgCount = Math.max(0, Math.round(Number(item?.metrics?.organic?.count ?? 0)));
      const locCode = Number(item?.location_code ?? 0);

      organicVisits += orgEtv;
      paidVisits += paidEtv;
      organicKeywordsCount = isWorldwide
        ? organicKeywordsCount + orgCount
        : Math.max(organicKeywordsCount, orgCount);

      if (locCode > 0) {
        const locTotal = orgEtv + paidEtv;
        countryTotals.set(locCode, (countryTotals.get(locCode) ?? 0) + locTotal);
        if (locTotal > topLocationTraffic) {
          topLocationTraffic = locTotal;
          topLocationCode = locCode;
        }
      }
    }

    const totalEstimatedVisits = Math.max(0, organicVisits + paidVisits);
    const detailLocationCode = mappedLoc?.locationCode ?? (topLocationCode || 2840);
    const detailLang =
      mappedLoc?.languageCode ??
      Object.values(DATAFORSEO_LOCATION_MAP).find((v) => v.locationCode === detailLocationCode)
        ?.languageCode ??
      'en';

    const now = new Date();
    const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);

    // 2. Fetch 12-month historical trend, top 10 keywords, and top 10 pages concurrently
    const [historyRes, keywordsRes, pagesRes] = await Promise.allSettled([
      this.postEndpoint('dataforseo_labs/google/historical_rank_overview/live', [
        {
          target: domain,
          location_code: detailLocationCode,
          language_code: detailLang,
          date_from: formatDateYmd(twelveMonthsAgo),
          date_to: formatDateYmd(now),
        },
      ]),
      this.postEndpoint('dataforseo_labs/google/ranked_keywords/live', [
        {
          target: domain,
          location_code: detailLocationCode,
          language_code: detailLang,
          limit: 10,
          order_by: ['ranked_serp_element.serp_item.etv,desc'],
        },
      ]),
      this.postEndpoint('dataforseo_labs/google/relevant_pages/live', [
        {
          target: domain,
          location_code: detailLocationCode,
          language_code: detailLang,
          limit: 10,
          order_by: ['metrics.organic.etv,desc'],
        },
      ]),
    ]);

    // Parse 12-month trend
    const trend: MonthlyTrendPoint[] = [];
    if (historyRes.status === 'fulfilled' && Array.isArray(historyRes.value?.items)) {
      const sorted = [...historyRes.value.items].sort((a: any, b: any) => {
        const ay = Number(a?.year ?? 0);
        const by = Number(b?.year ?? 0);
        if (ay !== by) return ay - by;
        return Number(a?.month ?? 0) - Number(b?.month ?? 0);
      });
      for (const h of sorted.slice(-12)) {
        const y = Number(h?.year ?? 0);
        const m = Number(h?.month ?? 0);
        if (!y || !m) continue;
        const org = Math.max(0, Math.round(Number(h?.metrics?.organic?.etv ?? 0)));
        const paid = Math.max(0, Math.round(Number(h?.metrics?.paid?.etv ?? 0)));
        trend.push({
          month: `${y}-${String(m).padStart(2, '0')}`,
          organicVisits: org,
          paidVisits: paid,
          totalVisits: org + paid,
        });
      }
    }

    // Parse top 10 keywords with SERP positions
    const topKeywords: TopKeywordMetric[] = [];
    if (keywordsRes.status === 'fulfilled' && Array.isArray(keywordsRes.value?.items)) {
      for (const item of keywordsRes.value.items.slice(0, 10)) {
        const kw = String(item?.keyword_data?.keyword ?? '').trim();
        if (!kw) continue;
        const serpItem = item?.ranked_serp_element?.serp_item;
        const pos =
          typeof serpItem?.rank_group === 'number'
            ? serpItem.rank_group
            : typeof serpItem?.rank_absolute === 'number'
            ? serpItem.rank_absolute
            : null;
        const searchVolume = Math.max(
          0,
          Math.round(Number(item?.keyword_data?.keyword_info?.search_volume ?? 0))
        );
        const estimatedTraffic = Math.max(0, Math.round(Number(serpItem?.etv ?? 0)));
        topKeywords.push({
          keyword: kw,
          position: pos,
          searchVolume,
          estimatedTraffic,
          url: typeof serpItem?.url === 'string' ? serpItem.url : undefined,
        });
      }
    }

    // Parse top 10 pages
    const topPages: TopPageMetric[] = [];
    if (pagesRes.status === 'fulfilled' && Array.isArray(pagesRes.value?.items)) {
      for (const item of pagesRes.value.items.slice(0, 10)) {
        const pageUrl = String(item?.page_address ?? '').trim();
        if (!pageUrl) continue;
        const etv = Math.max(0, Math.round(Number(item?.metrics?.organic?.etv ?? 0)));
        const kwCount = Math.max(0, Math.round(Number(item?.metrics?.organic?.count ?? 0)));
        topPages.push({
          url: pageUrl,
          estimatedTraffic: etv,
          keywordsCount: kwCount,
        });
      }
    }

    // Build top countries breakdown
    const topCountries: CountryTrafficShare[] = Array.from(countryTotals.entries())
      .filter(([, visits]) => visits > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([locCode, visits]) => {
        const countryInfo = LOCATION_CODE_TO_COUNTRY[locCode] ?? {
          code: String(locCode),
          name: `Market #${locCode}`,
        };
        const sharePercent =
          totalEstimatedVisits > 0
            ? Number(((visits / totalEstimatedVisits) * 100).toFixed(1))
            : 0;
        return {
          countryCode: countryInfo.code,
          countryName: countryInfo.name,
          estimatedVisits: visits,
          sharePercent,
        };
      });

    return {
      providerId: this.id,
      providerLabel: this.label,
      fetchedAt: new Date().toISOString(),
      estimatedMonthlyVisits: totalEstimatedVisits,
      organicMonthlyVisits: organicVisits,
      paidMonthlyVisits: paidVisits,
      organicKeywordsCount,
      trend,
      topKeywords,
      topPages,
      topCountries,
    };
  }
}
