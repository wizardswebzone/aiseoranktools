import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QrCode, Download, Upload, X, Copy, Check } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import {
  buildEmailQrPayload,
  buildTextQrPayload,
  buildUrlQrPayload,
  buildWhatsAppQrPayload,
  buildWifiQrPayload,
  QrPayloadType,
  renderStyledQrAssets,
} from '../utils/qrHelpers';
import { prefetchQrCode } from '../utils/prefetch';
import { getPageConfig } from '../seo/pages';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

export const QrCodeGeneratorTool: React.FC = () => {
  const pageConfig = getPageConfig('/qr-code-generator')!;
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<QrPayloadType>('url');
  const [urlVal, setUrlVal] = useState('https://example.com');
  const [textVal, setTextVal] = useState('Hello! Scan this QR code.');
  const [wifiSsid, setWifiSsid] = useState('OfficeGuestWiFi');
  const [wifiPass, setWifiPass] = useState('welcome2026');
  const [wifiEnc, setWifiEnc] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);
  const [waPhone, setWaPhone] = useState('15551234567');
  const [waMessage, setWaMessage] = useState('Hi, I would like more info.');
  const [emailAddr, setEmailAddr] = useState('hello@example.com');
  const [emailSubj, setEmailSubj] = useState('Quick Question');
  const [emailBody, setEmailBody] = useState('');

  const [fgColor, setFgColor] = useState('#0F172A');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [sizePx, setSizePx] = useState(512);
  const [marginModules, setMarginModules] = useState(2);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [logoScalePct, setLogoScalePct] = useState(20);

  const [pngDataUrl, setPngDataUrl] = useState('');
  const [svgMarkup, setSvgMarkup] = useState('');
  const [copiedSvg, setCopiedSvg] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const payload = useMemo(() => {
    switch (mode) {
      case 'url':
        return buildUrlQrPayload(urlVal);
      case 'text':
        return buildTextQrPayload(textVal);
      case 'wifi':
        return buildWifiQrPayload({
          ssid: wifiSsid,
          password: wifiPass,
          encryption: wifiEnc,
          hidden: wifiHidden,
        });
      case 'whatsapp':
        return buildWhatsAppQrPayload({ phone: waPhone, message: waMessage });
      case 'email':
        return buildEmailQrPayload({ email: emailAddr, subject: emailSubj, body: emailBody });
    }
  }, [mode, urlVal, textVal, wifiSsid, wifiPass, wifiEnc, wifiHidden, waPhone, waMessage, emailAddr, emailSubj, emailBody]);

  useEffect(() => {
    let cancelled = false;
    if (!payload) {
      setPngDataUrl('');
      setSvgMarkup('');
      return;
    }

    renderStyledQrAssets({
      payload,
      fgColor,
      bgColor,
      sizePx,
      marginModules,
      logoDataUrl,
      logoScalePct,
    })
      .then((res) => {
        if (cancelled) return;
        setGenError(null);
        setPngDataUrl(res.pngDataUrl);
        setSvgMarkup(res.svgMarkup);
      })
      .catch((err: any) => {
        if (!cancelled) setGenError(err?.message || 'Unable to render QR matrix.');
      });

    return () => {
      cancelled = true;
    };
  }, [payload, fgColor, bgColor, sizePx, marginModules, logoDataUrl, logoScalePct]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDownloadPng = () => {
    if (!pngDataUrl) return;
    const a = document.createElement('a');
    a.href = pngDataUrl;
    a.download = `qr-${mode}.png`;
    a.click();
    trackToolUsed('qr-code-generator', `png:${mode}`);
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qr-${mode}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    trackToolUsed('qr-code-generator', `svg:${mode}`);
  };

  const handleCopySvg = async () => {
    if (!svgMarkup) return;
    try {
      await navigator.clipboard.writeText(svgMarkup);
      setCopiedSvg(true);
      trackResultCopied('qr-code-generator', 'svg_markup');
      setTimeout(() => setCopiedSvg(false), 1800);
    } catch {}
  };

  return (
    <ToolLayout
      toolSlug="qr-code-generator"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() => import('../content/image-tools-extra').then((m) => m.qrCodeGeneratorContent)}
      resultsTitle="Generated QR Code (PNG & Vector SVG)"
      onDownload={pngDataUrl ? handleDownloadPng : undefined}
      downloadButtonLabel="Download PNG"
      results={
        pngDataUrl ? (
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="p-4 rounded-2xl border border-border bg-white shadow-2xs shrink-0">
              <img
                src={pngDataUrl}
                alt={`QR code for ${mode}`}
                width={220}
                height={220}
                className="w-[220px] h-[220px] object-contain"
              />
            </div>

            <div className="flex-1 space-y-3 w-full">
              <div className="p-3 rounded-xl border border-border bg-surface-2 text-xs">
                <div className="font-bold uppercase tracking-wider text-text-muted mb-1">
                  Encoded Payload ({logoDataUrl ? 'Level H Error Correction for Logo' : 'Level M'})
                </div>
                <div className="font-mono text-text break-all">{payload}</div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-primary hover:bg-primary-hover text-white cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PNG ({sizePx}&times;{sizePx})</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSvg}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold border border-border bg-surface-2 hover:bg-border text-text cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download SVG Vector</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopySvg}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border border-border bg-surface-2 hover:bg-border text-text cursor-pointer"
                >
                  {copiedSvg ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSvg ? 'Copied SVG' : 'Copy SVG Code'}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Fill in the {mode.toUpperCase()} details above to generate a downloadable PNG &amp; SVG QR code.
          </div>
        )
      }
    >
      <div className="space-y-5">
        <div
          className="flex flex-wrap gap-2"
          onMouseEnter={() => prefetchQrCode()}
          onFocus={() => prefetchQrCode()}
        >
          {(
            [
              { id: 'url', label: 'Website URL' },
              { id: 'text', label: 'Plain Text' },
              { id: 'wifi', label: 'WiFi Network' },
              { id: 'whatsapp', label: 'WhatsApp Chat' },
              { id: 'email', label: 'Email' },
            ] as Array<{ id: QrPayloadType; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
                mode === tab.id
                  ? 'border-primary bg-primary text-white'
                  : 'border-border bg-surface-2 text-text hover:bg-border'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {mode === 'url' && (
          <div>
            <label htmlFor="qr-url" className="block text-xs font-bold uppercase text-text mb-1.5">
              Destination URL
            </label>
            <input
              id="qr-url"
              type="url"
              value={urlVal}
              onChange={(e) => setUrlVal(e.target.value)}
              placeholder="https://example.com"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm"
            />
          </div>
        )}

        {mode === 'text' && (
          <div>
            <label htmlFor="qr-text" className="block text-xs font-bold uppercase text-text mb-1.5">
              Text Content
            </label>
            <textarea
              id="qr-text"
              rows={3}
              value={textVal}
              onChange={(e) => setTextVal(e.target.value)}
              placeholder="Enter any plain text, coupon code, or note..."
              className="w-full p-3 rounded-lg border border-input-border bg-input-bg text-input-text text-sm"
            />
          </div>
        )}

        {mode === 'wifi' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-text mb-1.5">Network Name (SSID)</label>
              <input
                type="text"
                value={wifiSsid}
                onChange={(e) => setWifiSsid(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-text mb-1.5">Password</label>
              <input
                type="text"
                disabled={wifiEnc === 'nopass'}
                value={wifiPass}
                onChange={(e) => setWifiPass(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm disabled:opacity-45"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-text mb-1.5">Security</label>
              <select
                value={wifiEnc}
                onChange={(e) => setWifiEnc(e.target.value as 'WPA' | 'WEP' | 'nopass')}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold"
              >
                <option value="WPA">WPA / WPA2 / WPA3</option>
                <option value="WEP">WEP</option>
                <option value="nopass">Open (No Password)</option>
              </select>
            </div>
            <div className="flex items-end">
              <label className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-border bg-surface-2 flex items-center gap-2 text-xs font-bold text-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={wifiHidden}
                  onChange={(e) => setWifiHidden(e.target.checked)}
                  className="accent-primary w-4 h-4"
                />
                <span>Hidden SSID</span>
              </label>
            </div>
          </div>
        )}

        {mode === 'whatsapp' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-text mb-1.5">
                WhatsApp Number (with country code)
              </label>
              <input
                type="tel"
                value={waPhone}
                onChange={(e) => setWaPhone(e.target.value)}
                placeholder="15551234567"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-text mb-1.5">Prefilled Message</label>
              <input
                type="text"
                value={waMessage}
                onChange={(e) => setWaMessage(e.target.value)}
                placeholder="Hello!"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm"
              />
            </div>
          </div>
        )}

        {mode === 'email' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-text mb-1.5">Recipient Email</label>
              <input
                type="email"
                value={emailAddr}
                onChange={(e) => setEmailAddr(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-text mb-1.5">Subject</label>
              <input
                type="text"
                value={emailSubj}
                onChange={(e) => setEmailSubj(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-text mb-1.5">Message Body</label>
              <input
                type="text"
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm"
              />
            </div>
          </div>
        )}

        {/* Appearance & Logo Options */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-2 border-t border-border">
          <div>
            <label className="block text-[11px] font-bold uppercase text-text-muted mb-1">
              QR Foreground
            </label>
            <div className="flex items-center gap-2 min-h-[40px] px-2.5 rounded-lg border border-input-border bg-input-bg">
              <input
                type="color"
                value={fgColor}
                onChange={(e) => setFgColor(e.target.value)}
                className="w-7 h-7 rounded border-0 cursor-pointer bg-transparent"
              />
              <span className="text-xs font-mono text-text">{fgColor.toUpperCase()}</span>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-text-muted mb-1">
              Background
            </label>
            <div className="flex items-center gap-2 min-h-[40px] px-2.5 rounded-lg border border-input-border bg-input-bg">
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="w-7 h-7 rounded border-0 cursor-pointer bg-transparent"
              />
              <span className="text-xs font-mono text-text">{bgColor.toUpperCase()}</span>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-text-muted mb-1">
              PNG Size
            </label>
            <select
              value={sizePx}
              onChange={(e) => setSizePx(Number(e.target.value))}
              className="w-full min-h-[40px] px-2.5 rounded-lg border border-input-border bg-input-bg text-input-text text-xs font-bold"
            >
              <option value={256}>256 &times; 256 px</option>
              <option value={512}>512 &times; 512 px</option>
              <option value={1024}>1024 &times; 1024 px</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-text-muted mb-1">
              Quiet Margin ({marginModules})
            </label>
            <input
              type="range"
              min={0}
              max={6}
              step={1}
              value={marginModules}
              onChange={(e) => setMarginModules(Number(e.target.value))}
              className="w-full accent-primary mt-2.5"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-text-muted mb-1">
              Center Logo
            </label>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={handleLogoUpload}
            />
            {logoDataUrl ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="range"
                  min={14}
                  max={26}
                  step={1}
                  title="Logo size %"
                  value={logoScalePct}
                  onChange={(e) => setLogoScalePct(Number(e.target.value))}
                  className="w-full accent-primary"
                />
                <button
                  type="button"
                  onClick={() => setLogoDataUrl(null)}
                  aria-label="Remove center logo"
                  className="p-2 rounded-lg border border-border bg-surface-2 hover:bg-border text-text cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="w-full min-h-[40px] px-2.5 rounded-lg border border-border bg-surface-2 hover:bg-border text-xs font-bold text-text inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Add Logo</span>
              </button>
            )}
          </div>
        </div>

        {genError && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300">
            {genError}
          </div>
        )}
      </div>
    </ToolLayout>
  );
};
