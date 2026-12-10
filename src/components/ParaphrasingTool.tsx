import React, { Suspense, lazy, useMemo, useState } from 'react';
import { AlertCircle, RefreshCw, Repeat2 } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ResultsMetaBar } from './ResultsMetaBar';
import { getPageConfig } from '../seo/pages';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';
import { downloadBlob } from '../utils/imageTools';
import { TextMetrics, measureTextMetrics } from '../utils/aiWritingDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

const TurnstilePrompt = lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);

type ParaphraseMode = 'Standard' | 'Fluency' | 'Formal' | 'Simple' | 'Creative' | 'Concise';
type SynonymIntensity = 'Conservative' | 'Balanced' | 'Expressive';

interface ParaphraseApiResult {
  paraphrasedText: string;
  alternateVersion: string;
  keyChanges: string[];
  originalMetrics: TextMetrics;
  rewrittenMetrics: TextMetrics;
  dataSource?: string;
  generatedAt?: string;
}

const EXAMPLE_INPUT =
  'Because product documentation frequently evolves faster than quarterly training slides, keeping troubleshooting steps inside searchable web articles reduces repetitive support tickets and improves self-service resolution rates.';

const EXAMPLE_PRIMARY =
  'Product manuals change much more quickly than slide decks, so publishing troubleshooting guides as searchable help articles cuts down on repeat support requests and helps users solve issues on their own.';

const EXAMPLE_ALTERNATE =
  'Hosting step-by-step troubleshooting articles in a searchable knowledge base keeps pace with product updates far better than quarterly training decks—trimming support volume while lifting customer self-service completion.';

const EXAMPLE_RESULT: ParaphraseApiResult = {
  paraphrasedText: EXAMPLE_PRIMARY,
  alternateVersion: EXAMPLE_ALTERNATE,
  keyChanges: [
    'Opened with a concrete cause-and-effect clause instead of a long subordinate opener.',
    'Swapped dense nominal phrasing ("self-service resolution rates") for natural active verbs.',
    'Provided a second tighter variation emphasizing knowledge-base freshness.',
  ],
  originalMetrics: measureTextMetrics(EXAMPLE_INPUT),
  rewrittenMetrics: measureTextMetrics(EXAMPLE_PRIMARY),
  dataSource: 'AI estimate',
  generatedAt: '2026-11-18T14:00:00.000Z',
};

const MODES: ParaphraseMode[] = ['Standard', 'Fluency', 'Formal', 'Simple', 'Creative', 'Concise'];
const INTENSITIES: SynonymIntensity[] = ['Conservative', 'Balanced', 'Expressive'];

export const ParaphrasingTool: React.FC = () => {
  const pageConfig = getPageConfig('/paraphrasing-tool');
  const [text, setText] = useState(EXAMPLE_INPUT);
  const [mode, setMode] = useState<ParaphraseMode>('Fluency');
  const [intensity, setIntensity] = useState<SynonymIntensity>('Balanced');
  const [result, setResult] = useState<ParaphraseApiResult>(EXAMPLE_RESULT);
  const [activeDraft, setActiveDraft] = useState<'primary' | 'alternate'>('primary');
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

  const liveMetrics = useMemo(() => measureTextMetrics(text), [text]);
  const displayedText = activeDraft === 'primary' ? result.paraphrasedText : result.alternateVersion;
  const wordDelta = result.rewrittenMetrics.words - result.originalMetrics.words;

  const runParaphrase = async (regenerate = false, turnstileToken?: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 15) {
      setErrorMsg('Please enter at least 15 characters to paraphrase.');
      return;
    }

    setErrorMsg(null);
    setTurnstileState(null);
    setIsLoading(true);
    setLiveStatus(`Paraphrasing in ${mode} mode…`);
    setStreamPreview('');
    try {
      const data = await streamSsePost(
        '/api/ai/paraphrase',
        {
          text: trimmed,
          mode,
          intensity,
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
      if (data && typeof data.paraphrasedText === 'string') {
        setResult(data);
        setActiveDraft('primary');
        setIsExample(false);
        trackToolUsed('paraphrasing-tool', regenerate ? 'regenerate' : 'paraphrase');
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          pendingRegenerate: regenerate,
        });
      } else {
        const msg = err?.message || 'Unable to paraphrase text right now. Please try again.';
        setErrorMsg(msg);
        trackErrorShown('paraphrasing-tool', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus(undefined);
    }
  };

  const handleCopyActive = () => {
    navigator.clipboard?.writeText(displayedText).catch(() => {});
    trackResultCopied('paraphrasing-tool', activeDraft);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const bundle = [
      `Paraphrase Mode: ${mode} (${intensity})`,
      '',
      'Primary Paraphrase:',
      result.paraphrasedText,
      '',
      'Alternate Version:',
      result.alternateVersion,
    ].join('\n');
    downloadBlob(new Blob([bundle], { type: 'text/plain;charset=utf-8' }), 'paraphrased-versions.txt');
    trackResultCopied('paraphrasing-tool', 'download-txt');
  };

  const resultsNode = isLoading ? (
    <LoadingSkeleton
      liveStatus={liveStatus}
      streamPreview={streamPreview}
      steps={[
        `Restructuring syntax in ${mode} mode…`,
        `Calibrating vocabulary variation (${intensity})…`,
        'Preparing primary and alternate drafts with word-count comparison…',
      ]}
    />
  ) : (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-border bg-surface-2 p-1">
          <button
            type="button"
            onClick={() => setActiveDraft('primary')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeDraft === 'primary'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-text-muted hover:text-text'
            }`}
          >
            Primary Paraphrase
          </button>
          <button
            type="button"
            onClick={() => setActiveDraft('alternate')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeDraft === 'alternate'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-text-muted hover:text-text'
            }`}
          >
            Alternate Version
          </button>
        </div>

        <div className="text-xs text-text-muted">
          {isExample ? 'Sample Preview • ' : ''}
          Original: {result.originalMetrics.words} words → Primary: {result.rewrittenMetrics.words} words ({wordDelta >= 0 ? `+${wordDelta}` : wordDelta} words)
        </div>
      </div>

      <div className="p-4 sm:p-5 rounded-xl border border-border bg-surface-2 text-sm sm:text-base text-text leading-relaxed whitespace-pre-wrap">
        {displayedText}
      </div>

      <div className="rounded-xl border border-border bg-surface-2/60 p-4 space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">Key Structural Changes</h3>
        <ul className="space-y-1.5 text-xs text-text list-disc pl-4">
          {result.keyChanges.map((item, idx) => (
            <li key={idx} className="leading-relaxed">{item}</li>
          ))}
        </ul>
      </div>

      <ResultsMetaBar
        dataSource={(result.dataSource as any) || 'AI estimate'}
        country="Global"
        generatedAt={result.generatedAt}
        isExample={isExample}
        onCopy={handleCopyActive}
        copied={copied}
        copyLabel={activeDraft === 'primary' ? 'Copy Primary' : 'Copy Alternate'}
      />
    </div>
  );

  return (
    <ToolLayout
      toolSlug="paraphrasing-tool"
      h1={pageConfig?.h1 || 'AI Paraphrasing Tool (Multiple Writing Modes)'}
      intro={
        pageConfig?.intro ||
        'Rephrase sentences and paragraphs across six distinct editorial modes while preserving original accuracy.'
      }
      processingMode="ai-server"
      results={resultsNode}
      resultsTitle="Paraphrased Versions"
      copyText={displayedText}
      copyButtonLabel="Copy Active Draft"
      onDownload={handleDownload}
      downloadButtonLabel="Download Both (.txt)"
      seoContentLoader={() =>
        import('../content/ai-writing-tools-1').then((m) => m.paraphrasingToolContent)
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runParaphrase(false);
        }}
        className="space-y-4"
      >
        {/* Mode Bar */}
        <div className="space-y-1.5">
          <span className="block text-xs font-bold uppercase tracking-wider text-text">Paraphrase Mode</span>
          <div className="flex flex-wrap gap-2">
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  mode === m
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-surface-2 text-text border-border hover:bg-border'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="paraphrase-input" className="text-xs font-bold uppercase tracking-wider text-text">
              Source Passage (15 – 10,000 characters)
            </label>
            <div className="flex items-center gap-3 text-xs text-text-muted">
              <span>{liveMetrics.words} words</span>
              <span>•</span>
              <span>{liveMetrics.characters.toLocaleString()} / 10,000 chars</span>
              {text && (
                <button
                  type="button"
                  onClick={() => setText('')}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <textarea
            id="paraphrase-input"
            rows={6}
            maxLength={10000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste a sentence or multi-paragraph draft to rephrase..."
            className="w-full p-3.5 rounded-xl border border-input-border bg-input-bg text-input-text text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-input-border-focus resize-y"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5 space-y-1">
            <label htmlFor="paraphrase-intensity" className="block text-xs font-bold uppercase tracking-wider text-text">
              Synonym &amp; Restructuring Intensity
            </label>
            <select
              id="paraphrase-intensity"
              value={intensity}
              onChange={(e) => setIntensity(e.target.value as SynonymIntensity)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-input-border bg-input-bg text-input-text text-xs font-bold focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            >
              {INTENSITIES.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-7 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={isLoading || text.trim().length < 15}
              className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <Repeat2 className="w-4 h-4" />
              <span>{isLoading ? 'Paraphrasing…' : `Paraphrase (${mode})`}</span>
            </button>

            <button
              type="button"
              onClick={() => runParaphrase(true)}
              disabled={isLoading || text.trim().length < 15}
              className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold text-text bg-surface-2 hover:bg-border disabled:opacity-50 border border-border transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Regenerate</span>
            </button>
          </div>
        </div>

        {turnstileState && (
          <Suspense fallback={null}>
            <TurnstilePrompt
              siteKey={turnstileState.siteKey}
              message={turnstileState.message}
              onVerified={(token) => runParaphrase(turnstileState.pendingRegenerate, token)}
              onDismiss={() => setTurnstileState(null)}
            />
          </Suspense>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {errorMsg}
            </span>
            <button
              type="button"
              onClick={() => runParaphrase(false)}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}
      </form>
    </ToolLayout>
  );
};
