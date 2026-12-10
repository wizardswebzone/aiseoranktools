import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, Copy, Download, QrCode } from 'lucide-react';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import {
  buildBulkUtmUrls,
  buildUtmUrl,
  UTM_PRESETS,
} from '../utils/seoToolsDeterministic';
import { downloadCsvFile } from '../utils/serpMetrics';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

export const UtmBuilderTool: React.FC = () => {
  const [mode, setMode] = useState<'single' | 'bulk'>('single');
  const [baseUrl, setBaseUrl] = useState('https://example.com/pricing?plan=team#faq');
  const [bulkUrls, setBulkUrls] = useState(
    'https://example.com/pricing\nhttps://example.com/features\nhttps://example.com/blog/seo-guide'
  );
  const [utmSource, setUtmSource] = useState('newsletter');
  const [utmMedium, setUtmMedium] = useState('email');
  const [utmCampaign, setUtmCampaign] = useState('weekly_digest');
  const [utmTerm, setUtmTerm] = useState('');
  const [utmContent, setUtmContent] = useState('hero_cta');
  const [lowercase, setLowercase] = useState(true);
  const [spaceReplacement, setSpaceReplacement] = useState<'_' | '-' | 'encode'>('_');
  const [qrPngUrl, setQrPngUrl] = useState<string>('');
  const [qrSvgMarkup, setQrSvgMarkup] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const trackedRef = useRef(false);

  const trackFirst = () => {
    if (!trackedRef.current) {
      trackedRef.current = true;
      trackToolUsed('utm-builder', 'build-utm');
    }
  };

  const singleResult = useMemo(
    () =>
      buildUtmUrl({
        baseUrl,
        utmSource,
        utmMedium,
        utmCampaign,
        utmTerm,
        utmContent,
        lowercase,
        spaceReplacement,
      }),
    [baseUrl, utmSource, utmMedium, utmCampaign, utmTerm, utmContent, lowercase, spaceReplacement]
  );

  const bulkResults = useMemo(
    () =>
      buildBulkUtmUrls(bulkUrls, {
        utmSource,
        utmMedium,
        utmCampaign,
        utmTerm,
        utmContent,
        lowercase,
        spaceReplacement,
      }),
    [bulkUrls, utmSource, utmMedium, utmCampaign, utmTerm, utmContent, lowercase, spaceReplacement]
  );

  // Client-side QR code rendering when single URL is valid
  useEffect(() => {
    let cancelled = false;
    const target = singleResult.finalUrl;
    if (!target || mode !== 'single') {
      setQrPngUrl('');
      setQrSvgMarkup('');
      return;
    }

    import('qrcode')
      .then((mod) => {
        if (cancelled) return;
        const qr = mod.default || mod;
        qr.toDataURL(target, { width: 320, margin: 2, color: { dark: '#0f172a', light: '#ffffff' } })
          .then((dataUrl: string) => {
            if (!cancelled) setQrPngUrl(dataUrl);
          })
          .catch(() => {
            if (!cancelled) setQrPngUrl('');
          });

        qr.toString(target, { type: 'svg', width: 320, margin: 2 })
          .then((svg: string) => {
            if (!cancelled) setQrSvgMarkup(svg);
          })
          .catch(() => {
            if (!cancelled) setQrSvgMarkup('');
          });
      })
      .catch(() => {
        if (!cancelled) {
          setQrPngUrl('');
          setQrSvgMarkup('');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [singleResult.finalUrl, mode]);

  const applyPreset = (presetKey: keyof typeof UTM_PRESETS) => {
    const p = UTM_PRESETS[presetKey];
    setUtmSource(p.utmSource);
    setUtmMedium(p.utmMedium);
    setUtmCampaign(p.utmCampaign);
    setUtmContent(p.utmContent);
    trackToolUsed('utm-builder', `preset-${presetKey}`);
  };

  const handleCopy = () => {
    const out =
      mode === 'single'
        ? singleResult.finalUrl
        : bulkResults.map((b) => b.finalUrl).filter(Boolean).join('\n');
    if (!out) return;
    navigator.clipboard.writeText(out);
    trackResultCopied('utm-builder', mode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQrPng = () => {
    if (!qrPngUrl) return;
    const link = document.createElement('a');
    link.href = qrPngUrl;
    link.download = `utm-qr-${utmCampaign || 'campaign'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    trackToolUsed('utm-builder', 'download-qr-png');
  };

  const handleDownloadQrSvg = () => {
    if (!qrSvgMarkup) return;
    const blob = new Blob([qrSvgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `utm-qr-${utmCampaign || 'campaign'}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    trackToolUsed('utm-builder', 'download-qr-svg');
  };

  const handleExportCsv = () => {
    const rows =
      mode === 'single'
        ? [[baseUrl, singleResult.finalUrl]]
        : bulkResults.map((b) => [b.baseUrl, b.finalUrl]);
    downloadCsvFile('utm-campaign-urls.csv', ['Base URL', 'Tagged UTM URL'], rows, 'utm-builder');
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Technical SEO · Campaign Tagging &amp; QR Codes
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
            UTM Campaign URL Builder &amp; QR Code Generator
          </h1>
          <p className="text-xs sm:text-sm text-text-muted max-w-2xl">
            Construct standardized UTM URLs with quick presets for Facebook, Google Ads, and newsletters, bulk URL mode, and downloadable PNG/SVG QR codes.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="w-full md:w-auto min-h-[44px] px-5 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'Copied URL' : mode === 'single' ? 'Copy Campaign URL' : 'Copy All URLs'}</span>
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
          {/* Mode + Presets */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <div className="flex items-center gap-1 p-1 bg-surface-2 border border-border rounded-xl">
              <button
                type="button"
                onClick={() => setMode('single')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                  mode === 'single'
                    ? 'bg-surface text-emerald-700 dark:text-emerald-300 shadow-2xs'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                Single URL
              </button>
              <button
                type="button"
                onClick={() => setMode('bulk')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                  mode === 'bulk'
                    ? 'bg-surface text-emerald-700 dark:text-emerald-300 shadow-2xs'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                Bulk URLs
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-text-muted mr-1">Presets:</span>
              <button
                type="button"
                onClick={() => applyPreset('facebook')}
                className="px-2.5 py-1 text-xs font-bold rounded-lg border border-border bg-surface-2 text-text hover:border-emerald-500 cursor-pointer"
              >
                Facebook
              </button>
              <button
                type="button"
                onClick={() => applyPreset('google_ads')}
                className="px-2.5 py-1 text-xs font-bold rounded-lg border border-border bg-surface-2 text-text hover:border-emerald-500 cursor-pointer"
              >
                Google Ads
              </button>
              <button
                type="button"
                onClick={() => applyPreset('newsletter')}
                className="px-2.5 py-1 text-xs font-bold rounded-lg border border-border bg-surface-2 text-text hover:border-emerald-500 cursor-pointer"
              >
                Newsletter
              </button>
            </div>
          </div>

          {mode === 'single' ? (
            <div>
              <label htmlFor="utm-url" className="block text-xs font-bold text-text mb-1">
                Website URL *
              </label>
              <input
                id="utm-url"
                type="url"
                value={baseUrl}
                onChange={(e) => {
                  setBaseUrl(e.target.value);
                  trackFirst();
                }}
                placeholder="https://example.com/landing-page"
                className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>
          ) : (
            <div>
              <label htmlFor="utm-bulk" className="block text-xs font-bold text-text mb-1">
                Destination URLs (One per line)
              </label>
              <textarea
                id="utm-bulk"
                rows={4}
                value={bulkUrls}
                onChange={(e) => {
                  setBulkUrls(e.target.value);
                  trackFirst();
                }}
                className="w-full p-3 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="utm-source" className="block text-xs font-bold text-text mb-1">
                Campaign Source (utm_source) *
              </label>
              <input
                id="utm-source"
                type="text"
                value={utmSource}
                onChange={(e) => {
                  setUtmSource(e.target.value);
                  trackFirst();
                }}
                placeholder="google, newsletter, facebook"
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>

            <div>
              <label htmlFor="utm-medium" className="block text-xs font-bold text-text mb-1">
                Campaign Medium (utm_medium) *
              </label>
              <input
                id="utm-medium"
                type="text"
                value={utmMedium}
                onChange={(e) => {
                  setUtmMedium(e.target.value);
                  trackFirst();
                }}
                placeholder="cpc, email, paid_social"
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>

            <div>
              <label htmlFor="utm-campaign" className="block text-xs font-bold text-text mb-1">
                Campaign Name (utm_campaign) *
              </label>
              <input
                id="utm-campaign"
                type="text"
                value={utmCampaign}
                onChange={(e) => {
                  setUtmCampaign(e.target.value);
                  trackFirst();
                }}
                placeholder="spring_sale"
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>

            <div>
              <label htmlFor="utm-content" className="block text-xs font-bold text-text mb-1">
                Campaign Content (utm_content)
              </label>
              <input
                id="utm-content"
                type="text"
                value={utmContent}
                onChange={(e) => setUtmContent(e.target.value)}
                placeholder="hero_cta, video_ad"
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>

            <div>
              <label htmlFor="utm-term" className="block text-xs font-bold text-text mb-1">
                Campaign Term (utm_term)
              </label>
              <input
                id="utm-term"
                type="text"
                value={utmTerm}
                onChange={(e) => setUtmTerm(e.target.value)}
                placeholder="seo_audit_software"
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>

            <div>
              <label htmlFor="utm-space" className="block text-xs font-bold text-text mb-1">
                Spacing Formatting
              </label>
              <select
                id="utm-space"
                value={spaceReplacement}
                onChange={(e) => setSpaceReplacement(e.target.value as '_' | '-' | 'encode')}
                className="w-full px-3 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              >
                <option value="_">Replace spaces with _ (underscore)</option>
                <option value="-">Replace spaces with - (hyphen)</option>
                <option value="encode">URL-encode spaces (%20 / +)</option>
              </select>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-text cursor-pointer">
            <input
              type="checkbox"
              checked={lowercase}
              onChange={(e) => setLowercase(e.target.checked)}
              className="rounded text-emerald-600 dark:text-emerald-400"
            />
            <span>Force lowercase parameters (recommended for clean GA4 attribution)</span>
          </label>
        </div>

        {/* Right: Output URL + QR Code */}
        <div className="lg:col-span-5 space-y-5">
          {singleResult.warnings.length > 0 && mode === 'single' && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Notices</span>
              </div>
              <ul className="list-disc pl-5 text-xs text-amber-900 dark:text-amber-200 space-y-0.5">
                {singleResult.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="bg-code-bg border border-code-border rounded-2xl overflow-hidden shadow-xs">
            <div className="px-4 py-3 bg-surface-2/10 border-b border-code-border flex items-center justify-between">
              <span className="text-xs font-bold text-code-text">
                {mode === 'single' ? 'Generated Campaign URL' : `Bulk Campaign URLs (${bulkResults.length})`}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="p-4 text-xs font-mono text-emerald-300 break-all max-h-48 overflow-y-auto leading-relaxed">
              {mode === 'single' ? (
                singleResult.finalUrl || 'Enter a valid website URL on the left.'
              ) : (
                <div className="space-y-2">
                  {bulkResults.map((b, i) => (
                    <div key={i} className="pb-2 border-b border-code-border last:border-b-0 last:pb-0">
                      {b.finalUrl || `Invalid URL: ${b.baseUrl}`}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {mode === 'single' && (
            <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-text">
                  <QrCode className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Campaign QR Code</span>
                </div>
              </div>

              <div className="flex flex-col items-center gap-4">
                {qrPngUrl ? (
                  <div className="p-3 bg-surface rounded-xl border border-border shadow-2xs">
                    <img
                      src={qrPngUrl}
                      width={180}
                      height={180}
                      alt="Scannable QR code for generated UTM URL"
                      className="w-[180px] h-[180px] block"
                    />
                  </div>
                ) : (
                  <div className="w-[180px] h-[180px] rounded-xl bg-surface-2 border border-border flex items-center justify-center text-xs text-text-muted text-center p-4">
                    Enter a valid URL to render a scannable QR code
                  </div>
                )}

                <div className="flex items-center gap-2 w-full">
                  <button
                    type="button"
                    onClick={handleDownloadQrPng}
                    disabled={!qrPngUrl}
                    className="flex-1 py-2 px-3 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadQrSvg}
                    disabled={!qrSvgMarkup}
                    className="flex-1 py-2 px-3 text-xs font-bold text-text bg-surface-2 hover:bg-surface border border-border disabled:opacity-40 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download SVG</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ResultsMetaBar
        dataSource="Calculated locally (TypeScript)"
        onCopy={handleCopy}
        copied={copied}
        copyLabel={mode === 'single' ? 'Copy Campaign URL' : 'Copy All URLs'}
        onExportCsv={handleExportCsv}
      />

      <ToolSeoSection
        contentLoader={() => import('../content/utm-builder').then((m) => m.utmBuilderContent)}
      />
    </div>
  );
};
