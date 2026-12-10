export interface PreprocessedOcrRgbaResult {
  rgba: Uint8Array;
  width: number;
  height: number;
  scaleFactor: number;
  detectedSkewDeg: number;
  invertedDarkBackground: boolean;
  contrastStretched: boolean;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function resizeGrayscaleBilinear(
  src: Float32Array | Uint8Array,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number
): Float32Array {
  if (srcW === dstW && srcH === dstH) {
    const copy = new Float32Array(src.length);
    for (let i = 0; i < src.length; i++) copy[i] = src[i];
    return copy;
  }
  const dst = new Float32Array(dstW * dstH);
  const scaleX = srcW > 1 && dstW > 1 ? (srcW - 1) / (dstW - 1) : 1;
  const scaleY = srcH > 1 && dstH > 1 ? (srcH - 1) / (dstH - 1) : 1;

  for (let y = 0; y < dstH; y++) {
    const gy = y * scaleY;
    const y0 = Math.floor(gy);
    const y1 = Math.min(srcH - 1, y0 + 1);
    const fy = gy - y0;
    const row0 = y0 * srcW;
    const row1 = y1 * srcW;

    for (let x = 0; x < dstW; x++) {
      const gx = x * scaleX;
      const x0 = Math.floor(gx);
      const x1 = Math.min(srcW - 1, x0 + 1);
      const fx = gx - x0;

      const v00 = src[row0 + x0];
      const v10 = src[row0 + x1];
      const v01 = src[row1 + x0];
      const v11 = src[row1 + x1];

      const top = v00 + (v10 - v00) * fx;
      const bottom = v01 + (v11 - v01) * fx;
      dst[y * dstW + x] = top + (bottom - top) * fy;
    }
  }
  return dst;
}

function normalizeIlluminationAndContrast(
  gray: Float32Array,
  width: number,
  height: number
): { normalized: Float32Array; stretched: boolean } {
  const n = width * height;
  if (n === 0) return { normalized: gray, stretched: false };

  const hist = new Uint32Array(256);
  for (let i = 0; i < n; i++) {
    hist[clampByte(gray[i])]++;
  }
  let cum = 0;
  let globalMedian = 128;
  for (let b = 0; b < 256; b++) {
    cum += hist[b];
    if (cum >= n * 0.5) {
      globalMedian = b;
      break;
    }
  }

  const tileSize = Math.max(24, Math.min(96, Math.round(Math.min(width, height) / 10)));
  const gridCols = Math.max(2, Math.ceil(width / tileSize));
  const gridRows = Math.max(2, Math.ceil(height / tileSize));
  const bgGrid = new Float32Array(gridCols * gridRows);
  const blockSamples: number[] = [];
  const minBgFloor = Math.max(32, globalMedian * 0.45);

  for (let gr = 0; gr < gridRows; gr++) {
    const yStart = Math.floor((gr * height) / gridRows);
    const yEnd = Math.floor(((gr + 1) * height) / gridRows);
    for (let gc = 0; gc < gridCols; gc++) {
      const xStart = Math.floor((gc * width) / gridCols);
      const xEnd = Math.floor(((gc + 1) * width) / gridCols);
      blockSamples.length = 0;
      const stepY = Math.max(1, Math.floor((yEnd - yStart) / 12));
      const stepX = Math.max(1, Math.floor((xEnd - xStart) / 12));
      for (let y = yStart; y < yEnd; y += stepY) {
        const row = y * width;
        for (let x = xStart; x < xEnd; x += stepX) {
          blockSamples.push(gray[row + x]);
        }
      }
      if (blockSamples.length === 0) {
        bgGrid[gr * gridCols + gc] = Math.max(minBgFloor, globalMedian);
      } else {
        blockSamples.sort((a, b) => a - b);
        const p90 =
          blockSamples[Math.min(blockSamples.length - 1, Math.floor(blockSamples.length * 0.9))];
        bgGrid[gr * gridCols + gc] = Math.max(minBgFloor, p90);
      }
    }
  }

  const flattened = new Float32Array(n);
  const fullBg = resizeGrayscaleBilinear(bgGrid, gridCols, gridRows, width, height);
  for (let i = 0; i < n; i++) {
    const bg = fullBg[i];
    flattened[i] = Math.min(255, (gray[i] / bg) * 245);
  }

  const flatHist = new Uint32Array(256);
  for (let i = 0; i < n; i++) {
    flatHist[clampByte(flattened[i])]++;
  }

  let lowCut = 0;
  let highCut = 255;
  let running = 0;
  for (let b = 0; b < 256; b++) {
    running += flatHist[b];
    if (running >= n * 0.008) {
      lowCut = b;
      break;
    }
  }
  running = 0;
  for (let b = 255; b >= 0; b--) {
    running += flatHist[b];
    if (running >= n * 0.04) {
      highCut = b;
      break;
    }
  }

  const span = highCut - lowCut;
  if (span >= 12 && (lowCut > 4 || highCut < 250)) {
    const scale = 255 / span;
    for (let i = 0; i < n; i++) {
      flattened[i] = Math.max(0, Math.min(255, (flattened[i] - lowCut) * scale));
    }
    return { normalized: flattened, stretched: true };
  }

  return { normalized: flattened, stretched: false };
}

function estimateSkewDegrees(gray: Float32Array, width: number, height: number): number {
  if (width < 40 || height < 40) return 0;

  const maxSide = 320;
  const dsScale = Math.min(1, maxSide / Math.max(width, height));
  const sw = Math.max(24, Math.round(width * dsScale));
  const sh = Math.max(24, Math.round(height * dsScale));
  const small = resizeGrayscaleBilinear(gray, width, height, sw, sh);

  const ink = new Float32Array(sw * sh);
  for (let i = 0; i < small.length; i++) {
    const d = 225 - small[i];
    ink[i] = d > 25 ? d : 0;
  }

  const cx = sw * 0.5;
  const cy = sh * 0.5;

  const scoreAngle = (deg: number): number => {
    const rad = (deg * Math.PI) / 180;
    const sinA = Math.sin(rad);
    const cosA = Math.cos(rad);
    const rowSums = new Float64Array(sh);

    for (let y = 2; y < sh - 2; y++) {
      const dy = y - cy;
      const rowOffset = y * sw;
      for (let x = 2; x < sw - 2; x++) {
        const val = ink[rowOffset + x];
        if (val <= 0) continue;
        const ry = Math.round(-(x - cx) * sinA + dy * cosA + cy);
        if (ry >= 0 && ry < sh) {
          rowSums[ry] += val;
        }
      }
    }

    let mean = 0;
    for (let r = 0; r < sh; r++) mean += rowSums[r];
    mean /= sh;

    let variance = 0;
    for (let r = 0; r < sh; r++) {
      const diff = rowSums[r] - mean;
      variance += diff * diff;
    }
    return variance;
  };

  let bestAngle = 0;
  let bestScore = scoreAngle(0);

  for (let deg = -10; deg <= 10; deg += 0.5) {
    if (Math.abs(deg) < 0.01) continue;
    const s = scoreAngle(deg);
    if (s > bestScore * 1.015) {
      bestScore = s;
      bestAngle = deg;
    }
  }

  if (Math.abs(bestAngle) < 0.4) return 0;

  const baseWinner = bestAngle;
  for (let deg = baseWinner - 0.8; deg <= baseWinner + 0.8; deg += 0.2) {
    const rounded = Math.round(deg * 10) / 10;
    const s = scoreAngle(rounded);
    if (s > bestScore) {
      bestScore = s;
      bestAngle = rounded;
    }
  }

  return Math.round(bestAngle * 10) / 10;
}

function rotateGrayscaleBilinear(
  src: Float32Array,
  width: number,
  height: number,
  angleDeg: number
): Float32Array {
  if (Math.abs(angleDeg) < 0.4) return src;
  const rad = (angleDeg * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);
  const cx = (width - 1) * 0.5;
  const cy = (height - 1) * 0.5;
  const out = new Float32Array(width * height);

  for (let y = 0; y < height; y++) {
    const dy = y - cy;
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const dx = x - cx;
      const sx = dx * cosA - dy * sinA + cx;
      const sy = dx * sinA + dy * cosA + cy;

      if (sx < 0 || sx >= width - 1 || sy < 0 || sy >= height - 1) {
        out[rowOff + x] = 255;
        continue;
      }

      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const fx = sx - x0;
      const fy = sy - y0;
      const idx = y0 * width + x0;
      const top = src[idx] + (src[idx + 1] - src[idx]) * fx;
      const bottom = src[idx + width] + (src[idx + width + 1] - src[idx + width]) * fx;
      out[rowOff + x] = top + (bottom - top) * fy;
    }
  }
  return out;
}

function unsharpMaskGrayscale(
  src: Float32Array,
  width: number,
  height: number,
  amount = 0.35
): Uint8Array {
  const out = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        out[row + x] = clampByte(src[row + x]);
        continue;
      }
      const center = src[row + x];
      const blur =
        (src[row - width + x - 1] +
          src[row - width + x] * 2 +
          src[row - width + x + 1] +
          src[row + x - 1] * 2 +
          center * 4 +
          src[row + x + 1] * 2 +
          src[row + width + x - 1] +
          src[row + width + x] * 2 +
          src[row + width + x + 1]) /
        16;
      out[row + x] = clampByte(center + (center - blur) * amount);
    }
  }
  return out;
}

export function preprocessRgbaForOcr(
  rgba: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number
): PreprocessedOcrRgbaResult {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const rawGray = new Float32Array(safeW * safeH);

  const hist = new Uint32Array(256);
  for (let i = 0; i < safeW * safeH; i++) {
    const p = i * 4;
    const a = (rgba[p + 3] ?? 255) / 255;
    const r = rgba[p] * a + 255 * (1 - a);
    const g = rgba[p + 1] * a + 255 * (1 - a);
    const b = rgba[p + 2] * a + 255 * (1 - a);
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    rawGray[i] = lum;
    hist[clampByte(lum)]++;
  }

  let cum = 0;
  let medianLum = 255;
  const half = safeW * safeH * 0.5;
  for (let b = 0; b < 256; b++) {
    cum += hist[b];
    if (cum >= half) {
      medianLum = b;
      break;
    }
  }

  let invertedDarkBackground = false;
  if (medianLum < 110) {
    invertedDarkBackground = true;
    for (let i = 0; i < rawGray.length; i++) {
      rawGray[i] = 255 - rawGray[i];
    }
  }

  let scaleFactor = 1;
  if (safeW < 1400 || safeH < 700) {
    const neededScale = Math.max(1600 / safeW, 900 / safeH);
    scaleFactor = Math.min(3, Math.max(1.5, Math.round(neededScale * 10) / 10));
  }
  const outW = Math.min(2600, Math.max(1, Math.round(safeW * scaleFactor)));
  const outH = Math.min(2600, Math.max(1, Math.round(safeH * scaleFactor)));
  const effectiveScale = Math.round((outW / safeW) * 100) / 100;

  const upscaled = resizeGrayscaleBilinear(rawGray, safeW, safeH, outW, outH);
  const { normalized, stretched } = normalizeIlluminationAndContrast(upscaled, outW, outH);
  const detectedSkewDeg = estimateSkewDegrees(normalized, outW, outH);
  const deskewed = rotateGrayscaleBilinear(normalized, outW, outH, detectedSkewDeg);
  const sharp = unsharpMaskGrayscale(deskewed, outW, outH, 0.35);

  const outRgba = new Uint8Array(outW * outH * 4);
  for (let i = 0; i < sharp.length; i++) {
    const v = sharp[i];
    const p = i * 4;
    outRgba[p] = v;
    outRgba[p + 1] = v;
    outRgba[p + 2] = v;
    outRgba[p + 3] = 255;
  }

  return {
    rgba: outRgba,
    width: outW,
    height: outH,
    scaleFactor: effectiveScale,
    detectedSkewDeg,
    invertedDarkBackground,
    contrastStretched: stretched,
  };
}
