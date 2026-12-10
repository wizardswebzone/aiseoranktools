import React, { useMemo, useState } from 'react';
import { ArrowUpDown, CaseSensitive, RotateCcw, Trash2 } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { getPageConfig } from '../seo/pages';
import { downloadBlob } from '../utils/imageTools';
import { CaseMode, convertTextCase } from '../utils/textToolsDeterministic';
import { trackToolUsed } from '../utils/analytics';

const CASE_MODES: Array<{ id: CaseMode; label: string; example: string }> = [
  { id: 'upper', label: 'UPPERCASE', example: 'HELLO WORLD' },
  { id: 'lower', label: 'lowercase', example: 'hello world' },
  { id: 'title', label: 'Title Case', example: 'Guide to Technical SEO' },
  { id: 'sentence', label: 'Sentence case', example: 'Start clean headlines. Fix caps.' },
  { id: 'camel', label: 'camelCase', example: 'searchEngineAudit' },
  { id: 'snake', label: 'snake_case', example: 'search_engine_audit' },
  { id: 'kebab', label: 'kebab-case', example: 'search-engine-audit' },
  { id: 'alternating', label: 'aLtErNaTiNg', example: 'aLtErNaTiNg' },
];

const DEFAULT_SAMPLE = `how to audit technical seo for a large website
top 10 meta description tips in 2026
image compressor tool guide`;

export const CaseConverterTool: React.FC = () => {
  const pageConfig = getPageConfig('/case-converter')!;
  const [inputText, setInputText] = useState<string>(DEFAULT_SAMPLE);
  const [mode, setMode] = useState<CaseMode>('title');

  const convertedText = useMemo(
    () => convertTextCase(inputText, mode),
    [inputText, mode]
  );

  const wordCount = useMemo(
    () => (convertedText.trim() ? convertedText.trim().split(/\s+/).length : 0),
    [convertedText]
  );

  const lineCount = useMemo(
    () => (convertedText ? convertedText.split(/\r?\n/).length : 0),
    [convertedText]
  );

  const handleSelectMode = (nextMode: CaseMode) => {
    setMode(nextMode);
    trackToolUsed('case-converter', nextMode);
  };

  const handleApplyToInput = () => {
    setInputText(convertedText);
    trackToolUsed('case-converter', 'apply_to_input');
  };

  const handleDownload = () => {
    trackToolUsed('case-converter', 'download_txt');
    const blob = new Blob([convertedText], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, `converted-${mode}.txt`);
  };

  const resultsNode = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted font-semibold">
        <span>
          Active Format: <strong className="text-text">{CASE_MODES.find((m) => m.id === mode)?.label}</strong>
        </span>
        <span className="font-mono">
          {convertedText.length} chars · {wordCount} words · {lineCount} lines
        </span>
      </div>

      <textarea
        aria-label="Converted text output"
        readOnly
        rows={6}
        value={convertedText}
        className="w-full px-3.5 py-2.5 rounded-xl border border-input-border text-sm font-mono leading-relaxed bg-surface-2 text-text"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-text-muted">
          Multi-line lists remain separated row by row automatically.
        </span>
        <button
          type="button"
          disabled={!convertedText}
          onClick={handleApplyToInput}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface-2 hover:bg-border text-text disabled:opacity-50 transition-colors cursor-pointer"
        >
          <ArrowUpDown className="w-3.5 h-3.5" />
          <span>Use Output as New Input</span>
        </button>
      </div>
    </div>
  );

  return (
    <ToolLayout
      toolSlug="case-converter"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      resultsTitle="Converted Output"
      results={resultsNode}
      copyText={convertedText}
      copyButtonLabel="Copy Output"
      onDownload={handleDownload}
      downloadButtonLabel="Download .txt"
      seoContentLoader={() => import('../content/text-tools-1').then((m) => m.caseConverterContent)}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="case-input" className="text-xs sm:text-sm font-extrabold text-text flex items-center gap-2">
            <CaseSensitive className="w-4 h-4 text-[#475569] dark:text-[#94A3B8]" />
            <span>Source Text (Single String or Multi-Line List)</span>
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setInputText(DEFAULT_SAMPLE)}
              className="inline-flex items-center gap-1 text-xs font-bold text-text-muted hover:text-text cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Sample</span>
            </button>
            <button
              type="button"
              onClick={() => setInputText('')}
              className="inline-flex items-center gap-1 text-xs font-bold text-text-muted hover:text-danger cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        <textarea
          id="case-input"
          rows={5}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Paste text headlines, bullet lists, CSV columns, or camelCase identifiers here..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-input-border bg-input-bg text-input-text text-sm leading-relaxed"
        />

        <div className="space-y-1.5 pt-1">
          <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
            Choose Case Format
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {CASE_MODES.map((m) => {
              const active = m.id === mode;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelectMode(m.id)}
                  className={`px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#475569] dark:bg-[#334155] text-white border-[#475569] dark:border-[#64748B] shadow-xs'
                      : 'bg-surface-2 hover:bg-border text-text border-border'
                  }`}
                >
                  <div className="text-xs sm:text-sm font-extrabold">{m.label}</div>
                  <div
                    className={`text-[11px] truncate mt-0.5 ${
                      active ? 'text-white/85' : 'text-text-muted'
                    }`}
                  >
                    {m.example}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </ToolLayout>
  );
};
