import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BarChart2,
  BarChart3,
  Bookmark,
  Check,
  ChevronDown,
  Compass,
  Copy,
  DollarSign,
  Download,
  ExternalLink,
  Filter,
  Flame,
  Globe,
  HelpCircle,
  Layers,
  LineChart,
  PieChart,
  RefreshCw,
  Search,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { CountryOption, KeywordDetailItem, KeywordResearchResult } from '../types';
import { COUNTRIES, formatSearchVolume, getKdColorBadge, getIntentBadge } from '../utils/countryData';
import { ToolSeoSection } from './ToolSeoSection';

import { STATIC_BEST_WEB_HOSTING_EXAMPLE } from '../data/staticExamples';
import { streamSsePost } from '../utils/apiClient';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ResultsMetaBar } from './ResultsMetaBar';
import { downloadCsvFile, generateSlug } from '../utils/serpMetrics';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

interface KeywordResearchProps {
  initialQuery?: string;
  onExploreKeyword?: (kw: string) => void;
}

export const KeywordResearch: React.FC<KeywordResearchProps> = ({
  initialQuery = 'best web hosting',
  onExploreKeyword,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [selectedCountry, setSelectedCountry] = useState<CountryOption>(COUNTRIES[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isExample, setIsExample] = useState(true);
  const [activeSubTab, setActiveSubTab] = useState<'suggestions' | 'questions' | 'related' | 'serp'>('suggestions');
  const [kdFilter, setKdFilter] = useState<'all' | 'very-easy' | 'easy' | 'possible'>('all');
  const [intentFilter, setIntentFilter] = useState<'all' | 'Informational' | 'Commercial' | 'Transactional'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchSpeed, setSearchSpeed] = useState<string>('0.03s');
  const [isTableReady, setIsTableReady] = useState(false);
  const tableSectionRef = React.useRef<HTMLDivElement>(null);
  const [streamStatus, setStreamStatus] = useState<string | undefined>(undefined);

  // Client-side cache for instantaneous (<10ms) retrieval
  const clientCache = React.useRef<Map<string, KeywordResearchResult>>(new Map());

  // Static hard-coded example result on initial page load (NO automatic AI request)
  const [data, setData] = useState<KeywordResearchResult>(STATIC_BEST_WEB_HOSTING_EXAMPLE);

  React.useEffect(() => {
    if (isTableReady) return;
    const node = tableSectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsTableReady(true);
      return;
    }

    let cleaned = false;
    let observer: IntersectionObserver | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

    const activate = () => {
      if (cleaned) return;
      cleaned = true;
      observer?.disconnect();
      if (fallbackTimer) clearTimeout(fallbackTimer);
      window.removeEventListener('scroll', activate);
      window.removeEventListener('wheel', activate);
      window.removeEventListener('touchstart', activate);
      React.startTransition(() => setIsTableReady(true));
    };

    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.05)) {
          activate();
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(node);

    window.addEventListener('scroll', activate, { passive: true, once: true });
    window.addEventListener('wheel', activate, { passive: true, once: true });
    window.addEventListener('touchstart', activate, { passive: true, once: true });
    fallbackTimer = setTimeout(activate, 3800);

    return () => {
      cleaned = true;
      observer?.disconnect();
      if (fallbackTimer) clearTimeout(fallbackTimer);
      window.removeEventListener('scroll', activate);
      window.removeEventListener('wheel', activate);
      window.removeEventListener('touchstart', activate);
    };
  }, [isTableReady]);

  // Fetch or run keyword research strictly on user click
  const handleRunResearch = async (overrideKw?: string, overrideCountry?: CountryOption) => {
    if (!isTableReady) setIsTableReady(true);
    const activeQuery = (overrideKw !== undefined ? overrideKw : query).trim();
    if (!activeQuery) return;
    const country = overrideCountry || selectedCountry;
    const cacheKey = `${activeQuery.toLowerCase()}:${country.code.toLowerCase()}`;

    setErrorMsg(null);

    // Instant client cache return
    if (clientCache.current.has(cacheKey)) {
      setData(clientCache.current.get(cacheKey)!);
      setIsExample(false);
      setSearchSpeed('0.01s');
      trackToolUsed('keyword-research', 'cache');
      return;
    }

    setIsLoading(true);
    setStreamStatus(`Analyzing "${activeQuery}" for ${country.name}...`);
    const startTime = performance.now();

    try {
      const res = await streamSsePost(
        '/api/ai/keyword-research',
        {
          query: activeQuery,
          country: country.code,
          countryData: country,
        },
        {
          onStatus: (msg) => {
            if (msg) setStreamStatus(msg);
          },
          onChunk: (_delta, partial) => {
            if (partial && partial.length > 20) {
              setStreamStatus(`Streaming keyword ideas for "${activeQuery}" (${Math.round(partial.length / 4)} tokens)...`);
            }
          },
        },
        55000
      );

      if (res && res.overview) {
        setData(res);
        setIsExample(false);
        clientCache.current.set(cacheKey, res);
        const duration = ((performance.now() - startTime) / 1000).toFixed(2);
        setSearchSpeed(`${duration}s`);
        trackToolUsed('keyword-research');
      } else {
        throw new Error('Invalid response structure received from server');
      }
    } catch (e: any) {
      const msg = e?.message || 'Taking too long — please try again';
      setErrorMsg(msg);
      trackErrorShown('keyword-research', msg);
    } finally {
      setIsLoading(false);
      setStreamStatus(undefined);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    trackResultCopied('keyword-research', id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleExportCsv = (items: KeywordDetailItem[], filename: string) => {
    const headers = ['Keyword', 'Country', 'Search Volume', 'Keyword Difficulty (KD)', 'Rating', 'CPC', 'Search Intent', 'SERP Features', 'Data Source'];
    const sourceLabel = data.dataSource || 'AI estimate';
    const rows = items.map((i) => [
      i.keyword,
      selectedCountry.name,
      i.volume,
      i.kd,
      i.kdRating,
      i.cpcFormatted,
      i.intent,
      (i.serpFeatures || []).join(', '),
      sourceLabel,
    ]);
    downloadCsvFile(`${generateSlug(filename) || 'keywords'}-${selectedCountry.code}.csv`, headers, rows);
  };

  const [sortField, setSortField] = useState<'keyword' | 'volume' | 'kd' | 'cpc'>('volume');
  const [sortAsc, setSortAsc] = useState<boolean>(false);

  // Filter & sort current list
  const getActiveList = (): KeywordDetailItem[] => {
    if (!data) return [];
    let list: KeywordDetailItem[] = [];
    if (activeSubTab === 'suggestions') list = data.keywordSuggestions || [];
    else if (activeSubTab === 'questions') list = data.questions || [];
    else if (activeSubTab === 'related') list = data.relatedTerms || [];
    else list = data.keywordSuggestions || [];

    const filtered = list.filter((k) => {
      if (searchTerm.trim()) {
        if (!k.keyword.toLowerCase().includes(searchTerm.toLowerCase().trim())) {
          return false;
        }
      }
      if (kdFilter === 'very-easy' && k.kd > 14) return false;
      if (kdFilter === 'easy' && k.kd > 30) return false; // KD <= 30
      if (kdFilter === 'possible' && k.kd > 49) return false;
      if (intentFilter !== 'all' && k.intent !== intentFilter) return false;
      return true;
    });

    return filtered.sort((a, b) => {
      let comp = 0;
      if (sortField === 'keyword') comp = a.keyword.localeCompare(b.keyword);
      else if (sortField === 'volume') comp = a.volume - b.volume;
      else if (sortField === 'kd') comp = a.kd - b.kd;
      else if (sortField === 'cpc') comp = (typeof a.cpc === 'number' ? a.cpc : 0) - (typeof b.cpc === 'number' ? b.cpc : 0);
      return sortAsc ? comp : -comp;
    });
  };

  const handleSort = (field: 'keyword' | 'volume' | 'kd' | 'cpc') => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false); // default descending
    }
  };

  const currentList = getActiveList();
  const kdBadge = data ? getKdColorBadge(data.overview.kd) : getKdColorBadge(28);

  const handleCopyAll = () => {
    if (currentList.length === 0) return;
    const allText = currentList.map((item) => `${item.keyword}\t${item.volume}\t${item.kd}\t${item.cpcFormatted}\t${item.intent}`).join('\n');
    handleCopy(allText, 'copy-all-keywords');
  };

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      {/* ABOVE THE FOLD: H1, one-line description, and search input + button */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs space-y-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text">
            Keyword Research &amp; Search Intelligence
          </h1>
          <p className="text-xs sm:text-sm text-text-muted mt-1">
            Discover search volumes, keyword difficulty scores, and CPC values calibrated for 14 global markets.
          </p>
        </div>

        {/* Input + Country Selector Bar (stacked on mobile <640px, inline on sm+) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleRunResearch();
          }}
          className="flex flex-col sm:flex-row items-stretch gap-2.5 bg-surface-2 p-2 rounded-xl border border-border"
        >
          {/* Country Selector Dropdown */}
          <div className="relative w-full sm:w-52 shrink-0">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-base">
              {selectedCountry.flag}
            </div>
            <select
              aria-label="Select Country"
              value={selectedCountry.code}
              onChange={(e) => {
                const c = COUNTRIES.find((x) => x.code === e.target.value) || selectedCountry;
                setSelectedCountry(c);
                handleRunResearch(query, c);
              }}
              className="w-full pl-9 pr-8 py-2.5 bg-input-bg border border-input-border text-input-text rounded-lg text-xs font-bold focus:outline-none focus:ring-2 focus:ring-input-border-focus appearance-none cursor-pointer min-h-[44px]"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code} className="bg-input-bg text-input-text py-1">
                  {c.flag} {c.name} ({c.currency})
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none text-text-muted">
              <ChevronDown className="w-4 h-4" />
            </div>
          </div>

          {/* Search Query Input */}
          <div className="relative flex-1">
            <label htmlFor="keyword-research-query" className="sr-only">
              Seed Keyword
            </label>
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="w-4 h-4 text-text-muted" />
            </div>
            <input
              id="keyword-research-query"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter seed keyword (e.g. best web hosting, digital marketing)..."
              className="w-full pl-9 pr-4 py-2.5 bg-input-bg border border-input-border text-input-text placeholder:text-placeholder rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-input-border-focus min-h-[44px]"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading || !query.trim()}
            className="w-full sm:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-extrabold rounded-lg transition-colors shadow-xs shrink-0 flex items-center justify-center gap-2 min-h-[44px]"
          >
            {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>{isLoading ? 'Analyzing...' : 'Analyze Keyword'}</span>
          </button>
        </form>

        {/* Quick Seed Ideas */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-text-muted">
          <span className="font-semibold text-text">Quick Seed Ideas:</span>
          {['best web hosting', 'affiliate marketing', 'seo audit tool', 'ecommerce business', 'crypto wallet'].map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => {
                setQuery(tag);
                handleRunResearch(tag);
              }}
              className="px-2.5 py-1 rounded-md bg-surface-2 hover:bg-surface-2 text-text transition-colors border border-border text-[11px] font-medium"
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Error Message with Retry Button */}
      {errorMsg && (
        <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-rose-800 dark:text-rose-300">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0"></span>
            <div>
              <div className="text-xs font-bold">{errorMsg}</div>
              <div className="text-[11px] text-rose-700 dark:text-rose-400">The request timed out or was rate-limited. Click retry to run the query again.</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleRunResearch()}
            className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all shrink-0 shadow-xs flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Query</span>
          </button>
        </div>
      )}

      {/* Loading Skeleton during AI execution */}
      {isLoading && (
        <LoadingSkeleton
          liveStatus={streamStatus}
          progressSteps={[
            'Fetching keyword ideas for ' + query + '…',
            'Analyzing live search volumes…',
            'Calculating keyword difficulty…',
            'Auditing SERP competitors…',
          ]}
        />
      )}

      {/* Static Example Result Banner */}
      {!isLoading && isExample && (
        <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-300">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-amber-200/80 text-amber-950 dark:bg-amber-900/60 dark:text-amber-200 font-black text-[10px] uppercase tracking-wider">
              Example result
            </span>
            <span className="font-medium text-amber-800 dark:text-amber-300">
              Showing static sample data for &ldquo;best web hosting&rdquo;. Enter any search query above and click <strong>Analyze Keyword</strong> to run a live analysis.
            </span>
          </div>
        </div>
      )}

      {/* Main Metric Overview Cards */}
      {!isLoading && data && (
        <div className="space-y-6 min-h-[460px]">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Keyword Difficulty Card */}
            <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text-muted uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-text-muted" />
                  Keyword Difficulty
                </span>
                <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${kdBadge.badgeBg} ${kdBadge.badgeText} ${kdBadge.badgeBorder}`}>
                  {data.overview.kdRating}
                </span>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-text">{data.overview.kd}</span>
                <span className="text-xs font-semibold text-text-muted">/ 100</span>
              </div>

              {/* Visual meter */}
              <div className="w-full bg-surface-2 rounded-full h-2 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${kdBadge.barColor}`}
                  style={{ width: `${Math.min(100, Math.max(8, data.overview.kd))}%` }}
                ></div>
              </div>

              <p className="text-[11px] text-text-muted leading-snug">
                {data.overview.kdDescription}
              </p>
            </div>

            {/* 2. Monthly Search Volume Card */}
            <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text-muted uppercase tracking-wider flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-500" />
                  Volume ({selectedCountry.code.toUpperCase()})
                </span>
                <span className="text-[11px] font-bold text-text-muted flex items-center gap-1">
                  <span>{selectedCountry.flag}</span>
                  <span>{selectedCountry.name}</span>
                </span>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-text">{data.overview.primaryVolumeFormatted}</span>
                <span className="text-xs font-medium text-text-muted">monthly searches</span>
              </div>

              <div className="pt-1 flex items-center justify-between text-xs border-t border-border">
                <span className="text-text-muted text-[11px]">Est. Clicks:</span>
                <span className="font-bold text-text">{data.overview.clicks}</span>
                <span className="text-text-muted text-[11px] ml-2">CPS:</span>
                <span className="font-bold text-text">{data.overview.cps}</span>
              </div>
            </div>

            {/* 3. Global Volume & Breakdown Card */}
            <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text-muted uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-blue-500" />
                  Global Volume
                </span>
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                  Worldwide
                </span>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-text">{data.overview.globalVolume}</span>
                <span className="text-xs font-medium text-text-muted">total / mo</span>
              </div>

              {/* Country mini list */}
              <div className="space-y-1 pt-1 border-t border-border">
                {data.globalBreakdown.slice(0, 3).map((gb, i) => (
                  <div key={i} className="flex items-center justify-between text-[11px]">
                    <span className="text-text-muted truncate flex items-center gap-1">
                      <span>{gb.flag}</span>
                      <span className="truncate max-w-[100px]">{gb.country}</span>
                    </span>
                    <span className="font-bold text-text">{gb.volume}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 4. CPC & Paid Competition Card */}
            <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text-muted uppercase tracking-wider flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-emerald-500" />
                  CPC &amp; Monetization
                </span>
                {(() => {
                  const b = getIntentBadge(data.overview.intent);
                  return (
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${b.bg}`}>
                      {b.label}
                    </span>
                  );
                })()}
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-emerald-700 dark:text-emerald-300">{data.overview.cpcFormatted}</span>
                <span className="text-xs font-medium text-text-muted">Google Ads CPC</span>
              </div>

              <div className="pt-1 flex items-center justify-between text-xs border-t border-border">
                <span className="text-text-muted text-[11px]">Traffic Potential:</span>
                <span className="font-bold text-indigo-700 dark:text-indigo-300">{data.overview.trafficPotential}</span>
                <span className="text-text-muted text-[11px] ml-2">Paid Comp:</span>
                <span className="font-bold text-text">{data.overview.paidCompetition}</span>
              </div>
            </div>
          </div>

          {/* Sub Navigation Bar: Suggestions, Questions, Related, SERP Competitors */}
          <div ref={tableSectionRef}>
          {!isTableReady ? (
            <div className="cv-auto bg-surface border border-border rounded-xl p-4 shadow-xs min-h-[540px]" />
          ) : (
          <div className="cv-auto bg-surface border border-border rounded-xl p-4 shadow-xs space-y-4 min-h-[540px]">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-border pb-3">
              {/* Tabs */}
              <div className="flex items-center gap-1 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setActiveSubTab('suggestions')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                    activeSubTab === 'suggestions'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-text-muted hover:text-text hover:bg-surface-2'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Keyword Suggestions ({data.keywordSuggestions?.length || 0})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSubTab('questions')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                    activeSubTab === 'questions'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-text-muted hover:text-text hover:bg-surface-2'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Questions &amp; PAA ({data.questions?.length || 0})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSubTab('related')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                    activeSubTab === 'related'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-text-muted hover:text-text hover:bg-surface-2'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Related Terms &amp; LSI ({data.relatedTerms?.length || 0})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSubTab('serp')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                    activeSubTab === 'serp'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-text-muted hover:text-text hover:bg-surface-2'
                  }`}
                >
                  <LineChart className="w-3.5 h-3.5" />
                  <span>SERP Overview (Top 5)</span>
                </button>
              </div>

              {/* Action buttons: Copy All + Export CSV */}
              {activeSubTab !== 'serp' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyAll}
                    disabled={currentList.length === 0}
                    className="px-3 py-1.5 bg-surface hover:bg-surface-2 text-text text-xs font-bold rounded-lg transition-colors border border-border flex items-center gap-1.5 shrink-0 shadow-2xs disabled:opacity-50 min-h-[36px]"
                  >
                    {copiedId === 'copy-all-keywords' ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === 'copy-all-keywords' ? 'Copied All!' : 'Copy all'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExportCsv(currentList, `${query.replace(/\s+/g, '-')}-${activeSubTab}`)}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shrink-0 shadow-xs min-h-[36px]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export CSV</span>
                  </button>
                </div>
              )}
            </div>

            {/* Filter controls row */}
            {activeSubTab !== 'serp' && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                {/* Search in table */}
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-text-muted absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Filter keywords..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
                  />
                </div>

                {/* KD Filter Pills with KD <= 30 */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-semibold text-text-muted uppercase mr-1">KD Filter:</span>
                  <button
                    type="button"
                    onClick={() => setKdFilter('all')}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                      kdFilter === 'all' ? 'bg-primary text-white' : 'bg-surface-2 text-text border border-border hover:bg-surface'
                    }`}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setKdFilter('easy')}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                      kdFilter === 'easy' ? 'bg-emerald-700 text-white' : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-950/80'
                    }`}
                  >
                    KD ≤ 30
                  </button>
                  <button
                    type="button"
                    onClick={() => setKdFilter('very-easy')}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                      kdFilter === 'very-easy' ? 'bg-blue-600 text-white' : 'bg-surface-2 text-text border border-border hover:bg-surface'
                    }`}
                  >
                    Very Easy (0-14)
                  </button>
                </div>

                {/* Intent Filter */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-text-muted uppercase">Intent:</span>
                  <select
                    aria-label="Filter by Search Intent"
                    value={intentFilter}
                    onChange={(e) => setIntentFilter(e.target.value as any)}
                    className="px-2.5 py-1 text-xs border border-input-border rounded-lg bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
                  >
                    <option value="all">All Intents</option>
                    <option value="Informational">Informational</option>
                    <option value="Commercial">Commercial</option>
                    <option value="Transactional">Transactional</option>
                  </select>
                </div>
              </div>
            )}

            {/* Keyword Intelligence Data Table (Scrollable within container) */}
            {activeSubTab !== 'serp' ? (
              <div className="overflow-x-auto border border-border rounded-lg max-w-full">
                <table className="w-full text-left text-xs min-w-[640px]">
                  <thead className="bg-surface-2 border-b border-border text-text font-bold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th
                        scope="col"
                        onClick={() => handleSort('keyword')}
                        className="py-3 px-3.5 cursor-pointer hover:bg-surface-2 select-none"
                      >
                        <div className="flex items-center gap-1">
                          <span>Keyword</span>
                          {sortField === 'keyword' && (sortAsc ? <ArrowUp className="w-3 h-3 text-blue-600 dark:text-blue-400" /> : <ArrowDown className="w-3 h-3 text-blue-600 dark:text-blue-400" />)}
                        </div>
                      </th>
                      <th scope="col" className="py-3 px-2 text-center">Intent</th>
                      <th
                        scope="col"
                        onClick={() => handleSort('volume')}
                        className="py-3 px-3 text-right cursor-pointer hover:bg-surface-2 select-none"
                      >
                        <div className="flex items-center justify-end gap-1">
                          <span>Volume</span>
                          {sortField === 'volume' && (sortAsc ? <ArrowUp className="w-3 h-3 text-blue-600 dark:text-blue-400" /> : <ArrowDown className="w-3 h-3 text-blue-600 dark:text-blue-400" />)}
                        </div>
                      </th>
                      <th
                        scope="col"
                        onClick={() => handleSort('kd')}
                        className="py-3 px-3 text-center cursor-pointer hover:bg-surface-2 select-none"
                      >
                        <div className="flex items-center justify-center gap-1">
                          <span>KD</span>
                          {sortField === 'kd' && (sortAsc ? <ArrowUp className="w-3 h-3 text-blue-600 dark:text-blue-400" /> : <ArrowDown className="w-3 h-3 text-blue-600 dark:text-blue-400" />)}
                        </div>
                      </th>
                      <th
                        scope="col"
                        onClick={() => handleSort('cpc')}
                        className="py-3 px-3 text-right cursor-pointer hover:bg-surface-2 select-none"
                      >
                        <div className="flex items-center justify-end gap-1">
                          <span>CPC</span>
                          {sortField === 'cpc' && (sortAsc ? <ArrowUp className="w-3 h-3 text-blue-600 dark:text-blue-400" /> : <ArrowDown className="w-3 h-3 text-blue-600 dark:text-blue-400" />)}
                        </div>
                      </th>
                      <th scope="col" className="py-3 px-3 text-right">Global Vol</th>
                      <th scope="col" className="py-3 px-3">SERP Features</th>
                      <th scope="col" className="py-3 px-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {currentList.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-text-muted text-xs">
                          No keywords matching your filters. Try clearing KD or search filter.
                        </td>
                      </tr>
                    ) : (
                      currentList.map((item) => {
                        const kdInfo = getKdColorBadge(item.kd);
                        const intentInfo = getIntentBadge(item.intent);
                        return (
                          <tr key={item.id} className="hover:bg-blue-50/40 dark:hover:bg-blue-950/40 transition-colors group">
                            {/* Keyword */}
                            <td className="py-2.5 px-3.5">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setQuery(item.keyword);
                                    handleRunResearch(item.keyword);
                                  }}
                                  className="font-bold text-text group-hover:text-blue-600 dark:group-hover:text-blue-400 text-left hover:underline text-xs cursor-pointer"
                                >
                                  {item.keyword}
                                </button>
                                {item.matchType && (
                                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-surface-2 text-text-muted font-medium">
                                    {item.matchType}
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Intent badge */}
                            <td className="py-2.5 px-2 text-center">
                              <span
                                className={`inline-flex items-center justify-center w-5 h-5 rounded font-black text-[10px] ${intentInfo.bg}`}
                                title={intentInfo.label}
                              >
                                {intentInfo.code}
                              </span>
                            </td>

                            {/* Volume */}
                            <td className="py-2.5 px-3 text-right font-black text-text">
                              {item.volumeFormatted}
                            </td>

                            {/* KD Score with Circle Badge */}
                            <td className="py-2.5 px-3 text-center">
                              <span
                                className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-[11px] font-black ${kdInfo.badgeBg} ${kdInfo.badgeText} border ${kdInfo.badgeBorder}`}
                                title={`${kdInfo.rating}: ${kdInfo.description}`}
                              >
                                {item.kd}
                              </span>
                            </td>

                            {/* CPC */}
                            <td className="py-2.5 px-3 text-right font-semibold text-emerald-700 dark:text-emerald-300">
                              {item.cpcFormatted}
                            </td>

                            {/* Global Vol */}
                            <td className="py-2.5 px-3 text-right text-text-muted font-medium">
                              {item.globalVolume || '-'}
                            </td>

                            {/* SERP Features */}
                            <td className="py-2.5 px-3">
                              <div className="flex items-center gap-1 flex-wrap">
                                {(item.serpFeatures || ['Snippet']).slice(0, 2).map((feat, fIdx) => (
                                  <span
                                    key={fIdx}
                                    className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-surface-2 text-text-muted border border-border"
                                  >
                                    {feat}
                                  </span>
                                ))}
                              </div>
                            </td>

                            {/* Actions */}
                            <td className="py-2.5 px-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleCopy(item.keyword, item.id)}
                                  className="p-1 text-text-muted hover:text-text rounded hover:bg-surface-2"
                                  title="Copy Keyword"
                                >
                                  {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                </button>
                                {onExploreKeyword && (
                                    <button
                                      type="button"
                                      onClick={() => onExploreKeyword(item.keyword)}
                                      className="p-1 text-text-muted hover:text-blue-600 dark:hover:text-blue-400 rounded hover:bg-surface-2 cursor-pointer"
                                      title="Explore in Keyword Explorer"
                                    >
                                    <Compass className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              /* SERP Analysis Tab (Top 5 Organic Search Results) */
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-text-muted">
                  <span>Google Top 5 Organic SERP Results for <strong>"{data.query}"</strong> in <strong>{selectedCountry.name}</strong></span>
                  <span className="text-[11px] text-text-muted">Includes Domain Rating (DR), Backlinks &amp; Est. Traffic</span>
                </div>

                <div className="overflow-x-auto border border-border rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-surface-2 border-b border-border text-text-muted font-bold uppercase text-[10px] tracking-wider">
                      <tr>
                        <th className="py-3 px-3 text-center w-12">#</th>
                        <th className="py-3 px-4">Ranking Page / URL</th>
                        <th className="py-3 px-3 text-center">Domain Rating</th>
                        <th className="py-3 px-3 text-right">Backlinks</th>
                        <th className="py-3 px-3 text-right">Est. Traffic</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.serpCompetitors.map((comp) => (
                        <tr key={comp.rank} className="hover:bg-surface-2 transition-colors">
                          <td className="py-3 px-3 text-center font-black text-text-muted">
                            {comp.rank}
                          </td>
                          <td className="py-3 px-4">
                            <div>
                              <div className="font-bold text-text line-clamp-1">{comp.title}</div>
                              <div className="text-[11px] text-blue-600 dark:text-blue-400 font-mono truncate max-w-lg mt-0.5">
                                {comp.url}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className="px-2 py-0.5 rounded font-black text-[11px] bg-surface-2 text-text border border-border">
                              {comp.drScore}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right font-semibold text-text">
                            {comp.backlinks.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-right font-black text-emerald-700 dark:text-emerald-300">
                            {comp.traffic}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="pt-2">
              <ResultsMetaBar
                dataSource={data.dataSource || 'AI estimate'}
                country={`${selectedCountry.flag} ${selectedCountry.name}`}
                generatedAt={data.generatedAt || data.timestamp}
                isExample={isExample}
                onCopy={handleCopyAll}
                copied={copiedId === 'copy-all-keywords'}
                copyLabel="Copy all"
                onExportCsv={() =>
                  handleExportCsv(
                    activeSubTab === 'serp' ? data.keywordSuggestions || [] : currentList,
                    `${query}-${activeSubTab}`
                  )
                }
              />
            </div>
          </div>
          )}
          </div>
        </div>
      )}

      {/* SEO Content Section */}
      <ToolSeoSection
        contentLoader={() => import('../content/keyword-research').then((m) => m.keywordResearchContent)}
      />
    </div>
  );
};
