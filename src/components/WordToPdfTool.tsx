import React, { useState } from 'react';
import { FileUp, Loader2 } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { formatFileSize, ValidatedFileEntry } from '../utils/fileValidation';
import { buildConvertedFileName, downloadBlob } from '../utils/imageTools';
import { convertWordDocxToPdf } from '../utils/pdfTools';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';
import { prefetchMammoth, prefetchPdfLib } from '../utils/prefetch';
import { ToolProgressBar } from './ToolProgressBar';

export const WordToPdfTool: React.FC = () => {
  const pageConfig = getPageConfig('/word-to-pdf')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('a4');
  const [marginPt, setMarginPt] = useState<number>(54);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [outputFilename, setOutputFilename] = useState('converted-document.pdf');
  const [pageCount, setPageCount] = useState(0);
  const [previewText, setPreviewText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConvert = async () => {
    if (files.length === 0 || isProcessing) return;
    const target = files[0];
    setErrorMsg(null);
    setPdfBlob(null);
    setPreviewText('');
    setPageCount(0);
    setProgressPct(0);
    setProgressLabel('Reading Word document...');
    setIsProcessing(true);

    try {
      const result = await convertWordDocxToPdf(
        target.file,
        { pageSize, marginPt },
        (pct, label) => {
          setProgressPct(pct);
          if (label) setProgressLabel(label);
        }
      );
      const blob = new Blob([result.bytes as unknown as BlobPart], { type: 'application/pdf' });
      const nextName = buildConvertedFileName(target.name, 'pdf');

      setPdfBlob(blob);
      setOutputFilename(nextName);
      setPageCount(result.pageCount);
      setPreviewText(result.previewText);
      trackToolUsed('word-to-pdf', `${pageSize}:${result.pageCount}pages`);
    } catch (err: any) {
      const msg =
        err?.message ||
        'Unable to convert this Word (.docx) file to PDF. Ensure the document is a valid .docx archive.';
      setErrorMsg(msg);
      trackErrorShown('word-to-pdf', msg);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      toolSlug="word-to-pdf"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() =>
        import('../content/pdf-tools-convert').then((m) => m.wordToPdfContent)
      }
      resultsTitle="Generated PDF Document"
      copyText={previewText || undefined}
      copyButtonLabel="Copy Document Text"
      onDownload={pdfBlob ? () => downloadBlob(pdfBlob, outputFilename) : undefined}
      downloadButtonLabel={`Download ${outputFilename}`}
      results={
        pdfBlob ? (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm font-semibold">
              PDF file <strong>{outputFilename}</strong> is ready ({formatFileSize(pdfBlob.size)},{' '}
              {pageCount} {pageCount === 1 ? 'page' : 'pages'}, {pageSize.toUpperCase()} layout).
            </div>

            {previewText && (
              <textarea
                readOnly
                rows={8}
                aria-label="Converted Word document text preview"
                value={previewText}
                className="w-full p-3 rounded-xl border border-input-border bg-input-bg text-input-text text-xs sm:text-sm font-mono focus:outline-none"
              />
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Select a <strong className="text-text">.docx</strong> Word file above and click{' '}
            <strong className="text-text">Convert Word to PDF</strong>.
          </div>
        )
      }
    >
      <div className="space-y-4">
        <FileDropzone
          allowedTypes={['docx']}
          files={files}
          onFilesChange={(next) => {
            setFiles(next);
            setPdfBlob(null);
            setPreviewText('');
            setPageCount(0);
            setErrorMsg(null);
          }}
          multiple={false}
          maxFiles={1}
          disabled={isProcessing}
          title="Drop a Microsoft Word (.docx) file here, paste with Ctrl+V, or click to select"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div>
            <label
              htmlFor="w2p-size"
              className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              PDF Page Size
            </label>
            <select
              id="w2p-size"
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value as 'a4' | 'letter')}
              disabled={isProcessing}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="a4">A4 (595 &times; 842 pt)</option>
              <option value="letter">US Letter (612 &times; 792 pt)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="w2p-margin"
              className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              Page Margins
            </label>
            <select
              id="w2p-margin"
              value={marginPt}
              onChange={(e) => setMarginPt(Number(e.target.value))}
              disabled={isProcessing}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value={36}>Narrow (0.5 in / 36 pt)</option>
              <option value={54}>Standard (0.75 in / 54 pt)</option>
              <option value={72}>Wide (1.0 in / 72 pt)</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          disabled={files.length === 0 || isProcessing}
          onClick={handleConvert}
          onMouseEnter={() => {
            prefetchMammoth();
            prefetchPdfLib();
          }}
          onFocus={() => {
            prefetchMammoth();
            prefetchPdfLib();
          }}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Converting Word to PDF...</span>
            </>
          ) : (
            <>
              <FileUp className="w-4 h-4" />
              <span>Convert Word to PDF</span>
            </>
          )}
        </button>

        {isProcessing && <ToolProgressBar percent={progressPct} label={progressLabel} />}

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
