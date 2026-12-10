import React, { Suspense, lazy, useState } from 'react';
import {
  ArrowRight,
  BarChart2,
  Check,
  ChevronDown,
  Compass,
  Copy,
  DollarSign,
  Download,
  ExternalLink,
  Flame,
  Globe,
  Layers,
  LineChart,
  PieChart,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { CountryOption, KeywordResearchResult } from '../types';
import { COUNTRIES, getKdColorBadge, getIntentBadge } from '../utils/countryData';
import { STATIC_BEST_WEB_HOSTING_EXAMPLE } from '../data/staticExamples';
import { streamSsePost } from '../utils/apiClient';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import { downloadCsvFile, generateSlug } from '../utils/seoDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

const KeywordTrendChart = lazy(() => import('./KeywordTrendChart'));

interface KeywordExplorerProps {
  initialKeyword?: string;
  onExploreKeyword?: (kw: string) => void;
}

export const KeywordExplorer: React.FC<KeywordExplorerProps> = ({
  initialKeyword = 'best web hosting',
  onExploreKeyword,
}) => {
  const [keyword, setKeyword] = useState(initialKeyword);
  const [selectedCountry, setSelectedCountry] = useState<CountryOption>(COUNTRIES[0]);
  const [data, setData] = useState<KeywordResearchResult>(STATIC_BEST_WEB_HOSTING_EXAMPLE);
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string | undefined>(undefined);
  const [streamPreview, setStreamPreview] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isExample, setIsExample] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speedMetric, setSpeedMetric] = useState<string>('0.02s');
  const explorerCache = React.useRef<Map<string, KeywordResearchResult>>(new Map());

  const handleExplore = async (overrideKw?: string, overrideCountry?: CountryOption) => {
    const kw = (overrideKw !== undefined ? overrideKw : keyword).trim();
    if (!kw) return;
    const country = overrideCountry || selectedCountry;
    const cacheKey = `${kw.toLowerCase()}:${country.code.toLowerCase()}`;

    setErrorMsg(null);

    if (explorerCache.current.has(cacheKey)) {
      setData(explorerCache.current.get(cacheKey)!);
      setIsExample(false);
      setSpeedMetric('0.01s');
      trackToolUsed('keyword-explorer', 'cache');
      return;
    }

    setIsLoading(true);
    setLiveStatus(`Exploring SERP metrics for ${kw}…`);
    setStreamPreview('');
    const startTime = performance.now();

    try {
      const res = await streamSsePost(
        '/api/ai/keyword-research',
        {
          query: kw,
          country: country.code,
          countryData: country,
        },
        {
          onStatus: (msg) => setLiveStatus(msg),
          onChunk: (_delta, partial) => {
            if (partial) setStreamPreview(partial.slice(-360));
          },
        },
        55000 // 55s timeout
      );

      if (res && res.overview) {
        setData(res);
        setIsExample(false);
        explorerCache.current.set(cacheKey, res);
        const duration = ((performance.now() - startTime) / 1000).toFixed(2);
        setSpeedMetric(`${duration}s`);
        trackToolUsed('keyword-explorer');
      } else {
        throw new Error('Invalid response received from server');
      }
    } catch (e: any) {
      const msg = e?.message || 'Taking too long — please try again';
      setErrorMsg(msg);
      trackErrorShown('keyword-explorer', msg);
    } finally {
      setIsLoading(false);
      setLiveStatus(undefined);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    trackResultCopied('keyword-explorer', id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopySummary = () => {
    const lines = [
      `Keyword: ${data.query}`,
      `Country: ${selectedCountry.name}`,
      `Volume: ${data.overview.primaryVolumeFormatted}`,
      `KD: ${data.overview.kd} (${data.overview.kdRating})`,
      `CPC: ${data.overview.cpcFormatted}`,
      `Intent: ${data.overview.intent}`,
      '',
      'Top Competitors:',
      ...data.serpCompetitors.map((c) => `#${c.rank} ${c.domain} (DR ${c.drScore}, Backlinks ${c.backlinks}) - ${c.url}`),
    ];
    handleCopy(lines.join('\n'), 'explorer-copy-all');
  };

  const handleExportCsv = () => {
    const headers = ['Type', 'Keyword / Domain', 'Metric 1 (Volume / DR)', 'Metric 2 (KD / Backlinks)', 'Metric 3 (CPC / Traffic)', 'Intent / URL'];
    const rows: Array<Array<unknown>> = [
      [
        'Seed Overview',
        data.query,
        data.overview.primaryVolume,
        `${data.overview.kd} (${data.overview.kdRating})`,
        data.overview.cpcFormatted,
        data.overview.intent,
      ],
      ...data.serpCompetitors.map((c) => [
        `SERP #${c.rank}`,
        c.domain,
        `DR ${c.drScore}`,
        c.backlinks,
        c.traffic,
        c.url,
      ]),
      ...(data.keywordSuggestions || []).map((s) => [
        'Variation',
        s.keyword,
        s.volume,
        s.kd,
        s.cpcFormatted,
        s.intent,
      ]),
    ];
    downloadCsvFile(`keyword-explorer-${generateSlug(data.query) || 'query'}-${selectedCountry.code}.csv`, headers, rows);
  };

  const kdInfo = data ? getKdColorBadge(data.overview.kd) : getKdColorBadge(28);
  const intentInfo = data ? getIntentBadge(data.overview.intent) : getIntentBadge('Informational');

  return (
    <div className="space-y-6">
      {/* Top Tool Card Above The Fold */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs">
        <div className="mb-4">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
            Keyword Explorer &amp; In-Depth SERP Audit
          </h1>
          <p className="text-xs sm:text-sm text-text-muted mt-1 max-w-3xl font-normal">
            Inspect Google search results with domain rating estimates, backlink counts, and click metrics.
          </p>
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleExplore();
          }}
          className="flex flex-col sm:flex-row items-stretch gap-2.5 bg-surface-2 p-2 sm:p-2.5 rounded-xl border border-border"
        >
          {/* Country Selection */}
          <div className="relative sm:w-56 shrink-0">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-base">
              {selectedCountry.flag}
            </div>
            <select
              aria-label="Target country for Keyword Explorer"
              value={selectedCountry.code}
              onChange={(e) => {
                const c = COUNTRIES.find((x) => x.code === e.target.value) || selectedCountry;
                setSelectedCountry(c);
                handleExplore(keyword, c);
              }}
              className="w-full min-h-[44px] pl-9 pr-8 py-2.5 bg-input-bg border border-input-border text-input-text rounded-lg text-xs font-bold focus:outline-none focus:ring-2 focus:ring-input-border-focus appearance-none cursor-pointer"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code} className="bg-input-bg text-input-text">
                  {c.flag} {c.name} ({c.currency})
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-text-muted absolute right-2.5 top-3.5 pointer-events-none" />
          </div>

          {/* Keyword Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-text-muted absolute left-3 top-3.5" />
            <input
              type="text"
              aria-label="Target keyword"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Explore target keyword..."
              className="w-full min-h-[44px] pl-9 pr-4 py-2.5 bg-input-bg border border-input-border text-input-text placeholder:text-placeholder rounded-lg text-xs font-bold focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || !keyword.trim()}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-black rounded-lg transition-all shadow-xs flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Compass className="w-4 h-4" />}
            <span>{isLoading ? 'Exploring...' : 'Explore Keyword'}</span>
          </button>
        </form>
      </div>

      {/* Error Message with Retry Button */}
      {errorMsg && (
        <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-rose-800 dark:text-rose-300">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0"></span>
            <div>
              <div className="text-xs font-bold">{errorMsg}</div>
              <div className="text-[11px] text-rose-700 dark:text-rose-400">The request timed out or was rate-limited. Click retry to run the explore audit again.</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleExplore()}
            className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all shrink-0 shadow-xs flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Audit</span>
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <LoadingSkeleton
          liveStatus={liveStatus}
          streamPreview={streamPreview}
          progressSteps={[
            'Exploring SERP metrics for ' + keyword + '…',
            'Auditing top 10 Google search competitors…',
            'Calculating click-through and CTR potential…',
            'Evaluating domain rating and backlink thresholds…',
          ]}
        />
      )}

      {/* Static Example Banner */}
      {!isLoading && isExample && (
        <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-300">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-amber-200/80 text-amber-950 dark:bg-amber-900/60 dark:text-amber-200 font-black text-[10px] uppercase tracking-wider">
              Example result
            </span>
            <span className="font-medium text-amber-800 dark:text-amber-300">
              Showing static sample SERP audit for &ldquo;best web hosting&rdquo;. Enter any target keyword above and click <strong>Explore Keyword</strong> to run a live analysis.
            </span>
          </div>
        </div>
      )}

      {!isLoading && data && (
        <div className="space-y-6 min-h-[460px]">
          {/* Main 2-Column Search Intelligence Dashboard */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 4 Cols: Difficulty Gauge & Click metrics */}
            <div className="lg:col-span-5 space-y-4">
              {/* KD Gauge Card */}
              <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <span className="text-xs font-bold text-text-muted uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-text-muted" />
                    Keyword Difficulty (KD)
                  </span>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${kdInfo.badgeBg} ${kdInfo.badgeText} ${kdInfo.badgeBorder}`}>
                    {data.overview.kdRating}
                  </span>
                </div>

                {/* Circular Style Gauge Display */}
                <div className="flex items-center gap-5">
                  <div className="relative w-24 h-24 rounded-full border-8 border-border flex items-center justify-center shrink-0">
                    <div className="text-center">
                      <div className="text-2xl font-black text-text leading-none">{data.overview.kd}</div>
                      <div className="text-[10px] text-text-muted font-semibold uppercase mt-0.5">KD</div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="text-sm font-black text-text">
                      Difficulty Rating: <span className={data.overview.kd <= 29 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>{data.overview.kdRating}</span>
                    </h2>
                    <p className="text-xs text-text-muted leading-relaxed font-normal">
                      {data.overview.kdDescription}
                    </p>
                  </div>
                </div>

                {/* Search Intent Box */}
                <div className="pt-3 border-t border-border flex items-center justify-between">
                  <span className="text-xs text-text-muted font-medium">Search Intent:</span>
                  <div className="flex items-center gap-1.5">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-md border ${intentInfo.bg}`}>
                      {intentInfo.label}
                    </span>
                  </div>
                </div>
              </div>

              {/* Volume & Clicks Analysis Card */}
              <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <span className="text-xs font-bold text-text-muted uppercase tracking-wider flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-amber-500" />
                    Volume &amp; Click Dynamics
                  </span>
                  <span className="text-xs font-bold text-text">
                    {selectedCountry.flag} {selectedCountry.name}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-surface-2 rounded-lg border border-border space-y-1">
                    <span className="text-[10px] font-bold text-text-muted uppercase block">Search Volume</span>
                    <span className="text-2xl font-black text-text block">{data.overview.primaryVolumeFormatted}</span>
                    <span className="text-[10px] text-text-muted">Per Month</span>
                  </div>

                  <div className="p-3 bg-surface-2 rounded-lg border border-border space-y-1">
                    <span className="text-[10px] font-bold text-text-muted uppercase block">Est. Clicks</span>
                    <span className="text-2xl font-black text-text block">{data.overview.clicks}</span>
                    <span className="text-[10px] text-text-muted">CPS: {data.overview.cps}</span>
                  </div>

                  <div className="p-3 bg-surface-2 rounded-lg border border-border space-y-1">
                    <span className="text-[10px] font-bold text-text-muted uppercase block">Google CPC</span>
                    <span className="text-2xl font-black text-emerald-700 dark:text-emerald-300 block">{data.overview.cpcFormatted}</span>
                    <span className="text-[10px] text-text-muted">Commercial Val</span>
                  </div>

                  <div className="p-3 bg-surface-2 rounded-lg border border-border space-y-1">
                    <span className="text-[10px] font-bold text-text-muted uppercase block">Traffic Potential</span>
                    <span className="text-2xl font-black text-indigo-700 dark:text-indigo-300 block">{data.overview.trafficPotential}</span>
                    <span className="text-[10px] text-text-muted">Top Rank Total</span>
                  </div>
                </div>
              </div>

              {/* Global Volume Distribution */}
              <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <span className="text-xs font-bold text-text-muted uppercase tracking-wider flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    Global Volume: <strong className="text-text">{data.overview.globalVolume}</strong>
                  </span>
                  <span className="text-[11px] text-text-muted">All Countries</span>
                </div>

                <div className="space-y-2">
                  {data.globalBreakdown.map((gb, i) => (
                    <div key={i} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-text font-semibold flex items-center gap-1.5">
                          <span>{gb.flag}</span>
                          <span>{gb.country}</span>
                        </span>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-text">{gb.volume}</span>
                          <span className="text-text-muted text-[11px] w-8 text-right">{gb.percentage}%</span>
                        </div>
                      </div>
                      <div className="w-full bg-surface-2 rounded-full h-1.5 overflow-hidden">
                        <div className="bg-blue-600 h-full rounded-full" style={{ width: `${gb.percentage}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 7 Cols: Trend Chart & Competitor SERP Positions */}
            <div className="lg:col-span-7 space-y-5">
              {/* 12-Month Search Volume Seasonality Trend (lazy loaded) */}
              <Suspense
                fallback={
                  <div className="bg-surface border border-border rounded-xl p-5 shadow-xs min-h-[228px] animate-pulse" />
                }
              >
                <KeywordTrendChart
                  countryName={selectedCountry.name}
                  historicalTrend={data.historicalTrend}
                />
              </Suspense>

              {/* SERP Competitor Position Analysis */}
              <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <div className="flex items-center gap-2">
                    <BarChart2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <h2 className="text-xs font-bold text-text uppercase tracking-wider">
                      Top Ranking SERP Competitor Analysis
                    </h2>
                  </div>
                  <span className="text-[11px] text-text-muted">Live Google SERP</span>
                </div>

                <div className="overflow-x-auto border border-border rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-surface-2 border-b border-border text-text-muted font-bold uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-3 text-center">Rank</th>
                        <th className="py-2.5 px-3">Top URL &amp; Page Title</th>
                        <th className="py-2.5 px-3 text-center">DR</th>
                        <th className="py-2.5 px-3 text-right">Backlinks</th>
                        <th className="py-2.5 px-3 text-right">Est. Visits</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.serpCompetitors.map((comp) => (
                        <tr key={comp.rank} className="hover:bg-surface-2">
                          <td className="py-2.5 px-3 text-center font-black text-text-muted">
                            #{comp.rank}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-text line-clamp-1">{comp.title}</div>
                            <div className="text-[10px] text-blue-600 dark:text-blue-400 font-mono truncate max-w-md">{comp.url}</div>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className="font-bold text-[10px] px-1.5 py-0.5 rounded bg-surface-2 border border-border">
                              {comp.drScore}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-medium text-text">
                            {comp.backlinks.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-emerald-700 dark:text-emerald-300">
                            {comp.traffic}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Related Search Variations Quick Bar */}
              <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-text uppercase tracking-wider">
                    High-Potential Variations for "{data.query}"
                  </h3>
                  <span className="text-[10px] font-semibold text-text-muted">Click to explore</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {data.keywordSuggestions.slice(0, 6).map((sug) => (
                    <button
                      key={sug.id}
                      type="button"
                      onClick={() => {
                        setKeyword(sug.keyword);
                        handleExplore(sug.keyword);
                      }}
                      className="p-2 rounded-lg border border-border bg-surface-2 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50/50 dark:hover:bg-blue-950/50 text-left transition-all flex items-center justify-between text-xs cursor-pointer"
                    >
                      <span className="font-bold text-text truncate mr-2">{sug.keyword}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-bold text-text text-[11px]">{sug.volumeFormatted}</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          KD {sug.kd}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <ResultsMetaBar
                  dataSource={data.dataSource || 'AI estimate'}
                  country={`${selectedCountry.flag} ${selectedCountry.name}`}
                  generatedAt={data.generatedAt || data.timestamp}
                  isExample={isExample}
                  onCopy={handleCopySummary}
                  copied={copiedId === 'explorer-copy-all'}
                  copyLabel="Copy Audit"
                  onExportCsv={handleExportCsv}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SEO Content Section */}
      <ToolSeoSection
        contentLoader={() =>
          import('../content/keyword-explorer').then((m) => m.keywordExplorerContent)
        }
      />
    </div>
  );
};
