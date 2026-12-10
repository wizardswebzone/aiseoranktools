import React, { Suspense, lazy, useMemo, useState } from 'react';
import { Check, Copy, Hash, RefreshCw, Sparkles, X } from 'lucide-react';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';
import {
  normalizeYouTubeHashtags,
  YOUTUBE_HASHTAG_MAX_COUNT,
} from '../utils/aiToolsDeterministic';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ResultsMetaBar } from './ResultsMetaBar';
import { ToolSeoSection } from './ToolSeoSection';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

const TurnstilePrompt = lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);

const INITIAL_EXAMPLE_HASHTAGS = [
  '#PortraitPhotography',
  '#PhotographyTips',
  '#NaturalLightPortrait',
  '#CameraSettings',
  '#BeginnerPhotography',
  '#PortraitTutorial',
  '#OutdoorPortraits',
  '#PhotographyWorkflow',
  '#LensSelection',
  '#CompositionTips',
  '#CreativePhotography',
  '#LightingTips',
  '#DSLRPhotography',
  '#MirrorlessCamera',
  '#PhotoEditingTips',
];

export const YouTubeHashtagGeneratorTool: React.FC = () => {
  const [topic, setTopic] = useState('Natural light outdoor portrait photography tutorial for beginners');
  const [niche, setNiche] = useState('Photography & Filmmaking');
  const [rawHashtags, setRawHashtags] = useState<string[]>(INITIAL_EXAMPLE_HASHTAGS);
  const [dataSource, setDataSource] = useState('AI estimate');
  const [generatedAt, setGeneratedAt] = useState('2026-11-10T12:00:00.000Z');
  const [isExample, setIsExample] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string | undefined>(undefined);
  const [streamPreview, setStreamPreview] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedMode, setCopiedMode] = useState<'space' | 'lines' | null>(null);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
    pendingRegenerate: boolean;
  } | null>(null);

  const normalized = useMemo(
    () => normalizeYouTubeHashtags(rawHashtags, YOUTUBE_HASHTAG_MAX_COUNT),
    [rawHashtags]
  );

  const runGenerate = async (regenerate = false, turnstileToken?: string) => {
    if (!topic.trim()) return;
    setErrorMsg(null);
    setTurnstileState(null);
    setIsLoading(true);
    setLiveStatus('Generating 15 YouTube discovery hashtags…');
    setStreamPreview('');
    try {
      const data = await streamSsePost(
        '/api/ai/youtube-hashtags',
        {
          topic: topic.trim(),
          niche: niche.trim(),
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
      if (data && Array.isArray(data.hashtags)) {
        setRawHashtags(data.hashtags);
        setDataSource(data.dataSource || 'AI estimate');
        setGeneratedAt(data.generatedAt || new Date().toISOString());
        setIsExample(false);
        trackToolUsed('youtube-hashtag-generator', regenerate ? 'regenerate' : 'generate');
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          pendingRegenerate: regenerate,
        });
      } else {
        const msg = err?.message || 'Failed to generate YouTube hashtags. Please try again.';
        setErrorMsg(msg);
        trackErrorShown('youtube-hashtag-generator', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus(undefined);
    }
  };

  const handleCopy = (mode: 'space' | 'lines') => {
    const text = mode === 'space' ? normalized.spaceSeparated : normalized.newlineSeparated;
    if (!text) return;
    navigator.clipboard.writeText(text);
    trackResultCopied('youtube-hashtag-generator', mode);
    setCopiedMode(mode);
    setTimeout(() => setCopiedMode(null), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-[#FFE4E6] text-[#E11D48] dark:bg-[rgba(244,63,94,0.15)] dark:text-[#FB7185]">
              <Hash className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
                YouTube Hashtag Generator
              </h1>
              <p className="text-xs sm:text-sm text-text-muted mt-1 max-w-2xl">
                Generate 15 relevant #hashtags formatted cleanly for YouTube video descriptions and Shorts discovery.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => runGenerate(true)}
              disabled={isLoading || !topic.trim()}
              className="min-h-[44px] px-3.5 py-2 text-xs font-bold text-text bg-surface-2 hover:bg-surface-2 disabled:opacity-50 rounded-lg border border-border transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Regenerate</span>
            </button>
            <button
              type="button"
              onClick={() => handleCopy('lines')}
              className="min-h-[44px] px-3.5 py-2 text-xs font-bold text-text bg-surface-2 hover:bg-surface-2 rounded-lg border border-border transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              {copiedMode === 'lines' ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedMode === 'lines' ? 'Copied Lines!' : 'Copy Line-by-Line'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleCopy('space')}
              className="min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              {copiedMode === 'space' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedMode === 'space' ? 'Copied!' : 'Copy All #Hashtags'}</span>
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
            <label htmlFor="yt-hash-topic" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Video Topic or Title
            </label>
            <input
              id="yt-hash-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Beginner guitar chord progressions tutorial"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="yt-hash-niche" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Channel Niche (Optional)
            </label>
            <input
              id="yt-hash-niche"
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="e.g. Photography, Cooking, Tech"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
            />
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={isLoading || !topic.trim()}
              className="w-full min-h-[44px] px-4 py-2 text-xs font-black text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isLoading ? 'Generating...' : 'Generate 15'}</span>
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
            'Identifying broad & niche YouTube topic hashtags…',
            'Formatting CamelCase hashtags without invalid spaces…',
            'Finalizing 15 deduplicated discovery hashtags…',
          ]}
        />
      ) : (
        <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 min-h-[340px]">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border flex-wrap">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-black text-text">
                YouTube Discovery Hashtags ({normalized.count}/{YOUTUBE_HASHTAG_MAX_COUNT})
              </h2>
              {isExample && (
                <span className="text-[10px] bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                  Example result
                </span>
              )}
            </div>
            <span className="text-xs font-semibold text-text-muted">
              YouTube shows your first 3 hashtags above the video title
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {normalized.hashtags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-950 dark:text-rose-300 text-xs font-bold"
              >
                <span>{tag}</span>
                <button
                  type="button"
                  onClick={() => setRawHashtags((prev) => prev.filter((item) => item !== tag))}
                  aria-label={`Remove ${tag}`}
                  className="text-rose-600 dark:text-rose-300 hover:text-rose-800 dark:hover:text-rose-100 rounded cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>

          <textarea
            readOnly
            rows={2}
            aria-label="Space separated YouTube hashtags"
            value={normalized.spaceSeparated}
            className="w-full p-3 text-xs font-mono text-text bg-surface-2 border border-border rounded-xl focus:outline-none"
          />

          <ResultsMetaBar
            dataSource={dataSource as any}
            country="Global"
            generatedAt={generatedAt}
            isExample={isExample}
            onCopy={() => handleCopy('space')}
            copied={copiedMode === 'space'}
            copyLabel="Copy Space-Separated"
          />
        </div>
      )}

      <ToolSeoSection
        contentLoader={() =>
          import('../content/youtube-hashtag-generator').then(
            (m) => m.youtubeHashtagGeneratorContent
          )
        }
      />
    </div>
  );
};
