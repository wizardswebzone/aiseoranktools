import React, { Suspense, lazy, useMemo, useState } from 'react';
import { Check, Copy, RefreshCw, Sparkles, Video } from 'lucide-react';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';
import { measureYouTubeDescription } from '../utils/aiToolsDeterministic';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ResultsMetaBar } from './ResultsMetaBar';
import { ToolSeoSection } from './ToolSeoSection';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

const TurnstilePrompt = lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);

const INITIAL_DESCRIPTION = [
  'Ready to upgrade your home coffee bar without spending thousands on commercial gear?',
  '',
  'In this beginner espresso tutorial, we walk step by step through bean grind calibration, extraction timing, puck prep, and milk steaming techniques so you can pull balanced shots every morning.',
  '',
  'TIMESTAMPS / CHAPTERS:',
  '00:00 - Why Most Home Espresso Tastes Sour or Bitter',
  '01:25 - Essential Grinder & Scale Setup',
  '03:40 - Step-by-Step Dial-In Formula (1:2 Ratio)',
  '06:15 - WDT Distribution & Consistent Tamping',
  '08:50 - Silky Microfoam Milk Steaming Guide',
  '',
  'HELPFUL LINKS & RESOURCES:',
  '• Free Espresso Dial-In Printable Chart: [Insert Resource Link]',
  '• Coffee Gear & Grinder Checklist: [Insert Affiliate / Gear Link]',
  '• Subscribe for Weekly Coffee Tutorials: [Insert Channel Link]',
  '',
  '#HomeEspresso #CoffeeTutorial #BaristaTips #EspressoGuide',
].join('\n');

export const YouTubeDescriptionGeneratorTool: React.FC = () => {
  const [title, setTitle] = useState('How to Dial In Home Espresso Step by Step (Beginner Guide)');
  const [topic, setTopic] = useState('Grind size calibration, 1:2 brew ratios, puck prep, and steaming milk');
  const [keyword, setKeyword] = useState('home espresso guide');
  const [chaptersCount, setChaptersCount] = useState(5);
  const [descriptionText, setDescriptionText] = useState(INITIAL_DESCRIPTION);
  const [dataSource, setDataSource] = useState('AI estimate');
  const [generatedAt, setGeneratedAt] = useState('2026-11-10T12:00:00.000Z');
  const [isExample, setIsExample] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string | undefined>(undefined);
  const [streamPreview, setStreamPreview] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
    pendingRegenerate: boolean;
  } | null>(null);

  const metrics = useMemo(() => measureYouTubeDescription(descriptionText), [descriptionText]);

  const runGenerate = async (regenerate = false, turnstileToken?: string) => {
    if (!title.trim()) return;
    setErrorMsg(null);
    setTurnstileState(null);
    setIsLoading(true);
    setLiveStatus('Writing YouTube description with chapters & hashtags…');
    setStreamPreview('');
    try {
      const data = await streamSsePost(
        '/api/ai/youtube-description',
        {
          title: title.trim(),
          topic: topic.trim(),
          keyword: keyword.trim(),
          chaptersCount,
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
      if (data && typeof data.description === 'string') {
        setDescriptionText(data.description);
        setDataSource(data.dataSource || 'AI estimate');
        setGeneratedAt(data.generatedAt || new Date().toISOString());
        setIsExample(false);
        trackToolUsed('youtube-description-generator', regenerate ? 'regenerate' : 'generate');
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          pendingRegenerate: regenerate,
        });
      } else {
        const msg = err?.message || 'Failed to generate YouTube description. Please try again.';
        setErrorMsg(msg);
        trackErrorShown('youtube-description-generator', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus(undefined);
    }
  };

  const handleCopyDescription = () => {
    if (!metrics.description) return;
    navigator.clipboard.writeText(metrics.description);
    trackResultCopied('youtube-description-generator', 'full-description');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-[#FFE4E6] text-[#E11D48] dark:bg-[rgba(244,63,94,0.15)] dark:text-[#FB7185]">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
                YouTube Video Description Generator
              </h1>
              <p className="text-xs sm:text-sm text-text-muted mt-1 max-w-2xl">
                Build a structured YouTube description featuring an engaging hook, concise video summary, formatted timestamp chapters, resource link placeholders, and hashtags.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => runGenerate(true)}
              disabled={isLoading || !title.trim()}
              className="min-h-[44px] px-3.5 py-2 text-xs font-bold text-text bg-surface-2 hover:bg-surface-2 disabled:opacity-50 rounded-lg border border-border transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Regenerate</span>
            </button>
            <button
              type="button"
              onClick={handleCopyDescription}
              className="min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy Description'}</span>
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
          <div className="md:col-span-5">
            <label htmlFor="yt-desc-title" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Video Title
            </label>
            <input
              id="yt-desc-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. How to Dial In Home Espresso"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 bg-surface"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="yt-desc-keyword" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Main Keyword
            </label>
            <input
              id="yt-desc-keyword"
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="e.g. home espresso guide"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 bg-surface"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="yt-desc-chapters" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Chapters
            </label>
            <select
              id="yt-desc-chapters"
              value={chaptersCount}
              onChange={(e) => setChaptersCount(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 py-2 text-xs font-bold border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 bg-surface"
            >
              {[3, 4, 5, 6, 7, 8, 10].map((n) => (
                <option key={n} value={n}>
                  {n} Timestamps
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={isLoading || !title.trim()}
              className="w-full min-h-[44px] px-4 py-2 text-xs font-black text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isLoading ? 'Writing...' : 'Generate'}</span>
            </button>
          </div>

          <div className="md:col-span-12">
            <label htmlFor="yt-desc-topic" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Key Takeaways / Covered Sections (Optional)
            </label>
            <input
              id="yt-desc-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="List tools covered, main tutorial sections, or offers..."
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-medium border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 bg-surface"
            />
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
            'Writing an above-the-fold keyword opening hook…',
            'Formatting 00:00 YouTube timestamp chapters…',
            'Adding resource link blocks and discovery hashtags…',
          ]}
        />
      ) : (
        <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4 min-h-[420px]">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-black text-text">Editable Video Description</h2>
              {isExample && (
                <span className="text-[10px] bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                  Example result
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="px-2.5 py-1 rounded bg-surface-2 text-text border border-border">
                {metrics.characters} / 5,000 chars
              </span>
              <span className="px-2.5 py-1 rounded bg-surface-2 text-text border border-border">
                {metrics.words} words
              </span>
              <span className="px-2.5 py-1 rounded bg-surface-2 text-text border border-border">
                {metrics.lines} lines
              </span>
              <span className="px-2.5 py-1 rounded bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                {metrics.hashtagCount} hashtags
              </span>
            </div>
          </div>

          <textarea
            aria-label="Generated YouTube video description"
            rows={15}
            value={descriptionText}
            onChange={(e) => setDescriptionText(e.target.value)}
            className="w-full p-4 text-xs sm:text-sm font-mono leading-relaxed text-text bg-surface-2 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
          />

          <ResultsMetaBar
            dataSource={dataSource as any}
            country="Global"
            generatedAt={generatedAt}
            isExample={isExample}
            onCopy={handleCopyDescription}
            copied={copied}
            copyLabel="Copy Description"
          />
        </div>
      )}

      <ToolSeoSection
        contentLoader={() =>
          import('../content/youtube-description-generator').then(
            (m) => m.youtubeDescriptionGeneratorContent
          )
        }
      />
    </div>
  );
};
