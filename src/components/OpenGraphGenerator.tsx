import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, Copy, Image as ImageIcon, Share2 } from 'lucide-react';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import { generateOpenGraphHtml, type OpenGraphInput } from '../utils/seoToolsDeterministic';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

type SocialPlatform = 'facebook' | 'linkedin' | 'x' | 'whatsapp';

export const OpenGraphGenerator: React.FC = () => {
  const [title, setTitle] = useState('Zero-Downtime Database Migrations Checklist');
  const [description, setDescription] = useState(
    'Practical expand-and-contract deployment steps for safe schema changes on live production traffic.'
  );
  const [url, setUrl] = useState('https://example.com/blog/zero-downtime-migrations');
  const [image, setImage] = useState('');
  const [imageAlt, setImageAlt] = useState('Diagram showing safe multi-phase schema migration steps');
  const [type, setType] = useState<OpenGraphInput['type']>('article');
  const [siteName, setSiteName] = useState('Example Engineering');
  const [locale, setLocale] = useState('en_US');
  const [twitterCard, setTwitterCard] = useState<OpenGraphInput['twitterCard']>('summary_large_image');
  const [twitterSite, setTwitterSite] = useState('@exampleeng');
  const [twitterCreator, setTwitterCreator] = useState('');
  const [platform, setPlatform] = useState<SocialPlatform>('facebook');
  const [imgFailed, setImgFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const trackedRef = useRef(false);

  useEffect(() => {
    setImgFailed(false);
  }, [image]);

  const trackFirst = () => {
    if (!trackedRef.current) {
      trackedRef.current = true;
      trackToolUsed('open-graph-generator', 'edit-tags');
    }
  };

  const output = useMemo(
    () =>
      generateOpenGraphHtml({
        title,
        description,
        url,
        image,
        imageAlt,
        type,
        siteName,
        locale,
        twitterCard,
        twitterSite,
        twitterCreator,
      }),
    [title, description, url, image, imageAlt, type, siteName, locale, twitterCard, twitterSite, twitterCreator]
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(output.html);
    trackResultCopied('open-graph-generator', 'og-html');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderCardThumbnail = (compact = false) => {
    if (image.trim() && !imgFailed) {
      return (
        <img
          src={image.trim()}
          alt={imageAlt || title || 'Social share preview'}
          width={compact ? 80 : 1200}
          height={compact ? 80 : 630}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={compact ? 'w-20 h-20 object-cover shrink-0 rounded-lg' : 'w-full aspect-[1.91/1] object-cover'}
        />
      );
    }

    return (
      <div
        className={`${
          compact ? 'w-20 h-20 rounded-lg shrink-0' : 'w-full aspect-[1.91/1]'
        } bg-code-bg flex flex-col items-center justify-center p-4 text-center text-code-text`}
      >
        <ImageIcon className={`${compact ? 'w-5 h-5' : 'w-8 h-8 mb-2'} text-emerald-400`} />
        {!compact && (
          <>
            <span className="text-xs font-bold tracking-tight line-clamp-1 max-w-xs">
              {title || '1200 × 630 Social Preview Image'}
            </span>
            <span className="text-[11px] text-code-muted mt-0.5">
              {image.trim() ? 'Preview image unreachable in browser; fallback shown' : 'Paste an og:image HTTPS URL to preview'}
            </span>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Technical SEO · Social Card Markup
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
            Open Graph &amp; Twitter Card Generator
          </h1>
          <p className="text-xs sm:text-sm text-text-muted max-w-2xl">
            Generate Open Graph and X (Twitter) Card HTML meta tags with live share card previews for Facebook, LinkedIn, X, and WhatsApp.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="w-full md:w-auto min-h-[44px] px-5 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'Copied OG Tags' : 'Copy HTML Tags'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Inputs */}
        <div className="lg:col-span-6 bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-extrabold text-text border-b border-border pb-3">
            Social Metadata Fields
          </h2>

          <div>
            <label htmlFor="og-title" className="block text-xs font-bold text-text mb-1">
              og:title
            </label>
            <input
              id="og-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                trackFirst();
              }}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            />
          </div>

          <div>
            <label htmlFor="og-desc" className="block text-xs font-bold text-text mb-1">
              og:description
            </label>
            <textarea
              id="og-desc"
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                trackFirst();
              }}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="og-url" className="block text-xs font-bold text-text mb-1">
                og:url (Canonical)
              </label>
              <input
                id="og-url"
                type="url"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  trackFirst();
                }}
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>

            <div>
              <label htmlFor="og-type" className="block text-xs font-bold text-text mb-1">
                og:type
              </label>
              <select
                id="og-type"
                value={type}
                onChange={(e) => setType(e.target.value as OpenGraphInput['type'])}
                className="w-full px-3 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              >
                <option value="website">website</option>
                <option value="article">article</option>
                <option value="product">product</option>
                <option value="profile">profile</option>
                <option value="video.other">video.other</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="og-img" className="block text-xs font-bold text-text mb-1">
              og:image URL (1200×630 recommended)
            </label>
            <input
              id="og-img"
              type="url"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://example.com/social-card-1200x630.png"
              className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            />
          </div>

          <div>
            <label htmlFor="og-img-alt" className="block text-xs font-bold text-text mb-1">
              og:image:alt
            </label>
            <input
              id="og-img-alt"
              type="text"
              value={imageAlt}
              onChange={(e) => setImageAlt(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="og-site" className="block text-xs font-bold text-text mb-1">
                og:site_name
              </label>
              <input
                id="og-site"
                type="text"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>

            <div>
              <label htmlFor="og-locale" className="block text-xs font-bold text-text mb-1">
                og:locale
              </label>
              <input
                id="og-locale"
                type="text"
                value={locale}
                onChange={(e) => setLocale(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border">
            <div>
              <label htmlFor="og-tw-card" className="block text-xs font-bold text-text mb-1">
                twitter:card
              </label>
              <select
                id="og-tw-card"
                value={twitterCard}
                onChange={(e) => setTwitterCard(e.target.value as OpenGraphInput['twitterCard'])}
                className="w-full px-2.5 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              >
                <option value="summary_large_image">summary_large_image</option>
                <option value="summary">summary</option>
              </select>
            </div>
            <div>
              <label htmlFor="og-tw-site" className="block text-xs font-bold text-text mb-1">
                twitter:site
              </label>
              <input
                id="og-tw-site"
                type="text"
                value={twitterSite}
                onChange={(e) => setTwitterSite(e.target.value)}
                placeholder="@handle"
                className="w-full px-2.5 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>
            <div>
              <label htmlFor="og-tw-creator" className="block text-xs font-bold text-text mb-1">
                twitter:creator
              </label>
              <input
                id="og-tw-creator"
                type="text"
                value={twitterCreator}
                onChange={(e) => setTwitterCreator(e.target.value)}
                placeholder="@author"
                className="w-full px-2.5 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>
          </div>

          {output.warnings.length > 0 && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl p-3 space-y-1 text-xs text-amber-900 dark:text-amber-200">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Notices</span>
              </div>
              <ul className="list-disc pl-4 space-y-0.5">
                {output.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right: Platform Previews + HTML Code */}
        <div className="lg:col-span-6 space-y-5">
          <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-text">
                <Share2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Social Feed Previews</span>
              </div>
              <div className="flex items-center gap-1 p-1 bg-surface-2 rounded-xl border border-border">
                {(
                  [
                    { id: 'facebook', label: 'Facebook' },
                    { id: 'linkedin', label: 'LinkedIn' },
                    { id: 'x', label: 'X' },
                    { id: 'whatsapp', label: 'WhatsApp' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPlatform(p.id)}
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                      platform === p.id
                        ? 'bg-surface text-emerald-700 dark:text-emerald-300 shadow-2xs'
                        : 'text-text-muted hover:text-text'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {platform === 'facebook' && (
              <div className="border border-border rounded-xl overflow-hidden bg-surface-2">
                {renderCardThumbnail()}
                <div className="p-3.5 space-y-1 bg-surface-2 border-t border-border">
                  <div className="text-[11px] uppercase tracking-wide text-text-muted font-semibold">
                    {output.domainHost}
                  </div>
                  <div className="text-sm font-bold text-text line-clamp-2">
                    {title || 'Page Title Preview'}
                  </div>
                  <div className="text-xs text-text-muted line-clamp-2">
                    {description || 'Open Graph summary description renders here.'}
                  </div>
                </div>
              </div>
            )}

            {platform === 'linkedin' && (
              <div className="border border-border rounded-xl overflow-hidden bg-surface shadow-2xs">
                {renderCardThumbnail()}
                <div className="p-3.5 space-y-1 border-t border-border">
                  <div className="text-sm font-bold text-text line-clamp-2">
                    {title || 'Article Headline Preview'}
                  </div>
                  <div className="text-xs text-text-muted">
                    {output.domainHost}
                  </div>
                </div>
              </div>
            )}

            {platform === 'x' && (
              twitterCard === 'summary_large_image' ? (
                <div className="border border-border rounded-2xl overflow-hidden bg-surface">
                  <div className="relative">
                    {renderCardThumbnail()}
                    <div className="px-3 py-2 border-t border-border space-y-0.5">
                      <div className="text-xs font-bold text-text truncate">
                        {title || 'Card Title'}
                      </div>
                      <div className="text-xs text-text-muted line-clamp-2">
                        {description || 'Description'}
                      </div>
                      <div className="text-[11px] text-text-muted pt-0.5">
                        {output.domainHost}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 p-3 border border-border rounded-2xl bg-surface">
                  {renderCardThumbnail(true)}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-[11px] text-text-muted">{output.domainHost}</div>
                    <div className="text-xs font-bold text-text truncate">{title || 'Card Title'}</div>
                    <div className="text-xs text-text-muted line-clamp-2">{description}</div>
                  </div>
                </div>
              )
            )}

            {platform === 'whatsapp' && (
              <div className="p-3 rounded-2xl bg-[#dcf8c6] dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 max-w-md space-y-2">
                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-surface/95 border border-emerald-200/70 dark:border-emerald-800/50">
                  {renderCardThumbnail(true)}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-xs font-bold text-text line-clamp-2">
                      {title || 'Shared Link Title'}
                    </div>
                    <div className="text-[11px] text-text-muted line-clamp-2">
                      {description}
                    </div>
                    <div className="text-[11px] text-text-muted truncate">
                      {output.domainHost}
                    </div>
                  </div>
                </div>
                <div className="text-xs text-blue-700 dark:text-blue-300 underline break-all px-1">
                  {url || 'https://example.com'}
                </div>
              </div>
            )}
          </div>

          {/* Code Block */}
          <div className="bg-code-bg border border-code-border rounded-2xl overflow-hidden shadow-xs">
            <div className="px-4 py-3 bg-surface-2/10 border-b border-code-border flex items-center justify-between">
              <span className="text-xs font-bold text-code-text">Generated HTML Meta Tags</span>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed whitespace-pre-wrap break-all">
              {output.html}
            </pre>
          </div>
        </div>
      </div>

      <ResultsMetaBar
        dataSource="Calculated locally (TypeScript)"
        onCopy={handleCopy}
        copied={copied}
        copyLabel="Copy HTML Tags"
      />

      <ToolSeoSection
        contentLoader={() =>
          import('../content/open-graph-generator').then((m) => m.openGraphGeneratorContent)
        }
      />
    </div>
  );
};
