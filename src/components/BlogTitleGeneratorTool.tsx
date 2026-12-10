import React, { useMemo, useState } from 'react';
import { Check, Copy, PenLine, RefreshCw, Sparkles } from 'lucide-react';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';
import {
  BlogTitleItem,
  BlogTitleStyle,
  enforceBlogTitles,
} from '../utils/aiToolsDeterministic';
import { downloadCsvFile, generateSlug, SERP_TITLE_MAX_PX } from '../utils/seoDeterministic';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ResultsMetaBar } from './ResultsMetaBar';
import { ToolSeoSection } from './ToolSeoSection';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

const TurnstilePrompt = React.lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);

const INITIAL_BLOG_TITLES: BlogTitleItem[] = enforceBlogTitles([
  { title: 'How to Build an Email Welcome Sequence That Converts', style: 'how-to' },
  { title: 'How to Automate Onboarding Emails Without Sounding Robotic', style: 'how-to' },
  { title: 'How to Clean Your Email List and Improve Deliverability', style: 'how-to' },
  { title: '9 Email Marketing Automation Workflows Every SaaS Needs', style: 'list' },
  { title: '7 High-Converting Subject Line Formulas Tested in 2026', style: 'list' },
  { title: '11 Email Segmentation Ideas to Lift Open Rates Fast', style: 'list' },
  { title: 'What Is Drip Email Marketing and When Should You Use It?', style: 'question' },
  { title: 'Why Do Welcome Emails Outperform Weekly Newsletters?', style: 'question' },
  { title: 'Plain-Text vs HTML Newsletters: Which Drives More Replies?', style: 'comparison' },
  { title: 'Double Opt-In vs Single Opt-In: List Quality Compared', style: 'comparison' },
]);

const STYLE_LABELS: Record<'all' | BlogTitleStyle, string> = {
  all: 'All Styles',
  'how-to': 'How-To',
  list: 'Listicle',
  question: 'Question',
  comparison: 'Comparison',
};

const STYLE_BADGE_CLASSES: Record<BlogTitleStyle, string> = {
  'how-to': 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
  list: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  question: 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  comparison: 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800',
};

export const BlogTitleGeneratorTool: React.FC = () => {
  const [topic, setTopic] = useState('Email marketing welcome sequences and list deliverability');
  const [keyword, setKeyword] = useState('email marketing');
  const [audience, setAudience] = useState('SaaS & content marketers');
  const [titles, setTitles] = useState<BlogTitleItem[]>(INITIAL_BLOG_TITLES);
  const [activeStyle, setActiveStyle] = useState<'all' | BlogTitleStyle>('all');
  const [dataSource, setDataSource] = useState('AI estimate');
  const [generatedAt, setGeneratedAt] = useState('2026-11-10T12:00:00.000Z');
  const [isExample, setIsExample] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');
  const [streamPreview, setStreamPreview] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | 'all' | null>(null);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
    pendingRegenerate: boolean;
  } | null>(null);

  const filteredTitles = useMemo(
    () => (activeStyle === 'all' ? titles : titles.filter((t) => t.style === activeStyle)),
    [titles, activeStyle]
  );

  const runGenerate = async (regenerate = false, turnstileToken?: string) => {
    if (!topic.trim()) return;
    setErrorMsg(null);
    setTurnstileState(null);
    setLiveStatus('Streaming blog headline variations...');
    setStreamPreview('');
    setIsLoading(true);
    try {
      const data = await streamSsePost<any>(
        '/api/ai/blog-titles',
        {
          topic: topic.trim(),
          keyword: keyword.trim(),
          audience: audience.trim(),
          regenerate,
        },
        {
          turnstileToken,
          onStatus: (msg) => {
            if (msg) setLiveStatus(msg);
          },
          onChunk: (_delta, partialText) => {
            if (partialText) setStreamPreview(partialText.slice(-260));
          },
        }
      );
      if (data && Array.isArray(data.titles)) {
        setTitles(data.titles);
        setDataSource(data.dataSource || 'AI estimate');
        setGeneratedAt(data.generatedAt || new Date().toISOString());
        setIsExample(false);
        setActiveStyle('all');
        trackToolUsed('blog-title-generator', regenerate ? 'regenerate' : 'generate');
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          pendingRegenerate: regenerate,
        });
      } else {
        const msg = err?.message || 'Failed to generate blog titles. Please try again.';
        setErrorMsg(msg);
        trackErrorShown('blog-title-generator', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus('');
      setStreamPreview('');
    }
  };

  const handleCopyOne = (idx: number, title: string) => {
    navigator.clipboard.writeText(title);
    trackResultCopied('blog-title-generator', 'single-title');
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1800);
  };

  const handleCopyAll = () => {
    const text = filteredTitles.map((t) => t.title).join('\n');
    navigator.clipboard.writeText(text);
    trackResultCopied('blog-title-generator', 'all-titles');
    setCopiedIdx('all');
    setTimeout(() => setCopiedIdx(null), 1800);
  };

  const handleExportCsv = () => {
    const headers = ['Title', 'Style', 'Characters', 'Desktop Pixels (Arial 20px)'];
    const rows = titles.map((t) => [t.title, t.style, t.characters, t.pixels]);
    downloadCsvFile(
      `blog-titles-${generateSlug(keyword || topic) || 'ideas'}.csv`,
      headers,
      rows,
      'blog-title-generator'
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-[#FEF3C7] text-[#D97706] dark:bg-[rgba(245,158,11,0.22)] dark:text-[#FBBF24]">
              <PenLine className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
                AI Blog Title &amp; Headline Generator
              </h1>
              <p className="text-xs sm:text-sm text-text-muted mt-1 max-w-2xl">
                Draft 10 compelling blog post headlines across how-to, listicle, question, and comparison styles with measured character counts and SERP pixel widths.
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
              onClick={handleCopyAll}
              className="min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-amber-700 hover:bg-amber-800 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              {copiedIdx === 'all' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedIdx === 'all' ? 'Copied All!' : 'Copy Titles'}</span>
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
            <label htmlFor="blog-title-topic" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Article Topic
            </label>
            <input
              id="blog-title-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Technical SEO site migration checklist"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="blog-title-keyword" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Target Keyword (Optional)
            </label>
            <input
              id="blog-title-keyword"
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="e.g. email marketing"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="blog-title-audience" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Audience
            </label>
            <input
              id="blog-title-audience"
              type="text"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="e.g. Beginners"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
            />
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={isLoading || !topic.trim()}
              className="w-full min-h-[44px] px-4 py-2 text-xs font-black text-white bg-amber-700 hover:bg-amber-800 disabled:opacity-50 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isLoading ? 'Drafting...' : 'Generate 10'}</span>
            </button>
          </div>
        </form>

        {turnstileState && (
          <React.Suspense fallback={null}>
            <TurnstilePrompt
              siteKey={turnstileState.siteKey}
              message={turnstileState.message}
              onVerified={(token) => runGenerate(turnstileState.pendingRegenerate, token)}
              onDismiss={() => setTurnstileState(null)}
            />
          </React.Suspense>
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
          liveStatus={liveStatus || undefined}
          streamPreview={streamPreview || undefined}
          steps={[
            'Generating how-to, list, question, and comparison headlines…',
            'Measuring character counts and Google SERP pixel widths…',
            'Formatting headline options for copy and CSV export…',
          ]}
        />
      ) : (
        <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4 min-h-[420px]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-black text-text">
                Headline Variations ({filteredTitles.length})
              </h2>
              {isExample && (
                <span className="text-[10px] bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                  Example result
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['all', 'how-to', 'list', 'question', 'comparison'] as const).map((styleKey) => (
                <button
                  key={styleKey}
                  type="button"
                  onClick={() => setActiveStyle(styleKey)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    activeStyle === styleKey
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface-2 text-text border-border hover:bg-surface'
                  }`}
                >
                  {STYLE_LABELS[styleKey]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredTitles.map((item, idx) => (
              <div
                key={`${idx}-${item.title}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-surface-2 border border-border"
              >
                <div className="space-y-1.5">
                  <p className="text-sm font-bold text-text">{item.title}</p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span
                      className={`font-bold px-2 py-0.5 rounded border uppercase tracking-wide ${
                        STYLE_BADGE_CLASSES[item.style]
                      }`}
                    >
                      {STYLE_LABELS[item.style]}
                    </span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded border ${
                        item.characters <= 60
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                          : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                      }`}
                    >
                      {item.characters} chars
                    </span>
                    <span
                      className={`font-semibold px-2 py-0.5 rounded border ${
                        item.pixels <= SERP_TITLE_MAX_PX
                          ? 'bg-surface text-text border-border'
                          : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                      }`}
                    >
                      {item.pixels}px / {SERP_TITLE_MAX_PX}px SERP
                    </span>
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
            copyLabel="Copy Filtered Titles"
            onExportCsv={handleExportCsv}
          />
        </div>
      )}

      <ToolSeoSection
        contentLoader={() =>
          import('../content/blog-title-generator').then((m) => m.blogTitleGeneratorContent)
        }
      />
    </div>
  );
};
