import React, { Suspense, lazy, useState } from 'react';
import { Check, Copy, RefreshCw, Sparkles, Youtube } from 'lucide-react';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';
import { enforceYouTubeTitles, YouTubeTitleItem } from '../utils/aiToolsDeterministic';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ResultsMetaBar } from './ResultsMetaBar';
import { ToolSeoSection } from './ToolSeoSection';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

const TurnstilePrompt = lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);

const INITIAL_EXAMPLE_TITLES: YouTubeTitleItem[] = enforceYouTubeTitles(
  [
    'Notion Setup for Beginners: Clean Workspace in 15 Minutes',
    'Notion Setup Guide: Stop Overcomplicating Your Dashboard',
    'How to Build a Notion Setup That Actually Sticks Daily',
    'Notion Setup vs Obsidian: Which System Fits Busy Teams?',
    '5 Notion Setup Mistakes That Slow Down Your Workflow',
    'Notion Setup Walkthrough: Projects, Tasks & Quick Notes',
    'My Minimalist Notion Setup for Solo Creators (2026)',
    'Notion Setup Checklist: 7 Pages Every Workspace Needs',
    'Notion Setup Tutorial: Automate Recurring Tasks Fast',
    'Simple Notion Setup for Students & Freelancers',
  ],
  'notion setup'
).items;

export const YouTubeTitleGeneratorTool: React.FC = () => {
  const [topic, setTopic] = useState('Minimalist Notion workspace tutorial for organizing daily tasks');
  const [keyword, setKeyword] = useState('notion setup');
  const [titles, setTitles] = useState<YouTubeTitleItem[]>(INITIAL_EXAMPLE_TITLES);
  const [dataSource, setDataSource] = useState('AI estimate');
  const [generatedAt, setGeneratedAt] = useState('2026-11-10T12:00:00.000Z');
  const [isExample, setIsExample] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string | undefined>(undefined);
  const [streamPreview, setStreamPreview] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | 'all' | null>(null);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
    pendingRegenerate: boolean;
  } | null>(null);

  const runGenerate = async (regenerate = false, turnstileToken?: string) => {
    if (!topic.trim() || !keyword.trim()) return;
    setErrorMsg(null);
    setTurnstileState(null);
    setIsLoading(true);
    setLiveStatus('Crafting 10 click-worthy YouTube titles under 70 characters…');
    setStreamPreview('');
    try {
      const data = await streamSsePost(
        '/api/ai/youtube-titles',
        {
          topic: topic.trim(),
          keyword: keyword.trim(),
          regenerate,
        },
        {
          turnstileToken,
          onStatus: (msg) => setLiveStatus(msg),
          onChunk: (_delta, partial) => {
            if (partial) setStreamPreview(partial.slice(-360));
          },
        }
      );
      if (data && Array.isArray(data.titles)) {
        setTitles(data.titles);
        setDataSource(data.dataSource || 'AI estimate');
        setGeneratedAt(data.generatedAt || new Date().toISOString());
        setIsExample(false);
        trackToolUsed('youtube-title-generator', regenerate ? 'regenerate' : 'generate');
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          pendingRegenerate: regenerate,
        });
      } else {
        const msg = err?.message || 'Failed to generate YouTube titles. Please try again.';
        setErrorMsg(msg);
        trackErrorShown('youtube-title-generator', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus(undefined);
    }
  };

  const handleCopyOne = (idx: number, text: string) => {
    navigator.clipboard.writeText(text);
    trackResultCopied('youtube-title-generator', 'single-title');
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1800);
  };

  const handleCopyAll = () => {
    const joined = titles.map((t) => t.title).join('\n');
    navigator.clipboard.writeText(joined);
    trackResultCopied('youtube-title-generator', 'all-titles');
    setCopiedIdx('all');
    setTimeout(() => setCopiedIdx(null), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-[#FFE4E6] text-[#E11D48] dark:bg-[rgba(244,63,94,0.15)] dark:text-[#FB7185]">
              <Youtube className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
                YouTube Title Generator (&lt;70 Characters)
              </h1>
              <p className="text-xs sm:text-sm text-text-muted mt-1 max-w-2xl">
                Generate 10 high-click YouTube video titles strictly kept under 70 characters with your main keyword placed near the start.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => runGenerate(true)}
              disabled={isLoading || !topic.trim() || !keyword.trim()}
              className="min-h-[44px] px-3.5 py-2 text-xs font-bold text-text bg-surface-2 hover:bg-surface-2 disabled:opacity-50 rounded-lg border border-border transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Regenerate</span>
            </button>
            <button
              type="button"
              onClick={handleCopyAll}
              className="min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              {copiedIdx === 'all' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedIdx === 'all' ? 'Copied All!' : 'Copy All 10'}</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runGenerate(false);
          }}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3 border-t border-border"
        >
          <div className="md:col-span-6">
            <label htmlFor="yt-title-topic" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Video Topic / Summary
            </label>
            <input
              id="yt-title-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Budget desk setup upgrade with ergonomic monitor arm"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 bg-surface"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="yt-title-keyword" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Main Keyword
            </label>
            <input
              id="yt-title-keyword"
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="e.g. notion setup"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 bg-surface"
            />
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={isLoading || !topic.trim() || !keyword.trim()}
              className="w-full min-h-[44px] px-4 py-2 text-xs font-black text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isLoading ? 'Writing...' : 'Generate Titles'}</span>
            </button>
          </div>
        </form>

        {turnstileState && (
          <Suspense fallback={null}>
            <TurnstilePrompt
              siteKey={turnstileState.siteKey}
              message={turnstileState.message}
              onVerified={(token) => runGenerate(turnstileState.pendingRegenerate, token)}
              onDismiss={() => setTurnstileState(null)}
            />
          </Suspense>
        )}

        {errorMsg && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg text-rose-800 dark:text-rose-300 text-xs flex items-center justify-between gap-2">
            <span className="font-medium">{errorMsg}</span>
            <button
              type="button"
              onClick={() => runGenerate(false)}
              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded font-bold text-xs shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {isLoading ? (
        <LoadingSkeleton
          liveStatus={liveStatus}
          streamPreview={streamPreview}
          steps={[
            'Placing main keyword in opening 25 characters…',
            'Drafting 10 diverse YouTube title angles…',
            'Verifying every title fits under 70 characters…',
          ]}
        />
      ) : (
        <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4 min-h-[420px]">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border flex-wrap">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-black text-text">
                10 Title Variations (Measured Character Limits)
              </h2>
              {isExample && (
                <span className="text-[10px] bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                  Example result
                </span>
              )}
            </div>
            <span className="text-xs font-semibold text-text-muted">Target limit: &lt; 70 characters</span>
          </div>

          <div className="space-y-2.5">
            {titles.map((item, idx) => (
              <div
                key={`${idx}-${item.title}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-surface-2 border border-border"
              >
                <div className="space-y-1">
                  <p className="text-sm font-bold text-text">{item.title}</p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span
                      className={`font-bold px-2 py-0.5 rounded border ${
                        item.characters < 70
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                          : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                      }`}
                    >
                      {item.characters} / 69 chars
                    </span>
                    {item.keywordNearStart && (
                      <span className="font-semibold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                        Keyword near start
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyOne(idx, item.title)}
                  className="min-h-[38px] px-3 py-1.5 text-xs font-bold bg-surface hover:bg-surface-2 text-text border border-border rounded-lg flex items-center gap-1.5 shrink-0 cursor-pointer self-start sm:self-center"
                >
                  {copiedIdx === idx ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedIdx === idx ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            ))}
          </div>

          <ResultsMetaBar
            dataSource={dataSource as any}
            country="Global"
            generatedAt={generatedAt}
            isExample={isExample}
            onCopy={handleCopyAll}
            copied={copiedIdx === 'all'}
            copyLabel="Copy All Titles"
          />
        </div>
      )}

      <ToolSeoSection
        contentLoader={() =>
          import('../content/youtube-title-generator').then(
            (m) => m.youtubeTitleGeneratorContent
          )
        }
      />
    </div>
  );
};
