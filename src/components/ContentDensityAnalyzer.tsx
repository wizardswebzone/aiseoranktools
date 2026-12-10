import React, { useState, useMemo, useRef } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileCheck,
  FileText,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import { computeContentAudit, downloadCsvFile, generateSlug } from '../utils/seoDeterministic';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

export const ContentDensityAnalyzer: React.FC = () => {
  const [content, setContent] = useState<string>(
    `Search engine optimization (SEO) is one of the most durable ways to build steady organic traffic and scale an online business in 2026. Whether you are running an e-commerce store, a SaaS platform, a professional agency, or an editorial publication, Google search delivers high-intent visitors with unmatched conversion potential.

To begin ranking on page one, focus on search intent and user satisfaction. When users enter search queries, Google evaluates content relevance, topical depth, and Core Web Vitals to deliver the best answer. Fast server response times and clean mobile-friendly design directly impact your search rankings.

Next, craft high-quality long-form content with clear heading structures (H1, H2, and H3) that thoroughly address user questions. Include relevant structured data schema to capture Google rich snippets and answer cards. Maintaining a natural keyword distribution without over-optimization protects your website against algorithmic spam updates.

Finally, establish topical authority by building comprehensive topic clusters and linking between relevant supporting guides. Consistently auditing your on-page keyword density and readability ensures every article is primed for maximum Google search visibility.`
  );
  const [targetKeyword, setTargetKeyword] = useState<string>('SEO');
  const [copied, setCopied] = useState(false);
  const trackedEditRef = useRef(false);

  // Deterministic plain TypeScript calculation (words, chars, density, readability, heading hierarchy)
  const audit = useMemo(
    () => computeContentAudit(content, targetKeyword),
    [content, targetKeyword]
  );

  const stats = audit;
  const targetKwStats = audit.targetKeywordStats;

  const handleCopyAudit = () => {
    const lines = [
      `Words: ${stats.words}`,
      `Characters: ${stats.characters} (${stats.charactersNoSpaces} no spaces)`,
      `Reading Time: ~${stats.readingTimeMinutes} min`,
      `Flesch Score: ${stats.fleschScore}/100 (${stats.fleschGrade})`,
      `Headings: H1=${stats.h1Count}, H2=${stats.h2Count}, H3=${stats.h3Count}`,
      targetKwStats ? `Target Keyword "${targetKeyword}": ${targetKwStats.percentage}% (${targetKwStats.count}x)` : '',
      '',
      'Top Repeated Words:',
      ...stats.keywordDensity.map((k) => `${k.word}: ${k.count}x (${k.percentage}%)`),
    ].filter(Boolean);
    navigator.clipboard.writeText(lines.join('\n'));
    trackResultCopied('content-audit', 'summary');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCsv = () => {
    const headers = ['Metric / Keyword', 'Count / Value', 'Percentage / Grade', 'Category'];
    const rows: Array<Array<unknown>> = [
      ['Total Words', stats.words, '', 'Summary'],
      ['Characters (Total)', stats.characters, '', 'Summary'],
      ['Characters (No Spaces)', stats.charactersNoSpaces, '', 'Summary'],
      ['Reading Time (min)', stats.readingTimeMinutes, '', 'Summary'],
      ['Flesch Score', stats.fleschScore, stats.fleschGrade, 'Readability'],
      ['Headings (H1 / H2 / H3)', `${stats.h1Count} / ${stats.h2Count} / ${stats.h3Count}`, stats.headingAnalysis.isValidHierarchy ? 'Valid Hierarchy' : 'Check Hierarchy', 'Headings'],
      ...(targetKwStats
        ? [[targetKwStats.keyword, targetKwStats.count, `${targetKwStats.percentage}%`, 'Target Keyword']]
        : []),
      ...stats.keywordDensity.map((d) => [d.word, d.count, `${d.percentage}%`, 'Top Keyword']),
    ];
    downloadCsvFile(`content-audit-${generateSlug(targetKeyword) || 'draft'}.csv`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Top Tool Card Above The Fold */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
            Content Keyword Density &amp; Readability Audit
          </h1>
          <p className="text-xs sm:text-sm text-text-muted mt-1 max-w-2xl font-normal">
            Analyze web content to verify target keyword distribution, reading ease scores, and structured heading hierarchy.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setContent(
              `Affiliate marketing and comparison content represent a practical organic traffic model. In this guide, you will learn how to evaluate popular products, structure clear comparison tables, and organize helpful product research.\n\nFirst, align with exact search intent. When visitors search for "best" or "review", they are actively comparing options. By offering transparent pros and cons and factual specifications, you create genuinely useful guides.\n\nSecond, implement Schema.org Product structured data and keep page layouts fast and readable across mobile devices.`
            );
            setTargetKeyword('affiliate');
            trackToolUsed('content-audit', 'load-example');
          }}
          className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-xs font-bold text-text bg-surface-2 hover:bg-surface-2 rounded-xl transition-colors border border-border shrink-0 cursor-pointer"
        >
          Load Marketing Example
        </button>
      </div>

      {/* Key Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-surface border border-border rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-text-muted font-semibold mb-1">
            <span>Total Words</span>
            <FileText className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-text">{stats.words}</div>
          <div className="text-[11px] text-text-muted mt-1">
            {stats.words >= 1500 ? '✅ Comprehensive Long-Form' : stats.words >= 800 ? 'Standard Post' : 'Needs Expansion (>800w)'}
          </div>
        </div>

        <div className="bg-surface border border-border rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-text-muted font-semibold mb-1">
            <span>Reading Time</span>
            <Clock className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-text">
            ~{stats.readingTimeMinutes} min
          </div>
          <div className="text-[11px] text-text-muted mt-1">
            Avg speed 200 words/min
          </div>
        </div>

        <div className="bg-surface border border-border rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-text-muted font-semibold mb-1">
            <span>Flesch Readability</span>
            <BookOpen className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-text">
            {stats.fleschScore} <span className="text-xs text-text-muted font-normal">/ 100</span>
          </div>
          <div className="text-[11px] text-text-muted mt-1 truncate">
            {stats.fleschGrade}
          </div>
        </div>

        <div className="bg-surface border border-border rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-text-muted font-semibold mb-1">
            <span>Sentences / Paragraphs</span>
            <TrendingUp className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-text">
            {stats.sentences} / {stats.paragraphs}
          </div>
          <div className="text-[11px] text-text-muted mt-1">
            Avg {stats.paragraphs > 0 ? (stats.words / stats.paragraphs).toFixed(0) : 0} words / paragraph
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[420px]">
        {/* Left Column: Text Input */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label htmlFor="content-audit-textarea" className="text-xs font-bold text-text uppercase tracking-wider">
                Paste Article or Web Page Content
              </label>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-text-muted">
                  Target Keyword:
                </span>
                <input
                  type="text"
                  value={targetKeyword}
                  onChange={(e) => setTargetKeyword(e.target.value)}
                  placeholder="Primary keyword"
                  className="px-2.5 py-1 text-xs border border-border rounded focus:outline-none focus:ring-1 focus:ring-blue-500 w-36 font-semibold"
                />
              </div>
            </div>

            <textarea
              id="content-audit-textarea"
              rows={14}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (!trackedEditRef.current) {
                  trackedEditRef.current = true;
                  trackToolUsed('content-audit', 'analyze-input');
                }
              }}
              placeholder="Paste your blog draft or article here to analyze..."
              className="w-full p-4 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed font-sans"
            />

            <div className="flex items-center justify-between text-xs text-text-muted pt-2 border-t border-border">
              <span>{stats.characters} total characters ({stats.charactersNoSpaces} without spaces)</span>
              <button
                type="button"
                onClick={() => setContent('')}
                className="text-text-muted hover:text-text flex items-center gap-1 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear Text
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Density & SEO Checks */}
        <div className="lg:col-span-4 space-y-4">
          {/* Target Keyword Alert Box */}
          {targetKwStats && (
            <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text uppercase tracking-wider">
                  Primary Keyword Check
                </span>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded ${
                    targetKwStats.isOverOptimized
                      ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                      : targetKwStats.isOptimal
                      ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {targetKwStats.isOverOptimized
                    ? '⚠️ Keyword Stuffing'
                    : targetKwStats.isOptimal
                    ? '✅ Optimal Density'
                    : 'Low Frequency'}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-surface-2 rounded-lg border border-border text-xs">
                <div>
                  <div className="text-text-muted">Keyword</div>
                  <div className="font-bold text-text">"{targetKeyword}"</div>
                </div>
                <div className="text-right">
                  <div className="text-text-muted">Density</div>
                  <div className="font-bold text-text">
                    {targetKwStats.percentage}% ({targetKwStats.count} times)
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-text-muted leading-normal">
                {targetKwStats.isOverOptimized
                  ? 'Warning: Your keyword density exceeds 3.0%. Google may flag this as search spam. Reduce repetitions and use synonyms.'
                  : targetKwStats.isOptimal
                  ? 'Great job! 1.0% - 2.5% density is the optimal sweet spot recommended for Google search rankings.'
                  : 'Consider naturally incorporating your target keyword a few more times, especially in the first 100 words.'}
              </p>
            </div>
          )}

          {/* Top Repeated Keywords */}
          <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-3">
            <span className="text-xs font-bold text-text uppercase tracking-wider block">
              Top Repeated Words (Excl. Stopwords)
            </span>

            <div tabIndex={0} className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {stats.keywordDensity.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2 rounded-md hover:bg-surface-2 text-xs border border-transparent hover:border-border transition-colors"
                >
                  <span className="font-medium text-text capitalize">
                    {item.word}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-text-muted">{item.count}x</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-1.5 py-0.5 rounded text-[11px]">
                      {item.percentage}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {/* Heading Structure Summary */}
          <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-text uppercase tracking-wider">
                Heading Structure
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  stats.headingAnalysis.isValidHierarchy
                    ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                }`}
              >
                {stats.headingAnalysis.totalHeadings === 0
                  ? 'No Headings'
                  : stats.headingAnalysis.isValidHierarchy
                  ? 'Valid Hierarchy'
                  : 'Check Order'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 rounded bg-surface-2 border border-border">
                <div className="text-[10px] text-text-muted font-bold">H1</div>
                <div className="font-black text-text">{stats.h1Count}</div>
              </div>
              <div className="p-2 rounded bg-surface-2 border border-border">
                <div className="text-[10px] text-text-muted font-bold">H2</div>
                <div className="font-black text-text">{stats.h2Count}</div>
              </div>
              <div className="p-2 rounded bg-surface-2 border border-border">
                <div className="text-[10px] text-text-muted font-bold">H3</div>
                <div className="font-black text-text">{stats.h3Count}</div>
              </div>
            </div>

            {stats.headingAnalysis.issues.length > 0 && (
              <ul className="space-y-1 text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg p-2.5">
                {stats.headingAnalysis.issues.map((issue, idx) => (
                  <li key={idx}>• {issue}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Standardized Results Meta Bar */}
      <ResultsMetaBar
        dataSource="Calculated locally (TypeScript)"
        country="Global"
        onCopy={handleCopyAudit}
        copied={copied}
        copyLabel="Copy Audit"
        onExportCsv={handleExportCsv}
      />

      {/* SEO Content Section */}
      <ToolSeoSection
        contentLoader={() => import('../content/content-audit').then((m) => m.contentAuditContent)}
      />
    </div>
  );
};
