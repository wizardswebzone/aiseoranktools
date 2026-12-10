import React, { useMemo, useRef, useState } from 'react';
import { BookOpen, RotateCcw, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { analyzeReadability } from '../utils/readabilityAnalyzer';
import { getPageConfig } from '../seo/pages';
import { trackToolUsed } from '../utils/analytics';

const DEFAULT_SAMPLE = `Technical guides perform best when writers keep explanations direct and concrete. Readers arrive looking for a clear answer, not filler paragraphs stacked with vague buzzwords.

Occasionally, a complex troubleshooting section can be written with overly long clauses that force visitors to reread the same line twice before catching the main subject and verb. Meanwhile, shorter sentences break dense explanations into crisp, digestible steps that are easily scanned on mobile screens.`;

export const ReadabilityCheckerTool: React.FC = () => {
  const pageConfig = getPageConfig('/readability-checker')!;
  const [text, setText] = useState(DEFAULT_SAMPLE);
  const [longThreshold, setLongThreshold] = useState(25);
  const trackedRef = useRef(false);

  const report = useMemo(
    () => analyzeReadability(text, longThreshold),
    [text, longThreshold]
  );

  const markUsed = () => {
    if (!trackedRef.current) {
      trackedRef.current = true;
      trackToolUsed('readability-checker', 'analyze');
    }
  };

  const summaryText = [
    `Flesch Reading Ease: ${report.fleschReadingEase} (${report.fleschReadingLabel})`,
    `Flesch-Kincaid Grade Level: ${report.fleschKincaidGrade}`,
    `Automated Readability Index (ARI): ${report.automatedReadabilityIndex}`,
    `Gunning Fog Index: ${report.gunningFogIndex}`,
    `Words: ${report.wordCount} | Sentences: ${report.sentenceCount} | Avg Words/Sentence: ${report.avgWordsPerSentence}`,
    `Long Sentences (>${longThreshold} words): ${report.longSentences.length}`,
    `Passive Voice Matches: ${report.passiveMatches.length} (${report.passivePercentage}% of sentences)`,
  ].join('\n');

  const easeBadgeColor =
    report.fleschReadingEase >= 60
      ? 'text-emerald-600 dark:text-emerald-400'
      : report.fleschReadingEase >= 45
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-red-600 dark:text-red-400';

  return (
    <ToolLayout
      toolSlug="readability-checker"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() => import('../content/text-tools-extra').then((m) => m.readabilityCheckerContent)}
      resultsTitle="Readability Score Breakdown"
      copyText={report.wordCount > 0 ? summaryText : undefined}
      copyButtonLabel="Copy Readability Report"
      results={
        report.wordCount > 0 ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <div className="text-[11px] font-bold uppercase text-text-muted">Flesch Reading Ease</div>
                <div className={`text-2xl font-black font-mono tabular-nums mt-1 ${easeBadgeColor}`}>
                  {report.fleschReadingEase}
                </div>
                <div className="text-[11px] font-semibold text-text-muted mt-0.5">
                  {report.fleschReadingLabel}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <div className="text-[11px] font-bold uppercase text-text-muted">FK Grade Level</div>
                <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
                  {report.fleschKincaidGrade}
                </div>
                <div className="text-[11px] font-semibold text-text-muted mt-0.5">US School Grade</div>
              </div>

              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <div className="text-[11px] font-bold uppercase text-text-muted">Gunning Fog</div>
                <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
                  {report.gunningFogIndex}
                </div>
                <div className="text-[11px] font-semibold text-text-muted mt-0.5">Years Education</div>
              </div>

              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <div className="text-[11px] font-bold uppercase text-text-muted">ARI Score</div>
                <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
                  {report.automatedReadabilityIndex}
                </div>
                <div className="text-[11px] font-semibold text-text-muted mt-0.5">Char-Based Grade</div>
              </div>

              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <div className="text-[11px] font-bold uppercase text-text-muted">Avg Words/Sent</div>
                <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
                  {report.avgWordsPerSentence}
                </div>
                <div className="text-[11px] font-semibold text-text-muted mt-0.5">
                  {report.sentenceCount} sentences
                </div>
              </div>

              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <div className="text-[11px] font-bold uppercase text-text-muted">Passive Voice</div>
                <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
                  {report.passivePercentage}%
                </div>
                <div className="text-[11px] font-semibold text-text-muted mt-0.5">
                  {report.passiveMatches.length} {report.passiveMatches.length === 1 ? 'match' : 'matches'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Long Sentences */}
              <div className="rounded-xl border border-border bg-surface-2/60 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-extrabold text-text flex items-center gap-1.5">
                    {report.longSentences.length > 0 ? (
                      <AlertTriangle className="w-4 h-4 text-amber-500" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    )}
                    <span>Long Sentences (&gt; {longThreshold} words): {report.longSentences.length}</span>
                  </h3>
                </div>
                {report.longSentences.length > 0 ? (
                  <ul className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                    {report.longSentences.map((item) => (
                      <li
                        key={item.index}
                        className="rounded-lg border border-amber-200 dark:border-amber-800/70 bg-surface p-2.5 text-xs space-y-1"
                      >
                        <span className="font-extrabold text-amber-700 dark:text-amber-300">
                          Sentence #{item.index} &bull; {item.wordCount} words
                        </span>
                        <p className="text-text leading-relaxed">{item.text}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-text-muted">
                    Every sentence stays within {longThreshold} words. Great scannability!
                  </p>
                )}
              </div>

              {/* Passive Voice */}
              <div className="rounded-xl border border-border bg-surface-2/60 p-4 space-y-2.5">
                <h3 className="text-xs sm:text-sm font-extrabold text-text flex items-center gap-1.5">
                  {report.passiveMatches.length > 0 ? (
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  )}
                  <span>Passive Voice Constructions: {report.passiveMatches.length}</span>
                </h3>
                {report.passiveMatches.length > 0 ? (
                  <ul className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                    {report.passiveMatches.map((m, i) => (
                      <li
                        key={`${m.sentenceIndex}-${i}`}
                        className="rounded-lg border border-border bg-surface p-2.5 text-xs space-y-1"
                      >
                        <span className="font-extrabold text-primary">
                          Sentence #{m.sentenceIndex}: &ldquo;{m.phrase}&rdquo;
                        </span>
                        <p className="text-text-muted leading-relaxed">{m.sentence}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-text-muted">
                    No passive voice clauses detected. Your draft uses direct active verbs.
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Paste or type your article above to compute Flesch Reading Ease, grade level, long sentences, and passive voice.
          </div>
        )
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="rc-textarea" className="text-xs font-extrabold uppercase tracking-wider text-text flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-primary" />
            <span>Draft Text to Check</span>
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-semibold text-text-muted flex items-center gap-1.5">
              <span>Long sentence limit:</span>
              <select
                value={longThreshold}
                onChange={(e) => setLongThreshold(Number(e.target.value))}
                className="px-2 py-1 rounded border border-border bg-surface-2 text-text font-bold"
              >
                <option value={20}>20 words</option>
                <option value={25}>25 words</option>
                <option value={30}>30 words</option>
                <option value={35}>35 words</option>
              </select>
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
        </div>

        <textarea
          id="rc-textarea"
          rows={10}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            markUsed();
          }}
          placeholder="Paste your blog post, landing page copy, email, or essay here..."
          className="w-full p-4 text-sm sm:text-base rounded-xl border border-input-border bg-input-bg text-input-text leading-relaxed focus:outline-none focus:ring-2 focus:ring-input-border-focus"
        />
      </div>
    </ToolLayout>
  );
};
