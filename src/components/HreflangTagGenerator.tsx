import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, Languages, Plus, Trash2 } from 'lucide-react';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import { generateHreflangOutput, type HreflangRow } from '../utils/seoToolsDeterministic';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

export const HreflangTagGenerator: React.FC = () => {
  const [rows, setRows] = useState<HreflangRow[]>([
    { language: 'en', region: 'US', url: 'https://example.com/en-us/pricing' },
    { language: 'en', region: 'GB', url: 'https://example.com/en-gb/pricing' },
    { language: 'es', region: '', url: 'https://example.com/es/pricing' },
  ]);
  const [xDefaultUrl, setXDefaultUrl] = useState('https://example.com/pricing');
  const [currentPageUrl, setCurrentPageUrl] = useState('https://example.com/en-us/pricing');
  const [outputFormat, setOutputFormat] = useState<'html' | 'xml'>('html');
  const [copied, setCopied] = useState(false);
  const trackedRef = useRef(false);

  const trackFirst = () => {
    if (!trackedRef.current) {
      trackedRef.current = true;
      trackToolUsed('hreflang-tag-generator', 'edit-rows');
    }
  };

  const result = useMemo(
    () => generateHreflangOutput(rows, xDefaultUrl, currentPageUrl),
    [rows, xDefaultUrl, currentPageUrl]
  );

  const activeOutput = outputFormat === 'html' ? result.htmlTags : result.xmlSitemap;

  const updateRow = (index: number, patch: Partial<HreflangRow>) => {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
    trackFirst();
  };

  const addRow = () => {
    setRows((prev) => [...prev, { language: 'fr', region: '', url: 'https://example.com/fr/pricing' }]);
    trackFirst();
  };

  const removeRow = (index: number) => {
    setRows((prev) => prev.filter((_, i) => i !== index));
    trackFirst();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(activeOutput);
    trackResultCopied('hreflang-tag-generator', outputFormat);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Technical SEO · International &amp; Multilingual
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
            Hreflang Tag &amp; Multilingual Sitemap Generator
          </h1>
          <p className="text-xs sm:text-sm text-text-muted max-w-2xl">
            Build HTML link tags or XML xhtml:link sitemaps while validating ISO 639-1 language codes, ISO 3166-1 country codes, and reciprocal self-referencing.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="w-full md:w-auto min-h-[44px] px-5 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'Copied Output' : `Copy ${outputFormat === 'html' ? 'HTML Tags' : 'XML Sitemap'}`}</span>
        </button>
      </div>

      {/* Rows Editor */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-text">
            <Languages className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Language &amp; Region URL Rows</span>
          </div>
          <button
            type="button"
            onClick={addRow}
            className="px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800 rounded-lg flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Locale Row</span>
          </button>
        </div>

        <div className="space-y-3">
          {rows.map((row, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-text-muted mb-1">
                  Language (ISO 639-1)
                </label>
                <input
                  type="text"
                  maxLength={8}
                  value={row.language}
                  onChange={(e) => updateRow(idx, { language: e.target.value })}
                  placeholder="en"
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-text-muted mb-1">
                  Region (Optional)
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={row.region || ''}
                  onChange={(e) => updateRow(idx, { region: e.target.value })}
                  placeholder="US"
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text"
                />
              </div>

              <div className="sm:col-span-7">
                <label className="block text-[11px] font-bold text-text-muted mb-1">
                  Localized URL
                </label>
                <input
                  type="url"
                  value={row.url}
                  onChange={(e) => updateRow(idx, { url: e.target.value })}
                  placeholder="https://example.com/en-us/page"
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text"
                />
              </div>

              <div className="sm:col-span-1 flex items-end justify-end sm:pt-5">
                <button
                  type="button"
                  onClick={() => removeRow(idx)}
                  disabled={rows.length <= 1}
                  aria-label={`Remove row ${idx + 1}`}
                  className="p-2 text-text-muted hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-30 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-border">
          <div>
            <label htmlFor="hl-xdefault" className="block text-xs font-bold text-text mb-1">
              x-default Fallback URL (Optional)
            </label>
            <input
              id="hl-xdefault"
              type="url"
              value={xDefaultUrl}
              onChange={(e) => setXDefaultUrl(e.target.value)}
              placeholder="https://example.com/"
              className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text"
            />
          </div>

          <div>
            <label htmlFor="hl-self" className="block text-xs font-bold text-text mb-1">
              Current Page URL (Reciprocal Self-Reference Check)
            </label>
            <input
              id="hl-self"
              type="url"
              value={currentPageUrl}
              onChange={(e) => setCurrentPageUrl(e.target.value)}
              placeholder="https://example.com/en-us/pricing"
              className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text"
            />
          </div>
        </div>
      </div>

      {/* Validation Status */}
      {result.issues.length > 0 ? (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Hreflang Validation Checks ({result.issues.length})</span>
          </div>
          <ul className="space-y-1 text-xs list-disc pl-5">
            {result.issues.map((issue, idx) => (
              <li
                key={idx}
                className={
                  issue.severity === 'error'
                    ? 'text-rose-700 dark:text-rose-300 font-semibold'
                    : 'text-amber-900 dark:text-amber-200'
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
          <span>All ISO 639-1 language codes, ISO 3166-1 regions, absolute URLs, and self-references check out cleanly.</span>
        </div>
      )}

      {/* Output Code Switcher */}
      <div className="bg-code-bg border border-code-border rounded-2xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 bg-code-bg border-b border-code-border flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-code-border/50 rounded-lg">
            <button
              type="button"
              onClick={() => setOutputFormat('html')}
              className={`px-3 py-1 text-xs font-bold rounded-md cursor-pointer ${
                outputFormat === 'html' ? 'bg-emerald-700 text-white' : 'text-code-muted hover:text-code-text'
              }`}
            >
              HTML &lt;link&gt; Tags
            </button>
            <button
              type="button"
              onClick={() => setOutputFormat('xml')}
              className={`px-3 py-1 text-xs font-bold rounded-md cursor-pointer ${
                outputFormat === 'xml' ? 'bg-emerald-700 text-white' : 'text-code-muted hover:text-code-text'
              }`}
            >
              XML Sitemap Format
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <pre className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed whitespace-pre-wrap break-all">
          {activeOutput || '<!-- Add at least one language and URL row above -->'}
        </pre>
      </div>

      <ResultsMetaBar
        dataSource="Calculated locally (TypeScript)"
        onCopy={handleCopy}
        copied={copied}
        copyLabel="Copy Output"
      />

      <ToolSeoSection
        contentLoader={() =>
          import('../content/hreflang-tag-generator').then((m) => m.hreflangTagGeneratorContent)
        }
      />
    </div>
  );
};
