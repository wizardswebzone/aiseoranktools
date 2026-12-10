import React, { useState } from 'react';
import { FileType2, Loader2 } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { ToolProgressBar } from './ToolProgressBar';
import { formatFileSize, ValidatedFileEntry } from '../utils/fileValidation';
import { buildConvertedFileName, downloadBlob } from '../utils/imageTools';
import { buildPdfToWordBlob, extractPdfTextPages } from '../utils/pdfTools';
import { prefetchDocx, prefetchPdfJs } from '../utils/prefetch';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';

export const PdfToWordTool: React.FC = () => {
  const pageConfig = getPageConfig('/pdf-to-word')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [includePageHeadings, setIncludePageHeadings] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [previewText, setPreviewText] = useState('');
  const [pageCount, setPageCount] = useState(0);
  const [structureSummary, setStructureSummary] = useState<string>('');
  const [wordBlob, setWordBlob] = useState<Blob | null>(null);
  const [outputFilename, setOutputFilename] = useState('converted-document.docx');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConvert = async () => {
    if (files.length === 0 || isProcessing) return;
    const target = files[0];
    setErrorMsg(null);
    setWordBlob(null);
    setPreviewText('');
    setPageCount(0);
    setStructureSummary('');
    setIsProcessing(true);
    setProgressPct(5);

    try {
      setProgressLabel('Reading PDF layout, headings, fonts & tables in browser...');
      const extracted = await extractPdfTextPages(target.file, (current, total) => {
        const pct = Math.min(70, Math.round((current / Math.max(1, total)) * 65) + 5);
        setProgressPct(pct);
        setProgressLabel(`Extracting structured layout from page ${current} of ${total}...`);
      });

      const allBlocks = extracted.pages.flatMap((p) => p.blocks || []);
      const hCount = allBlocks.filter((b) => b.kind === 'heading').length;
      const lCount = allBlocks.filter((b) => b.kind === 'list-item').length;
      const tCount = allBlocks.filter((b) => b.kind === 'table').length;
      const pCount = allBlocks.filter((b) => b.kind === 'paragraph').length;
      const parts: string[] = [];
      if (hCount) parts.push(`${hCount} ${hCount === 1 ? 'heading' : 'headings'}`);
      if (pCount) parts.push(`${pCount} ${pCount === 1 ? 'paragraph' : 'paragraphs'}`);
      if (lCount) parts.push(`${lCount} list ${lCount === 1 ? 'item' : 'items'}`);
      if (tCount) parts.push(`${tCount} ${tCount === 1 ? 'table' : 'tables'}`);
      setStructureSummary(parts.join(', '));

      setProgressPct(75);
      setProgressLabel('Building formatted Microsoft Word (.docx) file...');
      const blob = await buildPdfToWordBlob(
        target.name,
        extracted.pages,
        includePageHeadings,
        (workerPct, label) => {
          setProgressPct(Math.min(99, 75 + Math.round(workerPct * 0.25)));
          if (label) setProgressLabel(label);
        }
      );
      setProgressPct(100);
      const nextName = buildConvertedFileName(target.name, 'docx');

      const combinedPreview = extracted.pages
        .map((p) =>
          includePageHeadings
            ? `--- Page ${p.pageNumber} ---\n${p.text || '[No extractable text on this page]'}`
            : p.text || '[No extractable text on this page]'
        )
        .join('\n\n');

      setWordBlob(blob);
      setOutputFilename(nextName);
      setPageCount(extracted.pageCount);
      setPreviewText(combinedPreview);
      trackToolUsed('pdf-to-word', `${extracted.pageCount}pages`);
    } catch (err: any) {
      const msg =
        err?.message ||
        'Unable to convert this PDF to Word. If the PDF is password-protected, unlock it first.';
      setErrorMsg(msg);
      trackErrorShown('pdf-to-word', msg);
    } finally {
      setIsProcessing(false);
      setProgressLabel('');
    }
  };

  return (
    <ToolLayout
      toolSlug="pdf-to-word"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() => import('../content/pdf-tools-convert').then((m) => m.pdfToWordContent)}
      resultsTitle="Generated Word (.docx) Document"
      copyText={previewText || undefined}
      copyButtonLabel="Copy Extracted Text"
      onDownload={wordBlob ? () => downloadBlob(wordBlob, outputFilename) : undefined}
      downloadButtonLabel={`Download ${outputFilename}`}
      results={
        wordBlob ? (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm font-semibold">
              Word file <strong>{outputFilename}</strong> is ready ({formatFileSize(wordBlob.size)},{' '}
              {pageCount} {pageCount === 1 ? 'page' : 'pages'}
              {structureSummary ? ` • Preserved: ${structureSummary}` : ''}).
            </div>

            <textarea
              readOnly
              rows={9}
              aria-label="Extracted PDF text preview"
              value={previewText}
              className="w-full p-3 rounded-xl border border-input-border bg-input-bg text-input-text text-xs sm:text-sm font-mono focus:outline-none"
            />
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Select a PDF file above and click{' '}
            <strong className="text-text">Convert PDF to Word (.docx)</strong> to build your
            editable Word document locally.
          </div>
        )
      }
    >
      <div className="space-y-4">
        <FileDropzone
          allowedTypes={['pdf']}
          files={files}
          onFilesChange={(next) => {
            setFiles(next);
            setWordBlob(null);
            setPreviewText('');
            setPageCount(0);
            setErrorMsg(null);
          }}
          multiple={false}
          maxFiles={1}
          disabled={isProcessing}
          title="Drop a PDF file here, paste with Ctrl+V, or click to select"
        />

        <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-text cursor-pointer select-none">
          <input
            type="checkbox"
            checked={includePageHeadings}
            onChange={(e) => setIncludePageHeadings(e.target.checked)}
            disabled={isProcessing}
            className="w-4 h-4 rounded border-input-border accent-primary cursor-pointer"
          />
          <span>Insert page section headings (Page 1, Page 2, ...) in the Word document</span>
        </label>

        <div>
          <button
            type="button"
            disabled={files.length === 0 || isProcessing}
            onClick={handleConvert}
            onMouseEnter={() => {
              prefetchPdfJs();
              prefetchDocx();
            }}
            onFocus={() => {
              prefetchPdfJs();
              prefetchDocx();
            }}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{progressLabel || 'Converting PDF to Word...'}</span>
              </>
            ) : (
              <>
                <FileType2 className="w-4 h-4" />
                <span>Convert PDF to Word (.docx)</span>
              </>
            )}
          </button>
        </div>

        {isProcessing && (
          <ToolProgressBar percent={progressPct} label={progressLabel} />
        )}

        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200 text-xs font-semibold"
          >
            {errorMsg}
          </div>
        )}
      </div>
    </ToolLayout>
  );
};
