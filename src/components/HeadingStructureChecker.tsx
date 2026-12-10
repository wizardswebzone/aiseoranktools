import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, Heading, RotateCcw } from 'lucide-react';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import { inspectHtmlHeadingStructure } from '../utils/seoToolsDeterministic';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

const SAMPLE_HTML = `<article>
  <h1>Complete Technical SEO Migration Guide</h1>
  <p>Structured planning prevents traffic loss during URL updates.</p>
  <h2>1. Pre-Migration Crawl Audit</h2>
  <h3>Exporting Legacy Indexable URLs</h3>
  <h3>Mapping Redirect Targets</h3>
  <h2>2. Staging Validation</h2>
  <h4>Checking Canonical Tags (Skipped H3 Demo)</h4>
  <h2>3. Launch Monitoring</h2>
</article>`;

const LEVEL_STYLES: Record<number, string> = {
  1: 'text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-900/50',
  2: 'text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/50',
  3: 'text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/50',
  4: 'text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/50',
  5: 'text-text bg-surface-2 border border-border',
  6: 'text-text bg-surface-2 border border-border',
};

export const HeadingStructureChecker: React.FC = () => {
  const [html, setHtml] = useState(SAMPLE_HTML);
  const [copied, setCopied] = useState(false);
  const trackedRef = useRef(false);

  const trackFirst = () => {
    if (!trackedRef.current) {
      trackedRef.current = true;
      trackToolUsed('heading-structure-checker', 'parse-html');
    }
  };

  const inspection = useMemo(() => inspectHtmlHeadingStructure(html), [html]);

  const handleCopy = () => {
    const outlineText = inspection.headings
      .map((h) => `${'  '.repeat(h.level - 1)}[${h.tag}] ${h.text}`)
      .join('\n');
    navigator.clipboard.writeText(outlineText || 'No headings found');
    trackResultCopied('heading-structure-checker', 'heading-outline');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
            On-Page SEO · HTML Document Outline
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
            HTML Heading Structure Checker (H1–H6)
          </h1>
          <p className="text-xs sm:text-sm text-text-muted max-w-2xl">
            Paste page HTML to render the H1–H6 outline tree in order and flag missing H1 tags, duplicate H1s, empty headings, or skipped levels.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="w-full md:w-auto min-h-[44px] px-5 py-2.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl transition-colors flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'Copied Outline' : 'Copy Outline'}</span>
        </button>
      </div>

      {/* H1–H6 Count Bar */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
        {([1, 2, 3, 4, 5, 6] as const).map((level) => (
          <div key={level} className="bg-surface border border-border rounded-xl p-3 text-center">
            <div className="text-xs font-bold text-text-muted">H{level}</div>
            <div className="text-xl font-black font-mono tabular-nums text-text mt-0.5">
              {inspection.counts[level]}
            </div>
          </div>
        ))}
      </div>

      {/* Split Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* HTML Input */}
        <div className="lg:col-span-5 bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <label htmlFor="hsc-html" className="text-xs font-extrabold uppercase tracking-wider text-text">
              Paste Raw HTML
            </label>
            <button
              type="button"
              onClick={() => setHtml('')}
              className="text-xs text-text-muted hover:text-text flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
          <textarea
            id="hsc-html"
            rows={15}
            value={html}
            onChange={(e) => {
              setHtml(e.target.value);
              trackFirst();
            }}
            placeholder="Paste HTML containing <h1> through <h6> elements..."
            className="w-full p-3.5 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text leading-relaxed focus:outline-none focus:ring-2 focus:ring-input-border-focus"
          />
        </div>

        {/* Heading Tree + Issues */}
        <div className="lg:col-span-7 space-y-4">
          {inspection.issues.length > 0 ? (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-2xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Hierarchy Diagnostics ({inspection.issues.length})</span>
              </div>
              <ul className="space-y-1.5 text-xs">
                {inspection.issues.map((issue, idx) => (
                  <li
                    key={idx}
                    className={
                      issue.severity === 'error'
                        ? 'text-rose-700 dark:text-rose-300 font-semibold'
                        : 'text-amber-900 dark:text-amber-200'
                    }
                  >
                    {issue.severity === 'error' ? 'Error: ' : 'Warning: '}
                    {issue.message}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-4 flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Clean heading hierarchy: single H1 found and no skipped levels detected.</span>
            </div>
          )}

          <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-text">
                <Heading className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>Document Heading Tree ({inspection.totalHeadings})</span>
              </div>
            </div>

            {inspection.headings.length === 0 ? (
              <p className="py-10 text-center text-xs text-text-muted">
                No &lt;h1&gt;–&lt;h6&gt; elements detected in the current HTML input.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
                {inspection.headings.map((node) => (
                  <div
                    key={node.index}
                    style={{ marginLeft: `${(node.level - 1) * 16}px` }}
                    className={`flex items-center gap-2.5 p-2 rounded-lg border text-xs ${
                      node.hasSkippedParent || node.isEmpty
                        ? 'border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/30'
                        : 'border-border bg-surface-2'
                    }`}
                  >
                    <span className={`px-2 py-0.5 rounded font-mono font-bold shrink-0 ${LEVEL_STYLES[node.level]}`}>
                      {node.tag}
                    </span>
                    <span className={`truncate ${node.isEmpty ? 'italic text-amber-700 dark:text-amber-300' : 'text-text font-medium'}`}>
                      {node.text}
                    </span>
                    {node.hasSkippedParent && (
                      <span className="ml-auto text-[11px] font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                        Skipped level
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ResultsMetaBar
        dataSource="Calculated locally (TypeScript)"
        onCopy={handleCopy}
        copied={copied}
        copyLabel="Copy Outline"
      />

      <ToolSeoSection
        contentLoader={() =>
          import('../content/heading-structure-checker').then(
            (m) => m.headingStructureCheckerContent
          )
        }
      />
    </div>
  );
};
