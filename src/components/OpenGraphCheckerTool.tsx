import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  Share2,
  XCircle,
} from 'lucide-react';
import { fetchWithTimeout } from '../utils/apiClient';
import { downloadCsvFile } from '../utils/seoDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';
import type { OpenGraphImageAudit, OpenGraphTagsExtracted } from '../utils/urlToolsDeterministic';
import { ResultsMetaBar } from './ResultsMetaBar';
import { ToolSeoSection } from './ToolSeoSection';

type SocialPlatform = 'facebook' | 'linkedin' | 'x' | 'whatsapp';

interface OpenGraphCheckApiResponse {
  dataSource: 'Live HTTP check (SSRF-safe)';
  checkedAt: string;
  cached: boolean;
  httpStatus: number;
  finalUrl: string;
  openGraph: OpenGraphTagsExtracted & {
    resolvedImageUrl: string;
    effectiveTitle: string;
    effectiveDescription: string;
  };
  imageAudit: OpenGraphImageAudit;
}

function getHostname(raw: string): string {
  try {
    return new URL(raw).hostname.replace(/^www\./i, '');
  } catch {
    return 'example.com';
  }
}

export const OpenGraphCheckerTool: React.FC = () => {
  const [urlInput, setUrlInput] = useState('https://example.com');
  const [platform, setPlatform] = useState<SocialPlatform>('facebook');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<OpenGraphCheckApiResponse | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [data?.openGraph?.resolvedImageUrl]);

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
      const res = (await fetchWithTimeout('/api/url-tools/open-graph', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: clean }),
      })) as OpenGraphCheckApiResponse;
      setData(res);
      trackToolUsed('open-graph-checker', 'inspect-preview');
    } catch (err: any) {
      const msg = err?.message || 'Unable to inspect Open Graph metadata.';
      setError(msg);
      trackErrorShown('open-graph-checker', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!data) return;
    const { openGraph: og, imageAudit } = data;
    const summary = [
      `Open Graph Inspection: ${data.finalUrl} (HTTP ${data.httpStatus})`,
      `og:title: ${og.effectiveTitle || '(missing)'}`,
      `og:description: ${og.effectiveDescription || '(missing)'}`,
      `og:image: ${og.resolvedImageUrl || '(missing)'}`,
      `Image Audit (${imageAudit.status.toUpperCase()}): HTTP ${imageAudit.httpStatus ?? 'N/A'}, ${imageAudit.width ?? '?'}x${imageAudit.height ?? '?'}px, ${imageAudit.contentType ?? 'unknown'}`,
      ...imageAudit.issues.map((i) => `- Issue: ${i}`),
    ].join('\n');

    navigator.clipboard.writeText(summary);
    trackResultCopied('open-graph-checker', 'summary');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCsv = () => {
    if (!data) return;
    const og = data.openGraph;
    downloadCsvFile(
      'open-graph-check.csv',
      ['Tag / Field', 'Value'],
      [
        ['Final URL', data.finalUrl],
        ['HTTP Status', data.httpStatus],
        ['og:title', og.title || `(fallback: ${og.fallbackTitle})`],
        ['og:description', og.description || `(fallback: ${og.fallbackDescription})`],
        ['og:image', og.resolvedImageUrl],
        ['Image HTTP Status', data.imageAudit.httpStatus ?? ''],
        ['Image Content-Type', data.imageAudit.contentType ?? ''],
        ['Image Width', data.imageAudit.width ?? ''],
        ['Image Height', data.imageAudit.height ?? ''],
        ['twitter:card', og.twitterCard],
        ['Image Issues', data.imageAudit.issues.join(' | ')],
      ]
    );
  };

  const renderThumbnail = (compact = false) => {
    const imgUrl = data?.openGraph.resolvedImageUrl || '';
    const titleText = data?.openGraph.effectiveTitle || 'Social Preview';
    const altText = data?.openGraph.imageAlt || titleText;

    if (imgUrl && !imgFailed) {
      return (
        <img
          src={imgUrl}
          alt={altText}
          width={compact ? 80 : 1200}
          height={compact ? 80 : 630}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={compact ? 'w-20 h-20 object-cover shrink-0 rounded-lg' : 'w-full aspect-[1.91/1] object-cover'}
        />
      );
    }

    return (
      <div
        className={`${
          compact ? 'w-20 h-20 rounded-lg shrink-0' : 'w-full aspect-[1.91/1]'
        } bg-code-bg flex flex-col items-center justify-center p-4 text-center text-code-text`}
      >
        <ImageIcon className={`${compact ? 'w-5 h-5' : 'w-8 h-8 mb-2'} text-emerald-400`} />
        {!compact && (
          <>
            <span className="text-xs font-bold tracking-tight line-clamp-1 max-w-xs">{titleText}</span>
            <span className="text-[11px] text-code-muted mt-0.5">
              {imgUrl ? 'Preview image blocked hotlinking or failed to load in browser' : 'No og:image tag detected'}
            </span>
          </>
        )}
      </div>
    );
  };

  const domainHost = data ? getHostname(data.openGraph.url || data.finalUrl) : 'example.com';

  return (
    <div className="space-y-6">
      {/* Header Card (Technical Emerald #059669) */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
            <Share2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-text tracking-tight">
              Open Graph &amp; Social Link Preview Checker
            </h1>
            <p className="text-xs sm:text-sm text-text-muted mt-0.5">
              Inspect how any live URL renders on Facebook, LinkedIn, X, and WhatsApp while auditing og:image resolution and HTTP health.
            </p>
          </div>
        </div>
      </div>

      {/* URL Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.com/blog-post"
            aria-label="Live URL to inspect"
            className="flex-1 px-4 py-2.5 text-sm font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Share2 className="w-4 h-4" />}
            <span>{loading ? 'Inspecting…' : 'Inspect Link Preview'}</span>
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
            {/* Image Dimension & Health Audit Card */}
            <div className="bg-surface border border-border rounded-2xl p-5 space-y-3 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {data.imageAudit.status === 'pass' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  ) : data.imageAudit.status === 'warn' ? (
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                  )}
                  <h2 className="text-sm font-extrabold text-text">
                    Social Preview Image Audit (Target: 1200×630px)
                  </h2>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded border text-[11px] font-extrabold uppercase ${
                    data.imageAudit.status === 'pass'
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                      : data.imageAudit.status === 'warn'
                      ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                      : 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800'
                  }`}
                >
                  {data.imageAudit.status}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-surface-2 border border-border">
                  <div className="text-[11px] font-bold text-text-muted">HTTP Status</div>
                  <div className="font-mono font-bold text-text mt-0.5">
                    {data.imageAudit.httpStatus ?? 'N/A'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-surface-2 border border-border">
                  <div className="text-[11px] font-bold text-text-muted">Measured Size</div>
                  <div className="font-mono font-bold text-text mt-0.5">
                    {data.imageAudit.width && data.imageAudit.height
                      ? `${data.imageAudit.width}×${data.imageAudit.height}px`
                      : 'Unknown'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-surface-2 border border-border">
                  <div className="text-[11px] font-bold text-text-muted">Content-Type</div>
                  <div className="font-mono font-bold text-text mt-0.5 truncate">
                    {data.imageAudit.contentType || 'Unknown'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-surface-2 border border-border">
                  <div className="text-[11px] font-bold text-text-muted">File Weight</div>
                  <div className="font-mono font-bold text-text mt-0.5">
                    {data.imageAudit.sizeBytes
                      ? `${Math.round(data.imageAudit.sizeBytes / 1024)} KB`
                      : 'N/A'}
                  </div>
                </div>
              </div>

              {data.imageAudit.issues.length > 0 && (
                <ul className="space-y-1 text-xs text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl p-3 list-disc pl-6">
                  {data.imageAudit.issues.map((issue, i) => (
                    <li key={i}>{issue}</li>
                  ))}
                </ul>
              )}
            </div>

            {/* Platform Previews + Extracted Tags Table */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-6 bg-surface border border-border rounded-2xl p-5 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-text">
                    Platform Preview Cards
                  </span>
                  <div className="flex items-center gap-1 p-1 bg-surface-2 border border-border rounded-xl">
                    {(
                      [
                        { id: 'facebook', label: 'Facebook' },
                        { id: 'linkedin', label: 'LinkedIn' },
                        { id: 'x', label: 'X' },
                        { id: 'whatsapp', label: 'WhatsApp' },
                      ] as const
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPlatform(p.id)}
                        className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                          platform === p.id
                            ? 'bg-surface text-emerald-700 dark:text-emerald-300 shadow-2xs'
                            : 'text-text-muted hover:text-text'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {platform === 'facebook' && (
                  <div className="border border-border rounded-xl overflow-hidden bg-surface-2">
                    {renderThumbnail()}
                    <div className="p-3.5 space-y-1 bg-surface-2 border-t border-border">
                      <div className="text-[11px] uppercase tracking-wide text-text-muted font-semibold">
                        {domainHost}
                      </div>
                      <div className="text-sm font-bold text-text line-clamp-2">
                        {data.openGraph.effectiveTitle || 'No og:title or <title>'}
                      </div>
                      <div className="text-xs text-text-muted line-clamp-2">
                        {data.openGraph.effectiveDescription || 'No og:description'}
                      </div>
                    </div>
                  </div>
                )}

                {platform === 'linkedin' && (
                  <div className="border border-border rounded-xl overflow-hidden bg-surface shadow-2xs">
                    {renderThumbnail()}
                    <div className="p-3.5 space-y-1 border-t border-border">
                      <div className="text-sm font-bold text-text line-clamp-2">
                        {data.openGraph.effectiveTitle || 'No og:title'}
                      </div>
                      <div className="text-xs text-text-muted">{domainHost}</div>
                    </div>
                  </div>
                )}

                {platform === 'x' && (
                  data.openGraph.twitterCard === 'summary' ? (
                    <div className="flex items-center gap-3 p-3 border border-border rounded-2xl bg-surface">
                      {renderThumbnail(true)}
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="text-[11px] text-text-muted">{domainHost}</div>
                        <div className="text-xs font-bold text-text truncate">
                          {data.openGraph.twitterTitle || data.openGraph.effectiveTitle || 'No Title'}
                        </div>
                        <div className="text-xs text-text-muted line-clamp-2">
                          {data.openGraph.twitterDescription || data.openGraph.effectiveDescription}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="border border-border rounded-2xl overflow-hidden bg-surface">
                      {renderThumbnail()}
                      <div className="px-3 py-2 border-t border-border space-y-0.5">
                        <div className="text-xs font-bold text-text truncate">
                          {data.openGraph.twitterTitle || data.openGraph.effectiveTitle || 'No Title'}
                        </div>
                        <div className="text-xs text-text-muted line-clamp-2">
                          {data.openGraph.twitterDescription || data.openGraph.effectiveDescription}
                        </div>
                        <div className="text-[11px] text-text-muted pt-0.5">{domainHost}</div>
                      </div>
                    </div>
                  )
                )}

                {platform === 'whatsapp' && (
                  <div className="p-3 rounded-2xl bg-[#dcf8c6] dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 max-w-md space-y-2">
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-surface/95 border border-emerald-200/70 dark:border-emerald-800/50">
                      {renderThumbnail(true)}
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="text-xs font-bold text-text line-clamp-2">
                          {data.openGraph.effectiveTitle || 'No Title'}
                        </div>
                        <div className="text-[11px] text-text-muted line-clamp-2">
                          {data.openGraph.effectiveDescription}
                        </div>
                        <div className="text-[11px] text-text-muted truncate">{domainHost}</div>
                      </div>
                    </div>
                    <div className="text-xs text-blue-700 dark:text-blue-300 underline break-all px-1">
                      {data.openGraph.url || data.finalUrl}
                    </div>
                  </div>
                )}
              </div>

              {/* Extracted Tags Table */}
              <div className="lg:col-span-6 bg-surface border border-border rounded-2xl p-5 space-y-3 shadow-xs">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-text">
                  Extracted Open Graph &amp; Twitter Metadata
                </h2>
                <dl className="divide-y divide-border text-xs">
                  {[
                    ['og:title', data.openGraph.title],
                    ['og:description', data.openGraph.description],
                    ['og:image', data.openGraph.resolvedImageUrl],
                    ['og:image:width / height', `${data.openGraph.imageWidth || '—'} × ${data.openGraph.imageHeight || '—'}`],
                    ['og:image:alt', data.openGraph.imageAlt],
                    ['og:url', data.openGraph.url],
                    ['og:type', data.openGraph.type],
                    ['og:site_name', data.openGraph.siteName],
                    ['twitter:card', data.openGraph.twitterCard],
                    ['twitter:title', data.openGraph.twitterTitle],
                    ['twitter:description', data.openGraph.twitterDescription],
                    ['twitter:image', data.openGraph.twitterImage],
                    ['twitter:site', data.openGraph.twitterSite],
                  ].map(([label, val]) => (
                    <div key={label} className="py-2 flex flex-col sm:flex-row sm:gap-3">
                      <dt className="font-mono font-bold text-text sm:w-44 shrink-0">
                        {label}
                      </dt>
                      <dd className="font-mono text-text-muted break-all">
                        {val || '—'}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            <ResultsMetaBar
              dataSource={data.dataSource}
              generatedAt={data.checkedAt}
              onCopy={handleCopy}
              copied={copied}
              copyLabel="Copy OG Report"
              onExportCsv={handleExportCsv}
            />
          </>
        )}

        {!data && !loading && (
          <div className="bg-surface border border-dashed border-border rounded-2xl p-8 text-center text-xs sm:text-sm text-text-muted space-y-2">
            <Share2 className="w-7 h-7 mx-auto text-emerald-600 dark:text-emerald-400" />
            <p className="font-semibold text-text">
              Enter any public webpage URL above and click Inspect Link Preview.
            </p>
            <p>
              See live link previews across Facebook, LinkedIn, X, and WhatsApp alongside server-verified og:image dimensions.
            </p>
          </div>
        )}
      </div>

      <ToolSeoSection
        contentLoader={() =>
          import('../content/open-graph-checker').then((m) => m.openGraphCheckerContent)
        }
      />
    </div>
  );
};
