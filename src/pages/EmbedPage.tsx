import React, { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  TrendingUp,
  CheckCircle2,
  Calculator,
} from 'lucide-react';
import { BRAND_NAME, absoluteUrl } from '../config';
import { TOOL_ROUTES } from '../seo/pages';
import { trackEmbedCodeCopied } from '../utils/analytics';

interface EmbedToolOption {
  id: string;
  name: string;
  path: string;
  description: string;
}

const EMBED_TOOLS: EmbedToolOption[] = [
  ...TOOL_ROUTES.map((t) => ({
    id: t.path.replace(/^\//, ''),
    name: t.navLabel,
    path: t.path,
    description: t.metaDescription,
  })),
  {
    id: 'full-suite',
    name: 'Full All-in-One SEO Suite',
    path: '/',
    description: 'Complete suite navigation allowing visitors to access every tool.',
  },
];

const BLUEPRINT_STEPS = [
  {
    id: 1,
    title: 'Seed Keyword Intent & Competitor Volume Analysis',
    desc: 'Identify primary high-search keywords and filter by commercial vs informational search intent.',
    tag: 'Research',
  },
  {
    id: 2,
    title: 'Target Low-Competition Long-Tail Keywords (KD < 25)',
    desc: 'Uncover untapped questions and specific 3-5 word variations that rank quickly without thousands of backlinks.',
    tag: 'Keyword Discovery',
  },
  {
    id: 3,
    title: 'Pre-Publication 60-Char SERP Snippet Simulation',
    desc: 'Verify title tags stay strictly between 50-60 characters and meta descriptions between 140-155 to prevent Google truncation.',
    tag: 'CTR Optimization',
  },
  {
    id: 4,
    title: 'Descriptive Image Alt Tags & Hyphenated .webp Filenames',
    desc: 'Provide descriptive visual context for Google Images and multimodal AI search models like Google Lens.',
    tag: 'Visual SEO',
  },
  {
    id: 5,
    title: 'Schema.org JSON-LD Structured Data Implementation',
    desc: 'Inject FAQPage and Article structured data into page head tags to qualify for rich snippet carousels and accordion boxes.',
    tag: 'Technical SEO',
  },
  {
    id: 6,
    title: 'Heading Hierarchy & Keyword Density Audit',
    desc: 'Verify a single H1, structured H2/H3 subsections, and healthy 1.0%-2.5% keyword distribution without keyword stuffing.',
    tag: 'On-Page Audit',
  },
  {
    id: 7,
    title: 'Topical Authority Content Outlining',
    desc: 'Draft comprehensive 1,800+ word guides that answer common user questions thoroughly to pass Google Helpful Content criteria.',
    tag: 'Content Strategy',
  },
  {
    id: 8,
    title: 'Clean Robots.txt & Fast XML Sitemap Submission',
    desc: 'Ensure Googlebot has explicit crawl access and submit updated sitemap URLs to Google Search Console.',
    tag: 'Indexing',
  },
  {
    id: 9,
    title: 'Interactive Utility Embeds to Maximize Dwell Time',
    desc: 'Embed responsive tools on your site. Interactive widgets naturally increase time-on-page and generate organic editorial backlinks.',
    tag: 'Engagement',
  },
  {
    id: 10,
    title: 'Search Console Monitoring & Refresh Cycle',
    desc: 'Track query impressions and click-through rates monthly, updating older posts to preserve first-page rankings.',
    tag: 'Maintenance',
  },
];

export const EmbedPage: React.FC = () => {
  const [selectedToolId, setSelectedToolId] = useState<string>('keyword-research');
  const [embedWidth, setEmbedWidth] = useState('100%');
  const [embedHeight, setEmbedHeight] = useState('850');
  const [embedTheme, setEmbedTheme] = useState<'light' | 'dark'>('light');
  const [includeBorder, setIncludeBorder] = useState(true);
  const [copiedType, setCopiedType] = useState<string | null>(null);

  // Traffic blueprint checklist state
  const [completedSteps, setCompletedSteps] = useState<number[]>([1, 2, 3]);

  // Monetization Calculator state
  const [dailyVisitors, setDailyVisitors] = useState<number>(3500);
  const [nicheRpm, setNicheRpm] = useState<number>(28);
  const [affiliateConversion, setAffiliateConversion] = useState<number>(1.2);

  const selectedTool = EMBED_TOOLS.find((t) => t.id === selectedToolId) || EMBED_TOOLS[0];
  const embedQuery = `embed=true&theme=${embedTheme}`;
  const toolEmbedUrl = absoluteUrl(selectedTool.path === '/' ? `/?${embedQuery}` : `${selectedTool.path}?${embedQuery}`);
  const toolPublicUrl = absoluteUrl(selectedTool.path);

  // Embed snippet with REQUIRED visible backlink attribution
  const isDarkEmbed = embedTheme === 'dark';
  const removeBrandingUrl = absoluteUrl('/contact?topic=Remove%20Widget%20Branding');
  const htmlEmbedCode = `<!-- ${BRAND_NAME} Embed Widget: ${selectedTool.name} -->
<div class="aiseo-widget-container" style="width: ${embedWidth}; max-width: 1200px; margin: 1.5rem auto; border-radius: 12px; overflow: hidden; ${
    includeBorder
      ? `border: 1px solid ${isDarkEmbed ? '#334155' : '#e2e8f0'}; box-shadow: 0 4px 20px rgba(15, 23, 42, 0.08);`
      : ''
  }">
  <iframe
    src="${toolEmbedUrl}"
    width="100%"
    height="${embedHeight}px"
    frameborder="0"
    style="border: none; width: 100%; display: block;"
    title="${selectedTool.name} - ${BRAND_NAME}"
    loading="lazy"
    allow="clipboard-write">
  </iframe>
  <div style="padding: 8px 14px; background: ${isDarkEmbed ? '#0f172a' : '#f8fafc'}; border-top: 1px solid ${isDarkEmbed ? '#334155' : '#e2e8f0'}; text-align: center; font-size: 11px; color: ${isDarkEmbed ? '#cbd5e1' : '#475569'}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
    Powered by <a href="${toolPublicUrl}" target="_blank" rel="noopener" style="color: ${isDarkEmbed ? '#60a5fa' : '#2563eb'}; text-decoration: underline; font-weight: 600;">${BRAND_NAME}</a> — Free SEO &amp; Keyword Research Suite &middot; <a href="${removeBrandingUrl}" target="_blank" rel="noopener" style="color: ${isDarkEmbed ? '#94a3b8' : '#64748b'}; text-decoration: underline;">Remove branding - contact us</a>
  </div>
</div>
<!-- /${BRAND_NAME} Widget -->`;

  const handleCopy = (code: string, type: string) => {
    navigator.clipboard.writeText(code);
    trackEmbedCodeCopied(selectedTool.id, type);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const toggleStep = (stepId: number) => {
    setCompletedSteps((prev) =>
      prev.includes(stepId) ? prev.filter((id) => id !== stepId) : [...prev, stepId]
    );
  };

  // Calculator computations
  const monthlyPageviews = dailyVisitors * 30;
  const monthlyAdRevenue = Math.round((monthlyPageviews / 1000) * nicheRpm);
  const estimatedAffiliateMonthly = Math.round(
    monthlyPageviews * (affiliateConversion / 100) * 0.05 * 45
  );
  const totalMonthlyRevenue = monthlyAdRevenue + estimatedAffiliateMonthly;
  const estimatedAnnualValuation = Math.round(totalMonthlyRevenue * 35); // Standard 35x monthly multiple

  return (
    <div className="max-w-6xl mx-auto space-y-12 py-4">
      {/* Hero Banner */}
      <div className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xs space-y-3">
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-text">
          Embed Free SEO Tools on Your Website
        </h1>
        <p className="text-text-muted text-sm sm:text-base leading-relaxed max-w-3xl">
          Add free, interactive SEO utilities and keyword intelligence widgets to your website or blog with clean embed code. Keep visitors engaged with live search volume calculators and on-page optimization tools.
        </p>
      </div>

      {/* SECTION 1: Interactive Embed Generator */}
      <section className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
          <div className="space-y-1">
            <h2 className="text-xl font-extrabold text-text flex items-center gap-2">
              <Code2 className="w-5 h-5 text-primary" />
              <span>1. Choose Tool &amp; Generate Embed Code</span>
            </h2>
            <p className="text-xs text-text-muted">
              Select the exact utility you wish to embed on your site or CMS.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy(htmlEmbedCode, 'html')}
              className="px-4 py-2 text-xs font-bold text-white bg-primary hover:bg-primary-hover rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              {copiedType === 'html' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedType === 'html' ? 'Copied HTML!' : 'Copy Embed Code'}</span>
            </button>
          </div>
        </div>

        {/* Tool Selector Grid */}
        <div className="space-y-2">
          <span className="text-xs font-bold text-text uppercase tracking-wider block">
            Select Tool to Embed:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {EMBED_TOOLS.map((tool) => {
              const isSelected = tool.id === selectedToolId;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setSelectedToolId(tool.id)}
                  className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-primary bg-blue-50/70 dark:bg-blue-950/40 shadow-xs'
                      : 'border-border bg-surface hover:bg-surface-2'
                  }`}
                >
                  <div className="text-xs font-bold text-text flex items-center justify-between">
                    <span>{tool.name}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-primary" />}
                  </div>
                  <p className="text-[11px] text-text-muted mt-1 line-clamp-2">
                    {tool.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Customization Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          <div>
            <label htmlFor="embed-width" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Container Width
            </label>
            <select
              id="embed-width"
              value={embedWidth}
              onChange={(e) => setEmbedWidth(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-border rounded-lg"
            >
              <option value="100%">100% (Responsive Fluid)</option>
              <option value="1140px">1140px (Standard Container)</option>
              <option value="960px">960px (Medium Column)</option>
              <option value="760px">760px (Article Content Width)</option>
            </select>
          </div>

          <div>
            <label htmlFor="embed-height" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Iframe Height (Pixels)
            </label>
            <select
              id="embed-height"
              value={embedHeight}
              onChange={(e) => setEmbedHeight(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-border rounded-lg"
            >
              <option value="750">750px (Compact)</option>
              <option value="850">850px (Recommended)</option>
              <option value="950">950px (Spacious)</option>
              <option value="1100">1100px (Full View)</option>
            </select>
          </div>

          <div>
            <label htmlFor="embed-theme" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Widget Theme
            </label>
            <select
              id="embed-theme"
              value={embedTheme}
              onChange={(e) => setEmbedTheme(e.target.value as 'light' | 'dark')}
              className="w-full px-3 py-2 text-xs border border-border rounded-lg"
            >
              <option value="light">Light Theme (?theme=light)</option>
              <option value="dark">Dark Theme (?theme=dark)</option>
            </select>
          </div>

          <div>
            <span className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Styling Frame
            </span>
            <label className="flex items-center gap-2 px-3 py-2 text-xs border border-border rounded-lg bg-surface-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeBorder}
                onChange={(e) => setIncludeBorder(e.target.checked)}
                className="rounded text-primary"
              />
              <span className="font-semibold text-text">Rounded Border &amp; Shadow</span>
            </label>
          </div>
        </div>

        {/* Code Snippet Box */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-text uppercase tracking-wider">
              HTML Embed Snippet (includes attribution backlink):
            </span>
            <button
              type="button"
              onClick={() => handleCopy(htmlEmbedCode, 'html-box')}
              className="text-primary font-bold hover:underline flex items-center gap-1 cursor-pointer"
            >
              {copiedType === 'html-box' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedType === 'html-box' ? 'Copied' : 'Copy Code'}</span>
            </button>
          </div>

          <pre tabIndex={0} className="p-4 bg-code-bg text-code-text text-xs font-mono rounded-xl overflow-x-auto leading-relaxed border border-code-border">
            {htmlEmbedCode}
          </pre>

          <p className="text-[11px] text-text-muted flex flex-wrap items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
            <span>
              Free embed keeps the &ldquo;Powered by {BRAND_NAME}&rdquo; link to{' '}
              <a href={toolPublicUrl} className="text-primary underline" target="_blank" rel="noopener">
                {toolPublicUrl}
              </a>
              . Want white-label licensing?{' '}
              <a href="/contact?topic=Remove%20Widget%20Branding" className="text-primary underline font-semibold">
                Remove branding - contact us
              </a>
            </span>
          </p>
        </div>
      </section>

      {/* SECTION 2: Traffic Growth Blueprint */}
      <section className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
          <div className="space-y-1">
            <h2 className="text-xl font-extrabold text-text flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-success" />
              <span>2. Traffic Growth Blueprint (10-Step Ranking Checklist)</span>
            </h2>
            <p className="text-xs text-text-muted">
              Interactive roadmap to scale organic website traffic systematically. Check off each step as you complete it.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs font-bold text-text">
                {completedSteps.length} of {BLUEPRINT_STEPS.length} Completed
              </div>
              <div className="text-[11px] text-text-muted">
                {Math.round((completedSteps.length / BLUEPRINT_STEPS.length) * 100)}% Execution
              </div>
            </div>
            <div className="w-20 h-2 bg-surface-2 rounded-full overflow-hidden border border-border">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${(completedSteps.length / BLUEPRINT_STEPS.length) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {BLUEPRINT_STEPS.map((step) => {
            const isDone = completedSteps.includes(step.id);
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => toggleStep(step.id)}
                className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-3 text-left ${
                  isDone
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 shadow-xs'
                    : 'bg-surface border-border hover:border-primary/50'
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 font-bold text-xs mt-0.5 ${
                    isDone ? 'bg-emerald-700 text-white' : 'bg-surface-2 text-text-muted border border-border'
                  }`}
                >
                  {isDone ? <Check className="w-3.5 h-3.5" /> : step.id}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-xs font-bold ${isDone ? 'text-emerald-900 dark:text-emerald-200 line-through' : 'text-text'}`}>
                      {step.title}
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-surface-2 text-text-muted border border-border">
                      {step.tag}
                    </span>
                  </div>
                  <p className="text-[11px] text-text-muted leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: Monetization & Ad Revenue Calculator */}
      <section className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xs space-y-6">
        <div className="border-b border-border pb-5 space-y-1">
          <h2 className="text-xl font-extrabold text-text flex items-center gap-2">
            <Calculator className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>3. Website Monetization &amp; Revenue Estimator</span>
          </h2>
          <p className="text-xs text-text-muted">
            Model potential earnings from ad networks (Google AdSense, programmatic ads) and software affiliate programs based on monthly visitor scale.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Controls */}
          <div className="lg:col-span-5 space-y-5 bg-surface-2 p-5 rounded-xl border border-border">
            <div>
              <label htmlFor="calc-visitors" className="flex justify-between text-xs font-bold text-text mb-1.5">
                <span>Daily Visitors:</span>
                <span className="text-primary font-extrabold">{dailyVisitors.toLocaleString()} / day</span>
              </label>
              <input
                id="calc-visitors"
                type="range"
                min="500"
                max="50000"
                step="500"
                value={dailyVisitors}
                onChange={(e) => setDailyVisitors(Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-[10px] text-text-muted mt-0.5">
                <span>500/day</span>
                <span>25,000/day</span>
                <span>50,000/day</span>
              </div>
            </div>

            <div>
              <label htmlFor="calc-rpm" className="flex justify-between text-xs font-bold text-text mb-1.5">
                <span>Niche Ad RPM ($ per 1,000 views):</span>
                <span className="text-indigo-600 dark:text-indigo-400 font-extrabold">${nicheRpm} RPM</span>
              </label>
              <input
                id="calc-rpm"
                type="range"
                min="8"
                max="65"
                step="1"
                value={nicheRpm}
                onChange={(e) => setNicheRpm(Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-[10px] text-text-muted mt-0.5">
                <span>$8 (General)</span>
                <span>$28 (Tech/SEO)</span>
                <span>$65 (Finance/SaaS)</span>
              </div>
            </div>

            <div>
              <label htmlFor="calc-ctr" className="flex justify-between text-xs font-bold text-text mb-1.5">
                <span>Software Affiliate Click Rate:</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-extrabold">{affiliateConversion}% CTR</span>
              </label>
              <input
                id="calc-ctr"
                type="range"
                min="0.2"
                max="3.0"
                step="0.1"
                value={affiliateConversion}
                onChange={(e) => setAffiliateConversion(Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-[10px] text-text-muted mt-0.5">
                <span>0.2%</span>
                <span>1.5%</span>
                <span>3.0%</span>
              </div>
            </div>
          </div>

          {/* Calculations Outcome */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl p-5 space-y-1">
              <span className="text-[11px] font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wider block">
                Monthly Ad Earnings
              </span>
              <div className="text-2xl font-black text-blue-950 dark:text-blue-100">
                ${monthlyAdRevenue.toLocaleString()}
              </div>
              <span className="text-[11px] text-blue-700 dark:text-blue-300 block">
                Based on {monthlyPageviews.toLocaleString()} monthly pageviews
              </span>
            </div>

            <div className="bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl p-5 space-y-1">
              <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider block">
                Est. Monthly Affiliate
              </span>
              <div className="text-2xl font-black text-emerald-950 dark:text-emerald-100">
                ${estimatedAffiliateMonthly.toLocaleString()}
              </div>
              <span className="text-[11px] text-emerald-700 dark:text-emerald-300 block">
                From SEO hosting &amp; tools partnerships
              </span>
            </div>

            <div className="bg-purple-50/70 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 rounded-xl p-5 space-y-1">
              <span className="text-[11px] font-bold text-purple-800 dark:text-purple-300 uppercase tracking-wider block">
                Annual Projected Earnings
              </span>
              <div className="text-2xl font-black text-purple-950 dark:text-purple-100">
                ${(totalMonthlyRevenue * 12).toLocaleString()} / yr
              </div>
              <span className="text-[11px] text-purple-700 dark:text-purple-300 block">
                Combined ad network + affiliate payouts
              </span>
            </div>

            <div className="bg-code-bg text-code-text rounded-xl p-5 space-y-1 border border-code-border">
              <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block">
                Estimated Site Asset Value
              </span>
              <div className="text-2xl font-black text-code-text">
                ${estimatedAnnualValuation.toLocaleString()}
              </div>
              <span className="text-[11px] text-code-muted block">
                Based on standard 35x monthly multiple
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
