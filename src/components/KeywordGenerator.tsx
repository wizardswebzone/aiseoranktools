import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart2,
  Check,
  ChevronDown,
  Compass,
  Copy,
  DollarSign,
  Download,
  Filter,
  Flame,
  Globe,
  Layers,
  ListFilter,
  Plus,
  RefreshCw,
  Search,
  Sliders,
  Sparkles,
  Tag,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { CountryOption, DataSourceLabel, KeywordDetailItem } from '../types';
import { COUNTRIES, getCountryByCode, getKdColorBadge, getIntentBadge } from '../utils/countryData';
import { STATIC_BEST_WEB_HOSTING_EXAMPLE } from '../data/staticExamples';
import { streamSsePost } from '../utils/apiClient';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import { downloadCsvFile, generateSlug } from '../utils/seoDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

interface KeywordGeneratorProps {
  onExploreKeyword?: (kw: string) => void;
}

export const KeywordGenerator: React.FC<KeywordGeneratorProps> = ({ onExploreKeyword }) => {
  const [seedKeyword, setSeedKeyword] = useState('best web hosting');
  const [selectedCountry, setSelectedCountry] = useState<CountryOption>(COUNTRIES[0]);
  const [generatorType, setGeneratorType] = useState<'all' | 'questions' | 'commercial' | 'longtail' | 'lsi'>('all');
  const [minVolume, setMinVolume] = useState<number>(0);
  const [maxKd, setMaxKd] = useState<number>(100);
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string | undefined>(undefined);
  const [streamPreview, setStreamPreview] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isExample, setIsExample] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Initial hard-coded example keyword list from STATIC_BEST_WEB_HOSTING_EXAMPLE
  const [generatedKeywords, setGeneratedKeywords] = useState<KeywordDetailItem[]>([
    ...(STATIC_BEST_WEB_HOSTING_EXAMPLE.keywordSuggestions || []),
    ...(STATIC_BEST_WEB_HOSTING_EXAMPLE.questions || []),
    ...(STATIC_BEST_WEB_HOSTING_EXAMPLE.relatedTerms || []),
  ]);
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([]);
  const [speedMetric, setSpeedMetric] = useState<string>('0.02s');
  const [dataSource, setDataSource] = useState<DataSourceLabel>('AI estimate');
  const [generatedAt, setGeneratedAt] = useState<string>('2026-11-08T12:00:00.000Z');
  const generatorCache = React.useRef<
    Map<string, { items: KeywordDetailItem[]; dataSource: DataSourceLabel; generatedAt: string }>
  >(new Map());

  // Generator engine - runs strictly on user click
  const handleGenerate = async (overrideSeed?: string, overrideCountry?: CountryOption) => {
    const seed = (overrideSeed !== undefined ? overrideSeed : seedKeyword).trim();
    if (!seed) return;
    const country = overrideCountry || selectedCountry;
    const cacheKey = `${seed.toLowerCase()}:${country.code.toLowerCase()}`;

    setErrorMsg(null);

    if (generatorCache.current.has(cacheKey)) {
      const cached = generatorCache.current.get(cacheKey)!;
      setGeneratedKeywords(cached.items);
      setDataSource(cached.dataSource);
      setGeneratedAt(cached.generatedAt);
      setIsExample(false);
      setSpeedMetric('0.01s');
      trackToolUsed('keyword-generator', 'cache');
      return;
    }

    setIsLoading(true);
    setLiveStatus(`Expanding seed keyword ${seed}…`);
    setStreamPreview('');
    const startTime = performance.now();

    try {
      const res = await streamSsePost(
        '/api/ai/keyword-research',
        {
          query: seed,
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
        const combined: KeywordDetailItem[] = [
          ...(res.keywordSuggestions || []),
          ...(res.questions || []),
          ...(res.relatedTerms || []),
        ];
        const nextSource: DataSourceLabel = res.dataSource || 'AI estimate';
        const nextDate: string = res.generatedAt || res.timestamp || new Date().toISOString();
        setGeneratedKeywords(combined);
        setDataSource(nextSource);
        setGeneratedAt(nextDate);
        setIsExample(false);
        generatorCache.current.set(cacheKey, {
          items: combined,
          dataSource: nextSource,
          generatedAt: nextDate,
        });
        const duration = ((performance.now() - startTime) / 1000).toFixed(2);
        setSpeedMetric(`${duration}s`);
        trackToolUsed('keyword-generator');
      } else {
        throw new Error('Invalid response received from server');
      }
    } catch (e: any) {
      const msg = e?.message || 'Taking too long — please try again';
      setErrorMsg(msg);
      trackErrorShown('keyword-generator', msg);
    } finally {
      setIsLoading(false);
      setLiveStatus(undefined);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    trackResultCopied('keyword-generator', id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleSelectKeyword = (kw: string) => {
    if (selectedKeywords.includes(kw)) {
      setSelectedKeywords(selectedKeywords.filter((k) => k !== kw));
    } else {
      setSelectedKeywords([...selectedKeywords, kw]);
    }
  };

  const handleSelectAll = (items: KeywordDetailItem[]) => {
    if (selectedKeywords.length === items.length) {
      setSelectedKeywords([]);
    } else {
      setSelectedKeywords(items.map((i) => i.keyword));
    }
  };

  const handleCopySelected = () => {
    if (selectedKeywords.length === 0) return;
    navigator.clipboard.writeText(selectedKeywords.join('\n'));
    trackResultCopied('keyword-generator', 'copy-selected');
    setCopiedId('copy-selected');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopyAllFiltered = () => {
    const source = selectedKeywords.length > 0 ? selectedKeywords : filteredList.map((i) => i.keyword);
    if (source.length === 0) return;
    handleCopy(source.join('\n'), 'copy-all-gen');
  };

  const handleExportSelectedCsv = () => {
    const itemsToExport = generatedKeywords.filter((k) => selectedKeywords.includes(k.keyword));
    const items = itemsToExport.length > 0 ? itemsToExport : filteredList.length > 0 ? filteredList : generatedKeywords;
    const headers = ['Keyword', 'Country', 'Volume', 'KD', 'Rating', 'CPC', 'Intent', 'Match Type', 'Data Source'];
    const rows = items.map((i) => [
      i.keyword,
      selectedCountry.name,
      i.volume,
      i.kd,
      i.kdRating,
      i.cpcFormatted,
      i.intent,
      i.matchType || 'Broad Match',
      dataSource,
    ]);
    downloadCsvFile(
      `generated-keywords-${generateSlug(seedKeyword) || 'seed'}-${selectedCountry.code}.csv`,
      headers,
      rows
    );
  };

  // Filter generated list
  const filteredList = generatedKeywords.filter((item) => {
    if (item.kd > maxKd) return false;
    if (minVolume > 0 && item.volume < minVolume) return false;
    if (generatorType === 'questions') return item.matchType === 'Question' || item.keyword.startsWith('how') || item.keyword.startsWith('what') || item.keyword.startsWith('can');
    if (generatorType === 'commercial') return item.intent === 'Commercial' || item.intent === 'Transactional';
    if (generatorType === 'longtail') return item.keyword.split(/\s+/).length >= 4;
    if (generatorType === 'lsi') return item.matchType === 'Related';
    return true;
  });

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      {/* ABOVE THE FOLD: H1, one-line description, and input + button */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text">
              Keyword Generator &amp; Long-Tail Discovery
            </h1>
            <p className="text-xs sm:text-sm text-text-muted mt-1">
              Uncover question-based, commercial, and long-tail keyword variations tailored to your seed topic.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopySelected}
              disabled={selectedKeywords.length === 0}
              className="px-3 py-2 bg-surface hover:bg-surface-2 disabled:opacity-40 text-text rounded-lg text-xs font-bold border border-border transition-colors flex items-center gap-1.5 shadow-2xs min-h-[40px]"
            >
              {copiedId === 'copy-selected' ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>Copy Selected ({selectedKeywords.length})</span>
            </button>
            <button
              type="button"
              onClick={handleExportSelectedCsv}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5 min-h-[40px]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Input + Filter Bar (stacked vertically on mobile under 640px) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleGenerate();
          }}
          className="flex flex-col sm:flex-row items-stretch gap-2.5 bg-surface-2 p-2 rounded-xl border border-border"
        >
          {/* Seed Input */}
          <div className="relative flex-1">
            <label htmlFor="generator-seed-input" className="sr-only">
              Seed Keyword / Topic
            </label>
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="w-4 h-4 text-text-muted" />
            </div>
            <input
              id="generator-seed-input"
              type="text"
              value={seedKeyword}
              onChange={(e) => setSeedKeyword(e.target.value)}
              placeholder="Enter seed term (e.g. coffee maker, email marketing, gym workout)..."
              className="w-full pl-9 pr-4 py-2.5 bg-input-bg border border-input-border text-input-text rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-input-border-focus min-h-[44px]"
            />
          </div>

          {/* Country Selection */}
          <div className="relative w-full sm:w-52 shrink-0">
            <label htmlFor="generator-country-select" className="sr-only">
              Target Country
            </label>
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-base">
              {selectedCountry.flag}
            </div>
            <select
              id="generator-country-select"
              aria-label="Select Target Country"
              value={selectedCountry.code}
              onChange={(e) => {
                const c = COUNTRIES.find((x) => x.code === e.target.value) || selectedCountry;
                setSelectedCountry(c);
                handleGenerate(seedKeyword, c);
              }}
              className="w-full pl-9 pr-8 py-2.5 bg-input-bg border border-input-border text-input-text rounded-lg text-xs font-bold focus:outline-none focus:ring-2 focus:ring-input-border-focus appearance-none cursor-pointer min-h-[44px]"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code} className="bg-input-bg text-input-text py-1">
                  {c.flag} {c.name} ({c.currency})
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-text-muted absolute right-2.5 top-3.5 pointer-events-none" />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading || !seedKeyword.trim()}
            className="w-full sm:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-extrabold rounded-lg transition-colors shadow-xs flex items-center justify-center gap-2 min-h-[44px]"
          >
            {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{isLoading ? 'Generating...' : 'Generate Keywords'}</span>
          </button>
        </form>

        {/* Filter Pills row: Match Type and Difficulty Sliders */}
        <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Match Category Tabs */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-text-muted uppercase mr-1">Idea Type:</span>
            {[
              { id: 'all', label: 'All Generated' },
              { id: 'questions', label: 'Questions (?)' },
              { id: 'commercial', label: 'Buyer Intent (High CPC)' },
              { id: 'longtail', label: 'Long-Tail (4+ Words)' },
              { id: 'lsi', label: 'Related & LSI' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setGeneratorType(t.id as any)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                  generatorType === t.id
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-surface-2 text-text-muted hover:bg-surface-2'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Max KD filter */}
          <div className="flex items-center gap-2 text-xs text-text-muted">
            <span className="text-[11px] font-semibold text-text-muted">Max KD:</span>
            <select
              aria-label="Filter by Maximum KD"
              value={maxKd}
              onChange={(e) => setMaxKd(Number(e.target.value))}
              className="px-2 py-0.5 text-xs border border-input-border rounded bg-input-bg text-input-text font-medium focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            >
              <option value={100}>Any KD (0 - 100)</option>
              <option value={14}>Very Easy (KD &le; 14)</option>
              <option value={29}>Easy (KD &le; 29)</option>
              <option value={49}>Possible (KD &le; 49)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Error Message with Retry Button */}
      {errorMsg && (
        <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-rose-800 dark:text-rose-300">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0"></span>
            <div>
              <div className="text-xs font-bold">{errorMsg}</div>
              <div className="text-[11px] text-rose-700 dark:text-rose-400">The request timed out or was rate-limited. Click retry to generate keyword ideas again.</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleGenerate()}
            className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all shrink-0 shadow-xs flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Ideas</span>
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <LoadingSkeleton
          liveStatus={liveStatus}
          streamPreview={streamPreview}
          progressSteps={[
            'Expanding seed keyword ' + seedKeyword + '…',
            'Extracting long-tail query patterns…',
            'Categorizing buyer vs question intent…',
            'Calculating CPC and KD ratings…',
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
              Showing static sample generated ideas for &ldquo;best web hosting&rdquo;. Enter any seed keyword above and click <strong>Generate Keyword List</strong> to run live generation.
            </span>
          </div>
        </div>
      )}

      {/* Generated Results Table with Checkbox Batch Selection */}
      {!isLoading && (
      <div className="min-h-[460px] bg-surface border border-border rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-extrabold text-text uppercase tracking-tight">
              Generated Keyword Variations ({filteredList.length})
            </h2>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              Country: {selectedCountry.flag} {selectedCountry.name}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleSelectAll(filteredList)}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 cursor-pointer"
            >
              {selectedKeywords.length === filteredList.length ? 'Deselect All' : 'Select All'}
            </button>
            <span className="text-border">|</span>
            <span className="text-text-muted text-[11px]">
              {selectedKeywords.length} selected
            </span>
          </div>
        </div>

        <div className="overflow-x-auto border border-border rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-2 border-b border-border text-text-muted font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-3 w-8 text-center">
                  <input
                    aria-label="Select all filtered keywords"
                    type="checkbox"
                    checked={filteredList.length > 0 && selectedKeywords.length === filteredList.length}
                    onChange={() => handleSelectAll(filteredList)}
                    className="rounded text-indigo-600 dark:text-indigo-400 focus:ring-indigo-500 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-3">Generated Keyword</th>
                <th className="py-3 px-2 text-center">Intent</th>
                <th className="py-3 px-3 text-right">Search Volume</th>
                <th className="py-3 px-3 text-center">KD</th>
                <th className="py-3 px-3 text-right">CPC</th>
                <th className="py-3 px-3 text-center">Opportunity</th>
                <th className="py-3 px-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-text-muted">
                    No keywords match the selected filters. Try broadening the Max KD or Idea Type.
                  </td>
                </tr>
              ) : (
                filteredList.map((item) => {
                  const kdBadge = getKdColorBadge(item.kd);
                  const intentBadge = getIntentBadge(item.intent);
                  const isChecked = selectedKeywords.includes(item.keyword);
                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-indigo-50/40 dark:hover:bg-indigo-950/40 transition-colors ${
                        isChecked ? 'bg-indigo-50/50 dark:bg-indigo-950/50' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center">
                        <input
                          aria-label={`Select keyword ${item.keyword}`}
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectKeyword(item.keyword)}
                          className="rounded text-indigo-600 dark:text-indigo-400 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-text">{item.keyword}</span>
                          {item.matchType && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-surface-2 text-text-muted font-medium">
                              {item.matchType}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-2.5 px-2 text-center">
                        <span
                          className={`inline-flex items-center justify-center w-5 h-5 rounded font-black text-[10px] ${intentBadge.bg}`}
                          title={intentBadge.label}
                        >
                          {intentBadge.code}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-right font-black text-text">
                        {item.volumeFormatted}
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-[11px] font-black border ${kdBadge.badgeBg} ${kdBadge.badgeText} ${kdBadge.badgeBorder}`}
                        >
                          {item.kd}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-right font-semibold text-emerald-700 dark:text-emerald-300">
                        {item.cpcFormatted}
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <span className="text-[10px] font-semibold text-text-muted bg-surface-2 px-2 py-0.5 rounded">
                          {item.kd <= 14 ? 'Quick Win' : item.kd <= 29 ? 'Low Effort' : 'Moderate'}
                        </span>
                      </td>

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
                              className="p-1 text-text-muted hover:text-indigo-600 dark:hover:text-indigo-400 rounded hover:bg-surface-2 cursor-pointer"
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

        <div className="pt-2">
          <ResultsMetaBar
            dataSource={dataSource}
            country={`${selectedCountry.flag} ${selectedCountry.name}`}
            generatedAt={generatedAt}
            isExample={isExample}
            onCopy={handleCopyAllFiltered}
            copied={copiedId === 'copy-all-gen'}
            copyLabel={selectedKeywords.length > 0 ? `Copy (${selectedKeywords.length})` : 'Copy all'}
            onExportCsv={handleExportSelectedCsv}
          />
        </div>
      </div>
      )}

      {/* SEO Content Section */}
      <ToolSeoSection
        contentLoader={() =>
          import('../content/keyword-generator').then((m) => m.keywordGeneratorContent)
        }
      />
    </div>
  );
};
