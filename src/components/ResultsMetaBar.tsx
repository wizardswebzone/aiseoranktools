import React, { useState } from 'react';
import { Calendar, Check, Copy, Download, Globe, Info } from 'lucide-react';
import { DataSourceLabel } from '../types';

interface ResultsMetaBarProps {
  dataSource?: DataSourceLabel;
  country?: string;
  generatedAt?: string;
  onCopy?: () => void;
  copied?: boolean;
  copyLabel?: string;
  onExportCsv?: () => void;
  variant?: 'light' | 'dark';
  isExample?: boolean;
}

function formatGeneratedDate(isoOrString?: string): string {
  if (!isoOrString) {
    return new Date().toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
  const parsed = new Date(isoOrString);
  if (Number.isNaN(parsed.getTime())) return isoOrString;
  return parsed.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ResultsMetaBar: React.FC<ResultsMetaBarProps> = ({
  dataSource = 'AI estimate',
  country = 'Global',
  generatedAt,
  onCopy,
  copied = false,
  copyLabel = 'Copy',
  onExportCsv,
  variant = 'light',
  isExample = false,
}) => {
  const [showTooltip, setShowTooltip] = useState(false);

  const isDark = variant === 'dark';
  const isDataForSeo = dataSource === 'Data: Google Ads via DataForSEO';
  const isAiEstimate = dataSource === 'AI estimate';
  const isLiveHttp = dataSource === 'Live HTTP check (SSRF-safe)';

  const containerCls = isDark
    ? 'flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2 rounded-lg bg-code-bg border border-code-border text-[11px] text-code-text'
    : 'flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2 rounded-lg bg-surface-2 border border-border text-[11px] text-text-muted';

  const sourcePillCls =
    isDataForSeo || isLiveHttp
      ? isDark
        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
        : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
      : isAiEstimate
      ? isDark
        ? 'bg-amber-500/15 text-amber-200 border-amber-400/30'
        : 'bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-800'
      : isDark
      ? 'bg-blue-500/20 text-blue-200 border-blue-400/30'
      : 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800';

  const btnCls = isDark
    ? 'px-2.5 py-1 rounded-md text-[11px] font-bold bg-code-border/60 hover:bg-code-border text-code-text border border-code-border transition-colors flex items-center gap-1 cursor-pointer'
    : 'px-2.5 py-1 rounded-md text-[11px] font-bold bg-surface hover:bg-surface-2 text-text border border-border transition-colors flex items-center gap-1 cursor-pointer shadow-2xs';

  const csvBtnCls =
    'px-2.5 py-1 rounded-md text-[11px] font-bold bg-primary hover:bg-primary-hover text-white transition-colors flex items-center gap-1 cursor-pointer shadow-2xs';

  return (
    <div className={containerCls}>
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        {/* Data Source + Tooltip when AI estimate */}
        <div className="relative inline-flex items-center gap-1">
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border font-bold ${sourcePillCls}`}
          >
            <span>Source: {dataSource}</span>
            {isAiEstimate && (
              <button
                type="button"
                aria-label="About AI estimate metrics"
                onMouseEnter={() => setShowTooltip(true)}
                onMouseLeave={() => setShowTooltip(false)}
                onFocus={() => setShowTooltip(true)}
                onBlur={() => setShowTooltip(false)}
                onClick={() => setShowTooltip((prev) => !prev)}
                className="inline-flex items-center justify-center rounded-full hover:opacity-80 focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
              >
                <Info className="w-3.5 h-3.5" />
              </button>
            )}
          </span>

          {isAiEstimate && showTooltip && (
            <div
              role="tooltip"
              style={{ backgroundColor: 'var(--tooltip-bg)', color: 'var(--tooltip-text)' }}
              className="absolute left-0 bottom-full mb-2 z-30 w-64 p-2.5 rounded-lg text-[11px] font-normal leading-snug shadow-lg border border-border"
            >
              Metrics are approximate AI estimates for planning; verify key terms in Google Keyword Planner or Search Console.
            </div>
          )}
        </div>

        {/* Country */}
        <span className={`inline-flex items-center gap-1 font-semibold ${isDark ? 'text-code-text' : 'text-text'}`}>
          <Globe className={`w-3.5 h-3.5 ${isDark ? 'text-blue-400' : 'text-primary'}`} />
          <span>{country}</span>
        </span>

        {/* Generated timestamp */}
        <span className="inline-flex items-center gap-1">
          <Calendar className={`w-3.5 h-3.5 ${isDark ? 'text-code-muted' : 'text-text-muted'}`} />
          <span>{isExample ? 'Sample: ' : 'Generated: '}{formatGeneratedDate(generatedAt)}</span>
        </span>
      </div>

      {/* Consistent Copy & Export CSV actions */}
      {(onCopy || onExportCsv) && (
        <div className="flex items-center gap-1.5 shrink-0">
          {onCopy && (
            <button type="button" onClick={onCopy} className={btnCls}>
              {copied ? <Check className="w-3 h-3 text-success" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied!' : copyLabel}</span>
            </button>
          )}
          {onExportCsv && (
            <button type="button" onClick={onExportCsv} className={csvBtnCls}>
              <Download className="w-3 h-3" />
              <span>Export CSV</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
