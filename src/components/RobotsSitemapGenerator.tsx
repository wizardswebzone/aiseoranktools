import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import {
  downloadCsvFile,
  generateRobotsTxt,
  generateSitemapXml,
  testRobotsRule,
} from '../utils/seoDeterministic';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

export const RobotsSitemapGenerator: React.FC = () => {
  const [siteUrl, setSiteUrl] = useState('https://myexamplewebsite.com');
  const [allowAdminAjax, setAllowAdminAjax] = useState(true);
  const [protectWooCommerce, setProtectWooCommerce] = useState(true);
  const [blockSearchQueries, setBlockSearchQueries] = useState(true);
  const [protectWpIncludes, setProtectWpIncludes] = useState(true);
  const [sitemapFilename, setSitemapFilename] = useState('sitemap_index.xml');
  const [activeOutputTab, setActiveOutputTab] = useState<'robots' | 'sitemap'>('robots');

  // Deterministic Rule Tester state
  const [testUserAgent, setTestUserAgent] = useState('Googlebot');
  const [testPath, setTestPath] = useState('/admin/settings');

  // Deterministic XML Sitemap state
  const [sitemapPaths, setSitemapPaths] = useState('/\n/keyword-research\n/serp-snippet-preview\n/schema-markup-generator\n/about');
  const [sitemapChangefreq, setSitemapChangefreq] = useState<'weekly' | 'daily' | 'monthly'>('weekly');
  const [sitemapPriority, setSitemapPriority] = useState('0.8');

  const [copied, setCopied] = useState(false);

  const robotsText = useMemo(
    () =>
      generateRobotsTxt({
        siteUrl,
        allowAdminAjax,
        protectWooCommerce,
        blockSearchQueries,
        protectWpIncludes,
        sitemapFilename,
      }),
    [siteUrl, allowAdminAjax, protectWooCommerce, blockSearchQueries, protectWpIncludes, sitemapFilename]
  );

  const ruleTestResult = useMemo(
    () => testRobotsRule(robotsText, testPath, testUserAgent),
    [robotsText, testPath, testUserAgent]
  );

  const sitemapEntries = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return sitemapPaths
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((loc) => ({
        loc,
        lastmod: today,
        changefreq: sitemapChangefreq,
        priority: loc === '/' ? '1.0' : sitemapPriority,
      }));
  }, [sitemapPaths, sitemapChangefreq, sitemapPriority]);

  const sitemapXml = useMemo(
    () => generateSitemapXml(siteUrl, sitemapEntries),
    [siteUrl, sitemapEntries]
  );

  const activeText = activeOutputTab === 'robots' ? robotsText : sitemapXml;

  const handleCopy = () => {
    navigator.clipboard.writeText(activeText);
    trackResultCopied('robots-txt-sitemap-generator', activeOutputTab);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const isRobots = activeOutputTab === 'robots';
    const blob = new Blob([activeText], {
      type: isRobots ? 'text/plain;charset=utf-8' : 'application/xml;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = isRobots ? 'robots.txt' : 'sitemap.xml';
    link.click();
    URL.revokeObjectURL(url);
    trackToolUsed('robots-txt-sitemap-generator', `download:${activeOutputTab}`);
  };

  const handleExportCsv = () => {
    if (activeOutputTab === 'robots') {
      const headers = ['Line #', 'Directive Line'];
      const rows = robotsText
        .split('\n')
        .filter((l) => l.trim().length > 0)
        .map((line, idx) => [idx + 1, line]);
      downloadCsvFile('robots-txt-rules.csv', headers, rows);
    } else {
      const headers = ['Location (URL/Path)', 'Last Modified', 'Changefreq', 'Priority'];
      const rows = sitemapEntries.map((e) => [e.loc, e.lastmod || '', e.changefreq || '', e.priority || '']);
      downloadCsvFile('sitemap-urls.csv', headers, rows);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Tool Card Above The Fold */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
            Robots.txt &amp; XML Sitemap Generator
          </h1>
          <p className="text-xs sm:text-sm text-text-muted mt-1 max-w-2xl font-normal">
            Generate search-engine-ready robots.txt directives, test crawler rules, and build XML sitemaps in TypeScript.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleDownload}
            className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-xs font-bold text-text bg-surface-2 hover:bg-surface-2 rounded-xl transition-colors border border-border flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download {activeOutputTab === 'robots' ? 'robots.txt' : 'sitemap.xml'}</span>
          </button>

          <button
            id="copy-robots-txt-btn"
            type="button"
            onClick={handleCopy}
            className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-xs font-black text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied File!' : activeOutputTab === 'robots' ? 'Copy robots.txt' : 'Copy sitemap.xml'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[420px]">
        {/* Left Column: Configuration Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <h2 className="text-sm font-bold text-text">
                Site Configuration
              </h2>
              <div className="flex items-center gap-1 bg-surface-2 p-0.5 rounded-lg border border-border text-[11px]">
                <button
                  type="button"
                  onClick={() => setActiveOutputTab('robots')}
                  className={`px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                    activeOutputTab === 'robots' ? 'bg-blue-600 text-white' : 'text-text-muted hover:text-text'
                  }`}
                >
                  robots.txt
                </button>
                <button
                  type="button"
                  onClick={() => setActiveOutputTab('sitemap')}
                  className={`px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                    activeOutputTab === 'sitemap' ? 'bg-blue-600 text-white' : 'text-text-muted hover:text-text'
                  }`}
                >
                  sitemap.xml
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="robots-site-url" className="block text-xs font-semibold text-text mb-1">
                Your Website Domain URL
              </label>
              <input
                id="robots-site-url"
                type="text"
                value={siteUrl}
                onChange={(e) => setSiteUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full px-3 py-1.5 text-xs border border-input-border bg-input-bg text-input-text rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>

            {activeOutputTab === 'robots' ? (
              <>
                <div>
                  <label htmlFor="robots-sitemap-filename" className="block text-xs font-semibold text-text mb-1">
                    Sitemap Filename
                  </label>
                  <select
                    id="robots-sitemap-filename"
                    value={sitemapFilename}
                    onChange={(e) => setSitemapFilename(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
                  >
                    <option value="sitemap.xml">sitemap.xml (Universal Standard)</option>
                    <option value="sitemap_index.xml">sitemap_index.xml (Multi-index format)</option>
                    <option value="pages-sitemap.xml">pages-sitemap.xml (Pages collection)</option>
                  </select>
                </div>

                <div className="pt-3 border-t border-border space-y-2.5">
                  <span className="text-xs font-bold text-text uppercase tracking-wider block">
                    Rule Toggles
                  </span>

                  <label className="flex items-center gap-2 cursor-pointer text-xs text-text">
                    <input
                      type="checkbox"
                      checked={allowAdminAjax}
                      onChange={(e) => setAllowAdminAjax(e.target.checked)}
                      className="rounded text-blue-600 dark:text-blue-400 focus:ring-blue-500 w-4 h-4"
                    />
                    <span>Allow <code>admin-ajax.php</code> (Critical for theme scripts)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-xs text-text">
                    <input
                      type="checkbox"
                      checked={protectWooCommerce}
                      onChange={(e) => setProtectWooCommerce(e.target.checked)}
                      className="rounded text-blue-600 dark:text-blue-400 focus:ring-blue-500 w-4 h-4"
                    />
                    <span>Protect WooCommerce cart &amp; checkout pages</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-xs text-text">
                    <input
                      type="checkbox"
                      checked={blockSearchQueries}
                      onChange={(e) => setBlockSearchQueries(e.target.checked)}
                      className="rounded text-blue-600 dark:text-blue-400 focus:ring-blue-500 w-4 h-4"
                    />
                    <span>Block internal search URLs (<code>/?s=</code>) to prevent duplicate content</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-xs text-text">
                    <input
                      type="checkbox"
                      checked={protectWpIncludes}
                      onChange={(e) => setProtectWpIncludes(e.target.checked)}
                      className="rounded text-blue-600 dark:text-blue-400 focus:ring-blue-500 w-4 h-4"
                    />
                    <span>Disallow <code>wp-includes/</code> but allow public CSS/JS</span>
                  </label>
                </div>

                {/* Live Deterministic Robots.txt Rule Tester */}
                <div className="pt-3 border-t border-border space-y-2.5">
                  <span className="text-xs font-bold text-text uppercase tracking-wider block">
                    Robots Rule Tester
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label htmlFor="robots-test-agent" className="block text-[10px] font-semibold text-text-muted mb-1">
                        User-agent
                      </label>
                      <select
                        id="robots-test-agent"
                        value={testUserAgent}
                        onChange={(e) => setTestUserAgent(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-input-border rounded-lg bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
                      >
                        <option value="Googlebot">Googlebot</option>
                        <option value="Bingbot">Bingbot</option>
                        <option value="*">* (All bots)</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="robots-test-path" className="block text-[10px] font-semibold text-text-muted mb-1">
                        URL or Path to Test
                      </label>
                      <input
                        id="robots-test-path"
                        type="text"
                        value={testPath}
                        onChange={(e) => setTestPath(e.target.value)}
                        placeholder="/admin/settings"
                        className="w-full px-2.5 py-1.5 text-xs border border-input-border bg-input-bg text-input-text rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus font-mono"
                      />
                    </div>
                  </div>

                  <div
                    className={`p-2.5 rounded-lg border text-xs flex items-start gap-2 ${
                      ruleTestResult.allowed
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300'
                        : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-300'
                    }`}
                  >
                    {ruleTestResult.allowed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-0.5">
                      <div className="font-bold">
                        {ruleTestResult.allowed ? 'ALLOWED' : 'BLOCKED'} — <code className="font-mono">{ruleTestResult.testedPath}</code>
                      </div>
                      <div className="text-[11px] opacity-90">{ruleTestResult.reason}</div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <div>
                  <label htmlFor="sitemap-paths-input" className="block text-xs font-semibold text-text mb-1">
                    URLs or Paths (one per line)
                  </label>
                  <textarea
                    id="sitemap-paths-input"
                    rows={6}
                    value={sitemapPaths}
                    onChange={(e) => setSitemapPaths(e.target.value)}
                    placeholder="/&#10;/about&#10;/blog/seo-guide"
                    className="w-full px-3 py-2 text-xs font-mono border border-input-border bg-input-bg text-input-text rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="sitemap-changefreq" className="block text-xs font-semibold text-text mb-1">
                      Changefreq
                    </label>
                    <select
                      id="sitemap-changefreq"
                      value={sitemapChangefreq}
                      onChange={(e) => setSitemapChangefreq(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 text-xs border border-input-border rounded-lg bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
                    >
                      <option value="daily">daily</option>
                      <option value="weekly">weekly</option>
                      <option value="monthly">monthly</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="sitemap-priority" className="block text-xs font-semibold text-text mb-1">
                      Default Priority
                    </label>
                    <select
                      id="sitemap-priority"
                      value={sitemapPriority}
                      onChange={(e) => setSitemapPriority(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-input-border rounded-lg bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
                    >
                      <option value="1.0">1.0</option>
                      <option value="0.8">0.8</option>
                      <option value="0.6">0.6</option>
                      <option value="0.5">0.5</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Code Output & Installation */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-code-bg border border-code-border rounded-xl p-5 text-code-text shadow-md flex flex-col h-full">
            <div className="flex items-center justify-between mb-3 pb-3 border-b border-code-border">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-code-muted">
                  {activeOutputTab === 'robots' ? 'Generated robots.txt File' : `Generated XML Sitemap (${sitemapEntries.length} URLs)`}
                </span>
              </div>
              <span className="text-[11px] text-code-muted font-mono">
                {activeOutputTab === 'robots' ? '/robots.txt' : '/sitemap.xml'}
              </span>
            </div>

            <pre className="text-xs font-mono text-emerald-300 bg-black/25 p-4 rounded-lg overflow-x-auto flex-1 border border-code-border select-all leading-relaxed whitespace-pre-wrap">
              {activeText}
            </pre>

            <div className="mt-4 pt-3 border-t border-code-border text-xs text-code-muted space-y-1.5">
              <div className="font-semibold text-code-text flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                How to deploy {activeOutputTab === 'robots' ? 'robots.txt' : 'sitemap.xml'} to your website:
              </div>
              <p><strong>Option 1 (Web Server / Hosting):</strong> Upload the downloaded file to your website root directory (public_html, root directory, or static build folder).</p>
              <p><strong>Option 2 (Google Search Console):</strong> Submit your live sitemap URL directly inside Google Search Console → Sitemaps.</p>
            </div>

            <div className="mt-3">
              <ResultsMetaBar
                variant="dark"
                dataSource="Calculated locally (TypeScript)"
                country="Global"
                onCopy={handleCopy}
                copied={copied}
                copyLabel={activeOutputTab === 'robots' ? 'Copy robots.txt' : 'Copy sitemap.xml'}
                onExportCsv={handleExportCsv}
              />
            </div>
          </div>
        </div>
      </div>

      {/* SEO Content Section */}
      <ToolSeoSection
        contentLoader={() =>
          import('../content/robots-txt-sitemap-generator').then(
            (m) => m.robotsTxtSitemapGeneratorContent
          )
        }
      />
    </div>
  );
};
