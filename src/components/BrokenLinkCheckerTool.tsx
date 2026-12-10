import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Link2Off,
  Loader2,
  XCircle,
} from 'lucide-react';
import { fetchWithTimeout } from '../utils/apiClient';
import { downloadCsvFile } from '../utils/seoDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';
import { ResultsMetaBar } from './ResultsMetaBar';
import { ToolSeoSection } from './ToolSeoSection';

type LinkFilter = 'all' | 'broken' | 'redirected' | 'slow' | 'internal' | 'external';

interface CheckedLinkItem {
  url: string;
  finalUrl: string;
  anchorText: string;
  isExternal: boolean;
  nofollow: boolean;
  status: number;
  redirectCount: number;
  responseTimeMs: number;
  category: 'broken' | 'redirected' | 'ok';
  isSlow: boolean;
  cached: boolean;
  error: string | null;
}

interface BrokenLinksApiResponse {
  dataSource: 'Live HTTP check (SSRF-safe)';
  checkedAt: string;
  cached: boolean;
  sourceUrl: string;
  sourceStatus: number;
  summary: {
    totalChecked: number;
    totalDiscovered: number;
    truncatedCount: number;
    brokenCount: number;
    redirectedCount: number;
    slowCount: number;
    okCount: number;
  };
  links: CheckedLinkItem[];
}

function getLinkBadgeClasses(item: CheckedLinkItem): string {
  if (item.category === 'broken') {
    return 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800';
  }
  if (item.category === 'redirected' || item.isSlow) {
    return 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800';
  }
  return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
}

export const BrokenLinkCheckerTool: React.FC = () => {
  const [urlInput, setUrlInput] = useState('https://example.com');
  const [filter, setFilter] = useState<LinkFilter>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<BrokenLinksApiResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = urlInput.trim();
    if (!clean) {
      setError('Enter a valid HTTP or HTTPS webpage URL to scan.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // Scanning up to 200 links can take over 20s on link-heavy pages, so allow 60s timeout
      const res = (await fetchWithTimeout(
        '/api/url-tools/broken-links',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: clean }),
        },
        60000
      )) as BrokenLinksApiResponse;
      setData(res);
      setFilter(res.summary.brokenCount > 0 ? 'broken' : 'all');
      trackToolUsed('broken-link-checker', 'scan-page');
    } catch (err: any) {
      const msg = err?.message || 'Unable to scan page links.';
      setError(msg);
      trackErrorShown('broken-link-checker', msg);
    } finally {
      setLoading(false);
    }
  };

  const filteredLinks = useMemo(() => {
    if (!data) return [];
    return data.links.filter((l) => {
      if (filter === 'broken') return l.category === 'broken';
      if (filter === 'redirected') return l.category === 'redirected';
      if (filter === 'slow') return l.isSlow;
      if (filter === 'internal') return !l.isExternal;
      if (filter === 'external') return l.isExternal;
      return true;
    });
  }, [data, filter]);

  const handleCopy = () => {
    if (!data) return;
    const lines = [
      `Broken Link Audit for ${data.sourceUrl} (Checked: ${data.summary.totalChecked}, Broken: ${data.summary.brokenCount}, Redirected: ${data.summary.redirectedCount}, Slow >=1000ms: ${data.summary.slowCount})`,
      ...filteredLinks.map(
        (l) =>
          `[${l.status || 'ERR'}] ${l.url} (${l.responseTimeMs}ms, ${l.isExternal ? 'External' : 'Internal'}) | Anchor: "${l.anchorText}"${
            l.finalUrl !== l.url ? ` -> ${l.finalUrl}` : ''
          }${l.error ? ` | Error: ${l.error}` : ''}`
      ),
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    trackResultCopied('broken-link-checker', 'report');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCsv = () => {
    if (!data) return;
    downloadCsvFile(
      'broken-link-audit.csv',
      ['Status', 'Category', 'URL', 'Final URL', 'Anchor Text', 'Scope', 'Nofollow', 'Latency (ms)', 'Error'],
      data.links.map((l) => [
        l.status,
        l.category,
        l.url,
        l.finalUrl,
        l.anchorText,
        l.isExternal ? 'External' : 'Internal',
        l.nofollow ? 'Yes' : 'No',
        l.responseTimeMs,
        l.error || '',
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Card (Technical Emerald #059669) */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
            <Link2Off className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-text tracking-tight">
              Single-Page Broken Link Checker (Max 200 Links)
            </h1>
            <p className="text-xs sm:text-sm text-text-muted mt-0.5">
              Extract and test up to 200 unique hyperlinks on one webpage to flag broken (4xx/5xx), redirected, and slow links (&ge; 1,000ms).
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
            placeholder="https://example.com/resource-hub"
            aria-label="Single page URL to scan for broken links"
            className="flex-1 px-4 py-2.5 text-sm font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2Off className="w-4 h-4" />}
            <span>{loading ? 'Scanning Links…' : 'Scan Page Links'}</span>
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 flex items-center gap-2">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {/* Results */}
      <div className="min-h-[300px] space-y-4">
        {data && (
          <>
            {data.summary.truncatedCount > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Discovered {data.summary.totalDiscovered} unique HTTP links; checked the first 200 ({data.summary.truncatedCount} skipped per single-page limit).
                </span>
              </div>
            )}

            {/* Summary KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-surface border border-border rounded-xl p-4">
                <div className="text-[11px] font-bold uppercase text-text-muted">Checked</div>
                <div className="text-xl font-black text-text mt-0.5">
                  {data.summary.totalChecked}
                </div>
              </div>
              <div className="bg-surface border border-border rounded-xl p-4">
                <div className="text-[11px] font-bold uppercase text-red-600 dark:text-red-400">Broken (4xx/5xx)</div>
                <div className="text-xl font-black text-red-700 dark:text-red-300 mt-0.5">
                  {data.summary.brokenCount}
                </div>
              </div>
              <div className="bg-surface border border-border rounded-xl p-4">
                <div className="text-[11px] font-bold uppercase text-amber-600 dark:text-amber-400">Redirected</div>
                <div className="text-xl font-black text-amber-700 dark:text-amber-300 mt-0.5">
                  {data.summary.redirectedCount}
                </div>
              </div>
              <div className="bg-surface border border-border rounded-xl p-4">
                <div className="text-[11px] font-bold uppercase text-text-muted">Slow (&ge;1s)</div>
                <div className="text-xl font-black text-text mt-0.5">
                  {data.summary.slowCount}
                </div>
              </div>
            </div>

            {/* Filter Tabs & Table */}
            <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-xs">
              <div className="px-4 sm:px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-surface-2 border border-border rounded-xl">
                  {(
                    [
                      { id: 'all', label: `All (${data.links.length})` },
                      { id: 'broken', label: `Broken (${data.summary.brokenCount})` },
                      { id: 'redirected', label: `Redirected (${data.summary.redirectedCount})` },
                      { id: 'slow', label: `Slow (${data.summary.slowCount})` },
                      {
                        id: 'internal',
                        label: `Internal (${data.links.filter((l) => !l.isExternal).length})`,
                      },
                      {
                        id: 'external',
                        label: `External (${data.links.filter((l) => l.isExternal).length})`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilter(tab.id)}
                      className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                        filter === tab.id
                          ? 'bg-surface text-emerald-700 dark:text-emerald-300 shadow-2xs'
                          : 'text-text-muted hover:text-text'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredLinks.length === 0 ? (
                <div className="p-8 text-center text-xs text-text-muted">
                  No links match the selected filter.
                </div>
              ) : (
                <div className="divide-y divide-border max-h-[540px] overflow-y-auto">
                  {filteredLinks.map((item, idx) => (
                    <div key={item.url + idx} className="p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <span
                          className={`px-2 py-0.5 rounded border text-[11px] font-extrabold shrink-0 mt-0.5 ${getLinkBadgeClasses(
                            item
                          )}`}
                        >
                          {item.status ? `HTTP ${item.status}` : 'ERR'}
                        </span>
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs font-mono font-bold text-text break-all">
                            {item.url}
                          </div>
                          {item.finalUrl !== item.url && (
                            <div className="text-[11px] font-mono text-amber-700 dark:text-amber-300 flex items-center gap-1 break-all">
                              <ArrowRight className="w-3 h-3 shrink-0" />
                              <span>{item.finalUrl}</span>
                            </div>
                          )}
                          <div className="text-[11px] text-text-muted flex flex-wrap items-center gap-2">
                            <span>Anchor: &ldquo;{item.anchorText}&rdquo;</span>
                            <span>· {item.isExternal ? 'External' : 'Internal'}</span>
                            {item.nofollow && <span className="font-bold text-text">· nofollow</span>}
                            {item.error && <span className="text-red-600 dark:text-red-400">· {item.error}</span>}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 text-xs font-mono text-text-muted">
                        {item.isSlow && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                            SLOW
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {item.responseTimeMs}ms
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <ResultsMetaBar
              dataSource={data.dataSource}
              generatedAt={data.checkedAt}
              onCopy={handleCopy}
              copied={copied}
              copyLabel="Copy Link Report"
              onExportCsv={handleExportCsv}
            />
          </>
        )}

        {!data && !loading && (
          <div className="bg-surface border border-dashed border-border rounded-2xl p-8 text-center text-xs sm:text-sm text-text-muted space-y-2">
            <CheckCircle2 className="w-7 h-7 mx-auto text-emerald-600 dark:text-emerald-400" />
            <p className="font-semibold text-text">
              Enter a single webpage URL above and click Scan Page Links.
            </p>
            <p>
              Broken (4xx/5xx), redirected, slow, internal, and external links will be categorized with filter tabs and CSV export.
            </p>
          </div>
        )}
      </div>

      <ToolSeoSection
        contentLoader={() =>
          import('../content/broken-link-checker').then((m) => m.brokenLinkCheckerContent)
        }
      />
    </div>
  );
};
