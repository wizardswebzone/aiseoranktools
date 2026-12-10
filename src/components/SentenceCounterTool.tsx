import React, { useMemo, useRef, useState } from 'react';
import { AlignJustify, RotateCcw } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { analyzeSentences } from '../utils/sentenceCounter';
import { getPageConfig } from '../seo/pages';
import { trackToolUsed } from '../utils/analytics';

const DEFAULT_TEXT = `Short sentences create crisp rhythm. Long sentences allow writers to unpack subtle technical context without breaking a connected train of thought, provided the punctuation stays clean!

Have you checked how many questions appear in your introduction? Mixing statement lengths keeps readers engaged from start to finish.`;

export const SentenceCounterTool: React.FC = () => {
  const pageConfig = getPageConfig('/sentence-counter')!;
  const [text, setText] = useState(DEFAULT_TEXT);
  const trackedRef = useRef(false);

  const analysis = useMemo(() => analyzeSentences(text), [text]);

  const markUsed = () => {
    if (!trackedRef.current) {
      trackedRef.current = true;
      trackToolUsed('sentence-counter', 'count-sentences');
    }
  };

  const copySummary = [
    `Total Sentences: ${analysis.totalSentences}`,
    `Total Words: ${analysis.totalWords}`,
    `Average Words / Sentence: ${analysis.averageWordsPerSentence}`,
    `Statements: ${analysis.declarativeCount} | Questions: ${analysis.questionCount} | Exclamations: ${analysis.exclamationCount}`,
    analysis.shortestSentence
      ? `Shortest (${analysis.shortestSentence.words}w): ${analysis.shortestSentence.text}`
      : '',
    analysis.longestSentence
      ? `Longest (${analysis.longestSentence.words}w): ${analysis.longestSentence.text}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <ToolLayout
      toolSlug="sentence-counter"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() => import('../content/text-tools-extra').then((m) => m.sentenceCounterContent)}
      resultsTitle="Sentence Breakdown & Metrics"
      copyText={analysis.totalSentences > 0 ? copySummary : undefined}
      copyButtonLabel="Copy Sentence Stats"
      results={
        analysis.totalSentences > 0 ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <div className="text-[11px] font-bold uppercase text-text-muted">Sentences</div>
                <div className="text-2xl font-black font-mono tabular-nums text-primary mt-1">
                  {analysis.totalSentences}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <div className="text-[11px] font-bold uppercase text-text-muted">Words</div>
                <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
                  {analysis.totalWords}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <div className="text-[11px] font-bold uppercase text-text-muted">Avg Words/Sent</div>
                <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
                  {analysis.averageWordsPerSentence}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <div className="text-[11px] font-bold uppercase text-text-muted">Statements (.)</div>
                <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
                  {analysis.declarativeCount}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <div className="text-[11px] font-bold uppercase text-text-muted">Questions (?)</div>
                <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
                  {analysis.questionCount}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <div className="text-[11px] font-bold uppercase text-text-muted">Exclamations (!)</div>
                <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
                  {analysis.exclamationCount}
                </div>
              </div>
            </div>

            {analysis.shortestSentence && analysis.longestSentence && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-surface-2 p-3.5 text-xs space-y-1">
                  <div className="font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Shortest Sentence ({analysis.shortestSentence.words} words)
                  </div>
                  <p className="text-text">{analysis.shortestSentence.text}</p>
                </div>
                <div className="rounded-xl border border-border bg-surface-2 p-3.5 text-xs space-y-1">
                  <div className="font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Longest Sentence ({analysis.longestSentence.words} words)
                  </div>
                  <p className="text-text">{analysis.longestSentence.text}</p>
                </div>
              </div>
            )}

            <div className="overflow-x-auto rounded-xl border border-border bg-surface">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-surface-2 border-b border-border">
                  <tr>
                    <th className="px-3 py-2 font-extrabold text-text w-12">#</th>
                    <th className="px-3 py-2 font-extrabold text-text">Sentence</th>
                    <th className="px-3 py-2 font-extrabold text-text w-20 text-right">Words</th>
                    <th className="px-3 py-2 font-extrabold text-text w-20 text-right">Chars</th>
                    <th className="px-3 py-2 font-extrabold text-text w-24">Type</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.sentences.map((item) => (
                    <tr key={item.index} className="border-b border-border last:border-b-0">
                      <td className="px-3 py-2 font-mono text-text-muted">{item.index}</td>
                      <td className="px-3 py-2 text-text leading-relaxed">{item.text}</td>
                      <td className="px-3 py-2 font-mono text-right font-bold text-text">{item.words}</td>
                      <td className="px-3 py-2 font-mono text-right text-text-muted">{item.characters}</td>
                      <td className="px-3 py-2 capitalize text-text-muted">{item.kind}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Paste or type text above to inspect exact sentence counts, type breakdown, and word lengths.
          </div>
        )
      }
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="sc-textarea" className="text-xs font-extrabold uppercase tracking-wider text-text flex items-center gap-1.5">
            <AlignJustify className="w-4 h-4 text-primary" />
            <span>Your Text Draft</span>
          </label>
          <button
            type="button"
            onClick={() => setText('')}
            className="text-xs font-semibold text-text-muted hover:text-text inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>

        <textarea
          id="sc-textarea"
          rows={9}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            markUsed();
          }}
          placeholder="Enter or paste sentences to count..."
          className="w-full p-4 text-sm sm:text-base rounded-xl border border-input-border bg-input-bg text-input-text leading-relaxed focus:outline-none focus:ring-2 focus:ring-input-border-focus"
        />
      </div>
    </ToolLayout>
  );
};
