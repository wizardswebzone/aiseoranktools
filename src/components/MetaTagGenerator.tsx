import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Code2, Copy, RotateCcw } from 'lucide-react';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import { generateMetaTagsHtml } from '../utils/seoToolsDeterministic';
import { countCharacters } from '../utils/serpMetrics';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

export const MetaTagGenerator: React.FC = () => {
  const [title, setTitle] = useState('Team Project Software Pricing Comparison 2026');
  const [description, setDescription] = useState(
    'Compare monthly seat costs, storage tiers, and API limits across five team project management tools in this updated breakdown.'
  );
  const [canonicalUrl, setCanonicalUrl] = useState('https://example.com/guides/project-software-pricing');
  const [robotsIndex, setRobotsIndex] = useState<'index' | 'noindex'>('index');
  const [robotsFollow, setRobotsFollow] = useState<'follow' | 'nofollow'>('follow');
  const [noarchive, setNoarchive] = useState(false);
  const [nosnippet, setNosnippet] = useState(false);
  const [maxImagePreview, setMaxImagePreview] = useState<'' | 'none' | 'standard' | 'large'>('large');
  const [viewport, setViewport] = useState('width=device-width, initial-scale=1.0');
  const [charset, setCharset] = useState('UTF-8');
  const [language, setLanguage] = useState('en');
  const [author, setAuthor] = useState('');
  const [includeOpenGraph, setIncludeOpenGraph] = useState(true);
  const [ogType, setOgType] = useState('article');
  const [ogImage, setOgImage] = useState('https://example.com/images/pricing-card.png');
  const [ogSiteName, setOgSiteName] = useState('ExampleGuides');
  const [includeTwitter, setIncludeTwitter] = useState(true);
  const [twitterCard, setTwitterCard] = useState<'summary' | 'summary_large_image'>('summary_large_image');
  const [twitterSite, setTwitterSite] = useState('@exampleguides');
  const [copied, setCopied] = useState(false);
  const trackedRef = useRef(false);

  const trackFirstInteraction = () => {
    if (!trackedRef.current) {
      trackedRef.current = true;
      trackToolUsed('meta-tag-generator', 'edit-inputs');
    }
  };

  const result = useMemo(
    () =>
      generateMetaTagsHtml({
        title,
        description,
        canonicalUrl,
        robotsIndex,
        robotsFollow,
        robotsExtras: {
          noarchive,
          nosnippet,
          maxImagePreview,
        },
        viewport,
        charset,
        language,
        author,
        includeOpenGraph,
        ogType,
        ogUrl: canonicalUrl,
        ogImage,
        ogSiteName,
        includeTwitter,
        twitterCard,
        twitterSite,
      }),
    [
      title,
      description,
      canonicalUrl,
      robotsIndex,
      robotsFollow,
      noarchive,
      nosnippet,
      maxImagePreview,
      viewport,
      charset,
      language,
      author,
      includeOpenGraph,
      ogType,
      ogImage,
      ogSiteName,
      includeTwitter,
      twitterCard,
      twitterSite,
    ]
  );

  const titleCharCount = countCharacters(title.trim());
  const descCharCount = countCharacters(description.trim());

  const handleCopy = () => {
    navigator.clipboard.writeText(result.html);
    trackResultCopied('meta-tag-generator', 'html-tags');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReset = () => {
    setTitle('');
    setDescription('');
    setCanonicalUrl('');
    setAuthor('');
    setOgImage('');
    setOgSiteName('');
    setTwitterSite('');
    trackToolUsed('meta-tag-generator', 'reset');
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
            On-Page SEO · HTML Head Builder
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
            HTML Meta Tag Generator
          </h1>
          <p className="text-xs sm:text-sm text-text-muted max-w-2xl">
            Build escaped title, description, robots, canonical, viewport, Open Graph, and Twitter Card tags ready to paste into your HTML head.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="w-full md:w-auto min-h-[44px] px-5 py-2.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl transition-colors flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'Copied HTML Tags' : 'Copy HTML Tags'}</span>
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Inputs */}
        <div className="lg:col-span-6 bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="text-sm font-extrabold text-text">Core Page Metadata</h2>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-semibold text-text-muted hover:text-text flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="mtg-title" className="text-xs font-bold text-text">
                  Page Title (&lt;title&gt;)
                </label>
                <span className={`text-xs font-mono tabular-nums font-semibold ${titleCharCount > 60 ? 'text-amber-700 dark:text-amber-400' : 'text-text-muted'}`}>
                  {titleCharCount} / 60 chars
                </span>
              </div>
              <input
                id="mtg-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  trackFirstInteraction();
                }}
                placeholder="Enter your page title"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="mtg-desc" className="text-xs font-bold text-text">
                  Meta Description
                </label>
                <span className={`text-xs font-mono tabular-nums font-semibold ${descCharCount > 160 ? 'text-amber-700 dark:text-amber-400' : 'text-text-muted'}`}>
                  {descCharCount} / 155 chars
                </span>
              </div>
              <textarea
                id="mtg-desc"
                rows={3}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  trackFirstInteraction();
                }}
                placeholder="Concise summary of the page content"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>

            <div>
              <label htmlFor="mtg-canonical" className="block text-xs font-bold text-text mb-1">
                Canonical URL
              </label>
              <input
                id="mtg-canonical"
                type="url"
                value={canonicalUrl}
                onChange={(e) => {
                  setCanonicalUrl(e.target.value);
                  trackFirstInteraction();
                }}
                placeholder="https://example.com/page-path"
                className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="mtg-index" className="block text-xs font-bold text-text mb-1">
                  Robots Indexing
                </label>
                <select
                  id="mtg-index"
                  value={robotsIndex}
                  onChange={(e) => {
                    setRobotsIndex(e.target.value as 'index' | 'noindex');
                    trackFirstInteraction();
                  }}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-input-border bg-input-bg text-input-text"
                >
                  <option value="index">index (Allow search indexing)</option>
                  <option value="noindex">noindex (Exclude from index)</option>
                </select>
              </div>

              <div>
                <label htmlFor="mtg-follow" className="block text-xs font-bold text-text mb-1">
                  Robots Links
                </label>
                <select
                  id="mtg-follow"
                  value={robotsFollow}
                  onChange={(e) => {
                    setRobotsFollow(e.target.value as 'follow' | 'nofollow');
                    trackFirstInteraction();
                  }}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-input-border bg-input-bg text-input-text"
                >
                  <option value="follow">follow (Follow page links)</option>
                  <option value="nofollow">nofollow (Do not follow links)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="mtg-max-img" className="block text-xs font-bold text-text mb-1">
                  Max Image Preview
                </label>
                <select
                  id="mtg-max-img"
                  value={maxImagePreview}
                  onChange={(e) => setMaxImagePreview(e.target.value as '' | 'none' | 'standard' | 'large')}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text"
                >
                  <option value="">Default</option>
                  <option value="large">large</option>
                  <option value="standard">standard</option>
                  <option value="none">none</option>
                </select>
              </div>

              <div>
                <label htmlFor="mtg-lang" className="block text-xs font-bold text-text mb-1">
                  Language
                </label>
                <input
                  id="mtg-lang"
                  type="text"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  placeholder="en"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text"
                />
              </div>

              <div>
                <label htmlFor="mtg-charset" className="block text-xs font-bold text-text mb-1">
                  Charset
                </label>
                <input
                  id="mtg-charset"
                  type="text"
                  value={charset}
                  onChange={(e) => setCharset(e.target.value)}
                  placeholder="UTF-8"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text"
                />
              </div>
            </div>

            <div>
              <label htmlFor="mtg-viewport" className="block text-xs font-bold text-text mb-1">
                Viewport Directive
              </label>
              <input
                id="mtg-viewport"
                type="text"
                value={viewport}
                onChange={(e) => setViewport(e.target.value)}
                className="w-full px-3.5 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text"
              />
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-text cursor-pointer">
                <input type="checkbox" checked={noarchive} onChange={(e) => setNoarchive(e.target.checked)} className="rounded text-purple-600 dark:text-purple-400" />
                <span>noarchive</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-text cursor-pointer">
                <input type="checkbox" checked={nosnippet} onChange={(e) => setNosnippet(e.target.checked)} className="rounded text-purple-600 dark:text-purple-400" />
                <span>nosnippet</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-text cursor-pointer">
                <input type="checkbox" checked={includeOpenGraph} onChange={(e) => setIncludeOpenGraph(e.target.checked)} className="rounded text-purple-600 dark:text-purple-400" />
                <span>Include Open Graph</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-text cursor-pointer">
                <input type="checkbox" checked={includeTwitter} onChange={(e) => setIncludeTwitter(e.target.checked)} className="rounded text-purple-600 dark:text-purple-400" />
                <span>Include Twitter Card</span>
              </label>
            </div>

            {(includeOpenGraph || includeTwitter) && (
              <div className="pt-3 border-t border-border space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                  Social Metadata Fields
                </h3>
                <div>
                  <label htmlFor="mtg-og-image" className="block text-xs font-bold text-text mb-1">
                    Social Preview Image URL (og:image)
                  </label>
                  <input
                    id="mtg-og-image"
                    type="url"
                    value={ogImage}
                    onChange={(e) => setOgImage(e.target.value)}
                    placeholder="https://example.com/og-cover.png"
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="mtg-og-type" className="block text-xs font-bold text-text mb-1">
                      og:type
                    </label>
                    <select
                      id="mtg-og-type"
                      value={ogType}
                      onChange={(e) => setOgType(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text"
                    >
                      <option value="website">website</option>
                      <option value="article">article</option>
                      <option value="product">product</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="mtg-site-name" className="block text-xs font-bold text-text mb-1">
                      og:site_name
                    </label>
                    <input
                      id="mtg-site-name"
                      type="text"
                      value={ogSiteName}
                      onChange={(e) => setOgSiteName(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text"
                    />
                  </div>
                  <div>
                    <label htmlFor="mtg-tw-card" className="block text-xs font-bold text-text mb-1">
                      Twitter Card
                    </label>
                    <select
                      id="mtg-tw-card"
                      value={twitterCard}
                      onChange={(e) => setTwitterCard(e.target.value as 'summary' | 'summary_large_image')}
                      className="w-full px-2.5 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text"
                    >
                      <option value="summary_large_image">summary_large_image</option>
                      <option value="summary">summary</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="mtg-tw-site" className="block text-xs font-bold text-text mb-1">
                      twitter:site
                    </label>
                    <input
                      id="mtg-tw-site"
                      type="text"
                      value={twitterSite}
                      onChange={(e) => setTwitterSite(e.target.value)}
                      placeholder="@brand"
                      className="w-full px-2.5 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text"
                    />
                  </div>
                  <div>
                    <label htmlFor="mtg-author" className="block text-xs font-bold text-text mb-1">
                      Author (Optional)
                    </label>
                    <input
                      id="mtg-author"
                      type="text"
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder="Jane Doe"
                      className="w-full px-2.5 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Live Output Panel */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-code-bg border border-code-border rounded-2xl overflow-hidden shadow-xs">
            <div className="px-4 py-3 bg-code-bg border-b border-code-border flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-code-text">
                <Code2 className="w-4 h-4 text-purple-400" />
                <span>Ready-to-Paste &lt;head&gt; HTML</span>
                <span className="text-code-muted font-mono tabular-nums">({result.tagCount} tags)</span>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed whitespace-pre-wrap break-all">
              {result.html}
            </pre>
          </div>

          {result.warnings.length > 0 ? (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-2xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Validation Notices ({result.warnings.length})</span>
              </div>
              <ul className="space-y-1 text-xs text-amber-900 dark:text-amber-200 list-disc pl-5">
                {result.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-4 flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>All configured meta tags pass length and URL format checks.</span>
            </div>
          )}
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
          import('../content/meta-tag-generator').then((m) => m.metaTagGeneratorContent)
        }
      />
    </div>
  );
};
