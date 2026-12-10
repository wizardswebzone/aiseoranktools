import React, { useMemo, useState } from 'react';
import { RotateCcw, Trash2, WrapText } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { getPageConfig } from '../seo/pages';
import { downloadBlob } from '../utils/imageTools';
import { LineBreakMode, removeLineBreaks } from '../utils/textToolsDeterministic';
import { trackToolUsed } from '../utils/analytics';

const SAMPLE_WRAPPED_TEXT = `Search engine crawlers evaluate headings,
clean internal linking, and structured
paragraphs when indexing editorial pages.

Removing jagged PDF line breaks improves
mobile readability and simplifies copying
metadata directly into your CMS.`;

export const RemoveLineBreaksTool: React.FC = () => {
  const pageConfig = getPageConfig('/remove-line-breaks')!;
  const [inputText, setInputText] = useState<string>(SAMPLE_WRAPPED_TEXT);
  const [mode, setMode] = useState<LineBreakMode>('keep-paragraphs');
  const [separator, setSeparator] = useState<string>(' ');
  const [trimEachLine, setTrimEachLine] = useState<boolean>(true);

  const cleanedText = useMemo(
    () => removeLineBreaks(inputText, mode, separator, trimEachLine),
    [inputText, mode, separator, trimEachLine]
  );

  const inputLines = inputText ? inputText.split(/\r?\n/).length : 0;
  const outputLines = cleanedText ? cleanedText.split(/\r?\n/).length : 0;

  const handleDownload = () => {
    trackToolUsed('remove-line-breaks', 'download_txt');
    const blob = new Blob([cleanedText], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, 'unwrapped-text.txt');
  };

  const resultsNode = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted font-semibold">
        <span>
          Lines reduced: <strong className="font-mono text-text">{inputLines}</strong> &rarr;{' '}
          <strong className="font-mono text-text">{outputLines}</strong>
        </span>
        <span className="font-mono">
          {cleanedText.length} characters
        </span>
      </div>
      <textarea
        aria-label="Cleaned text without unwanted line breaks"
        readOnly
        rows={6}
        value={cleanedText}
        className="w-full px-3.5 py-2.5 rounded-xl border text-sm leading-relaxed bg-surface-2"
      />
    </div>
  );

  return (
    <ToolLayout
      toolSlug="remove-line-breaks"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      resultsTitle="Cleaned Output"
      results={resultsNode}
      copyText={cleanedText}
      copyButtonLabel="Copy Output"
      onDownload={handleDownload}
      downloadButtonLabel="Download .txt"
      seoContentLoader={() =>
        import('../content/text-tools-1').then((m) => m.removeLineBreaksContent)
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="rlb-input" className="text-xs sm:text-sm font-extrabold text-text flex items-center gap-2">
            <WrapText className="w-4 h-4 text-[#475569] dark:text-[#94A3B8]" />
            <span>Paste Text with Hard Line Breaks</span>
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setInputText(SAMPLE_WRAPPED_TEXT)}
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
          id="rlb-input"
          rows={6}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Paste PDF paragraphs, multi-line emails, or vertical keyword lists here..."
          className="w-full px-3.5 py-2.5 rounded-xl border text-sm leading-relaxed"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="rlb-mode" className="text-xs font-bold text-text">
              Line Break Mode
            </label>
            <select
              id="rlb-mode"
              value={mode}
              onChange={(e) => {
                setMode(e.target.value as LineBreakMode);
                trackToolUsed('remove-line-breaks', e.target.value);
              }}
              className="w-full px-3 py-2 rounded-xl border text-sm font-semibold"
            >
              <option value="keep-paragraphs">Keep Paragraph Breaks (Recommended)</option>
              <option value="remove-all">Remove All Line Breaks</option>
              <option value="collapse-blank-lines">Collapse Blank Lines Only</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="rlb-sep" className="text-xs font-bold text-text">
              Join Separator
            </label>
            <select
              id="rlb-sep"
              value={separator}
              onChange={(e) => setSeparator(e.target.value)}
              disabled={mode === 'collapse-blank-lines'}
              className="w-full px-3 py-2 rounded-xl border text-sm font-semibold disabled:opacity-50"
            >
              <option value=" ">Single Space (" ")</option>
              <option value=", ">Comma + Space (", ")</option>
              <option value="">No Space ("")</option>
            </select>
          </div>

          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-text cursor-pointer">
              <input
                type="checkbox"
                checked={trimEachLine}
                onChange={(e) => setTrimEachLine(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span>Trim extra spaces per line</span>
            </label>
          </div>
        </div>
      </div>
    </ToolLayout>
  );
};
