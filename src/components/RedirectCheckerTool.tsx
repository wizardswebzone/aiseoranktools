import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GitFork,
  Loader2,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { fetchWithTimeout } from '../utils/apiClient';
import { downloadCsvFile } from '../utils/seoDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';
import type { RedirectChainAnalysis, RedirectHopRecord } from '../utils/urlToolsDeterministic';
import { ResultsMetaBar } from './ResultsMetaBar';
import { ToolSeoSection } from './ToolSeoSection';

interface RedirectCheckResponse {
  dataSource: 'Live HTTP check (SSRF-safe)';
  checkedAt: string;
  cached: boolean;
  responseTimeMs: number;
  hops: RedirectHopRecord[];
  httpToHttpsCheck: {
    httpUrl: string;
    redirectedToHttps: boolean;
    firstHopStatus: number;
    finalUrl: string;
  } | null;
  wwwConsistencyCheck: {
    apexUrl: string;
    wwwUrl: string;
    apexFinalUrl: string;
    wwwFinalUrl: string;
    apexStatus: number;
    wwwStatus: number;
    consistent: boolean;
    firstHopStatuses: number[];
  } | null;
  analysis: RedirectChainAnalysis;
}

export const RedirectCheckerTool: React.FC = () => {
  const [url, setUrl] = useState('http://example.com');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<RedirectCheckResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      setError('Enter a valid HTTP or HTTPS URL.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = (await fetchWithTimeout('/api/url-tools/redirect-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      })) as RedirectCheckResponse;
      setData(res);
      trackToolUsed('redirect-checker', 'trace');
    } catch (err: any) {
      const msg = err?.message || 'Unable to trace redirects for this URL.';
      setError(msg);
      trackErrorShown('redirect-checker', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!data) return;
    const summary = [
      `Redirect Analysis for ${data.analysis.initialUrl}`,
      `Final URL: ${data.analysis.finalUrl} (HTTP ${data.analysis.finalStatus}, ${data.analysis.redirectCount} hop(s))`,
      `Issues:`,
      ...data.analysis.issues.map((i) => `  [${i.severity.toUpperCase()}] ${i.message}`),
      `Hops:`,
      ...data.hops.map((h, idx) => `  ${idx + 1}. HTTP ${h.status} ${h.url}${h.location ? ` -> ${h.location}` : ''} (${h.responseTimeMs}ms)`),
    ].join('\n');
    navigator.clipboard.writeText(summary);
    trackResultCopied('redirect-checker', 'trace');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCsv = () => {
    if (!data) return;
    downloadCsvFile(
      'redirect-trace.csv',
      ['Hop #', 'URL', 'HTTP Status', 'Location Target', 'Response Time (ms)'],
      data.hops.map((h, i) => [i + 1, h.url, h.status, h.location || '', h.responseTimeMs])
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
          <GitFork className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text tracking-tight">
            Redirect Chain, Loop &amp; Canonical Host Checker
          </h1>
          <p className="text-xs sm:text-sm text-text-muted mt-0.5">
            Detect redirect loops, temporary 302s that should be 301s, HTTP to HTTPS upgrades, and www consistency.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleCheck}
        className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-3"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="http://www.example.com/page"
            aria-label="URL to trace redirects"
            className="flex-1 px-4 py-2.5 text-sm font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <GitFork className="w-4 h-4" />}
            <span>{loading ? 'Tracing…' : 'Trace Redirects'}</span>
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
            {/* Diagnostic Issues */}
            <div className="space-y-2.5">
              {data.analysis.issues.map((issue, idx) => (
                <div
                  key={idx}
                  className={`p-4 rounded-xl border flex items-start gap-3 text-xs sm:text-sm ${
                    issue.severity === 'fail'
                      ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200'
                      : issue.severity === 'warn'
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                      : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                  }`}
                >
                  {issue.severity === 'fail' ? (
                    <ShieldAlert className="w-4.5 h-4.5 shrink-0 mt-0.5" />
                  ) : issue.severity === 'warn' ? (
                    <AlertTriangle className="w-4.5 h-4.5 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4.5 h-4.5 shrink-0 mt-0.5" />
                  )}
                  <span className="font-semibold">{issue.message}</span>
                </div>
              ))}
            </div>

            {/* HTTP->HTTPS & WWW Consistency Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.httpToHttpsCheck && (
                <div className="bg-surface border border-border rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-text-muted">
                      HTTP → HTTPS Upgrade
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        data.httpToHttpsCheck.redirectedToHttps
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                          : 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300'
                      }`}
                    >
                      {data.httpToHttpsCheck.redirectedToHttps ? 'Enforced' : 'Not Redirected'}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-text break-all">
                    {data.httpToHttpsCheck.httpUrl} → ({data.httpToHttpsCheck.firstHopStatus}) {data.httpToHttpsCheck.finalUrl}
                  </div>
                </div>
              )}

              {data.wwwConsistencyCheck && (
                <div className="bg-surface border border-border rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-text-muted">
                      WWW vs Non-WWW Canonical
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        data.wwwConsistencyCheck.consistent
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                          : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      {data.wwwConsistencyCheck.consistent ? 'Consistent' : 'Split Host'}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-text-muted space-y-1 break-all">
                    <div>Apex: {data.wwwConsistencyCheck.apexUrl} → {data.wwwConsistencyCheck.apexFinalUrl} ({data.wwwConsistencyCheck.apexStatus})</div>
                    <div>WWW: {data.wwwConsistencyCheck.wwwUrl} → {data.wwwConsistencyCheck.wwwFinalUrl} ({data.wwwConsistencyCheck.wwwStatus})</div>
                  </div>
                </div>
              )}
            </div>

            {/* Hop Chain */}
            <div className="bg-surface border border-border rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-text">
                  Full Redirect Chain ({data.hops.length} step{data.hops.length === 1 ? '' : 's'}, {data.responseTimeMs}ms total)
                </h2>
              </div>
              <div className="space-y-2">
                {data.hops.map((hop, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-surface-2 border border-border flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-text-muted">Step {idx + 1}</span>
                        <span
                          className={`px-2 py-0.5 rounded font-extrabold text-[11px] ${
                            hop.status >= 400
                              ? 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300'
                              : hop.status === 302 || hop.status === 307
                              ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                              : hop.status >= 300
                              ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300'
                              : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                          }`}
                        >
                          HTTP {hop.status}
                        </span>
                        <span className="font-mono text-text break-all">{hop.url}</span>
                      </div>
                      {hop.location && (
                        <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 flex items-center gap-1 break-all">
                          <ArrowRight className="w-3 h-3 shrink-0" />
                          <span>{hop.location}</span>
                        </div>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-text-muted shrink-0">{hop.responseTimeMs}ms</span>
                  </div>
                ))}
              </div>
            </div>

            <ResultsMetaBar
              dataSource={data.dataSource}
              generatedAt={data.checkedAt}
              onCopy={handleCopy}
              copied={copied}
              copyLabel="Copy Trace"
              onExportCsv={handleExportCsv}
            />
          </>
        )}

        {!data && !loading && (
          <div className="bg-surface border border-dashed border-border rounded-2xl p-8 text-center text-xs sm:text-sm text-text-muted">
            Enter a URL above to detect redirect loops, 302 temporary redirects, HTTP-to-HTTPS rules, and www consistency.
          </div>
        )}
      </div>

      <ToolSeoSection
        contentLoader={() =>
          import('../content/redirect-checker').then((m) => m.redirectCheckerContent)
        }
      />
    </div>
  );
};
