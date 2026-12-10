import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  XCircle,
} from 'lucide-react';
import { fetchWithTimeout } from '../utils/apiClient';
import { downloadCsvFile } from '../utils/seoDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';
import { ResultsMetaBar } from './ResultsMetaBar';
import { ToolSeoSection } from './ToolSeoSection';

interface HopRecord {
  url: string;
  status: number;
  location: string | null;
  responseTimeMs: number;
}

interface UrlStatusItem {
  initialUrl: string;
  finalUrl: string;
  status: number;
  redirectCount: number;
  hasRedirectLoop: boolean;
  loopTargetUrl: string | null;
  responseTimeMs: number;
  contentType: string;
  hops: HopRecord[];
  cached: boolean;
  error: string | null;
}

interface HttpStatusApiResponse {
  dataSource: 'Live HTTP check (SSRF-safe)';
  checkedAt: string;
  totalChecked: number;
  truncatedCount: number;
  invalidLines: string[];
  results: UrlStatusItem[];
}

function getStatusBadgeClasses(status: number, error: string | null): string {
  if (error || status === 0 || status >= 400) {
    return 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800';
  }
  if (status >= 300) {
    return 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800';
  }
  return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
}

export const HttpStatusCheckerTool: React.FC = () => {
  const [mode, setMode] = useState<'single' | 'bulk'>('single');
  const [singleUrl, setSingleUrl] = useState('https://example.com');
  const [bulkUrls, setBulkUrls] = useState('https://example.com\nhttp://example.com');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<HttpStatusApiResponse | null>(null);
  const [expandedRow, setExpandedRow] = useState<number | null>(0);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = mode === 'single' ? singleUrl.trim() : bulkUrls.trim();
    if (!raw) {
      setError('Enter at least one valid HTTP or HTTPS URL.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = (await fetchWithTimeout('/api/url-tools/http-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls: raw }),
      })) as HttpStatusApiResponse;
      setData(res);
      setExpandedRow(0);
      trackToolUsed('http-status-checker', mode);
    } catch (err: any) {
      const msg = err?.message || 'Unable to check URL status.';
      setError(msg);
      trackErrorShown('http-status-checker', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!data) return;
    const text = data.results
      .map((r) => {
        const hopsText = r.hops.map((h) => `  ${h.status} ${h.url}${h.location ? ` -> ${h.location}` : ''} (${h.responseTimeMs}ms)`).join('\n');
        return `${r.initialUrl} => ${r.error ? `ERROR: ${r.error}` : `HTTP ${r.status} (${r.responseTimeMs}ms) Final: ${r.finalUrl}`}\n${hopsText}`;
      })
      .join('\n\n');
    navigator.clipboard.writeText(text);
    trackResultCopied('http-status-checker', 'summary');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCsv = () => {
    if (!data) return;
    downloadCsvFile(
      'http-status-check.csv',
      ['Initial URL', 'Final Status', 'Redirects', 'Response Time (ms)', 'Final URL', 'Hop Chain', 'Error'],
      data.results.map((r) => [
        r.initialUrl,
        r.status,
        r.redirectCount,
        r.responseTimeMs,
        r.finalUrl,
        r.hops.map((h) => `${h.status}:${h.url}`).join(' -> '),
        r.error || '',
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-text tracking-tight">
              HTTP Status Code &amp; Bulk Redirect Chain Checker
            </h1>
            <p className="text-xs sm:text-sm text-text-muted mt-0.5">
              Inspect exact status codes, full redirect chains with Location headers, and latency for up to 20 URLs.
            </p>
          </div>
        </div>

        <div className="inline-flex p-1 bg-surface-2 border border-border rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
              mode === 'single'
                ? 'bg-surface text-emerald-700 dark:text-emerald-300 shadow-2xs'
                : 'text-text-muted hover:text-text'
            }`}
          >
            Single URL
          </button>
          <button
            type="button"
            onClick={() => setMode('bulk')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
              mode === 'bulk'
                ? 'bg-surface text-emerald-700 dark:text-emerald-300 shadow-2xs'
                : 'text-text-muted hover:text-text'
            }`}
          >
            Bulk Mode (Max 20)
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4"
      >
        {mode === 'single' ? (
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={singleUrl}
              onChange={(e) => setSingleUrl(e.target.value)}
              placeholder="https://example.com/page"
              aria-label="Target URL"
              className="flex-1 px-4 py-2.5 text-sm font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
              <span>{loading ? 'Checking…' : 'Check Status'}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label htmlFor="bulk-status-urls" className="text-xs font-bold text-text">
                Enter up to 20 URLs (one per line)
              </label>
              <span className="text-[11px] text-text-muted">
                1-hour cache per URL · SSRF-protected
              </span>
            </div>
            <textarea
              id="bulk-status-urls"
              rows={6}
              value={bulkUrls}
              onChange={(e) => setBulkUrls(e.target.value)}
              placeholder="https://example.com&#10;http://example.com&#10;https://example.com/pricing"
              className="w-full px-4 py-3 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
                <span>{loading ? 'Checking URLs…' : 'Check Bulk Statuses'}</span>
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 flex items-center gap-2">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {/* Results Area with reserved min-height */}
      <div className="min-h-[260px] space-y-4">
        {data && (
          <>
            {(data.truncatedCount > 0 || data.invalidLines.length > 0) && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  {data.truncatedCount > 0 && (
                    <p>Capped at 20 URLs per request ({data.truncatedCount} extra line(s) skipped).</p>
                  )}
                  {data.invalidLines.length > 0 && (
                    <p>Skipped {data.invalidLines.length} malformed URL line(s).</p>
                  )}
                </div>
              </div>
            )}

            <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-xs">
              <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-text">
                  Checked URLs ({data.totalChecked})
                </h2>
                <span className="text-xs text-text-muted">
                  Click any row to inspect hop-by-hop Location chain
                </span>
              </div>

              <div className="divide-y divide-border">
                {data.results.map((item, idx) => {
                  const isExpanded = expandedRow === idx;
                  return (
                    <div key={item.initialUrl + idx} className="p-4 sm:px-5 space-y-3">
                      <button
                        type="button"
                        onClick={() => setExpandedRow(isExpanded ? null : idx)}
                        className="w-full text-left flex flex-wrap items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span
                            className={`px-2.5 py-1 rounded-lg border text-xs font-extrabold shrink-0 ${getStatusBadgeClasses(
                              item.status,
                              item.error
                            )}`}
                          >
                            {item.error ? 'ERR' : `HTTP ${item.status}`}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-mono font-bold text-text truncate">
                              {item.initialUrl}
                            </div>
                            {item.finalUrl !== item.initialUrl && !item.error && (
                              <div className="text-[11px] font-mono text-text-muted flex items-center gap-1 truncate mt-0.5">
                                <ArrowRight className="w-3 h-3 shrink-0" />
                                <span className="truncate">{item.finalUrl}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-text-muted shrink-0">
                          <span className="font-semibold">
                            {item.redirectCount} {item.redirectCount === 1 ? 'hop' : 'hops'}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Clock className="w-3.5 h-3.5" />
                            {item.responseTimeMs}ms
                          </span>
                          {item.cached && (
                            <span className="px-1.5 py-0.5 rounded bg-surface-2 border border-border text-text-muted text-[10px] font-bold">
                              Cached
                            </span>
                          )}
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="pl-2 sm:pl-4 pt-2 border-t border-border space-y-2">
                          {item.error ? (
                            <div className="text-xs text-red-700 dark:text-red-300 font-medium">
                              {item.error}
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {item.hops.map((hop, hIdx) => (
                                <div
                                  key={hIdx}
                                  className="p-3 rounded-xl bg-surface-2 border border-border flex flex-wrap items-center justify-between gap-2 text-xs"
                                >
                                  <div className="space-y-1 min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                      <span className="text-[11px] font-bold text-text-muted">Hop #{hIdx + 1}</span>
                                      <span
                                        className={`px-2 py-0.5 rounded border text-[11px] font-extrabold ${getStatusBadgeClasses(
                                          hop.status,
                                          null
                                        )}`}
                                      >
                                        {hop.status}
                                      </span>
                                      <span className="font-mono text-text break-all">
                                        {hop.url}
                                      </span>
                                    </div>
                                    {hop.location && (
                                      <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 pl-1 break-all">
                                        Location: {hop.location}
                                      </div>
                                    )}
                                  </div>
                                  <span className="font-mono text-[11px] text-text-muted shrink-0">
                                    {hop.responseTimeMs}ms
                                  </span>
                                </div>
                              ))}
                              {item.hasRedirectLoop && (
                                <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 font-semibold flex items-center gap-1.5">
                                  <AlertTriangle className="w-4 h-4" />
                                  <span>Redirect loop detected targeting {item.loopTargetUrl}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <ResultsMetaBar
              dataSource={data.dataSource}
              generatedAt={data.checkedAt}
              onCopy={handleCopy}
              copied={copied}
              copyLabel="Copy Report"
              onExportCsv={handleExportCsv}
            />
          </>
        )}

        {!data && !loading && (
          <div className="bg-surface border border-dashed border-border rounded-2xl p-8 text-center text-xs sm:text-sm text-text-muted space-y-2">
            <CheckCircle2 className="w-7 h-7 mx-auto text-emerald-600 dark:text-emerald-400" />
            <p className="font-semibold text-text">
              Enter a single URL or paste up to 20 URLs above and click Check Status.
            </p>
            <p>Each hop’s HTTP status code, Location redirect target, and response time will appear here.</p>
          </div>
        )}
      </div>

      <ToolSeoSection
        contentLoader={() =>
          import('../content/http-status-checker').then((m) => m.httpStatusCheckerContent)
        }
      />
    </div>
  );
};
