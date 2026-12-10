import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Percent, RotateCcw, Search } from 'lucide-react';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import { analyzeKeywordNgrams, segmentHighlightedText } from '../utils/seoToolsDeterministic';
import { downloadCsvFile } from '../utils/serpMetrics';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

const SAMPLE_TEXT = `Image compression reduces webpage transfer size while preserving visual clarity for mobile and desktop visitors. When teams publish unoptimized hero graphics, page load latency rises and Core Web Vitals metrics suffer.

Lossless image compression removes redundant metadata blocks cleanly, whereas modern lossy WebP and AVIF encoders trim invisible color redundancies. By combining responsive srcset attributes with disciplined image compression workflows, technical SEO specialists keep pages fast without sacrificing product photography sharpness.`;

export const KeywordDensityChecker: React.FC = () => {
  const [text, setText] = useState(SAMPLE_TEXT);
  const [excludeStopWords, setExcludeStopWords] = useState(true);
  const [activeTab, setActiveTab] = useState<1 | 2 | 3>(1);
  const [highlightQuery, setHighlightQuery] = useState('image compression');
  const [copied, setCopied] = useState(false);
  const trackedRef = useRef(false);

  const trackFirst = () => {
    if (!trackedRef.current) {
      trackedRef.current = true;
      trackToolUsed('keyword-density-checker', 'analyze-text');
    }
  };

  const analysis = useMemo(
    () => analyzeKeywordNgrams(text, { excludeStopWords, limit: 30 }),
    [text, excludeStopWords]
  );

  const highlighted = useMemo(
    () => segmentHighlightedText(text, highlightQuery),
    [text, highlightQuery]
  );

  const currentList = activeTab === 1 ? analysis.oneWord : activeTab === 2 ? analysis.twoWord : analysis.threeWord;

  const handleCopy = () => {
    const lines = [
      `Total Words: ${analysis.totalWords} | Unique Terms: ${analysis.uniqueWords} | Stop Words Excluded: ${excludeStopWords ? 'Yes' : 'No'}`,
      '',
      `Top ${activeTab}-Word Phrases:`,
      ...currentList.slice(0, 15).map((item) => `${item.phrase}: ${item.count}x (${item.densityPercent}%)`),
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    trackResultCopied('keyword-density-checker', 'ngram-report');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCsv = () => {
    const headers = ['Words (N)', 'Phrase', 'Count', 'Density %'];
    const rows = [
      ...analysis.oneWord.map((e) => [1, e.phrase, e.count, `${e.densityPercent}%`]),
      ...analysis.twoWord.map((e) => [2, e.phrase, e.count, `${e.densityPercent}%`]),
      ...analysis.threeWord.map((e) => [3, e.phrase, e.count, `${e.densityPercent}%`]),
    ];
    downloadCsvFile('keyword-density-ngrams.csv', headers, rows, 'keyword-density-checker');
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
            On-Page SEO · 1/2/3-Word Phrase Frequency
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
            Keyword Density &amp; Phrase Frequency Checker
          </h1>
          <p className="text-xs sm:text-sm text-text-muted max-w-2xl">
            Paste draft copy to inspect 1-word, 2-word, and 3-word phrase frequency, toggle stop-word filtering, and highlight any phrase directly inside your text.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 md:flex-none min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy Report'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[44px] px-4 py-2 text-xs font-bold text-text bg-surface-2 hover:bg-surface border border-border rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Top Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs text-text-muted font-semibold">Total Words</div>
          <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
            {analysis.totalWords}
          </div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs text-text-muted font-semibold">Unique Terms</div>
          <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
            {analysis.uniqueWords}
          </div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs text-text-muted font-semibold">Top 2-Word Phrases</div>
          <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
            {analysis.twoWord.length}
          </div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs text-text-muted font-semibold">Highlighted Matches</div>
          <div className="text-2xl font-black font-mono tabular-nums text-purple-600 dark:text-purple-400 mt-1">
            {highlighted.matchCount}
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input + Highlight Preview */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="kdc-text" className="text-xs font-extrabold uppercase tracking-wider text-text">
                Paste Draft Text
              </label>
              <button
                type="button"
                onClick={() => setText('')}
                className="text-xs text-text-muted hover:text-text flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>
            <textarea
              id="kdc-text"
              rows={9}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                trackFirst();
              }}
              placeholder="Paste your article, landing page copy, or product description here..."
              className="w-full p-3.5 text-sm rounded-xl border border-input-border bg-input-bg text-input-text leading-relaxed focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            />
          </div>

          {/* Highlighted Text View */}
          <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs font-extrabold uppercase tracking-wider text-text">
                In-Text Keyword Highlighter
              </span>
              <div className="relative flex-1 sm:max-w-xs">
                <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={highlightQuery}
                  onChange={(e) => setHighlightQuery(e.target.value)}
                  placeholder="Type phrase or click a table row..."
                  aria-label="Keyword to highlight"
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-surface-2 border border-border text-sm leading-relaxed text-text max-h-64 overflow-y-auto whitespace-pre-wrap">
              {highlighted.segments.length > 0 ? (
                highlighted.segments.map((seg, idx) =>
                  seg.highlighted ? (
                    <mark
                      key={idx}
                      className="bg-purple-200 dark:bg-purple-800/70 text-purple-950 dark:text-purple-100 px-1 rounded font-semibold"
                    >
                      {seg.text}
                    </mark>
                  ) : (
                    <React.Fragment key={idx}>{seg.text}</React.Fragment>
                  )
                )
              ) : (
                <span className="text-text-muted text-xs">Enter text above to preview highlighted occurrences.</span>
              )}
            </div>
          </div>
        </div>

        {/* Right: 1/2/3-Word N-gram Density Table */}
        <div className="lg:col-span-5 bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1 p-1 bg-surface-2 border border-border rounded-xl">
              {([1, 2, 3] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setActiveTab(n)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                    activeTab === n
                      ? 'bg-surface text-purple-700 dark:text-purple-300 shadow-2xs'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  {n}-Word
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-text cursor-pointer">
              <input
                type="checkbox"
                checked={excludeStopWords}
                onChange={(e) => setExcludeStopWords(e.target.checked)}
                className="rounded text-purple-600 dark:text-purple-400"
              />
              <span>Ignore Stop Words</span>
            </label>
          </div>

          <div className="text-xs text-text-muted flex items-center gap-1.5">
            <Percent className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
            <span>Click any phrase row below to highlight it inside your draft.</span>
          </div>

          <div className="border border-border rounded-xl overflow-hidden">
            <div tabIndex={0} className="max-h-[430px] overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-surface-2 text-text-muted border-b border-border sticky top-0">
                  <tr>
                    <th className="py-2.5 px-3 font-bold">Phrase</th>
                    <th className="py-2.5 px-3 font-bold text-right">Count</th>
                    <th className="py-2.5 px-3 font-bold text-right">Density</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {currentList.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-8 px-4 text-center text-text-muted">
                        No {activeTab}-word phrases found. Paste longer text or disable stop-word filtering.
                      </td>
                    </tr>
                  ) : (
                    currentList.map((row) => {
                      const isSelected = highlightQuery.trim().toLowerCase() === row.phrase.toLowerCase();
                      return (
                        <tr
                          key={row.phrase}
                          onClick={() => setHighlightQuery(row.phrase)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-purple-50 dark:bg-purple-950/60 font-bold'
                              : 'hover:bg-surface-2'
                          }`}
                        >
                          <td className="py-2 px-3 text-text font-medium break-words">
                            {row.phrase}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-text-muted">
                            {row.count}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-purple-700 dark:text-purple-400">
                            {row.densityPercent}%
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <ResultsMetaBar
        dataSource="Calculated locally (TypeScript)"
        onCopy={handleCopy}
        copied={copied}
        copyLabel="Copy Report"
        onExportCsv={handleExportCsv}
      />

      <ToolSeoSection
        contentLoader={() =>
          import('../content/keyword-density-checker').then((m) => m.keywordDensityCheckerContent)
        }
      />
    </div>
  );
};
