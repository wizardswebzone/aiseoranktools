import { preprocessRgbaForOcr } from '../utils/ocrPreprocessCore';

interface PreprocessWorkerRequest {
  id: number;
  rgbaBuffer: ArrayBuffer;
  width: number;
  height: number;
}

self.onmessage = (event: MessageEvent<PreprocessWorkerRequest>) => {
  const { id, rgbaBuffer, width, height } = event.data;
  try {
    const input = new Uint8ClampedArray(rgbaBuffer);
    const result = preprocessRgbaForOcr(input, width, height);
    const outBuffer = result.rgba.buffer;
    (self as unknown as Worker).postMessage(
      {
        id,
        ok: true,
        result: {
          rgbaBuffer: outBuffer,
          width: result.width,
          height: result.height,
          scaleFactor: result.scaleFactor,
          detectedSkewDeg: result.detectedSkewDeg,
          invertedDarkBackground: result.invertedDarkBackground,
          contrastStretched: result.contrastStretched,
        },
      },
      [outBuffer]
    );
  } catch (err: any) {
    (self as unknown as Worker).postMessage({
      id,
      ok: false,
      error: err?.message || 'OCR preprocessing failed in worker.',
    });
  }
};
