import React, { useMemo, useRef, useState } from 'react';
import { BookOpen, Check, Copy, FileText, Mic, RotateCcw } from 'lucide-react';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import { computeDetailedWordCount } from '../utils/wordCounterEngine';
import { getPageConfig } from '../seo/pages';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

const DEFAULT_DRAFT = `Clear technical documentation saves engineering teams hours every week. When guides break complex concepts into focused paragraphs, readers find answers without scanning dense walls of prose.

Start each article with a direct summary answering the user’s primary question, then expand into concrete steps, realistic code snippets, and edge cases. Reviewing word count alongside reading and speaking time ensures every draft fits its format—whether a 60-character title tag, a 450-word video script, or an in-depth tutorial.`;

export const WordCounterTool: React.FC = () => {
  const pageConfig = getPageConfig('/word-counter')!;
  const [text, setText] = useState(DEFAULT_DRAFT);
  const [copied, setCopied] = useState(false);
  const trackedRef = useRef(false);

  const trackFirst = () => {
    if (!trackedRef.current) {
      trackedRef.current = true;
      trackToolUsed('word-counter', 'count-text');
    }
  };

  const stats = useMemo(() => computeDetailedWordCount(text), [text]);

  const handleCopySummary = () => {
    const summary = [
      `Words: ${stats.words}`,
      `Characters (with spaces): ${stats.charactersWithSpaces}`,
      `Characters (without spaces): ${stats.charactersWithoutSpaces}`,
      `Sentences: ${stats.sentences}`,
      `Paragraphs: ${stats.paragraphs}`,
      `Average Word Length: ${stats.avgWordLength} chars`,
      `Reading Time (~238 WPM): ${stats.readingTimeLabel}`,
      `Speaking Time (~130 WPM): ${stats.speakingTimeLabel}`,
    ].join('\n');
    navigator.clipboard.writeText(summary);
    trackResultCopied('word-counter', 'word-summary');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleNormalizeWhitespace = () => {
    setText((prev) => prev.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim());
    trackToolUsed('word-counter', 'clean-whitespace');
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
            On-Page SEO · Writing &amp; Length Metrics
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
            {pageConfig.h1}
          </h1>
          <p className="text-xs sm:text-sm text-text-muted max-w-2xl">
            {pageConfig.intro}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopySummary}
          className="w-full md:w-auto min-h-[44px] px-5 py-2.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl transition-colors flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'Copied Summary' : 'Copy Summary'}</span>
        </button>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs font-semibold text-text-muted">Words</div>
          <div className="text-2xl font-black font-mono tabular-nums text-purple-600 dark:text-purple-400 mt-1">
            {stats.words}
          </div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs font-semibold text-text-muted">Chars (with spaces)</div>
          <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
            {stats.charactersWithSpaces}
          </div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs font-semibold text-text-muted">Chars (no spaces)</div>
          <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
            {stats.charactersWithoutSpaces}
          </div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs font-semibold text-text-muted">Sentences</div>
          <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
            {stats.sentences}
          </div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs font-semibold text-text-muted">Paragraphs</div>
          <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
            {stats.paragraphs}
          </div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs font-semibold text-text-muted">Avg Word Length</div>
          <div className="text-2xl font-black font-mono tabular-nums text-text mt-1">
            {stats.avgWordLength}
          </div>
        </div>
      </div>

      {/* Textarea + Timing Strip */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="wc-textarea" className="text-xs font-extrabold uppercase tracking-wider text-text flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <span>Your Text Draft</span>
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleNormalizeWhitespace}
              className="text-xs font-semibold text-text-muted hover:text-purple-600 dark:hover:text-purple-400 cursor-pointer"
            >
              Trim Extra Whitespace
            </button>
            <button
              type="button"
              onClick={() => setText('')}
              className="text-xs font-semibold text-text-muted hover:text-text flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        <textarea
          id="wc-textarea"
          rows={12}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            trackFirst();
          }}
          placeholder="Start typing or paste your article, ad copy, or script..."
          className="w-full p-4 text-sm sm:text-base rounded-xl border border-input-border bg-input-bg text-input-text leading-relaxed focus:outline-none focus:ring-2 focus:ring-input-border-focus"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border">
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-2 border border-border">
            <div className="flex items-center gap-2.5 text-xs font-bold text-text">
              <BookOpen className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span>Reading Time (238 WPM)</span>
            </div>
            <span className="text-sm font-black font-mono tabular-nums text-text">
              {stats.readingTimeLabel}
            </span>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-2 border border-border">
            <div className="flex items-center gap-2.5 text-xs font-bold text-text">
              <Mic className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span>Speaking Time (130 WPM)</span>
            </div>
            <span className="text-sm font-black font-mono tabular-nums text-text">
              {stats.speakingTimeLabel}
            </span>
          </div>
        </div>
      </div>

      <ResultsMetaBar
        dataSource="Calculated locally (TypeScript)"
        onCopy={handleCopySummary}
        copied={copied}
        copyLabel="Copy Summary"
      />

      <ToolSeoSection
        contentLoader={() => import('../content/word-counter').then((m) => m.wordCounterContent)}
      />
    </div>
  );
};
