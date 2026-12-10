import React, { useMemo, useState } from 'react';
import { Hash, RotateCcw, Trash2 } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { getPageConfig, TOOL_ROUTES } from '../seo/pages';
import { downloadBlob } from '../utils/imageTools';
import { analyzeCharacterStats } from '../utils/textToolsDeterministic';
import { trackToolUsed } from '../utils/analytics';

const SAMPLE_DRAFT =
  `Compare all ${TOOL_ROUTES.length} free SEO, video, PDF, image, and text tools with instant character limits and zero mandatory logins.`;

export const CharacterCounterTool: React.FC = () => {
  const pageConfig = getPageConfig('/character-counter')!;
  const [text, setText] = useState<string>(SAMPLE_DRAFT);

  const stats = useMemo(() => analyzeCharacterStats(text), [text]);

  const summaryReport = useMemo(() => {
    const lines = [
      `Characters (with spaces): ${stats.charactersWithSpaces}`,
      `Characters (without spaces): ${stats.charactersWithoutSpaces}`,
      `Words: ${stats.words}`,
      `Sentences: ${stats.sentences}`,
      `Paragraphs: ${stats.paragraphs}`,
      `Lines: ${stats.lines}`,
      `UTF-8 Size: ${stats.utf8Bytes} bytes`,
      `Reading Time: ~${stats.readingTimeSeconds}s`,
      `Speaking Time: ~${stats.speakingTimeSeconds}s`,
      '',
      'Platform Limit Checks:',
      ...stats.platformLimits.map(
        (p) => `- ${p.label}: ${p.current} / ${p.limit} (${p.status.toUpperCase()})`
      ),
    ];
    return lines.join('\n');
  }, [stats]);

  const handleDownload = () => {
    trackToolUsed('character-counter', 'download_report');
    const blob = new Blob([summaryReport], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, 'character-count-report.txt');
  };

  const resultsNode = (
    <div className="space-y-5">
      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-surface-2 border border-border">
          <div className="text-xs font-bold text-text-muted">Chars (With Spaces)</div>
          <div className="text-2xl font-black font-mono text-text mt-0.5">
            {stats.charactersWithSpaces}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-surface-2 border border-border">
          <div className="text-xs font-bold text-text-muted">Chars (No Spaces)</div>
          <div className="text-2xl font-black font-mono text-text mt-0.5">
            {stats.charactersWithoutSpaces}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-surface-2 border border-border">
          <div className="text-xs font-bold text-text-muted">Words / Sentences</div>
          <div className="text-2xl font-black font-mono text-text mt-0.5">
            {stats.words} <span className="text-sm font-bold text-text-muted">/ {stats.sentences}</span>
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-surface-2 border border-border">
          <div className="text-xs font-bold text-text-muted">UTF-8 Bytes / Lines</div>
          <div className="text-2xl font-black font-mono text-text mt-0.5">
            {stats.utf8Bytes}B <span className="text-sm font-bold text-text-muted">/ {stats.lines}L</span>
          </div>
        </div>
      </div>

      {/* Platform Ceiling Gauges */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-muted">
          SEO &amp; Social Platform Length Limits
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {stats.platformLimits.map((p) => {
            const pct = Math.min(100, Math.round((p.current / p.limit) * 100));
            const barColor =
              p.status === 'over'
                ? 'bg-rose-600 dark:bg-rose-500'
                : p.status === 'warning'
                  ? 'bg-amber-600 dark:bg-amber-500'
                  : 'bg-emerald-600 dark:bg-emerald-500';
            const badgeStyle =
              p.status === 'over'
                ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                : p.status === 'warning'
                  ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                  : 'bg-surface-2 text-text border-border';

            return (
              <div
                key={p.id}
                className="p-3 rounded-xl bg-surface-2 border border-border space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-text">{p.label}</span>
                  <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${badgeStyle}`}>
                    {p.current} / {p.limit}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface border border-border overflow-hidden">
                  <div className={`h-full ${barColor} transition-all`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Timing & Top Repeated Keywords */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-surface-2 border border-border space-y-1.5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-text-muted">
            Reading &amp; Speaking Estimates
          </div>
          <p className="text-xs sm:text-sm text-text">
            Silent Reading (~238 wpm): <strong className="font-mono">{stats.readingTimeSeconds}s</strong>
          </p>
          <p className="text-xs sm:text-sm text-text">
            Voice Narration (~130 wpm): <strong className="font-mono">{stats.speakingTimeSeconds}s</strong>
          </p>
          <p className="text-xs sm:text-sm text-text">
            Paragraph Blocks: <strong className="font-mono">{stats.paragraphs}</strong>
          </p>
        </div>

        <div className="p-4 rounded-xl bg-surface-2 border border-border space-y-2">
          <div className="text-xs font-extrabold uppercase tracking-wider text-text-muted">
            Top Content Words
          </div>
          {stats.topKeywords.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {stats.topKeywords.map((kw) => (
                <span
                  key={kw.word}
                  className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-surface border border-border text-text"
                >
                  {kw.word} <span className="font-mono text-text-muted">({kw.count})</span>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-text-muted">Type at least 3-letter words to extract top repeated terms.</p>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <ToolLayout
      toolSlug="character-counter"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      resultsTitle="Live Character Counts & Platform Limits"
      results={resultsNode}
      copyText={summaryReport}
      copyButtonLabel="Copy Metrics Report"
      onDownload={handleDownload}
      downloadButtonLabel="Download Report .txt"
      seoContentLoader={() =>
        import('../content/text-tools-2').then((m) => m.characterCounterContent)
      }
    >
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="char-counter-input" className="text-xs sm:text-sm font-extrabold text-text flex items-center gap-2">
            <Hash className="w-4 h-4 text-[#475569] dark:text-[#94A3B8]" />
            <span>Paste Text to Count Characters &amp; Limits</span>
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setText(SAMPLE_DRAFT)}
              className="inline-flex items-center gap-1 text-xs font-bold text-text-muted hover:text-text cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Sample</span>
            </button>
            <button
              type="button"
              onClick={() => setText('')}
              className="inline-flex items-center gap-1 text-xs font-bold text-text-muted hover:text-danger cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        <textarea
          id="char-counter-input"
          rows={6}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            trackToolUsed('character-counter', 'measure_text');
          }}
          placeholder="Type or paste a meta title, description, tweet, SMS alert, or full article..."
          className="w-full px-3.5 py-2.5 rounded-xl border text-sm leading-relaxed"
        />
      </div>
    </ToolLayout>
  );
};
