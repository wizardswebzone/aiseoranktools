import React, { useState } from 'react';
import { ShieldCheck, Sparkles, Copy, Check, Download } from 'lucide-react';
import { ToolSeoContent } from '../content/types';
import { ToolSeoSection } from './ToolSeoSection';
import { trackResultCopied } from '../utils/analytics';

export type ToolProcessingMode = 'browser' | 'ai-server';

export interface ToolLayoutProps {
  toolSlug: string;
  h1: string;
  intro: string;
  processingMode?: ToolProcessingMode;
  privacyNoticeText?: string;
  children: React.ReactNode;
  results?: React.ReactNode;
  resultsTitle?: string;
  minResultsHeightClass?: string;
  copyText?: string;
  copyButtonLabel?: string;
  onDownload?: () => void;
  downloadButtonLabel?: string;
  seoContent?: ToolSeoContent;
  seoContentLoader?: () => Promise<ToolSeoContent>;
}

export const ToolLayout: React.FC<ToolLayoutProps> = ({
  toolSlug,
  h1,
  intro,
  processingMode = 'browser',
  privacyNoticeText,
  children,
  results,
  resultsTitle = 'Results',
  minResultsHeightClass = 'min-h-[220px]',
  copyText,
  copyButtonLabel = 'Copy Output',
  onDownload,
  downloadButtonLabel = 'Download',
  seoContent,
  seoContentLoader,
}) => {
  const [copied, setCopied] = useState(false);

  const resolvedPrivacyNotice =
    privacyNoticeText ||
    (processingMode === 'browser'
      ? 'Processed in your browser, never uploaded.'
      : 'Sent securely to our server to generate the result, not stored.');

  const handleCopy = async () => {
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      trackResultCopied(toolSlug, 'tool_layout_copy');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback if clipboard API unavailable
    }
  };

  return (
    <div className="space-y-6">
      {/* Header: H1 + One-Line Intro + Privacy Notice */}
      <header className="space-y-2.5">
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">{h1}</h1>
        <p className="text-sm sm:text-base text-text-muted max-w-3xl leading-relaxed">{intro}</p>
        <div
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border ${
            processingMode === 'browser'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
              : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
          }`}
        >
          {processingMode === 'browser' ? (
            <ShieldCheck className="w-4 h-4 shrink-0" />
          ) : (
            <Sparkles className="w-4 h-4 shrink-0" />
          )}
          <span>{resolvedPrivacyNotice}</span>
        </div>
      </header>

      {/* Interactive Tool Workspace */}
      <div className="bg-surface rounded-2xl border border-border p-4 sm:p-6 shadow-xs space-y-5">
        {children}

        {/* Optional Standardized Results Area with Copy / Download Bar */}
        {results !== undefined && (
          <div
            className={`pt-5 border-t border-border space-y-3 ${minResultsHeightClass}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-text">{resultsTitle}</h2>
              {(copyText || onDownload) && (
                <div className="flex flex-wrap items-center gap-2">
                  {copyText !== undefined && (
                    <button
                      type="button"
                      disabled={!copyText}
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface-2 hover:bg-border text-text disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-success" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{copyButtonLabel}</span>
                        </>
                      )}
                    </button>
                  )}
                  {onDownload && (
                    <button
                      type="button"
                      onClick={onDownload}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-primary hover:bg-primary-hover text-white transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{downloadButtonLabel}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
            {results}
          </div>
        )}
      </div>

      {/* 700+ Word Editorial Guide & FAQ Section */}
      {(seoContent || seoContentLoader) && (
        <ToolSeoSection
          content={seoContent}
          contentLoader={seoContentLoader}
          ariaLabel={`${h1} Guide & Documentation`}
        />
      )}
    </div>
  );
};
