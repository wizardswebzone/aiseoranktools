import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Info,
  Loader2,
  SearchCheck,
  XCircle,
} from 'lucide-react';
import { fetchWithTimeout } from '../utils/apiClient';
import { downloadCsvFile } from '../utils/seoDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';
import type { AuditCheckStatus, IndexabilityEvaluation } from '../utils/urlToolsDeterministic';
import { ResultsMetaBar } from './ResultsMetaBar';
import { ToolSeoSection } from './ToolSeoSection';

interface GoogleIndexApiResponse {
  dataSource: 'Live HTTP check (SSRF-safe)';
  checkedAt: string;
  cached: boolean;
  robotsUrl: string;
  robotsStatus: number;
  evaluation: IndexabilityEvaluation;
  metaSummary: {
    title: string;
    canonical: string;
    robotsMeta: string[];
    googlebotMeta: string[];
    xRobotsTag: string;
  };
}

function statusBadge(status: AuditCheckStatus): string {
  if (status === 'fail') {
    return 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800';
  }
  if (status === 'warn') {
    return 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800';
  }
  return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
}

export const GoogleIndexCheckerTool: React.FC = () => {
  const [urlInput, setUrlInput] = useState('https://example.com');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<GoogleIndexApiResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = urlInput.trim();
    if (!clean) {
      setError('Enter a valid HTTP or HTTPS webpage URL.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = (await fetchWithTimeout('/api/url-tools/google-index', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: clean }),
      })) as GoogleIndexApiResponse;
      setData(res);
      trackToolUsed('google-index-checker', 'audit-indexability');
    } catch (err: any) {
      const msg = err?.message || 'Unable to run indexability checks.';
      setError(msg);
      trackErrorShown('google-index-checker', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!data) return;
    const { evaluation } = data;
    const lines = [
      `Google Indexability Audit: ${evaluation.targetUrl}`,
      `Final URL: ${evaluation.finalUrl} (HTTP ${evaluation.httpStatus})`,
      `Indexable Verdict: ${evaluation.isIndexable ? 'INDEXABLE (No blocking signals found)' : 'BLOCKED / REDIRECTED'}`,
      `Manual Google site: Check URL: ${evaluation.googleSiteSearchUrl}`,
      '',
      'Checks:',
      ...evaluation.factors.map((f) => `- [${f.status.toUpperCase()}] ${f.label}: ${f.detail}`),
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    trackResultCopied('google-index-checker', 'report');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCsv = () => {
    if (!data) return;
    downloadCsvFile(
      'google-indexability-audit.csv',
      ['Factor', 'Status', 'Detail'],
      data.evaluation.factors.map((f) => [f.label, f.status.toUpperCase(), f.detail])
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Card (Technical Emerald #059669) */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
            <SearchCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-text tracking-tight">
              Google Indexability &amp; Noindex Diagnostic Checker
            </h1>
            <p className="text-xs sm:text-sm text-text-muted mt-0.5">
              Audit HTTP status, noindex tags, robots.txt crawl blocks, and canonical URL alignment — plus one-click site: search without scraping Google.
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.com/page-to-check"
            aria-label="Target URL for indexability audit"
            className="flex-1 px-4 py-2.5 text-sm font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <SearchCheck className="w-4 h-4" />}
            <span>{loading ? 'Auditing…' : 'Run Indexability Audit'}</span>
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 flex items-center gap-2">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {/* Results Area */}
      <div className="min-h-[300px] space-y-5">
        {data && (
          <>
            {/* Verdict + One-Click site: Button */}
            <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                {data.evaluation.overallStatus === 'pass' ? (
                  <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : data.evaluation.overallStatus === 'warn' ? (
                  <AlertTriangle className="w-7 h-7 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-7 h-7 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-black text-text">
                      {data.evaluation.isIndexable
                        ? 'Technically Indexable by Googlebot'
                        : 'Technical Indexing Blocker Detected'}
                    </h2>
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-extrabold uppercase ${statusBadge(
                        data.evaluation.overallStatus
                      )}`}
                    >
                      {data.evaluation.overallStatus}
                    </span>
                  </div>
                  <p className="text-xs text-text-muted font-mono mt-1 break-all">
                    Final URL: {data.evaluation.finalUrl} · HTTP {data.evaluation.httpStatus}
                  </p>
                </div>
              </div>

              <a
                href={data.evaluation.googleSiteSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full lg:w-auto px-4 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors inline-flex items-center justify-center gap-2 shrink-0"
              >
                <span>Open &ldquo;site:&rdquo; Search on Google</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* 4 Technical Factors */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.evaluation.factors.map((factor) => (
                <div
                  key={factor.id}
                  className="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-2 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-text">{factor.label}</span>
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-extrabold uppercase ${statusBadge(
                        factor.status
                      )}`}
                    >
                      {factor.status}
                    </span>
                  </div>
                  <p className="text-xs text-text-muted leading-relaxed break-words">
                    {factor.detail}
                  </p>
                </div>
              ))}
            </div>

            {/* Search Console URL Inspection Guide */}
            <div className="bg-surface-2 border border-border rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-text">
                <Info className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>How to Verify Authoritative Index Status in Google Search Console</span>
              </div>
              <p className="text-xs text-text-muted leading-relaxed">
                This tool never scrapes Google search results automatically. Use the{' '}
                <strong>Open &ldquo;site:&rdquo; Search on Google</strong> button above for a quick public check, or verify the exact crawl &amp; indexing log in Search Console:
              </p>
              <ol className="list-decimal pl-5 text-xs text-text space-y-1">
                <li>
                  Open{' '}
                  <a
                    href="https://search.google.com/search-console"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-700 dark:text-emerald-300 font-bold underline"
                  >
                    Google Search Console
                  </a>{' '}
                  and select your verified domain or URL-prefix property.
                </li>
                <li>
                  Paste <code className="font-mono bg-surface px-1.5 py-0.5 rounded border border-border text-text">{data.evaluation.finalUrl}</code> into the top{' '}
                  <strong>Inspect any URL</strong> bar and press Enter.
                </li>
                <li>
                  Check <strong>Indexing &rarr; Page indexing</strong> to confirm Google’s selected canonical matches your user-declared canonical, or click <strong>Request Indexing</strong> after fixing any blockers listed above.
                </li>
              </ol>
            </div>

            <ResultsMetaBar
              dataSource={data.dataSource}
              generatedAt={data.checkedAt}
              onCopy={handleCopy}
              copied={copied}
              copyLabel="Copy Audit Summary"
              onExportCsv={handleExportCsv}
            />
          </>
        )}

        {!data && !loading && (
          <div className="bg-surface border border-dashed border-border rounded-2xl p-8 text-center text-xs sm:text-sm text-text-muted space-y-2">
            <SearchCheck className="w-7 h-7 mx-auto text-emerald-600 dark:text-emerald-400" />
            <p className="font-semibold text-text">
              Enter any public URL above and click Run Indexability Audit.
            </p>
            <p>
              HTTP status, meta/header noindex, Googlebot robots.txt access, canonical alignment, and a one-click site: search link will appear here.
            </p>
          </div>
        )}
      </div>

      <ToolSeoSection
        contentLoader={() =>
          import('../content/google-index-checker').then((m) => m.googleIndexCheckerContent)
        }
      />
    </div>
  );
};
