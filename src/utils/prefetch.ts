/**
 * Idempotent on-hover / on-focus prefetchers for heavy tool libraries & self-hosted worker scripts.
 * Never execute during initial page load; triggered only on CTA hover/focus or click.
 */

const prefetched = new Set<string>();

function runOnce(key: string, task: () => Promise<unknown>): void {
  if (typeof window === 'undefined' || prefetched.has(key)) return;
  prefetched.add(key);
  task().catch(() => {
    prefetched.delete(key);
  });
}

function warmUrl(url: string, crossOrigin = false): Promise<void> {
  if (typeof fetch === 'undefined') return Promise.resolve();
  return fetch(url, crossOrigin ? { mode: 'cors' } : { credentials: 'same-origin' })
    .then(() => undefined)
    .catch(() => undefined);
}

export function prefetchOcrEngine(language = 'eng'): void {
  runOnce('ocr-engine', () =>
    Promise.all([
      import('tesseract.js'),
      import('./ocrPreprocess'),
      warmUrl('/tesseract/worker.min.js'),
    ])
  );
  if (language) {
    runOnce(`tessdata-${language}`, () =>
      warmUrl(
        `https://cdn.jsdelivr.net/npm/@tesseract.js-data/${encodeURIComponent(language)}/4.0.0_best_int/${encodeURIComponent(language)}.traineddata.gz`,
        true
      )
    );
  }
}

export function prefetchOcrPreprocess(): void {
  runOnce('ocr-preprocess', () => import('./ocrPreprocess'));
}

export function prefetchPdfJs(): void {
  runOnce('pdfjs', () =>
    Promise.all([
      import('pdfjs-dist'),
      warmUrl('/workers/pdf.worker.min.mjs'),
    ])
  );
}

export function prefetchPdfLib(): void {
  runOnce('pdf-lib', () => import('pdf-lib'));
}

export function prefetchDocx(): void {
  runOnce('docx', () => import('docx'));
}

export function prefetchMammoth(): void {
  runOnce('mammoth', () => import('mammoth'));
}

export function prefetchJszip(): void {
  runOnce('jszip', () => import('jszip'));
}

export function prefetchImageCompression(): void {
  runOnce('image-compression', () => import('browser-image-compression'));
}

export function prefetchXlsx(): void {
  runOnce('xlsx', () => import('xlsx'));
}

export function prefetchQrCode(): void {
  runOnce('qrcode', () => import('qrcode'));
}

export function prefetchJsQr(): void {
  runOnce('jsqr', () => import('jsqr'));
}

export function prefetchBackgroundRemoval(): void {
  runOnce('imgly-bg-removal', () => import('@imgly/background-removal'));
}
