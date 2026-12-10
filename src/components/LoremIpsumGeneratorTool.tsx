import React, { useMemo, useState } from 'react';
import { Pilcrow } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { getPageConfig } from '../seo/pages';
import { downloadBlob } from '../utils/imageTools';
import { LoremUnit, generateLoremIpsum } from '../utils/textToolsDeterministic';
import { trackToolUsed } from '../utils/analytics';

export const LoremIpsumGeneratorTool: React.FC = () => {
  const pageConfig = getPageConfig('/lorem-ipsum-generator')!;
  const [unit, setUnit] = useState<LoremUnit>('paragraphs');
  const [count, setCount] = useState<number>(3);
  const [startWithClassic, setStartWithClassic] = useState<boolean>(true);
  const [wrapHtmlTags, setWrapHtmlTags] = useState<boolean>(false);

  const generated = useMemo(
    () =>
      generateLoremIpsum({
        unit,
        count,
        startWithClassic,
        wrapHtmlTags,
      }),
    [unit, count, startWithClassic, wrapHtmlTags]
  );

  const wordCount = useMemo(
    () => (generated.trim() ? generated.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length : 0),
    [generated]
  );

  const handleDownload = () => {
    trackToolUsed('lorem-ipsum-generator', 'download_lorem');
    const ext = wrapHtmlTags ? 'html' : 'txt';
    const mime = wrapHtmlTags ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8';
    const blob = new Blob([generated], { type: mime });
    downloadBlob(blob, `lorem-ipsum.${ext}`);
  };

  const resultsNode = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted font-semibold">
        <span>
          Format: <strong className="text-text capitalize">{unit}</strong> ({count})
        </span>
        <span className="font-mono">
          {wordCount} words · {generated.length} characters
        </span>
      </div>

      <textarea
        aria-label="Generated Lorem Ipsum placeholder text"
        readOnly
        rows={9}
        value={generated}
        className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono leading-relaxed bg-surface-2"
      />
    </div>
  );

  return (
    <ToolLayout
      toolSlug="lorem-ipsum-generator"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      resultsTitle="Generated Placeholder Text"
      results={resultsNode}
      copyText={generated}
      copyButtonLabel={wrapHtmlTags ? 'Copy HTML' : 'Copy Text'}
      onDownload={handleDownload}
      downloadButtonLabel={wrapHtmlTags ? 'Download .html' : 'Download .txt'}
      seoContentLoader={() =>
        import('../content/text-tools-1').then((m) => m.loremIpsumGeneratorContent)
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-text">
          <Pilcrow className="w-4 h-4 text-[#475569] dark:text-[#94A3B8]" />
          <span>Configure Placeholder Output</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="lorem-unit" className="text-xs font-bold text-text">
              Unit Type
            </label>
            <select
              id="lorem-unit"
              value={unit}
              onChange={(e) => {
                const next = e.target.value as LoremUnit;
                setUnit(next);
                trackToolUsed('lorem-ipsum-generator', `unit_${next}`);
              }}
              className="w-full px-3 py-2 rounded-xl border text-sm font-semibold"
            >
              <option value="paragraphs">Paragraphs</option>
              <option value="sentences">Sentences</option>
              <option value="words">Words</option>
              <option value="list">Bullet / HTML List</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="lorem-count" className="text-xs font-bold text-text">
              Quantity (1 – 50)
            </label>
            <input
              id="lorem-count"
              type="number"
              min={1}
              max={50}
              value={count}
              onChange={(e) => setCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
              className="w-full px-3 py-2 rounded-xl border text-sm font-mono font-bold"
            />
          </div>

          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-text cursor-pointer">
              <input
                type="checkbox"
                checked={startWithClassic}
                onChange={(e) => setStartWithClassic(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span>Start with &quot;Lorem ipsum...&quot;</span>
            </label>
          </div>

          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-text cursor-pointer">
              <input
                type="checkbox"
                checked={wrapHtmlTags}
                onChange={(e) => setWrapHtmlTags(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span>Wrap in HTML tags (&lt;p&gt;/&lt;ul&gt;)</span>
            </label>
          </div>
        </div>
      </div>
    </ToolLayout>
  );
};
