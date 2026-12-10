import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, Bot, Check, CheckCircle2, Copy, Download, Plus, Trash2 } from 'lucide-react';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import {
  generateLlmsTxt,
  validateLlmsTxt,
  type LlmsTxtLink,
  type LlmsTxtSection,
} from '../utils/seoToolsDeterministic';
import { trackResultCopied, trackToolUsed } from '../utils/analytics';

export const LlmsTxtGenerator: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'builder' | 'validator'>('builder');
  const [siteName, setSiteName] = useState('CloudMetrics Docs');
  const [summary, setSummary] = useState(
    'Lightweight event ingestion API, SDK references, and query documentation for product analytics.'
  );
  const [details, setDetails] = useState(
    'All API requests use HTTPS JSON payloads authenticated via project API keys.'
  );
  const [sections, setSections] = useState<LlmsTxtSection[]>([
    {
      title: 'Documentation',
      links: [
        { title: 'Quickstart Guide', url: 'https://example.com/docs/quickstart', description: 'Install the SDK and send your first event in 5 minutes' },
        { title: 'Authentication', url: 'https://example.com/docs/auth', description: 'Bearer token headers and key scoping rules' },
      ],
    },
    {
      title: 'API Reference',
      links: [
        { title: 'Events Endpoint', url: 'https://example.com/docs/api/events', description: 'Batch ingestion schema and rate limit headers' },
      ],
    },
  ]);
  const [optionalLinks, setOptionalLinks] = useState<LlmsTxtLink[]>([
    { title: 'Release Changelog', url: 'https://example.com/changelog', description: 'Monthly SDK and endpoint version history' },
  ]);

  const [validatorInput, setValidatorInput] = useState('');
  const [copied, setCopied] = useState(false);
  const trackedRef = useRef(false);

  const trackFirst = () => {
    if (!trackedRef.current) {
      trackedRef.current = true;
      trackToolUsed('llms-txt-generator', activeTab);
    }
  };

  const generatedMarkdown = useMemo(
    () =>
      generateLlmsTxt({
        siteName,
        summary,
        details,
        sections,
        optionalLinks,
      }),
    [siteName, summary, details, sections, optionalLinks]
  );

  const targetMarkdownToValidate =
    activeTab === 'builder'
      ? generatedMarkdown
      : validatorInput || generatedMarkdown;

  const validation = useMemo(
    () => validateLlmsTxt(targetMarkdownToValidate),
    [targetMarkdownToValidate]
  );

  const updateSectionTitle = (sIdx: number, title: string) => {
    setSections((prev) => prev.map((s, i) => (i === sIdx ? { ...s, title } : s)));
    trackFirst();
  };

  const addSection = () => {
    setSections((prev) => [
      ...prev,
      { title: 'Guides', links: [{ title: 'Best Practices', url: 'https://example.com/guides/best-practices', description: '' }] },
    ]);
    trackFirst();
  };

  const removeSection = (sIdx: number) => {
    setSections((prev) => prev.filter((_, i) => i !== sIdx));
    trackFirst();
  };

  const updateSectionLink = (sIdx: number, lIdx: number, patch: Partial<LlmsTxtLink>) => {
    setSections((prev) =>
      prev.map((s, i) =>
        i === sIdx
          ? { ...s, links: s.links.map((l, j) => (j === lIdx ? { ...l, ...patch } : l)) }
          : s
      )
    );
    trackFirst();
  };

  const addSectionLink = (sIdx: number) => {
    setSections((prev) =>
      prev.map((s, i) =>
        i === sIdx ? { ...s, links: [...s.links, { title: '', url: '', description: '' }] } : s
      )
    );
    trackFirst();
  };

  const removeSectionLink = (sIdx: number, lIdx: number) => {
    setSections((prev) =>
      prev.map((s, i) =>
        i === sIdx ? { ...s, links: s.links.filter((_, j) => j !== lIdx) } : s
      )
    );
    trackFirst();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedMarkdown);
    trackResultCopied('llms-txt-generator', 'llms-txt');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([generatedMarkdown], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'llms.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    trackToolUsed('llms-txt-generator', 'download-llms-txt');
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Technical SEO · llmstxt.org Specification
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
            llms.txt File Generator &amp; Validator
          </h1>
          <p className="text-xs sm:text-sm text-text-muted max-w-2xl">
            Build Markdown /llms.txt files for AI crawlers and validate any existing llms.txt document against llmstxt.org syntax rules.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 md:flex-none min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied llms.txt' : 'Copy llms.txt'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[44px] px-4 py-2 text-xs font-bold text-text bg-surface-2 hover:bg-border border border-border rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>llms.txt</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center gap-1 p-1 bg-surface-2 border border-border rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('builder')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            activeTab === 'builder'
              ? 'bg-surface text-emerald-700 dark:text-emerald-300 shadow-2xs'
              : 'text-text-muted hover:text-text'
          }`}
        >
          Structured Generator
        </button>
        <button
          type="button"
          onClick={() => {
            if (!validatorInput) setValidatorInput(generatedMarkdown);
            setActiveTab('validator');
          }}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            activeTab === 'validator'
              ? 'bg-surface text-emerald-700 dark:text-emerald-300 shadow-2xs'
              : 'text-text-muted hover:text-text'
          }`}
        >
          Validate Existing llms.txt
        </button>
      </div>

      {activeTab === 'builder' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Builder */}
          <div className="lg:col-span-7 bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
            <div>
              <label htmlFor="llms-name" className="block text-xs font-bold text-text mb-1">
                Site / Project Name (# H1 Title)
              </label>
              <input
                id="llms-name"
                type="text"
                value={siteName}
                onChange={(e) => {
                  setSiteName(e.target.value);
                  trackFirst();
                }}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-input-border bg-input-bg text-input-text"
              />
            </div>

            <div>
              <label htmlFor="llms-summary" className="block text-xs font-bold text-text mb-1">
                Concise Summary (&gt; Blockquote)
              </label>
              <textarea
                id="llms-summary"
                rows={2}
                value={summary}
                onChange={(e) => {
                  setSummary(e.target.value);
                  trackFirst();
                }}
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text"
              />
            </div>

            <div>
              <label htmlFor="llms-details" className="block text-xs font-bold text-text mb-1">
                Additional Context Notes (Optional)
              </label>
              <textarea
                id="llms-details"
                rows={2}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-input-border bg-input-bg text-input-text"
              />
            </div>

            {/* Sections */}
            <div className="space-y-4 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-text">
                  Categorized Sections (## H2)
                </span>
                <button
                  type="button"
                  onClick={addSection}
                  className="px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Section</span>
                </button>
              </div>

              {sections.map((sec, sIdx) => (
                <div key={sIdx} className="p-4 rounded-xl border border-border bg-surface-2 space-y-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={sec.title}
                      onChange={(e) => updateSectionTitle(sIdx, e.target.value)}
                      placeholder="Section Name (e.g. Docs)"
                      className="flex-1 px-3 py-1.5 text-xs font-bold rounded-lg border border-input-border bg-input-bg text-input-text"
                    />
                    <button
                      type="button"
                      onClick={() => addSectionLink(sIdx)}
                      className="px-2.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                    >
                      + Link
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSection(sIdx)}
                      disabled={sections.length <= 1}
                      aria-label="Remove section"
                      className="p-1.5 text-text-muted hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    {sec.links.map((lnk, lIdx) => (
                      <div key={lIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={lnk.title}
                          onChange={(e) => updateSectionLink(sIdx, lIdx, { title: e.target.value })}
                          placeholder="Title"
                          className="sm:col-span-3 px-2.5 py-1.5 text-xs rounded-lg border border-input-border bg-input-bg text-input-text"
                        />
                        <input
                          type="url"
                          value={lnk.url}
                          onChange={(e) => updateSectionLink(sIdx, lIdx, { url: e.target.value })}
                          placeholder="https://example.com/..."
                          className="sm:col-span-4 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-input-border bg-input-bg text-input-text"
                        />
                        <input
                          type="text"
                          value={lnk.description || ''}
                          onChange={(e) => updateSectionLink(sIdx, lIdx, { description: e.target.value })}
                          placeholder="Optional note"
                          className="sm:col-span-4 px-2.5 py-1.5 text-xs rounded-lg border border-input-border bg-input-bg text-input-text"
                        />
                        <button
                          type="button"
                          onClick={() => removeSectionLink(sIdx, lIdx)}
                          aria-label="Remove link"
                          className="sm:col-span-1 p-1.5 text-text-muted hover:text-rose-600 dark:hover:text-rose-400 justify-self-end cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Optional Section */}
            <div className="space-y-2 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text">
                  ## Optional Links (Secondary Material)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setOptionalLinks((prev) => [...prev, { title: '', url: '', description: '' }])
                  }
                  className="text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                >
                  + Add Optional Link
                </button>
              </div>
              {optionalLinks.map((opt, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={opt.title}
                    onChange={(e) =>
                      setOptionalLinks((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item))
                      )
                    }
                    placeholder="Title"
                    className="sm:col-span-3 px-2.5 py-1.5 text-xs rounded-lg border border-input-border bg-input-bg text-input-text"
                  />
                  <input
                    type="url"
                    value={opt.url}
                    onChange={(e) =>
                      setOptionalLinks((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, url: e.target.value } : item))
                      )
                    }
                    placeholder="https://example.com/..."
                    className="sm:col-span-4 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-input-border bg-input-bg text-input-text"
                  />
                  <input
                    type="text"
                    value={opt.description || ''}
                    onChange={(e) =>
                      setOptionalLinks((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, description: e.target.value } : item))
                      )
                    }
                    placeholder="Optional note"
                    className="sm:col-span-4 px-2.5 py-1.5 text-xs rounded-lg border border-input-border bg-input-bg text-input-text"
                  />
                  <button
                    type="button"
                    onClick={() => setOptionalLinks((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove optional link"
                    className="sm:col-span-1 p-1.5 text-text-muted hover:text-rose-600 dark:hover:text-rose-400 justify-self-end cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Live Markdown Output & Spec Validation */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-code-bg border border-code-border rounded-2xl overflow-hidden shadow-xs">
              <div className="px-4 py-3 bg-code-bg border-b border-code-border flex items-center justify-between">
                <span className="text-xs font-bold text-code-text flex items-center gap-1.5">
                  <Bot className="w-4 h-4 text-emerald-400" />
                  <span>Generated /llms.txt Output</span>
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
              <pre className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed whitespace-pre-wrap break-all max-h-[420px]">
                {generatedMarkdown}
              </pre>
            </div>

            {validation.issues.length > 0 ? (
              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Specification Check ({validation.issues.length})</span>
                </div>
                <ul className="list-disc pl-5 text-xs space-y-1">
                  {validation.issues.map((i, idx) => (
                    <li key={idx} className={i.severity === 'error' ? 'text-rose-700 dark:text-rose-300 font-semibold' : 'text-amber-900 dark:text-amber-200'}>
                      {i.message}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-4 flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Compliant with llmstxt.org ({validation.sectionCount} sections, {validation.linkCount} formatted links).
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-3">
            <label htmlFor="llms-val-input" className="block text-xs font-extrabold uppercase tracking-wider text-text">
              Paste Existing llms.txt Markdown to Validate
            </label>
            <textarea
              id="llms-val-input"
              rows={15}
              value={validatorInput}
              onChange={(e) => {
                setValidatorInput(e.target.value);
                trackToolUsed('llms-txt-generator', 'validate-paste');
              }}
              placeholder="# My Site&#10;> Brief factual summary...&#10;&#10;## Documentation&#10;- [Guide](https://example.com/guide): Summary"
              className="w-full p-3.5 text-xs font-mono rounded-xl border border-input-border bg-input-bg text-input-text leading-relaxed"
            />
          </div>

          <div className="lg:col-span-5 bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-extrabold text-text border-b border-border pb-3">
              llmstxt.org Structure Audit
            </h2>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-surface-2 border border-border">
                <div className="text-text-muted">H2 Sections</div>
                <div className="text-xl font-black font-mono tabular-nums text-text mt-0.5">
                  {validation.sectionCount}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-surface-2 border border-border">
                <div className="text-text-muted">Formatted Links</div>
                <div className="text-xl font-black font-mono tabular-nums text-text mt-0.5">
                  {validation.linkCount}
                </div>
              </div>
            </div>

            {validation.issues.length > 0 ? (
              <ul className="space-y-2 text-xs">
                {validation.issues.map((issue, idx) => (
                  <li
                    key={idx}
                    className={`p-3 rounded-xl border ${
                      issue.severity === 'error'
                        ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-semibold'
                        : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                    }`}
                  >
                    {issue.severity === 'error' ? 'Error: ' : 'Warning: '}
                    {issue.message}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Valid llms.txt specification structure detected with zero errors or warnings.</span>
              </div>
            )}
          </div>
        </div>
      )}

      <ResultsMetaBar
        dataSource="Calculated locally (TypeScript)"
        onCopy={handleCopy}
        copied={copied}
        copyLabel="Copy llms.txt"
      />

      <ToolSeoSection
        contentLoader={() =>
          import('../content/llms-txt-generator').then((m) => m.llmsTxtGeneratorContent)
        }
      />
    </div>
  );
};
