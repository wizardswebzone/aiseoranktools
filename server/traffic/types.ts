export interface MonthlyTrendPoint {
  month: string; // YYYY-MM
  organicVisits: number;
  paidVisits: number;
  totalVisits: number;
}

export interface TopKeywordMetric {
  keyword: string;
  position: number | null;
  searchVolume: number;
  estimatedTraffic: number;
  url?: string;
}

export interface TopPageMetric {
  url: string;
  estimatedTraffic: number;
  keywordsCount: number;
}

export interface CountryTrafficShare {
  countryCode: string;
  countryName: string;
  estimatedVisits: number;
  sharePercent: number;
}

export interface TrafficChannelsBreakdown {
  direct: number; // percentage 0..100
  organicSearch: number;
  paidSearch: number;
  social: number;
  referral: number;
  email: number;
  display: number;
}

export interface EngagementMetrics {
  bounceRate: number | null; // 0..1 (or 0..100 -> normalized 0..100%)
  pagesPerVisit: number | null;
  avgVisitDurationSeconds: number | null;
}

export interface ProviderEstimateData {
  providerId: 'dataforseo' | 'similarweb';
  providerLabel: string;
  fetchedAt: string;
  estimatedMonthlyVisits: number;
  organicMonthlyVisits: number;
  paidMonthlyVisits: number;
  organicKeywordsCount: number;
  trend: MonthlyTrendPoint[];
  topKeywords: TopKeywordMetric[];
  topPages: TopPageMetric[];
  topCountries: CountryTrafficShare[];
  channels?: TrafficChannelsBreakdown;
  engagement?: EngagementMetrics;
}

export interface TrafficEstimatorProvider {
  readonly id: 'dataforseo' | 'similarweb';
  readonly label: string;
  isConfigured(): boolean;
  fetchEstimate(domain: string, countryCode: string): Promise<ProviderEstimateData | null>;
}

export interface TrafficEstimateRange {
  low: number; // -30%
  mid: number;
  high: number; // +30%
}

export interface TrafficEstimatePayload {
  available: boolean;
  message?: string;
  domain: string;
  countryCode: string;
  countryName: string;
  cached: boolean;
  fetchedAt: string;
  sources: string[];
  estimatedVisitsRange: TrafficEstimateRange;
  organicVisits: number;
  paidVisits: number;
  organicSharePercent: number;
  paidSharePercent: number;
  organicKeywordsCount: number;
  trend: MonthlyTrendPoint[];
  topKeywords: TopKeywordMetric[];
  topPages: TopPageMetric[];
  topCountries: CountryTrafficShare[];
  channels?: TrafficChannelsBreakdown;
  engagement?: EngagementMetrics;
}

export interface TrafficComparisonPayload {
  available: boolean;
  message?: string;
  countryCode: string;
  countryName: string;
  fetchedAt: string;
  results: TrafficEstimatePayload[];
  errors: Array<{ domain: string; message: string }>;
}

export interface GscSiteProperty {
  siteUrl: string;
  permissionLevel: string;
}

export interface GscPeriodSummary {
  label: string;
  startDate: string;
  endDate: string;
  clicks: number;
  impressions: number;
  ctr: number; // percentage 0..100
  position: number;
  dailySeries: Array<{
    date: string;
    clicks: number;
    impressions: number;
  }>;
  topQueries: Array<{
    query: string;
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
  }>;
  topPages: Array<{
    page: string;
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
  }>;
}

export interface GscReportPayload {
  siteUrl: string;
  fetchedAt: string;
  last28Days: GscPeriodSummary;
  last12Months: GscPeriodSummary;
}
