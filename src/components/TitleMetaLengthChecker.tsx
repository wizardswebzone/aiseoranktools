import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Monitor, Ruler, Smartphone, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import { checkTitleAndMetaLengths } from '../utils/seoToolsDeterministic';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

export const TitleMetaLengthChecker: React.FC = () => {
  const [title, setTitle] = useState('B2B Marketing Workflow Benchmark Report for Agencies');
  const [description, setDescription] = useState(
    'Review updated 2026 benchmarks covering campaign turnaround times, team sizing, and tooling budgets across 240 independent marketing agencies.'
  );
  const [displayUrl, setDisplayUrl] = useState('https://example.com/reports/agency-benchmarks');
  const [deviceView, setDeviceView] = useState<'both' | 'desktop' | 'mobile'>('both');
  const [copied, setCopied] = useState(false);
  const trackedRef = useRef(false);

  const trackFirst = () => {
    if (!trackedRef.current) {
      trackedRef.current = true;
      trackToolUsed('title-meta-length-checker', 'measure-lengths');
    }
  };

  const metrics = useMemo(() => checkTitleAndMetaLengths(title, description), [title, description]);

  const handleCopy = () => {
    const summary = [
      `Title: ${title}`,
      `Title Length: ${metrics.title.characters} chars / ${metrics.title.pixels}px (Desktop limit ~580px)`,
      `Meta Description: ${description}`,
      `Description Length: ${metrics.description.characters} chars / ${metrics.description.pixels}px (Desktop limit ~920px)`,
    ].join('\n');
    navigator.clipboard.writeText(summary);
    trackResultCopied('title-meta-length-checker', 'summary');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const statusBadge = (status: 'empty' | 'short' | 'optimal' | 'truncated', label: string) => {
    if (status === 'truncated') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 dark:text-rose-400">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>{label}: Truncates</span>
        </span>
      );
    }
    if (status === 'short' || status === 'empty') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-400">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>{label}: {status === 'empty' ? 'Empty' : 'Short'}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>{label}: Fits cleanly</span>
      </span>
    );
  };

  let breadcrumbHost = 'example.com';
  let breadcrumbPath = 'reports > agency-benchmarks';
  try {
    const parsed = new URL(displayUrl.startsWith('http') ? displayUrl : `https://${displayUrl}`);
    breadcrumbHost = parsed.hostname;
    const segments = parsed.pathname.split('/').filter(Boolean);
    breadcrumbPath = segments.length ? segments.join(' › ') : '';
  } catch {
    breadcrumbHost = 'example.com';
  }

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
            On-Page SEO · Pixel &amp; Character Width
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
            Title &amp; Meta Description Length Checker
          </h1>
          <p className="text-xs sm:text-sm text-text-muted max-w-2xl">
            Measure character counts and Canvas Arial pixel width (20px title vs ~580px, 14px description vs ~920px) with desktop and mobile SERP truncation previews.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="w-full md:w-auto min-h-[44px] px-5 py-2.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl transition-colors flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'Copied Metrics' : 'Copy Report'}</span>
        </button>
      </div>

      {/* Inputs + Live Pixel Bars */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
        <div>
          <label htmlFor="tmlc-url" className="block text-xs font-bold text-text mb-1">
            Preview URL
          </label>
          <input
            id="tmlc-url"
            type="url"
            value={displayUrl}
            onChange={(e) => setDisplayUrl(e.target.value)}
            className="w-full px-3.5 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
          />
        </div>

        {/* Title Input & Gauges */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="tmlc-title" className="text-xs font-bold text-text flex items-center gap-1.5">
              <Ruler className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>SEO Title Tag</span>
            </label>
            <div className="flex flex-wrap items-center gap-4">
              {statusBadge(metrics.title.status, 'Status')}
              <span className="text-xs font-mono tabular-nums text-text font-bold">
                {metrics.title.characters} / {metrics.title.maxCharacters} chars · {metrics.title.pixels}px / {metrics.title.maxPixels}px
              </span>
            </div>
          </div>

          <input
            id="tmlc-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              trackFirst();
            }}
            placeholder="Enter title tag to measure..."
            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
          />

          <div className="w-full h-2 rounded-full bg-surface-2 border border-border overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                metrics.title.status === 'truncated'
                  ? 'bg-rose-500'
                  : metrics.title.status === 'short' || metrics.title.status === 'empty'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min(100, metrics.title.percentOfPixelLimit)}%` }}
            />
          </div>
        </div>

        {/* Description Input & Gauges */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="tmlc-desc" className="text-xs font-bold text-text">
              Meta Description
            </label>
            <div className="flex flex-wrap items-center gap-4">
              {statusBadge(metrics.description.status, 'Status')}
              <span className="text-xs font-mono tabular-nums text-text font-bold">
                {metrics.description.characters} / {metrics.description.maxCharacters} chars · {metrics.description.pixels}px / {metrics.description.maxPixels}px
              </span>
            </div>
          </div>

          <textarea
            id="tmlc-desc"
            rows={3}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              trackFirst();
            }}
            placeholder="Enter meta description to measure..."
            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
          />

          <div className="w-full h-2 rounded-full bg-surface-2 border border-border overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                metrics.description.status === 'truncated'
                  ? 'bg-rose-500'
                  : metrics.description.status === 'short' || metrics.description.status === 'empty'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min(100, metrics.description.percentOfPixelLimit)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Preview Mode Switcher */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-sm font-extrabold text-text">
          Google Search Truncation Preview
        </h2>
        <div className="flex items-center gap-1 p-1 bg-surface-2 border border-border rounded-xl">
          {(['both', 'desktop', 'mobile'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setDeviceView(mode)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg capitalize transition-colors cursor-pointer ${
                deviceView === mode
                  ? 'bg-surface text-text shadow-2xs'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* SERP Previews */}
      <div className={`grid gap-6 ${deviceView === 'both' ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'}`}>
        {(deviceView === 'both' || deviceView === 'desktop') && (
          <div className={`${deviceView === 'both' ? 'lg:col-span-7' : ''} bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4`}>
            <div className="flex items-center justify-between text-xs font-bold text-text-muted border-b border-border pb-2.5">
              <span className="flex items-center gap-1.5">
                <Monitor className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>Desktop SERP Preview (~580px title / ~920px desc)</span>
              </span>
              {(metrics.title.desktopTruncated || metrics.description.desktopTruncated) && (
                <span className="text-rose-600 dark:text-rose-400 font-bold">Truncation shown</span>
              )}
            </div>

            <div className="max-w-[600px] space-y-1 font-sans">
              <div className="text-xs text-text-muted truncate">
                {breadcrumbHost} {breadcrumbPath ? `› ${breadcrumbPath}` : ''}
              </div>
              <div className="text-[20px] leading-[1.3] font-normal text-[#1a0dab] dark:text-blue-400 break-words">
                {metrics.title.desktopPreview || 'Your Google Title Preview Appears Here'}
              </div>
              <div className="text-[14px] leading-[1.58] text-text-muted">
                {metrics.description.desktopPreview || 'Enter a meta description above to preview how your snippet wraps on Google Desktop.'}
              </div>
            </div>
          </div>
        )}

        {(deviceView === 'both' || deviceView === 'mobile') && (
          <div className={`${deviceView === 'both' ? 'lg:col-span-5' : ''} bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4`}>
            <div className="flex items-center justify-between text-xs font-bold text-text-muted border-b border-border pb-2.5">
              <span className="flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>Mobile SERP Preview (~360px frame)</span>
              </span>
              {(metrics.title.mobileTruncated || metrics.description.mobileTruncated) && (
                <span className="text-rose-600 dark:text-rose-400 font-bold">Truncation shown</span>
              )}
            </div>

            <div className="max-w-[360px] mx-auto sm:mx-0 p-4 rounded-xl border border-border bg-surface-2 space-y-1.5">
              <div className="text-xs text-text-muted truncate">
                {breadcrumbHost} {breadcrumbPath ? `› ${breadcrumbPath}` : ''}
              </div>
              <div className="text-[18px] leading-[1.3] font-normal text-[#1a0dab] dark:text-blue-400 break-words">
                {metrics.title.mobilePreview || 'Mobile SERP Title'}
              </div>
              <div className="text-[13px] leading-[1.5] text-text-muted">
                {metrics.description.mobilePreview || 'Mobile snippet description preview.'}
              </div>
            </div>
          </div>
        )}
      </div>

      <ResultsMetaBar
        dataSource="Calculated locally (TypeScript)"
        onCopy={handleCopy}
        copied={copied}
        copyLabel="Copy Metrics"
      />

      <ToolSeoSection
        contentLoader={() =>
          import('../content/title-meta-length-checker').then((m) => m.titleMetaLengthCheckerContent)
        }
      />
    </div>
  );
};
