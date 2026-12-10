import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Globe,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { fetchWithTimeout } from '../utils/apiClient';
import { downloadCsvFile, testRobotsRule } from '../utils/seoDeterministic';
import {
  extractRobotsMetadata,
  STANDARD_ROBOTS_USER_AGENTS,
  testRobotsForMultipleAgents,
} from '../utils/urlToolsDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';
import { ResultsMetaBar } from './ResultsMetaBar';
import { ToolSeoSection } from './ToolSeoSection';

const DEFAULT_SAMPLE_ROBOTS = `# Sample robots.txt directives
User-agent: *
Disallow: /admin/
Disallow: /wp-admin/
Allow: /wp-admin/admin-ajax.php
Disallow: /*?s=

User-agent: GPTBot
Disallow: /private/

Sitemap: https://example.com/sitemap.xml`;

export const RobotsTxtTesterTool: React.FC = () => {
  const [siteUrl, setSiteUrl] = useState('https://example.com');
  const [robotsTxt, setRobotsTxt] = useState(DEFAULT_SAMPLE_ROBOTS);
  const [testPath, setTestPath] = useState('/blog/seo-guide');
  const [selectedAgent, setSelectedAgent] = useState<string>('Googlebot');
  const [customAgent, setCustomAgent] = useState('');
  const [fetchedFromLive, setFetchedFromLive] = useState(false);
  const [fetchInfo, setFetchInfo] = useState<{ url: string; status: number; found: boolean; cached: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const effectiveAgent = customAgent.trim() || selectedAgent;

  const primaryEvaluation = useMemo(
    () => testRobotsRule(robotsTxt, testPath, effectiveAgent),
    [robotsTxt, testPath, effectiveAgent]
  );

  const agentMatrix = useMemo(() => {
    const baseAgents: string[] = [...STANDARD_ROBOTS_USER_AGENTS];
    if (customAgent.trim() && !baseAgents.some((a) => a.toLowerCase() === customAgent.trim().toLowerCase())) {
      baseAgents.unshift(customAgent.trim());
    }
    return testRobotsForMultipleAgents(robotsTxt, testPath, baseAgents);
  }, [robotsTxt, testPath, customAgent]);

  const metadata = useMemo(() => extractRobotsMetadata(robotsTxt), [robotsTxt]);

  const handleFetchLive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteUrl.trim()) {
      setError('Enter a valid website domain or URL.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetchWithTimeout('/api/url-tools/robots-fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: siteUrl.trim(),
          testPath: testPath.trim() || '/',
          userAgent: effectiveAgent,
        }),
      });
      setRobotsTxt(res.robotsTxt || '');
      setFetchedFromLive(true);
      setFetchInfo({
        url: res.robotsUrl,
        status: res.httpStatus,
        found: res.robotsFound,
        cached: res.cached,
      });
      trackToolUsed('robots-txt-tester', 'fetch-live');
    } catch (err: any) {
      const msg = err?.message || 'Failed to fetch live robots.txt.';
      setError(msg);
      trackErrorShown('robots-txt-tester', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(robotsTxt);
    trackResultCopied('robots-txt-tester', 'robots.txt');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCsv = () => {
    downloadCsvFile(
      'robots-txt-test-results.csv',
      ['User-Agent', 'Tested Path', 'Status', 'Matched Rule', 'Matched Agent Group', 'Reason'],
      agentMatrix.map((row) => [
        row.userAgent,
        row.testedPath,
        row.allowed ? 'ALLOWED' : 'BLOCKED',
        row.matchedRule || 'None',
        row.matchedAgent || '*',
        row.reason,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text tracking-tight">
            Live Robots.txt Tester &amp; Bot Rule Validator
          </h1>
          <p className="text-xs sm:text-sm text-text-muted mt-0.5">
            Fetch any domain’s live robots.txt or paste rules to test Googlebot, Bingbot, GPTBot, ClaudeBot, and Google-Extended with longest-match precedence.
          </p>
        </div>
      </div>

      {/* Fetch Live robots.txt Bar */}
      <form
        onSubmit={handleFetchLive}
        className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-3"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={siteUrl}
            onChange={(e) => setSiteUrl(e.target.value)}
            placeholder="https://example.com"
            aria-label="Website URL to fetch robots.txt"
            className="flex-1 px-4 py-2.5 text-sm font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
            <span>{loading ? 'Fetching…' : 'Fetch Live robots.txt'}</span>
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 flex items-center gap-2">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {fetchInfo && (
          <div className="text-xs text-text-muted flex flex-wrap items-center gap-2">
            <span className="font-mono font-bold text-text">{fetchInfo.url}</span>
            <span
              className={`px-2 py-0.5 rounded font-bold ${
                fetchInfo.found
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                  : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
              }`}
            >
              HTTP {fetchInfo.status} {fetchInfo.found ? 'Found' : '(No robots.txt)'}
            </span>
            {fetchInfo.cached && (
              <span className="px-2 py-0.5 rounded bg-surface-2 text-text-muted border border-border text-[11px] font-semibold">
                Cached
              </span>
            )}
          </div>
        )}
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Editable robots.txt content */}
        <div className="lg:col-span-6 bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <label htmlFor="robots-editor" className="text-xs font-extrabold uppercase tracking-wider text-text">
              robots.txt Content ({metadata.ruleCount} rules, {metadata.sitemaps.length} sitemap(s))
            </label>
            <button
              type="button"
              onClick={() => {
                const blob = new Blob([robotsTxt], { type: 'text/plain;charset=utf-8' });
                const dlUrl = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = dlUrl;
                a.download = 'robots.txt';
                a.click();
                URL.revokeObjectURL(dlUrl);
              }}
              className="text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .txt</span>
            </button>
          </div>
          <textarea
            id="robots-editor"
            rows={14}
            value={robotsTxt}
            onChange={(e) => {
              setRobotsTxt(e.target.value);
              setFetchedFromLive(false);
            }}
            className="w-full px-3.5 py-3 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus leading-relaxed"
          />

          {metadata.sitemaps.length > 0 && (
            <div className="p-3 rounded-xl bg-surface-2 border border-border space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                Declared Sitemaps
              </div>
              {metadata.sitemaps.map((sm) => (
                <div key={sm} className="text-xs font-mono text-emerald-700 dark:text-emerald-300 break-all">
                  {sm}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Path Tester & Multi-Agent Matrix */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-extrabold text-text">
              Test URL Path Against Crawlers
            </h2>

            <div>
              <label htmlFor="robots-test-path" className="block text-xs font-bold text-text mb-1">
                URL or Path to Test (wildcards &amp; query strings supported)
              </label>
              <input
                id="robots-test-path"
                type="text"
                value={testPath}
                onChange={(e) => setTestPath(e.target.value)}
                placeholder="/wp-admin/admin-ajax.php"
                className="w-full px-3.5 py-2 text-sm font-mono rounded-xl border border-input-border bg-input-bg text-input-text"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="robots-agent-select" className="block text-xs font-bold text-text mb-1">
                  Primary User-Agent
                </label>
                <select
                  id="robots-agent-select"
                  value={selectedAgent}
                  onChange={(e) => {
                    setSelectedAgent(e.target.value);
                    setCustomAgent('');
                  }}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text"
                >
                  {STANDARD_ROBOTS_USER_AGENTS.map((ua) => (
                    <option key={ua} value={ua}>
                      {ua}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="robots-custom-agent" className="block text-xs font-bold text-text mb-1">
                  Or Custom User-Agent
                </label>
                <input
                  id="robots-custom-agent"
                  type="text"
                  value={customAgent}
                  onChange={(e) => setCustomAgent(e.target.value)}
                  placeholder="e.g. PerplexityBot"
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text"
                />
              </div>
            </div>

            <div
              className={`p-4 rounded-xl border flex items-start gap-3 ${
                primaryEvaluation.allowed
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                  : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200'
              }`}
            >
              {primaryEvaluation.allowed ? (
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 text-xs">
                <div className="font-extrabold">
                  {effectiveAgent}: {primaryEvaluation.allowed ? 'ALLOWED' : 'DISALLOWED / BLOCKED'}
                </div>
                <p>{primaryEvaluation.reason}</p>
                {primaryEvaluation.matchedRule && (
                  <p className="font-mono text-[11px] opacity-90">
                    Winning rule: {primaryEvaluation.matchedRule} (group: {primaryEvaluation.matchedAgent})
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* All Key Search & AI Bots Comparison Matrix */}
          <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-xs">
            <div className="px-5 py-3 border-b border-border text-xs font-extrabold uppercase tracking-wider text-text">
              Crawler Permission Matrix ({primaryEvaluation.testedPath})
            </div>
            <div className="divide-y divide-border">
              {agentMatrix.map((row) => (
                <div key={row.userAgent} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-mono font-bold text-text">{row.userAgent}</div>
                    <div className="text-[11px] text-text-muted truncate">
                      {row.matchedRule ? `Matched: ${row.matchedRule} (${row.matchedAgent})` : `Default allow (${row.matchedAgent || 'no group'})`}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-md font-extrabold text-[11px] shrink-0 ${
                      row.allowed
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                        : 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300'
                    }`}
                  >
                    {row.allowed ? 'Allowed' : 'Blocked'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <ResultsMetaBar
        dataSource={fetchedFromLive ? 'Live HTTP check (SSRF-safe)' : 'Calculated locally (TypeScript)'}
        onCopy={handleCopy}
        copied={copied}
        copyLabel="Copy robots.txt"
        onExportCsv={handleExportCsv}
      />

      <ToolSeoSection
        contentLoader={() =>
          import('../content/robots-txt-tester').then((m) => m.robotsTxtTesterContent)
        }
      />
    </div>
  );
};
