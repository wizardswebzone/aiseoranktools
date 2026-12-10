export type QrPayloadType = 'url' | 'text' | 'wifi' | 'whatsapp' | 'email';

export interface WifiQrInput {
  ssid: string;
  password: string;
  encryption: 'WPA' | 'WEP' | 'nopass';
  hidden: boolean;
}

export interface WhatsAppQrInput {
  phone: string;
  message: string;
}

export interface EmailQrInput {
  email: string;
  subject: string;
  body: string;
}

function escapeWifiField(value: string): string {
  return (value || '').replace(/([\\;,:"])/g, '\\$1');
}

export function buildUrlQrPayload(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function buildTextQrPayload(text: string): string {
  return (text || '').trim();
}

export function buildWifiQrPayload(input: WifiQrInput): string {
  const ssid = escapeWifiField((input.ssid || '').trim());
  if (!ssid) return '';
  const enc = input.encryption;
  const pwd = enc === 'nopass' ? '' : escapeWifiField(input.password || '');
  const hiddenPart = input.hidden ? 'H:true;' : '';
  return `WIFI:T:${enc};S:${ssid};P:${pwd};${hiddenPart};`;
}

export function buildWhatsAppQrPayload(input: WhatsAppQrInput): string {
  const digits = (input.phone || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  const msg = (input.message || '').trim();
  const base = `https://wa.me/${digits}`;
  return msg ? `${base}?text=${encodeURIComponent(msg)}` : base;
}

export function buildEmailQrPayload(input: EmailQrInput): string {
  const email = (input.email || '').trim();
  if (!email) return '';
  const params: string[] = [];
  if (input.subject?.trim()) params.push(`subject=${encodeURIComponent(input.subject.trim())}`);
  if (input.body?.trim()) params.push(`body=${encodeURIComponent(input.body.trim())}`);
  return params.length > 0 ? `mailto:${email}?${params.join('&')}` : `mailto:${email}`;
}

export type DecodedQrKind = 'url' | 'wifi' | 'whatsapp' | 'email' | 'phone' | 'text';

export interface DecodedQrAnalysis {
  raw: string;
  kind: DecodedQrKind;
  safeHttpUrl: string | null;
  wifiInfo?: {
    ssid: string;
    encryption: string;
    password: string;
    hidden: boolean;
  };
}

function unescapeWifiField(val: string): string {
  return val.replace(/\\([\\;,:"])/g, '$1');
}

export function classifyQrPayload(raw: string): DecodedQrAnalysis {
  const trimmed = (raw || '').trim();
  if (/^https?:\/\/wa\.me\//i.test(trimmed)) {
    return { raw: trimmed, kind: 'whatsapp', safeHttpUrl: trimmed };
  }
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const safe =
        parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null;
      return { raw: trimmed, kind: 'url', safeHttpUrl: safe };
    } catch {
      return { raw: trimmed, kind: 'text', safeHttpUrl: null };
    }
  }
  if (/^WIFI:/i.test(trimmed)) {
    const getField = (key: string): string => {
      const re = new RegExp(`(?:^|[;:])${key}:((?:\\\\.|[^;])*)`, 'i');
      const m = re.exec(trimmed.slice(5));
      return m ? unescapeWifiField(m[1]) : '';
    };
    return {
      raw: trimmed,
      kind: 'wifi',
      safeHttpUrl: null,
      wifiInfo: {
        ssid: getField('S'),
        encryption: getField('T') || 'nopass',
        password: getField('P'),
        hidden: getField('H').toLowerCase() === 'true',
      },
    };
  }
  if (/^mailto:/i.test(trimmed)) {
    return { raw: trimmed, kind: 'email', safeHttpUrl: null };
  }
  if (/^tel:/i.test(trimmed)) {
    return { raw: trimmed, kind: 'phone', safeHttpUrl: null };
  }
  return { raw: trimmed, kind: 'text', safeHttpUrl: null };
}

export interface RenderQrOptions {
  payload: string;
  fgColor: string;
  bgColor: string;
  sizePx: number;
  marginModules: number;
  logoDataUrl?: string | null;
  logoScalePct?: number; // 12..26
}

export async function renderStyledQrAssets(
  options: RenderQrOptions
): Promise<{ pngDataUrl: string; svgMarkup: string }> {
  const payload = (options.payload || '').trim();
  if (!payload) {
    return { pngDataUrl: '', svgMarkup: '' };
  }

  const qrMod = await import('qrcode');
  const QRCode = qrMod.default || qrMod;
  const hasLogo = Boolean(options.logoDataUrl);
  const errorCorrectionLevel = hasLogo ? 'H' : 'M';

  const qrData = QRCode.create(payload, { errorCorrectionLevel });
  const moduleCount = qrData.modules.size;
  const margin = Math.max(0, Math.min(8, Math.round(options.marginModules)));
  const totalModules = moduleCount + margin * 2;
  const sizePx = Math.max(160, Math.min(1024, Math.round(options.sizePx)));
  const cellSize = sizePx / totalModules;

  // Build crisp SVG markup
  const rects: string[] = [];
  for (let r = 0; r < moduleCount; r++) {
    for (let c = 0; c < moduleCount; c++) {
      if (qrData.modules.get(r, c)) {
        const x = ((c + margin) * cellSize).toFixed(2);
        const y = ((r + margin) * cellSize).toFixed(2);
        const w = (cellSize + 0.05).toFixed(2);
        rects.push(`<rect x="${x}" y="${y}" width="${w}" height="${w}"/>`);
      }
    }
  }

  const logoPct = Math.max(12, Math.min(26, options.logoScalePct ?? 20)) / 100;
  const logoSize = Math.round(sizePx * logoPct);
  const logoPad = Math.max(4, Math.round(logoSize * 0.14));
  const logoOrigin = Math.round((sizePx - logoSize) / 2);

  const safeBg = options.bgColor.replace(/[^#a-zA-Z0-9(),.% ]/g, '') || '#ffffff';
  const safeFg = options.fgColor.replace(/[^#a-zA-Z0-9(),.% ]/g, '') || '#0f172a';

  let svgLogoFragment = '';
  if (hasLogo && options.logoDataUrl && /^data:image\/(png|jpeg|webp|svg\+xml);base64,/i.test(options.logoDataUrl)) {
    const padBoxX = logoOrigin - logoPad;
    const padBoxSize = logoSize + logoPad * 2;
    svgLogoFragment = `<rect x="${padBoxX}" y="${padBoxX}" width="${padBoxSize}" height="${padBoxSize}" rx="${Math.round(padBoxSize * 0.15)}" fill="${safeBg}"/><image href="${options.logoDataUrl}" x="${logoOrigin}" y="${logoOrigin}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet"/>`;
  }

  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sizePx} ${sizePx}" width="${sizePx}" height="${sizePx}" shape-rendering="crispEdges"><rect width="${sizePx}" height="${sizePx}" fill="${safeBg}"/><g fill="${safeFg}">${rects.join('')}</g>${svgLogoFragment}</svg>`;

  if (typeof document === 'undefined') {
    return { pngDataUrl: '', svgMarkup };
  }

  // Render PNG Canvas with optional center logo
  const canvas = document.createElement('canvas');
  canvas.width = sizePx;
  canvas.height = sizePx;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { pngDataUrl: '', svgMarkup };
  }

  ctx.fillStyle = safeBg;
  ctx.fillRect(0, 0, sizePx, sizePx);
  ctx.fillStyle = safeFg;
  for (let r = 0; r < moduleCount; r++) {
    for (let c = 0; c < moduleCount; c++) {
      if (qrData.modules.get(r, c)) {
        const x = Math.floor((c + margin) * cellSize);
        const y = Math.floor((r + margin) * cellSize);
        const nextX = Math.ceil((c + margin + 1) * cellSize);
        const nextY = Math.ceil((r + margin + 1) * cellSize);
        ctx.fillRect(x, y, Math.max(1, nextX - x), Math.max(1, nextY - y));
      }
    }
  }

  if (hasLogo && options.logoDataUrl) {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Logo load failed'));
        el.src = options.logoDataUrl!;
      });
      const boxX = logoOrigin - logoPad;
      const boxSize = logoSize + logoPad * 2;
      const radius = Math.round(boxSize * 0.15);
      ctx.fillStyle = safeBg;
      ctx.beginPath();
      ctx.roundRect(boxX, boxX, boxSize, boxSize, radius);
      ctx.fill();
      ctx.drawImage(img, logoOrigin, logoOrigin, logoSize, logoSize);
    } catch {
      // Ignore failed logo overlay and return valid QR
    }
  }

  return {
    pngDataUrl: canvas.toDataURL('image/png'),
    svgMarkup,
  };
}

export async function decodeQrFromImageData(imageData: ImageData): Promise<string | null> {
  const mod = await import('jsqr');
  const jsQR = (mod.default || mod) as (
    data: Uint8ClampedArray,
    width: number,
    height: number,
    options?: { inversionAttempts?: 'dontInvert' | 'onlyInvert' | 'attemptBoth' | 'invertFirst' }
  ) => { data: string } | null;
  const hit = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: 'attemptBoth',
  });
  return hit?.data || null;
}

export async function decodeQrFromFile(file: File): Promise<string | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode uploaded image.'));
      el.src = url;
    });

    const maxDim = 1600;
    const scale =
      Math.max(img.naturalWidth, img.naturalHeight) > maxDim
        ? maxDim / Math.max(img.naturalWidth, img.naturalHeight)
        : 1;
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    return decodeQrFromImageData(imgData);
  } finally {
    URL.revokeObjectURL(url);
  }
}
