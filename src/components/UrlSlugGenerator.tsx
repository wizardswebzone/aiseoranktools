import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Hash, RotateCcw } from 'lucide-react';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import { generateBulkSlugs, transliterateToSlug } from '../utils/seoToolsDeterministic';
import { downloadCsvFile } from '../utils/serpMetrics';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

export const UrlSlugGenerator: React.FC = () => {
  const [mode, setMode] = useState<'single' | 'bulk'>('single');
  const [singleInput, setSingleInput] = useState('Straße über große Häuser & The Complete Technical SEO Guide 2026!');
  const [bulkInput, setBulkInput] = useState(
    'The Complete Technical SEO Guide for 2026\nStraße über große Häuser in München\nŁódź & Ægir Øresund Travel Tips\nПривет мир SEO'
  );
  const [domainPrefix, setDomainPrefix] = useState('https://example.com/blog/');
  const [removeStopWords, setRemoveStopWords] = useState(true);
  const [separator, setSeparator] = useState<'-' | '_'>('-');
  const [lowercase, setLowercase] = useState(true);
  const [maxLength, setMaxLength] = useState(80);
  const [copied, setCopied] = useState(false);
  const trackedRef = useRef(false);

  const trackFirst = () => {
    if (!trackedRef.current) {
      trackedRef.current = true;
      trackToolUsed('url-slug-generator', 'generate-slug');
    }
  };

  const singleSlug = useMemo(
    () =>
      transliterateToSlug(singleInput, {
        removeStopWords,
        separator,
        lowercase,
        maxLength,
      }),
    [singleInput, removeStopWords, separator, lowercase, maxLength]
  );

  const bulkSlugs = useMemo(
    () =>
      generateBulkSlugs(bulkInput, {
        removeStopWords,
        separator,
        lowercase,
        maxLength,
      }),
    [bulkInput, removeStopWords, separator, lowercase, maxLength]
  );

  const normalizedDomain = domainPrefix.trim()
    ? domainPrefix.trim().replace(/\/+$/, '') + '/'
    : 'https://example.com/';

  const handleCopy = () => {
    const textToCopy =
      mode === 'single'
        ? singleSlug
        : bulkSlugs.map((b) => b.slug).join('\n');
    navigator.clipboard.writeText(textToCopy);
    trackResultCopied('url-slug-generator', mode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCsv = () => {
    const rows =
      mode === 'single'
        ? [[singleInput, singleSlug, `${normalizedDomain}${singleSlug}`]]
        : bulkSlugs.map((b) => [b.source, b.slug, `${normalizedDomain}${b.slug}`]);
    downloadCsvFile('url-slugs.csv', ['Original Input', 'Slug', 'Full URL'], rows, 'url-slug-generator');
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Technical SEO · URL Normalization
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
            URL Slug Generator &amp; Text Transliterator
          </h1>
          <p className="text-xs sm:text-sm text-text-muted max-w-2xl">
            Convert titles into clean ASCII URL slugs with international transliteration (ß, ø, ł, æ, Cyrillic), optional stop-word removal, and bulk CSV export.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 md:flex-none min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : mode === 'single' ? 'Copy Slug' : 'Copy All Slugs'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[44px] px-4 py-2 text-xs font-bold text-text bg-surface-2 hover:bg-border border border-border rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-1 p-1 bg-surface-2 border border-border rounded-xl">
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                mode === 'single'
                  ? 'bg-surface text-emerald-700 dark:text-emerald-300 shadow-2xs'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              Single Title
            </button>
            <button
              type="button"
              onClick={() => setMode('bulk')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                mode === 'bulk'
                  ? 'bg-surface text-emerald-700 dark:text-emerald-300 shadow-2xs'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              Bulk Multi-Line
            </button>
          </div>

          <button
            type="button"
            onClick={() => (mode === 'single' ? setSingleInput('') : setBulkInput(''))}
            className="text-xs font-semibold text-text-muted hover:text-text flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>

        {/* Options Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="usg-prefix" className="block text-xs font-bold text-text mb-1">
              Base URL Prefix
            </label>
            <input
              id="usg-prefix"
              type="url"
              value={domainPrefix}
              onChange={(e) => setDomainPrefix(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text"
            />
          </div>

          <div>
            <label htmlFor="usg-sep" className="block text-xs font-bold text-text mb-1">
              Word Separator
            </label>
            <select
              id="usg-sep"
              value={separator}
              onChange={(e) => setSeparator(e.target.value as '-' | '_')}
              className="w-full px-3 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text"
            >
              <option value="-">Hyphen (-) — SEO Standard</option>
              <option value="_">Underscore (_)</option>
            </select>
          </div>

          <div>
            <label htmlFor="usg-max" className="block text-xs font-bold text-text mb-1">
              Max Length ({maxLength} chars)
            </label>
            <input
              id="usg-max"
              type="number"
              min={15}
              max={160}
              value={maxLength}
              onChange={(e) => setMaxLength(Math.max(10, Number(e.target.value) || 80))}
              className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text"
            />
          </div>

          <div className="flex flex-wrap gap-4 pb-1.5">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-text cursor-pointer">
              <input
                type="checkbox"
                checked={removeStopWords}
                onChange={(e) => setRemoveStopWords(e.target.checked)}
                className="rounded text-emerald-600 dark:text-emerald-400"
              />
              <span>Remove Stop Words</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-text cursor-pointer">
              <input
                type="checkbox"
                checked={lowercase}
                onChange={(e) => setLowercase(e.target.checked)}
                className="rounded text-emerald-600 dark:text-emerald-400"
              />
              <span>Lowercase</span>
            </label>
          </div>
        </div>

        {mode === 'single' ? (
          <div className="space-y-4">
            <div>
              <label htmlFor="usg-single" className="block text-xs font-bold text-text mb-1">
                Article Title, Headline, or Product Name
              </label>
              <input
                id="usg-single"
                type="text"
                value={singleInput}
                onChange={(e) => {
                  setSingleInput(e.target.value);
                  trackFirst();
                }}
                placeholder="Enter text to transliterate and slugify..."
                className="w-full px-4 py-3 text-sm rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>

            <div className="bg-code-bg border border-code-border rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-code-muted">
                <span className="flex items-center gap-1.5 font-bold text-code-text">
                  <Hash className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Generated URL Slug</span>
                </span>
                <span className="font-mono tabular-nums text-code-muted">{singleSlug.length} chars</span>
              </div>
              <div className="text-base font-mono font-bold text-emerald-400 break-all">
                {singleSlug || '(empty)'}
              </div>
              <div className="text-xs font-mono text-code-muted break-all pt-1 border-t border-code-border">
                Preview: <span className="text-code-text">{normalizedDomain}{singleSlug}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div>
              <label htmlFor="usg-bulk" className="block text-xs font-bold text-text mb-1">
                Input Titles (One per line)
              </label>
              <textarea
                id="usg-bulk"
                rows={10}
                value={bulkInput}
                onChange={(e) => {
                  setBulkInput(e.target.value);
                  trackFirst();
                }}
                className="w-full p-3.5 text-xs rounded-xl border border-input-border bg-input-bg text-input-text leading-relaxed"
              />
            </div>

            <div className="border border-border rounded-xl overflow-hidden bg-surface-2">
              <div className="px-3.5 py-2.5 bg-surface border-b border-border text-xs font-bold text-text flex items-center justify-between">
                <span>Generated Slugs ({bulkSlugs.length})</span>
              </div>
              <div className="divide-y divide-border max-h-[260px] overflow-y-auto">
                {bulkSlugs.length === 0 ? (
                  <p className="p-6 text-center text-xs text-text-muted">Enter titles on the left to generate slugs.</p>
                ) : (
                  bulkSlugs.map((item, idx) => (
                    <div key={idx} className="p-3 text-xs space-y-0.5">
                      <div className="text-text-muted truncate">{item.source}</div>
                      <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400 break-all">
                        /{item.slug}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <ResultsMetaBar
        dataSource="Calculated locally (TypeScript)"
        onCopy={handleCopy}
        copied={copied}
        copyLabel={mode === 'single' ? 'Copy Slug' : 'Copy All Slugs'}
        onExportCsv={handleExportCsv}
      />

      <ToolSeoSection
        contentLoader={() =>
          import('../content/url-slug-generator').then((m) => m.urlSlugGeneratorContent)
        }
      />
    </div>
  );
};
