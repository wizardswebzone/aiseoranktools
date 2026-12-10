import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, GitCompareArrows, RotateCcw, Trash2 } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { getPageConfig } from '../seo/pages';
import { downloadBlob } from '../utils/imageTools';
import { computeLineDiff } from '../utils/textToolsDeterministic';
import { trackToolUsed } from '../utils/analytics';
import { absoluteUrl } from '../config';

const SAMPLE_LEFT = `User-agent: *
Disallow: /admin
Disallow: /cgi-bin/
Crawl-delay: 10
Sitemap: ${absoluteUrl('/sitemap.xml')}`;

const SAMPLE_RIGHT = `User-agent: *
Disallow: /admin
Disallow: /tmp/
Disallow: /staging-preview/
Sitemap: ${absoluteUrl('/sitemap.xml')}`;

export const TextCompareTool: React.FC = () => {
  const pageConfig = getPageConfig('/text-compare')!;
  const [originalText, setOriginalText] = useState<string>(SAMPLE_LEFT);
  const [modifiedText, setModifiedText] = useState<string>(SAMPLE_RIGHT);
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [trimWhitespace, setTrimWhitespace] = useState(false);
  const [ignoreBlankLines, setIgnoreBlankLines] = useState(false);

  const diff = useMemo(
    () =>
      computeLineDiff(originalText, modifiedText, {
        ignoreCase,
        trimWhitespace,
        ignoreBlankLines,
      }),
    [originalText, modifiedText, ignoreCase, trimWhitespace, ignoreBlankLines]
  );

  const unifiedDiffText = useMemo(
    () =>
      diff.rows
        .map((r) => {
          const prefix = r.type === 'added' ? '+ ' : r.type === 'removed' ? '- ' : '  ';
          return `${prefix}${r.text}`;
        })
        .join('\n'),
    [diff]
  );

  const handleSwap = () => {
    setOriginalText(modifiedText);
    setModifiedText(originalText);
    trackToolUsed('text-compare', 'swap_panels');
  };

  const handleDownload = () => {
    trackToolUsed('text-compare', 'download_diff');
    const blob = new Blob([unifiedDiffText], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, 'text-diff-comparison.txt');
  };

  const resultsNode = (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-surface-2 border border-border">
          <div className="text-xs font-bold text-text-muted">Similarity</div>
          <div className="text-xl font-black font-mono text-text mt-0.5">
            {diff.similarityPercent}%
          </div>
        </div>
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
          <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Lines Added (+)</div>
          <div className="text-xl font-black font-mono text-emerald-900 dark:text-emerald-200 mt-0.5">
            {diff.addedCount}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
          <div className="text-xs font-bold text-rose-800 dark:text-rose-300">Lines Removed (-)</div>
          <div className="text-xl font-black font-mono text-rose-900 dark:text-rose-200 mt-0.5">
            {diff.removedCount}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-surface-2 border border-border">
          <div className="text-xs font-bold text-text-muted">Unchanged</div>
          <div className="text-xl font-black font-mono text-text mt-0.5">
            {diff.unchangedCount}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border overflow-x-auto bg-surface">
        <div className="min-w-[460px] divide-y divide-border font-mono text-xs sm:text-sm">
          {diff.rows.map((row, idx) => {
            const bgClass =
              row.type === 'added'
                ? 'bg-emerald-50/90 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-200'
                : row.type === 'removed'
                  ? 'bg-rose-50/90 dark:bg-rose-950/35 text-rose-950 dark:text-rose-200'
                  : 'bg-surface text-text';
            const symbol = row.type === 'added' ? '+' : row.type === 'removed' ? '-' : ' ';

            return (
              <div key={idx} className={`flex items-stretch ${bgClass}`}>
                <span className="w-10 shrink-0 px-2 py-1.5 text-right text-[11px] text-text-muted border-r border-border select-none">
                  {row.leftLineNo ?? ''}
                </span>
                <span className="w-10 shrink-0 px-2 py-1.5 text-right text-[11px] text-text-muted border-r border-border select-none">
                  {row.rightLineNo ?? ''}
                </span>
                <span className="w-6 shrink-0 px-1.5 py-1.5 text-center font-black select-none">
                  {symbol}
                </span>
                <span className="flex-1 px-2.5 py-1.5 whitespace-pre-wrap break-words">
                  {row.text || ' '}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <ToolLayout
      toolSlug="text-compare"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      resultsTitle="Line-by-Line Diff Results"
      results={resultsNode}
      copyText={unifiedDiffText}
      copyButtonLabel="Copy Diff"
      onDownload={handleDownload}
      downloadButtonLabel="Download Diff .txt"
      seoContentLoader={() => import('../content/text-tools-1').then((m) => m.textCompareContent)}
    >
      <div className="space-y-4">
        {/* Options & Actions Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-border">
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-semibold text-text">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ignoreCase}
                onChange={(e) => setIgnoreCase(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span>Ignore Case</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={trimWhitespace}
                onChange={(e) => setTrimWhitespace(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span>Trim Whitespace</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ignoreBlankLines}
                onChange={(e) => setIgnoreBlankLines(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span>Ignore Blank Lines</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSwap}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface-2 hover:bg-border text-text cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Swap</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOriginalText(SAMPLE_LEFT);
                setModifiedText(SAMPLE_RIGHT);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface-2 hover:bg-border text-text cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Sample</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOriginalText('');
                setModifiedText('');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface-2 hover:text-danger text-text-muted cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Both</span>
            </button>
          </div>
        </div>

        {/* Dual Text Editors */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="diff-original" className="text-xs font-extrabold uppercase tracking-wider text-text flex items-center gap-1.5">
              <GitCompareArrows className="w-4 h-4 text-[#475569] dark:text-[#94A3B8]" />
              <span>Original Text</span>
            </label>
            <textarea
              id="diff-original"
              rows={8}
              value={originalText}
              onChange={(e) => setOriginalText(e.target.value)}
              placeholder="Paste original baseline text here..."
              className="w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-mono leading-relaxed"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="diff-modified" className="text-xs font-extrabold uppercase tracking-wider text-text">
              Modified Text
            </label>
            <textarea
              id="diff-modified"
              rows={8}
              value={modifiedText}
              onChange={(e) => setModifiedText(e.target.value)}
              placeholder="Paste updated text version here..."
              className="w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-mono leading-relaxed"
            />
          </div>
        </div>
      </div>
    </ToolLayout>
  );
};
