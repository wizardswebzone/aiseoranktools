import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, EyeOff, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { getPageConfig } from '../seo/pages';
import { downloadBlob } from '../utils/imageTools';
import {
  INVISIBLE_CHARS,
  generateInvisibleString,
  inspectAndCleanInvisible,
} from '../utils/textToolsDeterministic';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

function loadInvisibleContent(pagePath: string) {
  if (
    pagePath === '/invisible-character-for-whatsapp' ||
    pagePath === '/invisible-character-for-free-fire'
  ) {
    return import('../content/preset-pages').then((m) =>
      pagePath === '/invisible-character-for-whatsapp'
        ? m.invisibleCharacterWhatsappContent
        : m.invisibleCharacterFreeFireContent
    );
  }
  return import('../content/text-tools-1').then((m) => m.invisibleCharacterContent);
}

export interface InvisibleCharacterToolProps {
  pagePath?: string;
  presetPlatform?: 'default' | 'whatsapp' | 'free-fire';
}

const SAMPLE_CORRUPTED =
  'Top\u200B SEO Audit\u200B Checklist\u00A0(2026)\u3164';

export const InvisibleCharacterTool: React.FC<InvisibleCharacterToolProps> = ({
  pagePath = '/invisible-character',
  presetPlatform = 'default',
}) => {
  const pageConfig = getPageConfig(pagePath) || getPageConfig('/invisible-character')!;
  const defaultCharId = presetPlatform === 'whatsapp' ? 'zwsp' : INVISIBLE_CHARS[1].id;
  const [selectedId, setSelectedId] = useState<string>(defaultCharId);
  const [repeatCount, setRepeatCount] = useState<number>(presetPlatform === 'free-fire' ? 1 : 3);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [inspectInput, setInspectInput] = useState<string>(SAMPLE_CORRUPTED);

  useEffect(() => {
    setSelectedId(presetPlatform === 'whatsapp' ? 'zwsp' : INVISIBLE_CHARS[1].id);
    setRepeatCount(presetPlatform === 'free-fire' ? 1 : 3);
  }, [pagePath, presetPlatform]);

  const selectedSpec = useMemo(
    () => INVISIBLE_CHARS.find((c) => c.id === selectedId) || INVISIBLE_CHARS[0],
    [selectedId]
  );

  const generatedBlank = useMemo(
    () => generateInvisibleString(selectedSpec.char, repeatCount),
    [selectedSpec, repeatCount]
  );

  const inspection = useMemo(
    () => inspectAndCleanInvisible(inspectInput),
    [inspectInput]
  );

  const copyValue = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      trackResultCopied('invisible-character', id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleDownloadClean = () => {
    trackToolUsed('invisible-character', 'download_cleaned');
    const blob = new Blob([inspection.cleanedText], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, 'cleaned-text.txt');
  };

  const resultsNode = (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-surface-2 border border-border">
          <div className="text-xs font-bold text-text-muted">Generated Blank Length</div>
          <div className="text-xl font-black font-mono text-text mt-0.5">
            {generatedBlank.length} chars ({selectedSpec.codePoint})
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-surface-2 border border-border">
          <div className="text-xs font-bold text-text-muted">Hidden Chars Detected</div>
          <div className="text-xl font-black font-mono text-text mt-0.5">
            {inspection.totalFound}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-surface-2 border border-border">
          <div className="text-xs font-bold text-text-muted">Cleaned Output Length</div>
          <div className="text-xl font-black font-mono text-text mt-0.5">
            {inspection.cleanedText.length} chars
          </div>
        </div>
      </div>

      {inspection.breakdown.length > 0 ? (
        <div className="rounded-xl border border-border overflow-hidden">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-surface-2 text-text-muted font-bold uppercase text-[11px] tracking-wider">
              <tr>
                <th className="px-4 py-2.5">Code Point</th>
                <th className="px-4 py-2.5">Unicode Name</th>
                <th className="px-4 py-2.5 text-right">Occurrences</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-surface">
              {inspection.breakdown.map((row) => (
                <tr key={row.codePoint}>
                  <td className="px-4 py-2.5 font-mono font-bold text-text">{row.codePoint}</td>
                  <td className="px-4 py-2.5 text-text">{row.name}</td>
                  <td className="px-4 py-2.5 font-mono font-bold text-right text-text">
                    {row.count}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300">
          No hidden zero-width or filler Unicode characters detected in the scrubbed text.
        </div>
      )}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
            Scrubbed Plain Text (Hidden Characters Removed)
          </span>
          <button
            type="button"
            onClick={() => copyValue(inspection.cleanedText, 'cleaned')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline cursor-pointer"
          >
            {copiedId === 'cleaned' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedId === 'cleaned' ? 'Copied Clean Text' : 'Copy Clean Text'}</span>
          </button>
        </div>
        <pre className="p-3.5 rounded-xl bg-surface-2 border border-border font-mono text-xs sm:text-sm text-text whitespace-pre-wrap break-words">
          {inspection.cleanedText || '(Empty text)'}
        </pre>
      </div>
    </div>
  );

  return (
    <ToolLayout
      toolSlug={pagePath.replace(/^\//, '') || 'invisible-character'}
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      resultsTitle="Generated Blank & Hidden Character Scrubber"
      results={resultsNode}
      copyText={inspection.cleanedText}
      copyButtonLabel="Copy Clean Text"
      onDownload={handleDownloadClean}
      downloadButtonLabel="Download Clean .txt"
      seoContentLoader={() => loadInvisibleContent(pagePath)}
    >
      {/* Quick Copy Invisible Characters Directory */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-extrabold text-text flex items-center gap-2">
            <EyeOff className="w-4 h-4 text-[#475569] dark:text-[#94A3B8]" />
            <span>1. Copy an Invisible Unicode Character</span>
          </h2>
          <span className="text-xs text-text-muted font-medium">
            Pick a glyph for blank names, bios, or formatting
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {INVISIBLE_CHARS.map((spec) => {
            const isSelected = spec.id === selectedId;
            return (
              <div
                key={spec.id}
                className={`p-3.5 rounded-xl border transition-colors flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-[#475569] dark:border-[#94A3B8] bg-surface-2'
                    : 'border-border bg-surface hover:bg-surface-2/60'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedId(spec.id)}
                      className="text-left font-bold text-sm text-text hover:text-primary cursor-pointer"
                    >
                      {spec.name}
                    </button>
                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-surface-2 border border-border text-text-muted shrink-0">
                      {spec.codePoint}
                    </span>
                  </div>
                  <p className="text-xs text-text-muted leading-relaxed">{spec.description}</p>
                  <p className="text-[11px] font-medium text-text-muted">
                    Best for: <span className="text-text">{spec.useCase}</span>
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedId(spec.id)}
                    className="text-xs font-bold text-text-muted hover:text-text cursor-pointer"
                  >
                    {isSelected ? 'Selected for multiplier' : 'Select'}
                  </button>
                  <button
                    type="button"
                    onClick={() => copyValue(spec.char, `single-${spec.id}`)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#475569] hover:bg-[#334155] dark:bg-[#334155] dark:hover:bg-[#475569] text-white transition-colors cursor-pointer"
                  >
                    {copiedId === `single-${spec.id}` ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Single</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Repeat String Generator */}
      <div className="p-4 rounded-xl bg-surface-2 border border-border space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="text-xs sm:text-sm font-extrabold text-text flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#475569] dark:text-[#94A3B8]" />
              <span>2. Custom Blank String Generator</span>
            </h3>
            <p className="text-xs text-text-muted">
              Selected: <strong className="text-text">{selectedSpec.name}</strong> ({selectedSpec.codePoint})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="inv-repeat-count" className="text-xs font-bold text-text">
              Repeat Count:
            </label>
            <input
              id="inv-repeat-count"
              type="number"
              min={1}
              max={200}
              value={repeatCount}
              onChange={(e) => setRepeatCount(Math.max(1, Math.min(200, Number(e.target.value) || 1)))}
              className="w-20 px-2.5 py-1.5 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-mono font-bold"
            />
            <button
              type="button"
              onClick={() => copyValue(generatedBlank, 'repeat-blank')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-primary hover:bg-primary-hover text-white transition-colors cursor-pointer"
            >
              {copiedId === 'repeat-blank' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId === 'repeat-blank' ? 'Copied Blank String' : `Copy ${repeatCount}× Blank`}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hidden Character Scrubber */}
      <div className="space-y-2 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="inv-scrubber-input" className="text-xs sm:text-sm font-extrabold text-text">
            3. Hidden Character Inspector &amp; Scrubber
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setInspectInput(SAMPLE_CORRUPTED)}
              className="inline-flex items-center gap-1 text-xs font-bold text-text-muted hover:text-text cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Load Sample</span>
            </button>
            <button
              type="button"
              onClick={() => setInspectInput('')}
              className="inline-flex items-center gap-1 text-xs font-bold text-text-muted hover:text-danger cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>
        <textarea
          id="inv-scrubber-input"
          rows={4}
          value={inspectInput}
          onChange={(e) => {
            setInspectInput(e.target.value);
            trackToolUsed('invisible-character', 'scrub_input');
          }}
          placeholder="Paste text here to detect hidden U+200B, U+3164, U+2800, U+00A0, or BOM characters..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-input-border bg-input-bg text-input-text text-sm font-mono leading-relaxed"
        />
      </div>
    </ToolLayout>
  );
};
