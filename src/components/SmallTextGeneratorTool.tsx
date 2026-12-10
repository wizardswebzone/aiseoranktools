import React, { useMemo, useState } from 'react';
import { Check, Copy, RotateCcw, Trash2, Type } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { getPageConfig } from '../seo/pages';
import { downloadBlob } from '../utils/imageTools';
import { SmallTextStyle, transformSmallText } from '../utils/textToolsDeterministic';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

const STYLES: Array<{ id: SmallTextStyle; name: string; description: string }> = [
  { id: 'small-caps', name: 'Small Caps', description: 'Crisp uniform uppercase-style compact letters for bios & headings' },
  { id: 'superscript', name: 'Superscript (Tiny Top)', description: 'Raised small glyphs great for annotations & handles' },
  { id: 'subscript', name: 'Subscript (Tiny Bottom)', description: 'Lowered compact Unicode letters & digits' },
  { id: 'bold-sans', name: 'Bold Sans Unicode', description: 'Heavy sans-serif glyphs that stay bold inside plain text' },
  { id: 'monospace', name: 'Monospace Unicode', description: 'Fixed-width terminal style glyphs for bio highlights' },
  { id: 'upside-down', name: 'Upside Down (Flipped)', description: '180-degree flipped Unicode string in reverse order' },
];

const DEFAULT_TEXT = 'AI SEO Rank Tools 2026';

export const SmallTextGeneratorTool: React.FC = () => {
  const pageConfig = getPageConfig('/small-text-generator')!;
  const [inputText, setInputText] = useState<string>(DEFAULT_TEXT);
  const [copiedStyle, setCopiedStyle] = useState<string | null>(null);

  const variants = useMemo(
    () =>
      STYLES.map((style) => ({
        ...style,
        output: transformSmallText(inputText, style.id),
      })),
    [inputText]
  );

  const exportText = useMemo(
    () => variants.map((v) => `${v.name}:\n${v.output}`).join('\n\n'),
    [variants]
  );

  const handleCopyStyle = async (id: string, value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedStyle(id);
      trackResultCopied('small-text-generator', id);
      setTimeout(() => setCopiedStyle(null), 1600);
    } catch {
      // Ignored
    }
  };

  const handleDownloadAll = () => {
    trackToolUsed('small-text-generator', 'download_all');
    const blob = new Blob([exportText], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, 'small-text-variants.txt');
  };

  const resultsNode = (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      {variants.map((v) => (
        <div
          key={v.id}
          className="p-4 rounded-xl bg-surface-2 border border-border flex flex-col justify-between gap-3"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-text">
                {v.name}
              </span>
              <button
                type="button"
                disabled={!v.output}
                onClick={() => handleCopyStyle(v.id, v.output)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-[#475569] hover:bg-[#334155] dark:bg-[#334155] dark:hover:bg-[#475569] text-white disabled:opacity-50 transition-colors cursor-pointer"
              >
                {copiedStyle === v.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedStyle === v.id ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p className="text-[11px] text-text-muted">{v.description}</p>
          </div>

          <div className="p-3 rounded-lg bg-surface border border-border text-sm sm:text-base font-medium text-text break-words min-h-[52px]">
            {v.output || <span className="text-text-muted text-xs">Preview appears here...</span>}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <ToolLayout
      toolSlug="small-text-generator"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      resultsTitle="All Unicode Text Styles (Live Preview)"
      results={resultsNode}
      copyText={variants[0]?.output || ''}
      copyButtonLabel="Copy Small Caps"
      onDownload={handleDownloadAll}
      downloadButtonLabel="Download All .txt"
      seoContentLoader={() =>
        import('../content/text-tools-2').then((m) => m.smallTextGeneratorContent)
      }
    >
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="small-text-input" className="text-xs sm:text-sm font-extrabold text-text flex items-center gap-2">
            <Type className="w-4 h-4 text-[#475569] dark:text-[#94A3B8]" />
            <span>Enter Text to Stylize</span>
          </label>
          <div className="flex items-center gap-3">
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
          id="small-text-input"
          rows={3}
          value={inputText}
          onChange={(e) => {
            setInputText(e.target.value);
            trackToolUsed('small-text-generator', 'type_text');
          }}
          placeholder="Type a bio, handle, caption headline, or tagline..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus text-sm leading-relaxed"
        />
      </div>
    </ToolLayout>
  );
};
