import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, Link2, Sparkles } from 'lucide-react';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import { generateCanonicalTag } from '../utils/seoToolsDeterministic';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

export const CanonicalTagGenerator: React.FC = () => {
  const [canonicalUrl, setCanonicalUrl] = useState('https://example.com/guides/technical-seo/');
  const [inspectedUrl, setInspectedUrl] = useState('https://example.com/guides/technical-seo/?utm_source=newsletter');
  const [copiedType, setCopiedType] = useState<'html' | 'header' | null>(null);
  const trackedRef = useRef(false);

  const trackFirst = () => {
    if (!trackedRef.current) {
      trackedRef.current = true;
      trackToolUsed('canonical-tag-generator', 'check-url');
    }
  };

  const result = useMemo(
    () => generateCanonicalTag(canonicalUrl, inspectedUrl),
    [canonicalUrl, inspectedUrl]
  );

  const handleCopy = (val: string, kind: 'html' | 'header') => {
    if (!val) return;
    navigator.clipboard.writeText(val);
    trackResultCopied('canonical-tag-generator', kind);
    setCopiedType(kind);
    setTimeout(() => setCopiedType(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Technical SEO · Duplicate Consolidation
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
            Canonical Tag Generator &amp; URL Inspector
          </h1>
          <p className="text-xs sm:text-sm text-text-muted max-w-2xl">
            Build rel="canonical" link tags and HTTP Link headers while checking for relative paths, trailing-slash mismatches, hash fragments, and UTM parameter leaks.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleCopy(result.htmlTag, 'html')}
          disabled={!result.htmlTag}
          className="w-full md:w-auto min-h-[44px] px-5 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 rounded-xl transition-colors flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          {copiedType === 'html' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copiedType === 'html' ? 'Copied HTML Tag' : 'Copy Canonical Tag'}</span>
        </button>
      </div>

      {/* Inputs Card */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <label htmlFor="ctg-canon" className="block text-xs font-bold text-text mb-1">
            Preferred Canonical URL
          </label>
          <input
            id="ctg-canon"
            type="url"
            value={canonicalUrl}
            onChange={(e) => {
              setCanonicalUrl(e.target.value);
              trackFirst();
            }}
            placeholder="https://example.com/preferred-page/"
            className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
          />
        </div>

        <div>
          <label htmlFor="ctg-insp" className="block text-xs font-bold text-text mb-1">
            Alternate / Current Page URL (Optional Comparison)
          </label>
          <input
            id="ctg-insp"
            type="url"
            value={inspectedUrl}
            onChange={(e) => {
              setInspectedUrl(e.target.value);
              trackFirst();
            }}
            placeholder="https://example.com/preferred-page?utm_source=social"
            className="w-full px-3.5 py-2.5 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
          />
        </div>

        {result.cleanedUrl && result.cleanedUrl !== canonicalUrl.trim() && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs">
            <div className="min-w-0">
              <span className="font-bold text-emerald-800 dark:text-emerald-300 block">Suggested Clean URL (Tracking &amp; Hash Stripped):</span>
              <span className="font-mono text-emerald-900 dark:text-emerald-200 break-all">{result.cleanedUrl}</span>
            </div>
            <button
              type="button"
              onClick={() => setCanonicalUrl(result.cleanedUrl)}
              className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Use Cleaned URL</span>
            </button>
          </div>
        )}
      </div>

      {/* Diagnostics */}
      {result.issues.length > 0 ? (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>URL Audit Notices ({result.issues.length})</span>
          </div>
          <ul className="space-y-1 text-xs list-disc pl-5">
            {result.issues.map((issue, idx) => (
              <li
                key={idx}
                className={
                  issue.severity === 'error'
                    ? 'text-rose-700 dark:text-rose-300 font-semibold'
                    : issue.severity === 'warning'
                    ? 'text-amber-900 dark:text-amber-200'
                    : 'text-text-muted'
                }
              >
                {issue.message}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-4 flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Canonical URL uses HTTPS, absolute domain syntax, and has zero tracking parameter conflicts.</span>
        </div>
      )}

      {/* Outputs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-code-bg border border-code-border rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-code-bg border-b border-code-border flex items-center justify-between">
            <span className="text-xs font-bold text-code-text flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>HTML &lt;head&gt; Link Tag</span>
            </span>
            <button
              type="button"
              onClick={() => handleCopy(result.htmlTag, 'html')}
              className="px-3 py-1 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg flex items-center gap-1 cursor-pointer"
            >
              {copiedType === 'html' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedType === 'html' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <pre className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto whitespace-pre-wrap break-all">
            {result.htmlTag || '<!-- Enter a canonical URL above -->'}
          </pre>
        </div>

        <div className="bg-code-bg border border-code-border rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-code-bg border-b border-code-border flex items-center justify-between">
            <span className="text-xs font-bold text-code-text">HTTP Response Header (For PDFs / Assets)</span>
            <button
              type="button"
              onClick={() => handleCopy(result.httpHeader, 'header')}
              className="px-3 py-1 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg flex items-center gap-1 cursor-pointer"
            >
              {copiedType === 'header' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedType === 'header' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <pre className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto whitespace-pre-wrap break-all">
            {result.httpHeader || '# Enter a canonical URL above'}
          </pre>
        </div>
      </div>

      <ResultsMetaBar
        dataSource="Calculated locally (TypeScript)"
        onCopy={() => handleCopy(result.htmlTag, 'html')}
        copied={copiedType === 'html'}
        copyLabel="Copy HTML Tag"
      />

      <ToolSeoSection
        contentLoader={() =>
          import('../content/canonical-tag-generator').then((m) => m.canonicalTagGeneratorContent)
        }
      />
    </div>
  );
};
