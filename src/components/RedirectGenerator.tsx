import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRightLeft, Check, Copy, Download, Plus, Trash2 } from 'lucide-react';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import {
  generateRedirectRules,
  parseRedirectCsv,
  type RedirectPlatform,
  type RedirectRuleInput,
} from '../utils/seoToolsDeterministic';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

const PLATFORM_LABELS: Record<RedirectPlatform, { label: string; filename: string }> = {
  apache: { label: 'Apache (.htaccess)', filename: '.htaccess' },
  nginx: { label: 'Nginx', filename: 'redirects.conf' },
  netlify: { label: 'Netlify (_redirects)', filename: '_redirects' },
  vercel: { label: 'Vercel (vercel.json)', filename: 'vercel.json' },
  cloudflare: { label: 'Cloudflare (_redirects)', filename: '_redirects' },
};

const SAMPLE_CSV = `source,destination,status
/blog/old-seo-checklist,/guides/technical-seo-checklist,301
/products/legacy-plan,/pricing,301
/summer-promo,/deals,302`;

export const RedirectGenerator: React.FC = () => {
  const [inputMode, setInputMode] = useState<'single' | 'csv'>('single');
  const [rules, setRules] = useState<RedirectRuleInput[]>([
    { source: '/blog/old-seo-checklist', destination: '/guides/technical-seo-checklist', status: 301 },
    { source: '/summer-promo', destination: '/pricing', status: 302 },
  ]);
  const [csvInput, setCsvInput] = useState(SAMPLE_CSV);
  const [platform, setPlatform] = useState<RedirectPlatform>('apache');
  const [copied, setCopied] = useState(false);
  const trackedRef = useRef(false);

  const trackFirst = () => {
    if (!trackedRef.current) {
      trackedRef.current = true;
      trackToolUsed('redirect-generator', 'build-redirects');
    }
  };

  const parsedCsv = useMemo(() => parseRedirectCsv(csvInput), [csvInput]);
  const activeRules = inputMode === 'single' ? rules : parsedCsv.rules;
  const output = useMemo(() => generateRedirectRules(activeRules, platform), [activeRules, platform]);
  const allWarnings = useMemo(
    () => [...(inputMode === 'csv' ? parsedCsv.errors : []), ...output.warnings],
    [inputMode, parsedCsv.errors, output.warnings]
  );

  const updateRule = (idx: number, patch: Partial<RedirectRuleInput>) => {
    setRules((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
    trackFirst();
  };

  const addRule = () => {
    setRules((prev) => [...prev, { source: '/legacy-path', destination: '/new-path', status: 301 }]);
    trackFirst();
  };

  const removeRule = (idx: number) => {
    setRules((prev) => prev.filter((_, i) => i !== idx));
    trackFirst();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(output.code);
    trackResultCopied('redirect-generator', platform);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const filename = PLATFORM_LABELS[platform].filename;
    const blob = new Blob([output.code], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    trackToolUsed('redirect-generator', `download-${platform}`);
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Technical SEO · 301 / 302 Server Rules
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
            301 &amp; 302 Redirect Rule Generator
          </h1>
          <p className="text-xs sm:text-sm text-text-muted max-w-2xl">
            Generate redirect configurations for Apache .htaccess, Nginx, Netlify, Vercel, and Cloudflare using visual rows or bulk CSV input.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 md:flex-none min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied Rules' : 'Copy Rules'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[44px] px-4 py-2 text-xs font-bold text-text bg-surface-2 hover:bg-border border border-border rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{PLATFORM_LABELS[platform].filename}</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher & Rules Editor */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-1 p-1 bg-surface-2 border border-border rounded-xl">
            <button
              type="button"
              onClick={() => setInputMode('single')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                inputMode === 'single'
                  ? 'bg-surface text-emerald-700 dark:text-emerald-300 shadow-2xs'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              Row Builder
            </button>
            <button
              type="button"
              onClick={() => setInputMode('csv')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                inputMode === 'csv'
                  ? 'bg-surface text-emerald-700 dark:text-emerald-300 shadow-2xs'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              Bulk CSV Input
            </button>
          </div>

          {inputMode === 'single' && (
            <button
              type="button"
              onClick={addRule}
              className="px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800 rounded-lg flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Redirect Rule</span>
            </button>
          )}
        </div>

        {inputMode === 'single' ? (
          <div className="space-y-3">
            {rules.map((rule, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-bold text-text-muted mb-1">
                    Source Path
                  </label>
                  <input
                    type="text"
                    value={rule.source}
                    onChange={(e) => updateRule(idx, { source: e.target.value })}
                    placeholder="/old-page"
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-bold text-text-muted mb-1">
                    Destination Path or URL
                  </label>
                  <input
                    type="text"
                    value={rule.destination}
                    onChange={(e) => updateRule(idx, { destination: e.target.value })}
                    placeholder="/new-page"
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor={`rg-status-${idx}`} className="block text-[11px] font-bold text-text-muted mb-1">
                    HTTP Status
                  </label>
                  <select
                    id={`rg-status-${idx}`}
                    aria-label={`HTTP redirect status code for rule ${idx + 1}`}
                    value={rule.status}
                    onChange={(e) => updateRule(idx, { status: Number(e.target.value) as 301 | 302 })}
                    className="w-full px-2.5 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text"
                  >
                    <option value={301}>301 (Permanent)</option>
                    <option value={302}>302 (Temporary)</option>
                  </select>
                </div>

                <div className="sm:col-span-1 flex justify-end sm:pt-5">
                  <button
                    type="button"
                    onClick={() => removeRule(idx)}
                    disabled={rules.length <= 1}
                    aria-label={`Delete redirect ${idx + 1}`}
                    className="p-2 text-text-muted hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            <label htmlFor="rg-csv" className="block text-xs font-bold text-text">
              Bulk CSV Lines (<code className="font-mono">source,destination,301|302</code>)
            </label>
            <textarea
              id="rg-csv"
              rows={8}
              value={csvInput}
              onChange={(e) => {
                setCsvInput(e.target.value);
                trackFirst();
              }}
              placeholder="/old-url,/new-url,301"
              className="w-full p-3.5 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text leading-relaxed"
            />
          </div>
        )}
      </div>

      {allWarnings.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Redirect Notices ({allWarnings.length})</span>
          </div>
          <ul className="list-disc pl-5 space-y-0.5 text-xs text-amber-900 dark:text-amber-200">
            {allWarnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Platform Tabs & Output */}
      <div className="bg-code-bg border border-code-border rounded-2xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 bg-code-bg border-b border-code-border flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1">
            {(Object.keys(PLATFORM_LABELS) as RedirectPlatform[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlatform(p)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  platform === p ? 'bg-emerald-700 text-white' : 'text-code-muted hover:bg-code-border/60 hover:text-code-text'
                }`}
              >
                {PLATFORM_LABELS[p].label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono tabular-nums text-code-muted">
              {output.validCount} rule{output.validCount === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-1 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg flex items-center gap-1 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <pre tabIndex={0} className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed whitespace-pre-wrap break-all">
          {output.code}
        </pre>
      </div>

      <ResultsMetaBar
        dataSource="Calculated locally (TypeScript)"
        onCopy={handleCopy}
        copied={copied}
        copyLabel="Copy Rules"
      />

      <ToolSeoSection
        contentLoader={() =>
          import('../content/redirect-generator').then((m) => m.redirectGeneratorContent)
        }
      />
    </div>
  );
};
