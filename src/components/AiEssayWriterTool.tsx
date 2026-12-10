import React, { useMemo, useState } from 'react';
import { AlertCircle, GraduationCap, RefreshCw } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ResultsMetaBar } from './ResultsMetaBar';
import { getPageConfig } from '../seo/pages';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';

const TurnstilePrompt = React.lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);
import { downloadBlob } from '../utils/imageTools';
import {
  EssaySectionItem,
  TextMetrics,
  assembleEssayText,
  measureTextMetrics,
} from '../utils/aiWritingDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

type EssayType =
  | 'Argumentative'
  | 'Expository'
  | 'Persuasive'
  | 'Analytical'
  | 'Compare & Contrast'
  | 'Narrative';

type AcademicLevel = 'High School' | 'Undergraduate' | 'Graduate / Professional';
type TargetLength = 'Short' | 'Medium' | 'Long';

interface EssayWriterApiResult {
  essayTitle: string;
  thesisStatement: string;
  sections: EssaySectionItem[];
  fullEssayText: string;
  outlineTakeaways: string[];
  metrics: TextMetrics;
  dataSource?: string;
  generatedAt?: string;
}

const EXAMPLE_TITLE = 'Why Municipal Transit Electrification Requires Simultaneous Grid Storage Upgrades';
const EXAMPLE_THESIS =
  'Transitioning urban bus fleets to battery-electric vehicles delivers durable emissions reductions only when municipalities pair depot charging deployments with utility-scale battery storage and off-peak rate planning.';

const EXAMPLE_SECTIONS: EssaySectionItem[] = [
  {
    heading: 'Introduction',
    content:
      'City transit agencies increasingly view zero-emission buses as a cornerstone of urban air-quality plans. While tailpipe reductions improve street-level respiratory health immediately, plugging dozens of heavy-duty vehicles into legacy distribution feeders every night creates sharp demand spikes that strain neighborhood substations unless paired with stationary energy storage.',
  },
  {
    heading: 'Peak Depot Load vs. Feeder Capacity',
    content:
      'Unlike passenger cars that trickle-charge overnight at home, transit depots frequently require megawatt-scale capacity within narrow operational windows between midnight and 5:00 a.m. Installing onsite buffer batteries alongside smart charge-management software shaves peak utility demand charges while protecting transformers from thermal overload.',
  },
  {
    heading: 'Addressing Range Uncertainty and Cold-Weather Draw',
    content:
      'Critics rightly note that winter cabin heating can reduce battery range by twenty percent or more on exposed routes. Opportunity fast-chargers stationed at major transit hubs counteract seasonal losses without forcing agencies to over-procure oversized bus packs.',
  },
  {
    heading: 'Conclusion',
    content:
      'Fleet electrification succeeds when treated as an integrated energy-infrastructure project rather than a simple vehicle swap. Coordinating utility upgrades, depot storage, and charger scheduling enables reliable zero-emission transit service year-round.',
  },
];

const EXAMPLE_FULL_TEXT = assembleEssayText(EXAMPLE_TITLE, EXAMPLE_THESIS, EXAMPLE_SECTIONS);

const EXAMPLE_RESULT: EssayWriterApiResult = {
  essayTitle: EXAMPLE_TITLE,
  thesisStatement: EXAMPLE_THESIS,
  sections: EXAMPLE_SECTIONS,
  fullEssayText: EXAMPLE_FULL_TEXT,
  outlineTakeaways: [
    'Insert local transit agency ridership and substation capacity figures from municipal climate reports.',
    'Cite peer-reviewed winter battery efficiency studies (e.g., DOE or TRB transit briefs) in Section 3.',
    'Review each body paragraph to ensure transitions reflect your course grading rubric and personal voice.',
  ],
  metrics: measureTextMetrics(EXAMPLE_FULL_TEXT),
  dataSource: 'AI estimate',
  generatedAt: '2026-11-18T14:00:00.000Z',
};

const ESSAY_TYPES: EssayType[] = [
  'Argumentative',
  'Expository',
  'Persuasive',
  'Analytical',
  'Compare & Contrast',
  'Narrative',
];
const ACADEMIC_LEVELS: AcademicLevel[] = [
  'High School',
  'Undergraduate',
  'Graduate / Professional',
];
const TARGET_LENGTHS: TargetLength[] = ['Short', 'Medium', 'Long'];

export const AiEssayWriterTool: React.FC = () => {
  const pageConfig = getPageConfig('/ai-essay-writer');
  const [topic, setTopic] = useState(
    'Grid infrastructure requirements for electrifying urban municipal bus fleets'
  );
  const [essayType, setEssayType] = useState<EssayType>('Argumentative');
  const [academicLevel, setAcademicLevel] = useState<AcademicLevel>('Undergraduate');
  const [targetLength, setTargetLength] = useState<TargetLength>('Medium');
  const [result, setResult] = useState<EssayWriterApiResult>(EXAMPLE_RESULT);
  const [isExample, setIsExample] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');
  const [streamPreview, setStreamPreview] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
    pendingRegenerate: boolean;
  } | null>(null);

  const runEssayGenerate = async (regenerate = false, turnstileToken?: string) => {
    const trimmed = topic.trim();
    if (trimmed.length < 5) {
      setErrorMsg('Please enter an essay topic or prompt of at least 5 characters.');
      return;
    }

    setErrorMsg(null);
    setTurnstileState(null);
    setLiveStatus('Starting AI essay draft stream...');
    setStreamPreview('');
    setIsLoading(true);
    try {
      const data = await streamSsePost<EssayWriterApiResult>(
        '/api/ai/essay-write',
        {
          topic: trimmed,
          essayType,
          academicLevel,
          targetLength,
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
      if (data && Array.isArray(data.sections)) {
        setResult(data);
        setIsExample(false);
        trackToolUsed('ai-essay-writer', regenerate ? 'regenerate' : 'generate');
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          pendingRegenerate: regenerate,
        });
      } else {
        const msg = err?.message || 'Unable to draft essay right now. Please try again.';
        setErrorMsg(msg);
        trackErrorShown('ai-essay-writer', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus('');
      setStreamPreview('');
    }
  };

  const fullEssayCopy = useMemo(
    () => result.fullEssayText || assembleEssayText(result.essayTitle, result.thesisStatement, result.sections),
    [result]
  );

  const handleCopy = () => {
    navigator.clipboard?.writeText(fullEssayCopy).catch(() => {});
    trackResultCopied('ai-essay-writer', 'full-essay');
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    downloadBlob(new Blob([fullEssayCopy], { type: 'text/plain;charset=utf-8' }), 'essay-draft.txt');
    trackResultCopied('ai-essay-writer', 'download-txt');
  };

  const resultsNode = isLoading ? (
    <LoadingSkeleton
      liveStatus={liveStatus || undefined}
      streamPreview={streamPreview || undefined}
      steps={[
        `Formulating ${essayType} thesis statement (${academicLevel})…`,
        `Structuring balanced body sections (${targetLength} target)…`,
        'Assembling study draft and citation verification checklist…',
      ]}
    />
  ) : (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
          Structured Draft {isExample ? '• Sample Essay Preview' : `• ${essayType} (${academicLevel})`}
        </span>
        <span className="text-xs text-text-muted">
          {result.metrics.words} words • {result.sections.length} sections • {Math.max(1, Math.round(result.metrics.readingTimeSeconds / 60))} min read
        </span>
      </div>

      {/* Title & Thesis */}
      <div className="p-4 sm:p-5 rounded-xl border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/60 dark:bg-indigo-950/30 space-y-2.5">
        <h3 className="text-base sm:text-lg font-black text-text leading-snug">{result.essayTitle}</h3>
        <div className="space-y-1">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            Working Thesis Statement
          </span>
          <p className="text-sm text-text leading-relaxed">{result.thesisStatement}</p>
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-3">
        {result.sections.map((sec, idx) => (
          <div key={idx} className="p-4 sm:p-5 rounded-xl border border-border bg-surface-2 space-y-2">
            <h4 className="text-sm sm:text-base font-extrabold text-text">{sec.heading}</h4>
            <p className="text-sm text-text leading-relaxed whitespace-pre-wrap">{sec.content}</p>
          </div>
        ))}
      </div>

      {/* Citation & Revision Checklist */}
      <div className="rounded-xl border border-border bg-surface-2/60 p-4 space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
          Source Verification &amp; Revision Checklist
        </h3>
        <ul className="space-y-1.5 text-xs text-text list-disc pl-4">
          {result.outlineTakeaways.map((tip, idx) => (
            <li key={idx} className="leading-relaxed">{tip}</li>
          ))}
        </ul>
      </div>

      <ResultsMetaBar
        dataSource={(result.dataSource as any) || 'AI estimate'}
        country="Global"
        generatedAt={result.generatedAt}
        isExample={isExample}
        onCopy={handleCopy}
        copied={copied}
        copyLabel="Copy Full Essay"
      />
    </div>
  );

  return (
    <ToolLayout
      toolSlug="ai-essay-writer"
      h1={pageConfig?.h1 || 'AI Essay Writer & Structured Draft Builder'}
      intro={
        pageConfig?.intro ||
        'Build structured argumentative, expository, analytical, or persuasive study drafts complete with a thesis statement and revision checklist.'
      }
      processingMode="ai-server"
      results={resultsNode}
      resultsTitle="Essay Draft & Thesis"
      copyText={fullEssayCopy}
      copyButtonLabel="Copy Essay"
      onDownload={handleDownload}
      downloadButtonLabel="Download .txt"
      seoContentLoader={() =>
        import('../content/ai-writing-tools-2').then((m) => m.aiEssayWriterContent)
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runEssayGenerate(false);
        }}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="essay-topic-input" className="text-xs font-bold uppercase tracking-wider text-text">
              Essay Topic or Assignment Prompt (5 – 400 characters)
            </label>
            <span className="text-xs text-text-muted">{topic.length} / 400 chars</span>
          </div>
          <input
            id="essay-topic-input"
            type="text"
            maxLength={400}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Economic impacts of congestion pricing in dense metropolitan centers"
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-input-border-focus"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label htmlFor="essay-type-select" className="block text-xs font-bold uppercase tracking-wider text-text">
              Essay Style
            </label>
            <select
              id="essay-type-select"
              value={essayType}
              onChange={(e) => setEssayType(e.target.value as EssayType)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-input-border bg-input-bg text-input-text text-xs font-bold focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            >
              {ESSAY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="essay-level-select" className="block text-xs font-bold uppercase tracking-wider text-text">
              Academic Level
            </label>
            <select
              id="essay-level-select"
              value={academicLevel}
              onChange={(e) => setAcademicLevel(e.target.value as AcademicLevel)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-input-border bg-input-bg text-input-text text-xs font-bold focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            >
              {ACADEMIC_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="essay-length-select" className="block text-xs font-bold uppercase tracking-wider text-text">
              Draft Length
            </label>
            <select
              id="essay-length-select"
              value={targetLength}
              onChange={(e) => setTargetLength(e.target.value as TargetLength)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-input-border bg-input-bg text-input-text text-xs font-bold focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            >
              {TARGET_LENGTHS.map((len) => (
                <option key={len} value={len}>
                  {len === 'Short' ? 'Short (~400w)' : len === 'Long' ? 'Long (~1,000w)' : 'Medium (~700w)'}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            disabled={isLoading || topic.trim().length < 5}
            className="min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition-colors inline-flex items-center gap-2 shadow-xs cursor-pointer"
          >
            <GraduationCap className="w-4 h-4" />
            <span>{isLoading ? 'Drafting Essay…' : 'Generate Essay Draft'}</span>
          </button>

          <button
            type="button"
            onClick={() => runEssayGenerate(true)}
            disabled={isLoading || topic.trim().length < 5}
            className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold text-text bg-surface-2 hover:bg-border disabled:opacity-50 border border-border transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Regenerate</span>
          </button>
        </div>

        {turnstileState && (
          <React.Suspense fallback={null}>
            <TurnstilePrompt
              siteKey={turnstileState.siteKey}
              message={turnstileState.message}
              onVerified={(token) => runEssayGenerate(turnstileState.pendingRegenerate, token)}
              onDismiss={() => setTurnstileState(null)}
            />
          </React.Suspense>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {errorMsg}
            </span>
            <button
              type="button"
              onClick={() => runEssayGenerate(false)}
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
