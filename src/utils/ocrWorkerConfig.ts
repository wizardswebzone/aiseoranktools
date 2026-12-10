import type Tesseract from 'tesseract.js';

export const TESSERACT_CORE_CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0';

export async function createConfiguredOcrWorker(
  language: string,
  logger?: (m: Tesseract.LoggerMessage) => void
): Promise<Tesseract.Worker> {
  const { createWorker } = await import('tesseract.js');

  return createWorker(language, 1, {
    workerPath: '/tesseract/worker.min.js',
    corePath: TESSERACT_CORE_CDN,
    workerBlobURL: false,
    ...(logger ? { logger } : {}),
  });
}
