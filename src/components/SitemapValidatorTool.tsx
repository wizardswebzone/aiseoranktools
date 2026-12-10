import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  Loader2,
  XCircle,
} from 'lucide-react';
import { fetchWithTimeout } from '../utils/apiClient';
import { downloadCsvFile } from '../utils/seoDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';
import type { SitemapValidationResult } from '../utils/urlToolsDeterministic';
import { ResultsMetaBar } from './ResultsMetaBar';
import { ToolSeoSection } from './ToolSeoSection';

interface SampleUrlCheck {
  url: string;
  finalUrl: string;
  status: number;
  redirectCount: number;
  responseTimeMs: number;
  cached: boolean;
  error: string | null;
}

interface SitemapValidateResponse {
  dataSource: 'Live HTTP check (SSRF-safe)';
  checkedAt: string;
  cached: boolean;
  sitemapUrl: string;
  finalUrl: string;
  httpStatus: number;
  contentType: string;
  sampledFromChildSitemap: string | null;
  validation: SitemapValidationResult;
  sampleChecks: SampleUrlCheck[];
}

export const SitemapValidatorTool: React.FC = () => {
  const [url, setUrl] = useState('https://example.com/sitemap.xml');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<SitemapValidateResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      setError('Enter a valid XML sitemap URL.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = (await fetchWithTimeout('/api/url-tools/sitemap-validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      })) as SitemapValidateResponse;
      setData(res);
      trackToolUsed('sitemap-validator', res.validation.kind);
    } catch (err: any) {
      const msg = err?.message || 'Unable to validate sitemap URL.';
      setError(msg);
      trackErrorShown('sitemap-validator', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!data) return;
    const v = data.validation;
    const summary = [
      `Sitemap Validation: ${data.finalUrl}`,
      `Type: <${v.kind}> | Valid XML: ${v.validXml ? 'Yes' : 'No'} | Entries: ${v.totalCount}`,
      `Issues (${v.issues.length}):`,
      ...v.issues.map((i) => `  [${i.severity.toUpperCase()}] ${i.message}`),
      `Sample URL Checks (${data.sampleChecks.length}):`,
      ...data.sampleChecks.map((s) => `  HTTP ${s.status || 'ERR'} ${s.url} (${s.responseTimeMs}ms)`),
    ].join('\n');
    navigator.clipboard.writeText(summary);
    trackResultCopied('sitemap-validator', 'summary');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCsv = () => {
    if (!data) return;
    const statusLookup = new Map(data.sampleChecks.map((s) => [s.url, s.status]));
    downloadCsvFile(
      'sitemap-validation.csv',
      ['URL', 'Lastmod', 'Valid Absolute URL', 'Valid Lastmod', 'Sampled HTTP Status'],
      data.validation.entries.map((e) => [
        e.loc,
        e.lastmod || '',
        e.isAbsoluteUrl ? 'Yes' : 'No',
        e.isValidLastmod ? 'Yes' : 'No',
        statusLookup.get(e.loc) ?? '',
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
          <FileCheck2 className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text tracking-tight">
            XML Sitemap &amp; Sitemap Index Validator
          </h1>
          <p className="text-xs sm:text-sm text-text-muted mt-0.5">
            Validate XML syntax, urlset/sitemapindex counts, 50k limit, absolute URLs, ISO lastmod dates, and sample HTTP status codes.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-3"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/sitemap.xml"
            aria-label="XML Sitemap URL"
            className="flex-1 px-4 py-2.5 text-sm font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileCheck2 className="w-4 h-4" />}
            <span>{loading ? 'Validating…' : 'Validate Sitemap'}</span>
          </button>
        </div>
        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 flex items-center gap-2">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>

      <div className="min-h-[280px] space-y-5">
        {data && (
          <>
            {/* Summary Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
              <div className="bg-surface border border-border rounded-xl p-4">
                <div className="text-[11px] font-bold uppercase text-text-muted">Sitemap Type</div>
                <div className="text-lg font-black font-mono text-text mt-0.5">
                  &lt;{data.validation.kind}&gt;
                </div>
              </div>
              <div className="bg-surface border border-border rounded-xl p-4">
                <div className="text-[11px] font-bold uppercase text-text-muted">Entries Count</div>
                <div className="text-lg font-black text-text mt-0.5">
                  {data.validation.totalCount.toLocaleString()}
                </div>
              </div>
              <div className="bg-surface border border-border rounded-xl p-4">
                <div className="text-[11px] font-bold uppercase text-text-muted">XML Structure</div>
                <div
                  className={`text-lg font-black mt-0.5 ${
                    data.validation.validXml ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {data.validation.validXml ? 'Valid XML' : 'Invalid XML'}
                </div>
              </div>
              <div className="bg-surface border border-border rounded-xl p-4">
                <div className="text-[11px] font-bold uppercase text-text-muted">50,000 Limit</div>
                <div
                  className={`text-lg font-black mt-0.5 ${
                    data.validation.exceeds50kLimit ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {data.validation.exceeds50kLimit ? 'Exceeded' : 'Within Limit'}
                </div>
              </div>
            </div>

            {/* Validation Issues */}
            <div className="bg-surface border border-border rounded-2xl p-5 space-y-2.5">
              <h2 className="text-sm font-extrabold text-text">
                Specification Checks
              </h2>
              {data.validation.issues.length === 0 ? (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>No XML syntax errors, non-absolute URLs, invalid lastmod formats, or URL limit violations found.</span>
                </div>
              ) : (
                data.validation.issues.map((issue, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                      issue.severity === 'error'
                        ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200'
                        : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                    }`}
                  >
                    {issue.severity === 'error' ? (
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span className="font-semibold">{issue.message}</span>
                  </div>
                ))
              )}
            </div>

            {/* Sample 10 URLs Status Checks */}
            {data.sampleChecks.length > 0 && (
              <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-xs">
                <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-text">
                    Live Sample Status Check ({data.sampleChecks.length} URLs)
                  </h2>
                  {data.sampledFromChildSitemap && (
                    <span className="text-[11px] font-mono text-text-muted truncate">
                      Sampled from child sitemap: {data.sampledFromChildSitemap}
                    </span>
                  )}
                </div>
                <div className="divide-y divide-border">
                  {data.sampleChecks.map((sample, idx) => (
                    <div key={idx} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-text break-all flex-1">
                        {sample.url}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[11px] text-text-muted">{sample.responseTimeMs}ms</span>
                        <span
                          className={`px-2 py-0.5 rounded font-extrabold text-[11px] ${
                            sample.error || sample.status >= 400
                              ? 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300'
                              : sample.status >= 300 || sample.redirectCount > 0
                              ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                              : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                          }`}
                        >
                          {sample.error ? 'ERR' : `HTTP ${sample.status}`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <ResultsMetaBar
              dataSource={data.dataSource}
              generatedAt={data.checkedAt}
              onCopy={handleCopy}
              copied={copied}
              copyLabel="Copy Validation Report"
              onExportCsv={handleExportCsv}
            />
          </>
        )}

        {!data && !loading && (
          <div className="bg-surface border border-dashed border-border rounded-2xl p-8 text-center text-xs sm:text-sm text-text-muted">
            Enter an XML sitemap or sitemap index URL above to validate syntax, URLs, lastmod formats, and live HTTP status codes.
          </div>
        )}
      </div>

      <ToolSeoSection
        contentLoader={() =>
          import('../content/sitemap-validator').then((m) => m.sitemapValidatorContent)
        }
      />
    </div>
  );
};
