import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, RotateCcw, Trash2 } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { getPageConfig } from '../seo/pages';
import { downloadBlob } from '../utils/imageTools';
import { ReverseMode, isPalindrome, reverseTextTransform } from '../utils/textToolsDeterministic';
import { trackToolUsed } from '../utils/analytics';

const MODES: Array<{ id: ReverseMode; label: string; hint: string }> = [
  { id: 'characters', label: 'Reverse Entire String', hint: 'abc def -> fed cba' },
  { id: 'words-order', label: 'Reverse Word Order', hint: 'one two three -> three two one' },
  { id: 'each-word', label: 'Reverse Each Word', hint: 'hello world -> olleh dlrow' },
  { id: 'lines-order', label: 'Reverse Line Order', hint: 'Bottom line to top line' },
  { id: 'mirror-flip', label: 'Mirror Flip (Upside Down)', hint: 'Unicode inverted characters' },
];

const DEFAULT_TEXT = `A man a plan a canal Panama
Search Intelligence Suite`;

export const ReverseTextTool: React.FC = () => {
  const pageConfig = getPageConfig('/reverse-text')!;
  const [inputText, setInputText] = useState<string>(DEFAULT_TEXT);
  const [mode, setMode] = useState<ReverseMode>('characters');

  const reversedOutput = useMemo(
    () => reverseTextTransform(inputText, mode),
    [inputText, mode]
  );

  const palindromeMatch = useMemo(() => isPalindrome(inputText), [inputText]);

  const handleDownload = () => {
    trackToolUsed('reverse-text', 'download_txt');
    const blob = new Blob([reversedOutput], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, `reversed-${mode}.txt`);
  };

  const resultsNode = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
        <div className="flex items-center gap-2">
          <span className="text-text-muted">Palindrome Check:</span>
          <span
            className={`px-2 py-0.5 rounded font-bold border ${
              palindromeMatch
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                : 'bg-surface-2 text-text-muted border-border'
            }`}
          >
            {palindromeMatch ? 'Yes — True Palindrome' : 'No (Not a full palindrome)'}
          </span>
        </div>
        <span className="font-mono text-text-muted">
          {Array.from(reversedOutput).length} Unicode chars
        </span>
      </div>

      <textarea
        aria-label="Reversed text output"
        readOnly
        rows={5}
        value={reversedOutput}
        className="w-full px-3.5 py-2.5 rounded-xl border border-input-border text-sm font-mono leading-relaxed bg-surface-2 text-text"
      />
    </div>
  );

  return (
    <ToolLayout
      toolSlug="reverse-text"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      resultsTitle="Reversed Output"
      results={resultsNode}
      copyText={reversedOutput}
      copyButtonLabel="Copy Output"
      onDownload={handleDownload}
      downloadButtonLabel="Download .txt"
      seoContentLoader={() => import('../content/text-tools-2').then((m) => m.reverseTextContent)}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="reverse-input" className="text-xs sm:text-sm font-extrabold text-text flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-[#475569] dark:text-[#94A3B8]" />
            <span>Input Text or Multi-Line List</span>
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setInputText('A man, a plan, a canal: Panama')}
              className="text-xs font-bold text-primary hover:underline cursor-pointer"
            >
              Test Palindrome
            </button>
            <button
              type="button"
              onClick={() => setInputText(DEFAULT_TEXT)}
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
          id="reverse-input"
          rows={4}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Type or paste words, phrases, or lines to reverse..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-input-border bg-input-bg text-input-text text-sm leading-relaxed"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {MODES.map((m) => {
            const active = m.id === mode;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMode(m.id);
                  trackToolUsed('reverse-text', m.id);
                }}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#475569] dark:bg-[#334155] text-white border-[#475569] dark:border-[#64748B]'
                    : 'bg-surface-2 hover:bg-border text-text border-border'
                }`}
              >
                <div className="text-xs font-extrabold">{m.label}</div>
                <div
                  className={`text-[11px] mt-0.5 ${
                    active ? 'text-white/85' : 'text-text-muted'
                  }`}
                >
                  {m.hint}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </ToolLayout>
  );
};
