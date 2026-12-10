import React, { Suspense, lazy, useMemo, useState } from 'react';
import { Check, Copy, MessageCircleQuestionMark, RefreshCw, Sparkles } from 'lucide-react';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';
import {
  groupQuestionKeywords,
  QuestionGroupKey,
  QuestionKeywordGroups,
} from '../utils/aiToolsDeterministic';
import { downloadCsvFile, generateSlug } from '../utils/seoDeterministic';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ResultsMetaBar } from './ResultsMetaBar';
import { ToolSeoSection } from './ToolSeoSection';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

const TurnstilePrompt = lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);

const INITIAL_QUESTION_DATA = groupQuestionKeywords([
  { question: 'who needs automated email marketing software', group: 'who', intent: 'Commercial' },
  { question: 'who has the highest email deliverability rates', group: 'who', intent: 'Commercial' },
  { question: 'who builds email automation workflows on marketing teams', group: 'who', intent: 'Informational' },
  { question: 'what is email marketing segmentation', group: 'what', intent: 'Informational' },
  { question: 'what metrics matter most in email marketing', group: 'what', intent: 'Informational' },
  { question: 'what is a good email click through rate benchmark', group: 'what', intent: 'Informational' },
  { question: 'why do marketing emails land in spam folders', group: 'why', intent: 'Informational' },
  { question: 'why is double opt in recommended for email lists', group: 'why', intent: 'Informational' },
  { question: 'why personalize lifecycle email campaigns', group: 'why', intent: 'Commercial' },
  { question: 'how to grow an email marketing list organically', group: 'how', intent: 'Informational' },
  { question: 'how to write a high converting welcome email series', group: 'how', intent: 'Informational' },
  { question: 'how to configure SPF and DKIM for email marketing', group: 'how', intent: 'Informational' },
  { question: 'can email marketing integrate directly with CRM pipelines', group: 'can', intent: 'Commercial' },
  { question: 'can you automate abandoned cart emails without coding', group: 'can', intent: 'Commercial' },
  { question: 'can small businesses run email marketing for free', group: 'can', intent: 'Commercial' },
  { question: 'email marketing vs social media ROI for B2B brands', group: 'vs', intent: 'Commercial' },
  { question: 'newsletter campaigns vs automated drip sequences', group: 'vs', intent: 'Informational' },
  { question: 'transactional emails vs promotional email marketing', group: 'vs', intent: 'Informational' },
]);

const GROUP_ORDER: Array<{ key: QuestionGroupKey; label: string; pill: string }> = [
  { key: 'who', label: 'Who', pill: 'bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800' },
  { key: 'what', label: 'What', pill: 'bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800' },
  { key: 'why', label: 'Why', pill: 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800' },
  { key: 'how', label: 'How', pill: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' },
  { key: 'can', label: 'Can', pill: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800' },
  { key: 'vs', label: 'Vs', pill: 'bg-purple-50 dark:bg-purple-950/50 text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-800' },
];

export const QuestionKeywordFinderTool: React.FC = () => {
  const [seedKeyword, setSeedKeyword] = useState('email marketing');
  const [audience, setAudience] = useState('Small businesses & creators');
  const [groups, setGroups] = useState<QuestionKeywordGroups>(INITIAL_QUESTION_DATA.groups);
  const [activeTab, setActiveTab] = useState<'all' | QuestionGroupKey>('all');
  const [dataSource, setDataSource] = useState('AI estimate');
  const [generatedAt, setGeneratedAt] = useState('2026-11-10T12:00:00.000Z');
  const [isExample, setIsExample] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string | undefined>(undefined);
  const [streamPreview, setStreamPreview] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
    pendingRegenerate: boolean;
  } | null>(null);

  const visibleGroups = useMemo(
    () => (activeTab === 'all' ? GROUP_ORDER : GROUP_ORDER.filter((g) => g.key === activeTab)),
    [activeTab]
  );

  const totalCount = useMemo(
    () =>
      GROUP_ORDER.reduce((sum, g) => sum + (groups[g.key]?.length || 0), 0),
    [groups]
  );

  const runGenerate = async (regenerate = false, turnstileToken?: string) => {
    if (!seedKeyword.trim()) return;
    setErrorMsg(null);
    setTurnstileState(null);
    setIsLoading(true);
    setLiveStatus('Discovering Who, What, Why, How, Can, Vs question keywords…');
    setStreamPreview('');
    try {
      const data = await streamSsePost(
        '/api/ai/question-keywords',
        {
          seedKeyword: seedKeyword.trim(),
          audience: audience.trim(),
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
      if (data && data.groups) {
        setGroups(data.groups);
        setDataSource(data.dataSource || 'AI estimate');
        setGeneratedAt(data.generatedAt || new Date().toISOString());
        setIsExample(false);
        setActiveTab('all');
        trackToolUsed('question-keyword-finder', regenerate ? 'regenerate' : 'generate');
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          pendingRegenerate: regenerate,
        });
      } else {
        const msg = err?.message || 'Failed to find question keywords. Please try again.';
        setErrorMsg(msg);
        trackErrorShown('question-keyword-finder', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus(undefined);
    }
  };

  const handleCopyGroup = (groupKey: QuestionGroupKey | 'all') => {
    const lines =
      groupKey === 'all'
        ? GROUP_ORDER.flatMap((g) => groups[g.key].map((q) => q.question))
        : groups[groupKey].map((q) => q.question);
    navigator.clipboard.writeText(lines.join('\n'));
    trackResultCopied('question-keyword-finder', groupKey);
    setCopiedKey(groupKey);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleExportCsv = () => {
    const headers = ['Group', 'Question Keyword', 'Search Intent'];
    const rows: Array<Array<unknown>> = [];
    for (const g of GROUP_ORDER) {
      for (const item of groups[g.key]) {
        rows.push([g.label, item.question, item.intent]);
      }
    }
    downloadCsvFile(
      `question-keywords-${generateSlug(seedKeyword) || 'export'}.csv`,
      headers,
      rows,
      'question-keyword-finder'
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-[#FEF3C7] text-[#D97706] dark:bg-[rgba(245,158,11,0.22)] dark:text-[#FBBF24]">
              <MessageCircleQuestionMark className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
                Question Keyword Finder (Who, What, Why, How, Can, Vs)
              </h1>
              <p className="text-xs sm:text-sm text-text-muted mt-1 max-w-2xl">
                Discover real search questions users type around any seed topic, grouped into Who, What, Why, How, Can, and Vs categories with search intent labels.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => runGenerate(true)}
              disabled={isLoading || !seedKeyword.trim()}
              className="min-h-[44px] px-3.5 py-2 text-xs font-bold text-text bg-surface-2 hover:bg-surface-2 disabled:opacity-50 rounded-lg border border-border transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Regenerate</span>
            </button>
            <button
              type="button"
              onClick={() => handleCopyGroup('all')}
              className="min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-amber-700 hover:bg-amber-800 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              {copiedKey === 'all' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'all' ? 'Copied All!' : 'Copy All Questions'}</span>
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
            <label htmlFor="qkw-seed" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Seed Keyword or Topic
            </label>
            <input
              id="qkw-seed"
              type="text"
              value={seedKeyword}
              onChange={(e) => setSeedKeyword(e.target.value)}
              placeholder="e.g. solar panels, headless cms, project management"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="qkw-audience" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Audience / Context (Optional)
            </label>
            <input
              id="qkw-audience"
              type="text"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="e.g. Homeowners, SaaS buyers"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
            />
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={isLoading || !seedKeyword.trim()}
              className="w-full min-h-[44px] px-4 py-2 text-xs font-black text-white bg-amber-700 hover:bg-amber-800 disabled:opacity-50 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isLoading ? 'Finding...' : 'Find Questions'}</span>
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
            'Expanding seed topic into Who, What, Why, How, Can, Vs queries…',
            'Grouping questions deterministically by question modifier…',
            'Tagging search intent across every question…',
          ]}
        />
      ) : (
        <div className="space-y-4 min-h-[420px]">
          <div className="bg-surface border border-border rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-black text-text">
                Grouped Search Questions ({totalCount})
              </span>
              {isExample && (
                <span className="text-[10px] bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                  Example result
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                    activeTab === 'all'
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface-2 text-text border-border hover:bg-surface'
                  }`}
                >
                  All ({totalCount})
                </button>
                {GROUP_ORDER.map((g) => (
                  <button
                    key={g.key}
                    type="button"
                    onClick={() => setActiveTab(g.key)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                      activeTab === g.key
                        ? 'bg-primary text-white border-primary'
                        : 'bg-surface-2 text-text border-border hover:bg-surface'
                    }`}
                >
                  {g.label} ({groups[g.key].length})
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleGroups.map((g) => {
              const items = groups[g.key] || [];
              return (
                <div
                  key={g.key}
                  className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-black px-2.5 py-0.5 rounded-md border uppercase ${g.pill}`}>
                        {g.label}
                      </span>
                      <span className="text-xs font-semibold text-text-muted">{items.length} questions</span>
                    </div>
                    {items.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleCopyGroup(g.key)}
                        className="text-xs font-bold text-text-muted hover:text-text flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === g.key ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedKey === g.key ? 'Copied' : 'Copy Group'}</span>
                      </button>
                    )}
                  </div>

                  {items.length === 0 ? (
                    <p className="text-xs text-text-muted italic py-2">
                      No questions matched this modifier group for this seed topic.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {items.map((q, idx) => (
                        <li
                          key={`${idx}-${q.question}`}
                          className="p-2.5 rounded-lg bg-surface-2 border border-border flex items-center justify-between gap-2"
                        >
                          <span className="text-xs font-semibold text-text">{q.question}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-surface border border-border text-text-muted shrink-0">
                            {q.intent}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>

          <ResultsMetaBar
            dataSource={dataSource as any}
            country="Global"
            generatedAt={generatedAt}
            isExample={isExample}
            onCopy={() => handleCopyGroup('all')}
            copied={copiedKey === 'all'}
            copyLabel="Copy All Questions"
            onExportCsv={handleExportCsv}
          />
        </div>
      )}

      <ToolSeoSection
        contentLoader={() =>
          import('../content/question-keyword-finder').then(
            (m) => m.questionKeywordFinderContent
          )
        }
      />
    </div>
  );
};
