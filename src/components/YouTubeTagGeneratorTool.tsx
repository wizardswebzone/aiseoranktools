import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Check, Copy, RefreshCw, Sparkles, Tags, X } from 'lucide-react';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';
import {
  normalizeYouTubeTags,
  YOUTUBE_TAG_MAX_CHARS,
  YOUTUBE_TAG_MAX_COUNT,
} from '../utils/aiToolsDeterministic';
import { getPageConfig } from '../seo/pages';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ResultsMetaBar } from './ResultsMetaBar';
import { ToolSeoSection } from './ToolSeoSection';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

function loadYouTubeTagsContent(pagePath: string) {
  if (pagePath === '/youtube-tag-generator-for-shorts') {
    return import('../content/preset-pages').then((m) => m.youtubeTagGeneratorShortsContent);
  }
  return import('../content/youtube-tag-generator').then((m) => m.youtubeTagGeneratorContent);
}

export interface YouTubeTagGeneratorToolProps {
  pagePath?: string;
  presetMode?: 'default' | 'shorts';
}

const TurnstilePrompt = lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);

const INITIAL_EXAMPLE_TAGS = [
  'sourdough bread recipe',
  'how to make sourdough',
  'sourdough for beginners',
  'easy sourdough recipe',
  'artisan bread baking',
  'sourdough starter guide',
  'crusty bread at home',
  'sourdough loaf tutorial',
  'overnight sourdough',
  'no knead sourdough',
  'sourdough baking tips',
  'homemade sourdough bread',
  'dutch oven sourdough',
  'sourdough stretch fold',
  'beginner bread recipe',
  'crispy sourdough crust',
  'active sourdough starter',
  'bread baking tutorial',
  'rustic country loaf',
  'sourdough hydration tips',
  'sourdough scoring guide',
  'baking bread at home',
  'sourdough crumb tips',
  'weekend baking project',
  'flour water salt yeast',
  'sourdough mistakes',
];

const SHORTS_EXAMPLE_TAGS = [
  'youtube shorts',
  'shorts',
  '30 second sourdough hack',
  'sourdough starter trick',
  'baking shorts',
  'quick bread recipe',
  'easy sourdough hack',
  'artisan bread short',
  'kitchen tips shorts',
  'home baking hacks',
  'how to bake sourdough',
  'sourdough for beginners',
  'crispy crust hack',
  'short recipe video',
  'bread baking shorts',
  'daily baking tips',
  'viral food shorts',
  'dutch oven bread tip',
  'fast bread tutorial',
  'baking essentials',
];

export const YouTubeTagGeneratorTool: React.FC<YouTubeTagGeneratorToolProps> = ({
  pagePath = '/youtube-tag-generator',
  presetMode = 'default',
}) => {
  const pageConfig = getPageConfig(pagePath) || getPageConfig('/youtube-tag-generator')!;
  const isShorts = presetMode === 'shorts';
  const [topic, setTopic] = useState(
    isShorts
      ? '30-Second Crispy Sourdough Bread Scoring Hack #Shorts'
      : 'How to Bake Crusty Sourdough Bread at Home for Beginners'
  );
  const [keywords, setKeywords] = useState(
    isShorts ? 'youtube shorts sourdough hack' : 'sourdough bread recipe'
  );
  const [rawTags, setRawTags] = useState<string[]>(
    isShorts ? SHORTS_EXAMPLE_TAGS : INITIAL_EXAMPLE_TAGS
  );
  const [source, setSource] = useState<'ai' | 'cache' | 'algorithmic'>('algorithmic');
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

  useEffect(() => {
    setIsExample(true);
    setErrorMsg(null);
    if (isShorts) {
      setTopic('30-Second Crispy Sourdough Bread Scoring Hack #Shorts');
      setKeywords('youtube shorts sourdough hack');
      setRawTags(SHORTS_EXAMPLE_TAGS);
    } else {
      setTopic('How to Bake Crusty Sourdough Bread at Home for Beginners');
      setKeywords('sourdough bread recipe');
      setRawTags(INITIAL_EXAMPLE_TAGS);
    }
  }, [pagePath, isShorts]);

  const normalized = useMemo(
    () => normalizeYouTubeTags(rawTags, YOUTUBE_TAG_MAX_COUNT, YOUTUBE_TAG_MAX_CHARS),
    [rawTags]
  );

  const runGenerate = async (regenerate = false, turnstileToken?: string) => {
    if (!topic.trim()) return;
    setErrorMsg(null);
    setTurnstileState(null);
    setIsLoading(true);
    setLiveStatus('Generating up to 30 targeted YouTube video tags…');
    setStreamPreview('');
    try {
      const data = await streamSsePost(
        '/api/ai/youtube-tags',
        {
          topic: topic.trim(),
          keywords: keywords.trim(),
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
      if (data && Array.isArray(data.tags)) {
        setRawTags(data.tags);
        setSource(data.source || 'ai');
        setDataSource(data.dataSource || 'AI estimate');
        setGeneratedAt(data.generatedAt || new Date().toISOString());
        setIsExample(false);
        trackToolUsed('youtube-tag-generator', regenerate ? 'regenerate' : 'generate');
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          pendingRegenerate: regenerate,
        });
      } else {
        const msg = err?.message || 'Failed to generate YouTube tags. Please try again.';
        setErrorMsg(msg);
        trackErrorShown('youtube-tag-generator', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus(undefined);
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setRawTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleCopyCommaSeparated = () => {
    if (!normalized.commaSeparated) return;
    navigator.clipboard.writeText(normalized.commaSeparated);
    trackResultCopied('youtube-tag-generator', 'comma-separated');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const pct = Math.min(100, Math.round((normalized.totalChars / YOUTUBE_TAG_MAX_CHARS) * 100));

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-[#FFE4E6] text-[#E11D48] dark:bg-[rgba(244,63,94,0.15)] dark:text-[#FB7185]">
              <Tags className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
                {pageConfig.h1}
              </h1>
              <p className="text-xs sm:text-sm text-text-muted mt-1 max-w-2xl">
                {pageConfig.intro}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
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
              onClick={handleCopyCommaSeparated}
              disabled={!normalized.commaSeparated}
              className="min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied Tags!' : 'Copy Comma-Separated'}</span>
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
            <label htmlFor="yt-tags-topic" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Video Title or Topic
            </label>
            <input
              id="yt-tags-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. How to edit short form videos fast"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="yt-tags-keyword" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Main Keyword (Optional)
            </label>
            <input
              id="yt-tags-keyword"
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="e.g. sourdough bread recipe"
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
              <span>{isLoading ? 'Generating...' : 'Generate Tags'}</span>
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
            'Extracting core video topic & viewer search intent…',
            'Generating up to 30 mixed broad & long-tail tags…',
            'Measuring comma-separated length under 500 chars…',
          ]}
        />
      ) : (
        <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 min-h-[380px]">
          {/* Live Character Budget Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-black text-text">
                Generated Video Tags ({normalized.tagCount}/{YOUTUBE_TAG_MAX_COUNT})
              </h2>
              {isExample && (
                <span className="text-[10px] bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                  Example result
                </span>
              )}
              {!isExample && source === 'cache' && (
                <span className="text-[10px] bg-surface-2 text-text font-bold px-2 py-0.5 rounded-full border border-border">
                  Cached (click Regenerate for fresh tags)
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span
                className={`text-xs font-black px-2.5 py-1 rounded-md border ${
                  normalized.totalChars < YOUTUBE_TAG_MAX_CHARS
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                }`}
              >
                {normalized.totalChars} / {YOUTUBE_TAG_MAX_CHARS} chars
              </span>
            </div>
          </div>

          <div className="w-full h-2 bg-surface-2 rounded-full overflow-hidden">
            <div
              className="h-full bg-rose-600 transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>

          {/* Clickable Tag Chips with Remove */}
          <div className="flex flex-wrap gap-2">
            {normalized.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-950 dark:text-rose-300 text-xs font-semibold"
              >
                <span>{tag}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  aria-label={`Remove tag ${tag}`}
                  className="text-rose-600 dark:text-rose-300 hover:text-rose-800 dark:hover:text-rose-100 rounded cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>

          {/* Ready-to-paste Comma-Separated Box */}
          <div className="space-y-1.5">
            <label htmlFor="yt-tags-output" className="block text-xs font-bold text-text uppercase tracking-wider">
              Comma-Separated Output (Ready for YouTube Studio)
            </label>
            <textarea
              id="yt-tags-output"
              readOnly
              rows={3}
              value={normalized.commaSeparated}
              className="w-full p-3 text-xs font-mono text-text bg-surface-2 border border-border rounded-xl focus:outline-none"
            />
          </div>

          <ResultsMetaBar
            dataSource={dataSource as any}
            country="Global"
            generatedAt={generatedAt}
            isExample={isExample}
            onCopy={handleCopyCommaSeparated}
            copied={copied}
            copyLabel="Copy Comma-Separated"
          />
        </div>
      )}

      <ToolSeoSection
        contentLoader={() => loadYouTubeTagsContent(pagePath)}
      />
    </div>
  );
};
