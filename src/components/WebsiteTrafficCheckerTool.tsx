import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowUpDown,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  Globe,
  Info,
  KeyRound,
  Layers,
  Loader2,
  LogOut,
  Search,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { SEO_PAGES } from '../seo/pages';
import { COUNTRIES } from '../utils/countryData';
import { trackToolUsed } from '../utils/analytics';

type TrafficMode = 'estimate' | 'compare' | 'gsc';
type GscPeriodKey = 'last28Days' | 'last12Months';

interface MonthlyTrendPoint {
  month: string;
  organicVisits: number;
  paidVisits: number;
  totalVisits: number;
}

interface TopKeywordMetric {
  keyword: string;
  position: number | null;
  searchVolume: number;
  estimatedTraffic: number;
  url?: string;
}

interface TopPageMetric {
  url: string;
  estimatedTraffic: number;
  keywordsCount: number;
}

interface CountryTrafficShare {
  countryCode: string;
  countryName: string;
  estimatedVisits: number;
  sharePercent: number;
}

interface TrafficChannelsBreakdown {
  direct: number;
  organicSearch: number;
  paidSearch: number;
  social: number;
  referral: number;
  email: number;
  display: number;
}

interface EngagementMetrics {
  bounceRate: number | null;
  pagesPerVisit: number | null;
  avgVisitDurationSeconds: number | null;
}

interface TrafficEstimateResponse {
  available: boolean;
  message?: string;
  error?: string;
  domain: string;
  countryCode: string;
  countryName: string;
  cached: boolean;
  fetchedAt: string;
  sources: string[];
  estimatedVisitsRange: {
    low: number;
    mid: number;
    high: number;
  };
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
  rateRemaining?: number;
}

interface TrafficComparisonResponse {
  available: boolean;
  message?: string;
  error?: string;
  countryCode: string;
  countryName: string;
  fetchedAt: string;
  results: TrafficEstimateResponse[];
  errors: Array<{ domain: string; message: string }>;
  rateRemaining?: number;
}

interface GscSiteProperty {
  siteUrl: string;
  permissionLevel: string;
}

interface GscPeriodSummary {
  label: string;
  startDate: string;
  endDate: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  dailySeries: Array<{ date: string; clicks: number; impressions: number }>;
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

interface GscReportPayload {
  siteUrl: string;
  fetchedAt: string;
  last28Days: GscPeriodSummary;
  last12Months: GscPeriodSummary;
}

function formatCompact(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return Math.round(n).toLocaleString();
}

function formatDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) return '—';
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

const TrendChartSvg: React.FC<{
  points: Array<{ label: string; primary: number; secondary?: number }>;
  primaryLabel: string;
  secondaryLabel?: string;
}> = ({ points, primaryLabel, secondaryLabel }) => {
  if (!points || points.length === 0) {
    return (
      <div className="p-6 text-center text-xs text-text-muted bg-surface-2 rounded-xl border border-border">
        No historical monthly points returned for this period.
      </div>
    );
  }

  const width = 760;
  const height = 220;
  const padLeft = 52;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxVal = Math.max(
    1,
    ...points.map((p) => Math.max(p.primary, p.secondary ?? 0))
  );

  const coords = points.map((p, i) => {
    const x =
      points.length === 1
        ? padLeft + innerW / 2
        : padLeft + (i / (points.length - 1)) * innerW;
    const yPrimary = padTop + innerH - (p.primary / maxVal) * innerH;
    const ySecondary =
      p.secondary !== undefined
        ? padTop + innerH - (p.secondary / maxVal) * innerH
        : undefined;
    return { ...p, x, yPrimary, ySecondary };
  });

  const primaryPath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.yPrimary.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 1
      ? `${primaryPath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : '';

  const secondaryPath =
    secondaryLabel && coords.every((c) => c.ySecondary !== undefined)
      ? coords
          .map(
            (c, idx) =>
              `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${(c.ySecondary ?? 0).toFixed(1)}`
          )
          .join(' ')
      : '';

  const gridTicks = [0, 0.25, 0.5, 0.75, 1];
  const labelStep = Math.max(1, Math.ceil(coords.length / 6));

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-end gap-4 text-xs text-text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-primary inline-block rounded" />
          <span className="font-semibold text-text">{primaryLabel}</span>
        </span>
        {secondaryPath && secondaryLabel && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-emerald-500 inline-block rounded" />
            <span className="font-semibold text-text">{secondaryLabel}</span>
          </span>
        )}
      </div>
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${primaryLabel} trend chart`}
          className="w-full min-w-[480px] h-auto text-text-muted"
        >
          {gridTicks.map((t) => {
            const y = padTop + innerH - t * innerH;
            const val = Math.round(maxVal * t);
            return (
              <g key={t}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="currentColor"
                >
                  {formatCompact(val)}
                </text>
              </g>
            );
          })}

          {areaPath && (
            <path d={areaPath} fill="var(--cat-research)" fillOpacity="0.12" />
          )}

          <path
            d={primaryPath}
            fill="none"
            stroke="var(--cat-research)"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {secondaryPath && (
            <path
              d={secondaryPath}
              fill="none"
              stroke="var(--cat-technical)"
              strokeWidth="2"
              strokeDasharray="4 3"
              strokeLinejoin="round"
            />
          )}

          {coords.map((c, idx) => (
            <g key={`${c.label}-${idx}`}>
              <circle
                cx={c.x}
                cy={c.yPrimary}
                r={coords.length <= 16 ? 3.5 : 2}
                fill="var(--cat-research)"
              >
                <title>{`${c.label}: ${c.primary.toLocaleString()}`}</title>
              </circle>
              {idx % labelStep === 0 || idx === coords.length - 1 ? (
                <text
                  x={c.x}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="10"
                  fill="currentColor"
                >
                  {c.label}
                </text>
              ) : null}
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
};

export const WebsiteTrafficCheckerTool: React.FC = () => {
  const pageConfig = SEO_PAGES['/website-traffic-checker'];

  const [mode, setMode] = useState<TrafficMode>('estimate');
  const [country, setCountry] = useState<string>('ww');

  // Mode 1: Single domain estimate
  const [domainInput, setDomainInput] = useState<string>('');
  const [estimateLoading, setEstimateLoading] = useState<boolean>(false);
  const [estimateError, setEstimateError] = useState<string | null>(null);
  const [estimateResult, setEstimateResult] = useState<TrafficEstimateResponse | null>(null);
  const [rateRemaining, setRateRemaining] = useState<number | null>(null);

  // Mode 1 Compare up to 3 domains
  const [compareDomainsInput, setCompareDomainsInput] = useState<[string, string, string]>([
    '',
    '',
    '',
  ]);
  const [compareLoading, setCompareLoading] = useState<boolean>(false);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [compareResult, setCompareResult] = useState<TrafficComparisonResponse | null>(null);

  // Mode 2: Verify my own site (Google Search Console read-only OAuth in memory only)
  const [gscSessionToken, setGscSessionToken] = useState<string | null>(null);
  const [gscConnecting, setGscConnecting] = useState<boolean>(false);
  const [gscError, setGscError] = useState<string | null>(null);
  const [gscSites, setGscSites] = useState<GscSiteProperty[]>([]);
  const [selectedSiteUrl, setSelectedSiteUrl] = useState<string>('');
  const [gscReportLoading, setGscReportLoading] = useState<boolean>(false);
  const [gscReport, setGscReport] = useState<GscReportPayload | null>(null);
  const [gscPeriod, setGscPeriod] = useState<GscPeriodKey>('last28Days');

  const fetchGscSites = useCallback(async (token: string) => {
    setGscError(null);
    try {
      const res = await fetch('/api/traffic/gsc/sites', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setGscError(data?.error || 'Could not load Search Console properties.');
        if (res.status === 401) {
          setGscSessionToken(null);
          setGscSites([]);
          setGscReport(null);
        }
        return;
      }
      const list: GscSiteProperty[] = Array.isArray(data.sites) ? data.sites : [];
      setGscSites(list);
      if (list.length > 0) {
        setSelectedSiteUrl(list[0].siteUrl);
      }
    } catch {
      setGscError('Network error while loading verified Search Console properties.');
    }
  }, []);

  const fetchGscSiteReport = useCallback(async (token: string, siteUrl: string) => {
    if (!siteUrl) return;
    setGscReportLoading(true);
    setGscError(null);
    try {
      const res = await fetch('/api/traffic/gsc/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ siteUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGscError(data?.error || 'Could not load Search Console metrics for this property.');
        if (res.status === 401) {
          setGscSessionToken(null);
          setGscSites([]);
          setGscReport(null);
        }
        return;
      }
      setGscReport(data as GscReportPayload);
      trackToolUsed('website-traffic-checker-gsc');
    } catch {
      setGscError('Network error while querying Search Console analytics.');
    } finally {
      setGscReportLoading(false);
    }
  }, []);

  // Automatically load report whenever user selects a different verified Search Console property
  useEffect(() => {
    if (gscSessionToken && selectedSiteUrl) {
      fetchGscSiteReport(gscSessionToken, selectedSiteUrl);
    }
  }, [gscSessionToken, selectedSiteUrl, fetchGscSiteReport]);

  // Listen for OAuth popup completion postMessage (kept strictly in React memory)
  useEffect(() => {
    const handleOAuthMessage = (event: MessageEvent) => {
      const payload = event.data;
      if (!payload || typeof payload !== 'object') return;
      if (payload.type === 'GSC_OAUTH_SUCCESS' && typeof payload.sessionToken === 'string') {
        setGscConnecting(false);
        setGscError(null);
        setGscSessionToken(payload.sessionToken);
        fetchGscSites(payload.sessionToken);
      } else if (payload.type === 'GSC_OAUTH_ERROR') {
        setGscConnecting(false);
        setGscError(
          typeof payload.error === 'string'
            ? payload.error
            : 'Google Search Console authorization failed.'
        );
      }
    };
    window.addEventListener('message', handleOAuthMessage);
    return () => window.removeEventListener('message', handleOAuthMessage);
  }, [fetchGscSites]);

  const handleEstimateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEstimateError(null);
    if (!domainInput.trim()) {
      setEstimateError('Please enter a website domain (e.g. example.com).');
      return;
    }

    setEstimateLoading(true);
    try {
      const res = await fetch('/api/traffic/estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domain: domainInput.trim(),
          country,
        }),
      });
      const data = (await res.json()) as TrafficEstimateResponse;
      if (!res.ok) {
        setEstimateError(data?.error || 'Unable to check traffic for this domain.');
        return;
      }
      if (typeof data.rateRemaining === 'number') {
        setRateRemaining(data.rateRemaining);
      }
      setEstimateResult(data);
      trackToolUsed('website-traffic-checker');
    } catch {
      setEstimateError('Network error while checking website traffic. Please try again.');
    } finally {
      setEstimateLoading(false);
    }
  };

  const handleCompareSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCompareError(null);
    const nonEmpty = compareDomainsInput.map((d) => d.trim()).filter(Boolean);
    if (nonEmpty.length === 0) {
      setCompareError('Enter at least one domain (up to 3 domains) to compare.');
      return;
    }

    setCompareLoading(true);
    try {
      const res = await fetch('/api/traffic/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domains: nonEmpty,
          country,
        }),
      });
      const data = (await res.json()) as TrafficComparisonResponse;
      if (!res.ok) {
        setCompareError(data?.error || 'Unable to compare domains.');
        return;
      }
      if (typeof data.rateRemaining === 'number') {
        setRateRemaining(data.rateRemaining);
      }
      setCompareResult(data);
      trackToolUsed('website-traffic-checker-compare');
    } catch {
      setCompareError('Network error while comparing website traffic. Please try again.');
    } finally {
      setCompareLoading(false);
    }
  };

  const handleConnectGsc = async () => {
    setGscError(null);
    setGscConnecting(true);
    try {
      const originParam = encodeURIComponent(window.location.origin);
      const res = await fetch(`/api/traffic/gsc/auth-url?origin=${originParam}`);
      const data = await res.json();
      if (!data.configured || !data.url) {
        setGscConnecting(false);
        setGscError(
          data.message ||
            'Google Search Console OAuth is not configured on this server yet.'
        );
        return;
      }
      const popup = window.open(
        data.url,
        'gsc_oauth_popup',
        'width=600,height=700,resizable=yes,scrollbars=yes'
      );
      if (!popup) {
        setGscConnecting(false);
        setGscError('Popup was blocked by your browser. Please allow popups and try again.');
        return;
      }
      const closeWatcher = window.setInterval(() => {
        if (popup.closed) {
          window.clearInterval(closeWatcher);
          setGscConnecting(false);
        }
      }, 600);
    } catch {
      setGscConnecting(false);
      setGscError('Failed to initialize Google Search Console sign-in.');
    }
  };

  const handleDisconnectGsc = async () => {
    const token = gscSessionToken;
    setGscSessionToken(null);
    setGscSites([]);
    setSelectedSiteUrl('');
    setGscReport(null);
    setGscError(null);
    if (token) {
      try {
        await fetch('/api/traffic/gsc/disconnect', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network errors on disconnect; memory state is already cleared
      }
    }
  };

  const copySummaryText = useMemo(() => {
    if (mode === 'estimate' && estimateResult?.available) {
      return [
        `Domain: ${estimateResult.domain} (${estimateResult.countryName})`,
        `Estimated Monthly Visits (±30%): ${estimateResult.estimatedVisitsRange.low.toLocaleString()} – ${estimateResult.estimatedVisitsRange.high.toLocaleString()}`,
        `Organic Visits: ${estimateResult.organicVisits.toLocaleString()} (${estimateResult.organicSharePercent}%)`,
        `Paid Visits: ${estimateResult.paidVisits.toLocaleString()} (${estimateResult.paidSharePercent}%)`,
        `Organic Keywords: ${estimateResult.organicKeywordsCount.toLocaleString()}`,
        `Source: ${estimateResult.sources.join(' + ')} (${formatShortDate(estimateResult.fetchedAt)})`,
      ].join('\n');
    }
    if (mode === 'gsc' && gscReport) {
      const p = gscReport[gscPeriod];
      return [
        `Property: ${gscReport.siteUrl} (${p.label}: ${p.startDate} to ${p.endDate})`,
        `Exact Clicks: ${p.clicks.toLocaleString()}`,
        `Exact Impressions: ${p.impressions.toLocaleString()}`,
        `CTR: ${p.ctr}%`,
        `Average Position: ${p.position}`,
      ].join('\n');
    }
    return undefined;
  }, [mode, estimateResult, gscReport, gscPeriod]);

  const activeGscPeriodData = gscReport ? gscReport[gscPeriod] : null;

  return (
    <ToolLayout
      toolSlug="website-traffic-checker"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="ai-server"
      privacyNoticeText="Domain lookups are validated server-side and cached 7 days; Google Search Console tokens stay in temporary session memory only."
      copyText={copySummaryText}
      copyButtonLabel="Copy Summary"
      seoContentLoader={() =>
        import('../content/website-traffic-checker').then((m) => m.websiteTrafficCheckerContent)
      }
    >
      {/* Mode Switcher Tabs */}
      <div
        role="tablist"
        aria-label="Website traffic inspection mode"
        className="flex flex-wrap gap-2 p-1.5 rounded-xl bg-surface-2 border border-border"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'estimate'}
          onClick={() => setMode('estimate')}
          className={`flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            mode === 'estimate'
              ? 'bg-primary text-white shadow-xs'
              : 'text-text-muted hover:text-text hover:bg-surface'
          }`}
        >
          <Globe className="w-4 h-4 shrink-0" />
          <span>Check any website</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === 'compare'}
          onClick={() => setMode('compare')}
          className={`flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            mode === 'compare'
              ? 'bg-primary text-white shadow-xs'
              : 'text-text-muted hover:text-text hover:bg-surface'
          }`}
        >
          <ArrowUpDown className="w-4 h-4 shrink-0" />
          <span>Compare up to 3 domains</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === 'gsc'}
          onClick={() => setMode('gsc')}
          className={`flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            mode === 'gsc'
              ? 'bg-primary text-white shadow-xs'
              : 'text-text-muted hover:text-text hover:bg-surface'
          }`}
        >
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Verify my own site</span>
        </button>
      </div>

      {/* MODE 1A: Single Domain Estimate */}
      {mode === 'estimate' && (
        <div className="space-y-6">
          <form onSubmit={handleEstimateSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 space-y-1">
              <label htmlFor="traffic-domain-input" className="block text-xs font-bold text-text">
                Website Domain
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="traffic-domain-input"
                  type="text"
                  value={domainInput}
                  onChange={(e) => setDomainInput(e.target.value)}
                  placeholder="Enter domain (e.g. ahrefs.com or shopify.com)"
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-border bg-surface text-text placeholder:text-text-muted focus:outline-hidden focus:ring-2 focus:ring-primary/40"
                />
              </div>
            </div>

            <div className="md:col-span-3 space-y-1">
              <label htmlFor="traffic-country-select" className="block text-xs font-bold text-text">
                Market / Country
              </label>
              <select
                id="traffic-country-select"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-border bg-surface text-text focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              >
                <option value="ww">🌐 Worldwide</option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3 flex items-end">
              <button
                type="submit"
                disabled={estimateLoading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm transition-colors disabled:opacity-60 cursor-pointer"
              >
                {estimateLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Checking...</span>
                  </>
                ) : (
                  <>
                    <TrendingUp className="w-4 h-4" />
                    <span>Check Traffic</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {rateRemaining !== null && (
            <p className="text-[11px] text-text-muted">
              Remaining daily checks on this network: <strong className="text-text">{rateRemaining} / 10</strong> (results are cached for 7 days per domain and country).
            </p>
          )}

          {estimateError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-xs sm:text-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{estimateError}</span>
            </div>
          )}

          {estimateResult && !estimateResult.available && (
            <div className="p-6 rounded-2xl border border-border bg-surface-2 space-y-3 text-center">
              <div className="w-10 h-10 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                <Info className="w-5 h-5" />
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-text">
                Traffic data temporarily unavailable
              </h2>
              <p className="text-xs sm:text-sm text-text-muted max-w-xl mx-auto leading-relaxed">
                {estimateResult.message && !estimateResult.message.includes('No third-party traffic provider')
                  ? estimateResult.message
                  : 'Live third-party traffic data is currently unconfigured for public domain estimates. To protect accuracy, visit numbers are never fabricated or guessed with AI. If you own this website, connect Google Search Console below for exact metrics.'}
              </p>
              <div>
                <button
                  type="button"
                  onClick={() => setMode('gsc')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verify my own site with Google Search Console</span>
                </button>
              </div>
            </div>
          )}

          {estimateResult && estimateResult.available && (
            <div className="space-y-6 pt-2 border-t border-border">
              {/* Required Estimate Disclaimer */}
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs sm:text-sm leading-relaxed">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Estimated traffic. Third-party tools estimate traffic from rankings and panel data; real numbers can differ. Only the site owner&apos;s Google Search Console or Analytics shows exact traffic.
                </span>
              </div>

              {/* Domain + Source Meta Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-text text-sm">{estimateResult.domain}</span>
                  <span className="px-2 py-0.5 rounded-md bg-surface-2 border border-border font-semibold text-text">
                    {estimateResult.countryName}
                  </span>
                  {estimateResult.cached && (
                    <span className="px-2 py-0.5 rounded-md bg-surface-2 border border-border">
                      7-day cache hit
                    </span>
                  )}
                </div>
                <div>
                  <span>Data source: </span>
                  <strong className="text-text">{estimateResult.sources.join(' + ')}</strong>
                  <span> &bull; {formatShortDate(estimateResult.fetchedAt)}</span>
                </div>
              </div>

              {/* Hero KPI Cards: ±30% Range + Organic/Paid Split + Organic Keywords */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 rounded-2xl border border-border bg-surface-2 space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted block">
                    Estimated Monthly Visits (±30% Range)
                  </span>
                  <div className="text-2xl sm:text-3xl font-black text-text tracking-tight">
                    {formatCompact(estimateResult.estimatedVisitsRange.low)} –{' '}
                    {formatCompact(estimateResult.estimatedVisitsRange.high)}
                  </div>
                  <p className="text-xs text-text-muted">
                    Midpoint estimate:{' '}
                    <strong className="text-text">
                      {estimateResult.estimatedVisitsRange.mid.toLocaleString()}
                    </strong>{' '}
                    visits/mo
                  </p>
                </div>

                <div className="p-5 rounded-2xl border border-border bg-surface-2 space-y-2.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted block">
                    Organic vs. Paid Search Split
                  </span>
                  <div className="flex items-baseline justify-between text-xs font-bold">
                    <span className="text-emerald-700 dark:text-emerald-400">
                      Organic: {formatCompact(estimateResult.organicVisits)} ({estimateResult.organicSharePercent}%)
                    </span>
                    <span className="text-amber-700 dark:text-amber-400">
                      Paid: {formatCompact(estimateResult.paidVisits)} ({estimateResult.paidSharePercent}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-surface overflow-hidden flex border border-border">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${Math.min(100, Math.max(0, estimateResult.organicSharePercent))}%` }}
                    />
                    <div
                      className="h-full bg-amber-500"
                      style={{ width: `${Math.min(100, Math.max(0, estimateResult.paidSharePercent))}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-text-muted">
                    Estimated search clicks across organic SERPs vs. Google Ads.
                  </p>
                </div>

                <div className="p-5 rounded-2xl border border-border bg-surface-2 space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted block">
                    Ranking Keywords Count
                  </span>
                  <div className="text-2xl sm:text-3xl font-black text-text tracking-tight">
                    {estimateResult.organicKeywordsCount.toLocaleString()}
                  </div>
                  <p className="text-xs text-text-muted">
                    Tracked organic queries in {estimateResult.countryName}
                  </p>
                </div>
              </div>

              {/* Optional Similarweb Engagement + Channel Share */}
              {(estimateResult.engagement || estimateResult.channels) && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {estimateResult.engagement && (
                    <div className="p-4 sm:p-5 rounded-2xl border border-border bg-surface-2 space-y-3">
                      <h3 className="text-sm font-extrabold text-text flex items-center gap-2">
                        <Activity className="w-4 h-4 text-primary" />
                        <span>Engagement Metrics (Similarweb)</span>
                      </h3>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="p-3 rounded-xl bg-surface border border-border">
                          <span className="text-[11px] text-text-muted block">Bounce Rate</span>
                          <span className="text-lg font-extrabold text-text">
                            {estimateResult.engagement.bounceRate !== null
                              ? `${estimateResult.engagement.bounceRate}%`
                              : '—'}
                          </span>
                        </div>
                        <div className="p-3 rounded-xl bg-surface border border-border">
                          <span className="text-[11px] text-text-muted block">Pages / Visit</span>
                          <span className="text-lg font-extrabold text-text">
                            {estimateResult.engagement.pagesPerVisit !== null
                              ? estimateResult.engagement.pagesPerVisit
                              : '—'}
                          </span>
                        </div>
                        <div className="p-3 rounded-xl bg-surface border border-border">
                          <span className="text-[11px] text-text-muted block">Visit Duration</span>
                          <span className="text-lg font-extrabold text-text">
                            {formatDuration(estimateResult.engagement.avgVisitDurationSeconds)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {estimateResult.channels && (
                    <div className="p-4 sm:p-5 rounded-2xl border border-border bg-surface-2 space-y-3">
                      <h3 className="text-sm font-extrabold text-text flex items-center gap-2">
                        <Layers className="w-4 h-4 text-primary" />
                        <span>Traffic Channels (Similarweb)</span>
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                        {[
                          ['Direct', estimateResult.channels.direct],
                          ['Organic Search', estimateResult.channels.organicSearch],
                          ['Paid Search', estimateResult.channels.paidSearch],
                          ['Referral', estimateResult.channels.referral],
                          ['Social', estimateResult.channels.social],
                          ['Email', estimateResult.channels.email],
                        ].map(([label, val]) => (
                          <div
                            key={String(label)}
                            className="flex items-center justify-between p-2 rounded-lg bg-surface border border-border"
                          >
                            <span className="text-text-muted">{label}</span>
                            <span className="font-bold text-text">{val}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 12-Month Trend Chart */}
              <div className="p-4 sm:p-5 rounded-2xl border border-border bg-surface space-y-3">
                <h3 className="text-sm sm:text-base font-extrabold text-text flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-primary" />
                  <span>12-Month Estimated Traffic Trend</span>
                </h3>
                <TrendChartSvg
                  points={estimateResult.trend.map((t) => ({
                    label: t.month,
                    primary: t.totalVisits,
                    secondary: t.organicVisits > 0 ? t.organicVisits : undefined,
                  }))}
                  primaryLabel="Total Estimated Visits"
                  secondaryLabel="Organic Search Visits"
                />
              </div>

              {/* Top 10 Keywords & Top 10 Pages */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-4 sm:p-5 rounded-2xl border border-border bg-surface space-y-3">
                  <h3 className="text-sm sm:text-base font-extrabold text-text">
                    Top 10 Ranking Keywords
                  </h3>
                  {estimateResult.topKeywords.length === 0 ? (
                    <p className="text-xs text-text-muted">
                      No keyword breakdown returned for this market.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-border text-text-muted">
                            <th className="py-2 pr-2 font-bold">Keyword</th>
                            <th className="py-2 px-2 font-bold text-right">Pos</th>
                            <th className="py-2 px-2 font-bold text-right">Volume</th>
                            <th className="py-2 pl-2 font-bold text-right">Est. Traffic</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {estimateResult.topKeywords.slice(0, 10).map((kw, i) => (
                            <tr key={`${kw.keyword}-${i}`}>
                              <td className="py-2 pr-2 font-medium text-text max-w-[200px] truncate">
                                {kw.keyword}
                              </td>
                              <td className="py-2 px-2 text-right font-mono text-text">
                                {kw.position ?? '—'}
                              </td>
                              <td className="py-2 px-2 text-right text-text-muted">
                                {formatCompact(kw.searchVolume)}
                              </td>
                              <td className="py-2 pl-2 text-right font-bold text-text">
                                {formatCompact(kw.estimatedTraffic)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="p-4 sm:p-5 rounded-2xl border border-border bg-surface space-y-3">
                  <h3 className="text-sm sm:text-base font-extrabold text-text">
                    Top 10 Pages
                  </h3>
                  {estimateResult.topPages.length === 0 ? (
                    <p className="text-xs text-text-muted">
                      No top pages breakdown returned for this market.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-border text-text-muted">
                            <th className="py-2 pr-2 font-bold">Page URL</th>
                            <th className="py-2 px-2 font-bold text-right">Keywords</th>
                            <th className="py-2 pl-2 font-bold text-right">Est. Traffic</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {estimateResult.topPages.slice(0, 10).map((pg, i) => (
                            <tr key={`${pg.url}-${i}`}>
                              <td className="py-2 pr-2 font-mono text-primary max-w-[230px] truncate">
                                <span title={pg.url}>{pg.url}</span>
                              </td>
                              <td className="py-2 px-2 text-right text-text-muted">
                                {pg.keywordsCount.toLocaleString()}
                              </td>
                              <td className="py-2 pl-2 text-right font-bold text-text">
                                {formatCompact(pg.estimatedTraffic)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Top Countries */}
              <div className="p-4 sm:p-5 rounded-2xl border border-border bg-surface space-y-3">
                <h3 className="text-sm sm:text-base font-extrabold text-text">
                  Top Countries by Estimated Traffic
                </h3>
                {estimateResult.topCountries.length === 0 ? (
                  <p className="text-xs text-text-muted">
                    Select Worldwide to view geographic share across top search countries.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    {estimateResult.topCountries.slice(0, 10).map((c) => (
                      <div
                        key={c.countryCode}
                        className="p-3 rounded-xl bg-surface-2 border border-border space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-text">
                          <span className="truncate">{c.countryName}</span>
                          <span className="text-primary">{c.sharePercent}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden">
                          <div
                            className="h-full bg-primary"
                            style={{ width: `${Math.min(100, Math.max(4, c.sharePercent))}%` }}
                          />
                        </div>
                        <div className="text-[11px] text-text-muted">
                          ~{formatCompact(c.estimatedVisits)} / mo
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 1B: Compare up to 3 domains */}
      {mode === 'compare' && (
        <div className="space-y-6">
          <form onSubmit={handleCompareSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="space-y-1">
                  <label
                    htmlFor={`compare-domain-${idx}`}
                    className="block text-xs font-bold text-text"
                  >
                    Domain {idx + 1} {idx === 0 ? '(Required)' : '(Optional)'}
                  </label>
                  <input
                    id={`compare-domain-${idx}`}
                    type="text"
                    value={compareDomainsInput[idx]}
                    onChange={(e) => {
                      const next: [string, string, string] = [...compareDomainsInput] as [
                        string,
                        string,
                        string,
                      ];
                      next[idx] = e.target.value;
                      setCompareDomainsInput(next);
                    }}
                    placeholder={`e.g. site${idx + 1}.com`}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-border bg-surface text-text placeholder:text-text-muted focus:outline-hidden focus:ring-2 focus:ring-primary/40"
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="w-full sm:w-64 space-y-1">
                <label htmlFor="compare-country" className="block text-xs font-bold text-text">
                  Market / Country
                </label>
                <select
                  id="compare-country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-border bg-surface text-text focus:outline-hidden focus:ring-2 focus:ring-primary/40"
                >
                  <option value="ww">🌐 Worldwide</option>
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={compareLoading}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm transition-colors disabled:opacity-60 cursor-pointer"
              >
                {compareLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Comparing...</span>
                  </>
                ) : (
                  <>
                    <ArrowUpDown className="w-4 h-4" />
                    <span>Compare Traffic</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {compareError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-xs sm:text-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{compareError}</span>
            </div>
          )}

          {compareResult && !compareResult.available && (
            <div className="p-6 rounded-2xl border border-border bg-surface-2 space-y-2 text-center">
              <h2 className="text-base font-extrabold text-text">
                Traffic data temporarily unavailable
              </h2>
              <p className="text-xs sm:text-sm text-text-muted max-w-xl mx-auto">
                {compareResult.message ||
                  'Traffic data temporarily unavailable for domain comparison.'}
              </p>
            </div>
          )}

          {compareResult && compareResult.available && (
            <div className="space-y-4 pt-2 border-t border-border">
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs sm:text-sm">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Estimated traffic. Third-party tools estimate traffic from rankings and panel data; real numbers can differ. Only the site owner&apos;s Google Search Console or Analytics shows exact traffic.
                </span>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-surface-2 border-b border-border text-text-muted">
                    <tr>
                      <th className="p-3.5 font-bold">Domain</th>
                      <th className="p-3.5 font-bold">Monthly Range (±30%)</th>
                      <th className="p-3.5 font-bold text-right">Organic Visits</th>
                      <th className="p-3.5 font-bold text-right">Paid Visits</th>
                      <th className="p-3.5 font-bold text-right">Keywords</th>
                      <th className="p-3.5 font-bold">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {compareResult.results.map((r) => (
                      <tr key={r.domain}>
                        <td className="p-3.5 font-extrabold text-text">{r.domain}</td>
                        <td className="p-3.5 font-bold text-primary">
                          {formatCompact(r.estimatedVisitsRange.low)} –{' '}
                          {formatCompact(r.estimatedVisitsRange.high)}
                        </td>
                        <td className="p-3.5 text-right text-text">
                          {formatCompact(r.organicVisits)} ({r.organicSharePercent}%)
                        </td>
                        <td className="p-3.5 text-right text-text-muted">
                          {formatCompact(r.paidVisits)} ({r.paidSharePercent}%)
                        </td>
                        <td className="p-3.5 text-right font-mono text-text">
                          {r.organicKeywordsCount.toLocaleString()}
                        </td>
                        <td className="p-3.5 text-xs text-text-muted">
                          {r.sources.join(' + ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {compareResult.errors.length > 0 && (
                <div className="text-xs text-text-muted space-y-1">
                  {compareResult.errors.map((err) => (
                    <p key={err.domain}>
                      <strong className="text-text">{err.domain}:</strong> {err.message}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODE 2: Verify my own site via Google Search Console (read-only OAuth) */}
      {mode === 'gsc' && (
        <div className="space-y-6">
          {!gscSessionToken ? (
            <div className="p-6 rounded-2xl border border-border bg-surface-2 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <h2 className="text-base sm:text-lg font-extrabold text-text flex items-center gap-2">
                    <KeyRound className="w-5 h-5 text-primary" />
                    <span>Connect Google Search Console (Read-Only)</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-text-muted max-w-2xl leading-relaxed">
                    Sign in with Google using the read-only{' '}
                    <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-surface border border-border">
                      webmasters.readonly
                    </code>{' '}
                    scope to inspect verified properties and exact Last 28 Days &amp; Last 12 Months traffic. Nothing is stored beyond your active session.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleConnectGsc}
                  disabled={gscConnecting}
                  className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {gscConnecting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Waiting for Google...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Connect Google Search Console</span>
                    </>
                  )}
                </button>
              </div>

              {gscError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-xs sm:text-sm"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{gscError}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Connected Header + Property Picker + Disconnect Button */}
              <div className="p-4 sm:p-5 rounded-2xl border border-border bg-surface-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex-1 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Google Search Console Connected (Session Memory Only)</span>
                  </div>
                  {gscSites.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <label htmlFor="gsc-site-select" className="text-xs font-bold text-text">
                        Verified Property:
                      </label>
                      <select
                        id="gsc-site-select"
                        value={selectedSiteUrl}
                        onChange={(e) => setSelectedSiteUrl(e.target.value)}
                        className="px-3 py-1.5 text-xs sm:text-sm rounded-lg border border-border bg-surface text-text font-semibold"
                      >
                        {gscSites.map((s) => (
                          <option key={s.siteUrl} value={s.siteUrl}>
                            {s.siteUrl} ({s.permissionLevel})
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <p className="text-xs text-text-muted">
                      No verified Search Console properties found on this Google account.
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleDisconnectGsc}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-surface hover:bg-border text-text text-xs font-bold transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Disconnect</span>
                </button>
              </div>

              {gscError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-xs sm:text-sm"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{gscError}</span>
                </div>
              )}

              {gscReportLoading && (
                <div className="p-8 text-center text-xs sm:text-sm text-text-muted flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span>Loading exact 28-day &amp; 12-month Search Console data...</span>
                </div>
              )}

              {gscReport && !gscReportLoading && (
                <div className="space-y-6">
                  {/* Required Exact GSC Label */}
                  <div className="flex items-center gap-2.5 p-3.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm font-bold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Exact data from your Google Search Console.</span>
                  </div>

                  {/* Both 28 Days & 12 Months Summary Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(['last28Days', 'last12Months'] as GscPeriodKey[]).map((key) => {
                      const summary = gscReport[key];
                      const active = gscPeriod === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setGscPeriod(key)}
                          className={`text-left p-5 rounded-2xl border transition-all cursor-pointer space-y-3 ${
                            active
                              ? 'border-primary bg-surface shadow-xs ring-2 ring-primary/20'
                              : 'border-border bg-surface-2 hover:border-primary/50'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-extrabold text-text">
                              {summary.label}
                            </span>
                            <span className="text-[11px] font-mono text-text-muted">
                              {summary.startDate} → {summary.endDate}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div>
                              <span className="text-[11px] text-text-muted block">Clicks</span>
                              <span className="text-lg font-black text-text">
                                {summary.clicks.toLocaleString()}
                              </span>
                            </div>
                            <div>
                              <span className="text-[11px] text-text-muted block">Impressions</span>
                              <span className="text-lg font-black text-text">
                                {formatCompact(summary.impressions)}
                              </span>
                            </div>
                            <div>
                              <span className="text-[11px] text-text-muted block">CTR</span>
                              <span className="text-lg font-black text-text">
                                {summary.ctr}%
                              </span>
                            </div>
                            <div>
                              <span className="text-[11px] text-text-muted block">Avg Pos</span>
                              <span className="text-lg font-black text-text">
                                {summary.position}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Period Daily Chart & Tables */}
                  {activeGscPeriodData && (
                    <>
                      <div className="p-4 sm:p-5 rounded-2xl border border-border bg-surface space-y-3">
                        <h3 className="text-sm sm:text-base font-extrabold text-text">
                          Exact Google Search Clicks ({activeGscPeriodData.label})
                        </h3>
                        <TrendChartSvg
                          points={activeGscPeriodData.dailySeries.map((d) => ({
                            label: d.date,
                            primary: d.clicks,
                          }))}
                          primaryLabel="Google Search Clicks"
                        />
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="p-4 sm:p-5 rounded-2xl border border-border bg-surface space-y-3">
                          <h3 className="text-sm sm:text-base font-extrabold text-text">
                            Top Search Queries ({activeGscPeriodData.label})
                          </h3>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className="border-b border-border text-text-muted">
                                  <th className="py-2 pr-2 font-bold">Query</th>
                                  <th className="py-2 px-2 font-bold text-right">Clicks</th>
                                  <th className="py-2 px-2 font-bold text-right">Impr.</th>
                                  <th className="py-2 pl-2 font-bold text-right">Pos</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border">
                                {activeGscPeriodData.topQueries.map((q) => (
                                  <tr key={q.query}>
                                    <td className="py-2 pr-2 font-medium text-text max-w-[200px] truncate">
                                      {q.query}
                                    </td>
                                    <td className="py-2 px-2 text-right font-bold text-text">
                                      {q.clicks.toLocaleString()}
                                    </td>
                                    <td className="py-2 px-2 text-right text-text-muted">
                                      {formatCompact(q.impressions)}
                                    </td>
                                    <td className="py-2 pl-2 text-right font-mono text-text">
                                      {q.position}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        <div className="p-4 sm:p-5 rounded-2xl border border-border bg-surface space-y-3">
                          <h3 className="text-sm sm:text-base font-extrabold text-text">
                            Top Pages ({activeGscPeriodData.label})
                          </h3>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className="border-b border-border text-text-muted">
                                  <th className="py-2 pr-2 font-bold">Page URL</th>
                                  <th className="py-2 px-2 font-bold text-right">Clicks</th>
                                  <th className="py-2 px-2 font-bold text-right">CTR</th>
                                  <th className="py-2 pl-2 font-bold text-right">Pos</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border">
                                {activeGscPeriodData.topPages.map((pg) => (
                                  <tr key={pg.page}>
                                    <td className="py-2 pr-2 font-mono text-primary max-w-[210px] truncate">
                                      <a
                                        href={pg.page}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 hover:underline"
                                      >
                                        <span className="truncate">{pg.page}</span>
                                        <ExternalLink className="w-3 h-3 shrink-0" />
                                      </a>
                                    </td>
                                    <td className="py-2 px-2 text-right font-bold text-text">
                                      {pg.clicks.toLocaleString()}
                                    </td>
                                    <td className="py-2 px-2 text-right text-text-muted">
                                      {pg.ctr}%
                                    </td>
                                    <td className="py-2 pl-2 text-right font-mono text-text">
                                      {pg.position}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </ToolLayout>
  );
};
