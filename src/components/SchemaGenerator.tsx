import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Code,
  Copy,
  Download,
  ExternalLink,
  Info,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { DataSourceLabel, SchemaType } from '../types';
import { streamSsePost } from '../utils/apiClient';
import { ToolSeoSection } from './ToolSeoSection';
import { getPageConfig, SCHEMA_SUBPAGE_ROUTES } from '../seo/pages';
import { ResultsMetaBar } from './ResultsMetaBar';
import {
  downloadCsvFile,
  generateSlug,
  validateJsonLdSyntax,
} from '../utils/seoDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

const JsonLdCodeViewer = lazy(() => import('./JsonLdCodeViewer'));
import {
  AllSchemaFormState,
  buildPendingDraftFromJsonLd,
  buildSchemaJsonLd,
  createDefaultSchemaStates,
  PendingSchemaAiDraft,
  SCHEMA_TYPE_CATALOG,
} from '../utils/schemaBuilders';
import { SchemaTypeForms } from './SchemaTypeForms';

interface SchemaGeneratorProps {
  initialSchemaType?: SchemaType;
  pagePath?: string;
}

const SCHEMA_CATEGORIES: Array<'Content & Entities' | 'Commerce & Local' | 'Media, Jobs & Nav'> = [
  'Content & Entities',
  'Commerce & Local',
  'Media, Jobs & Nav',
];

function downloadJsonFile(filename: string, jsonText: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const SchemaGenerator: React.FC<SchemaGeneratorProps> = ({
  initialSchemaType = 'Article',
  pagePath = '/schema-markup-generator',
}) => {
  const [schemaType, setSchemaType] = useState<SchemaType>(initialSchemaType);
  const [formState, setFormState] = useState<AllSchemaFormState>(() => createDefaultSchemaStates());
  const [copied, setCopied] = useState(false);

  // Optional AI Auto-Fill (requires user review before updating output)
  const [pageDescription, setPageDescription] = useState('');
  const [pageUrlInput, setPageUrlInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingDraft, setPendingDraft] = useState<PendingSchemaAiDraft | null>(null);
  const [draftAppliedNotice, setDraftAppliedNotice] = useState<string | null>(null);

  const [dataSource, setDataSource] = useState<DataSourceLabel>('Calculated locally (TypeScript)');
  const [generatedAt, setGeneratedAt] = useState<string>(() => new Date().toISOString());

  useEffect(() => {
    setSchemaType(initialSchemaType);
    setPendingDraft(null);
    setErrorMsg(null);
    setDraftAppliedNotice(null);
  }, [initialSchemaType, pagePath]);

  const loadSeoContent = React.useCallback(async () => {
    if (pagePath === '/schema-markup-generator') {
      const { schemaMarkupGeneratorContent } = await import('../content/schema-markup-generator');
      return schemaMarkupGeneratorContent;
    }
    const [{ SCHEMA_SUBPAGE_CONTENT_MAP }, { schemaMarkupGeneratorContent }] = await Promise.all([
      import('../content/schema-subpages'),
      import('../content/schema-markup-generator'),
    ]);
    return SCHEMA_SUBPAGE_CONTENT_MAP[pagePath] || schemaMarkupGeneratorContent;
  }, [pagePath]);

  const pageConfig = useMemo(
    () => getPageConfig(pagePath) || getPageConfig('/schema-markup-generator'),
    [pagePath]
  );

  const activeTypeMeta = useMemo(
    () => SCHEMA_TYPE_CATALOG.find((item) => item.type === schemaType) || SCHEMA_TYPE_CATALOG[0],
    [schemaType]
  );

  // Deterministic JSON-LD generation & syntax validation
  const jsonLdObject = useMemo(
    () => buildSchemaJsonLd(schemaType, formState),
    [schemaType, formState]
  );
  const jsonLdString = useMemo(
    () => JSON.stringify(jsonLdObject, null, 2),
    [jsonLdObject]
  );
  const scriptTagCode = useMemo(
    () => `<script type="application/ld+json">\n${jsonLdString}\n</script>`,
    [jsonLdString]
  );
  const syntaxCheck = useMemo(
    () => validateJsonLdSyntax(scriptTagCode),
    [scriptTagCode]
  );

  const errorIssues = useMemo(
    () => syntaxCheck.issues.filter((i) => i.severity === 'error'),
    [syntaxCheck.issues]
  );
  const warningIssues = useMemo(
    () => syntaxCheck.issues.filter((i) => i.severity === 'warning'),
    [syntaxCheck.issues]
  );

  const showDeprecationNotice = schemaType === 'FAQPage' || schemaType === 'HowTo';

  const handleSelectSchemaType = (nextType: SchemaType) => {
    setSchemaType(nextType);
    setPendingDraft(null);
    setErrorMsg(null);
    setDraftAppliedNotice(null);
    trackToolUsed('schema-markup-generator', nextType);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(scriptTagCode);
    trackResultCopied('schema-markup-generator', schemaType);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadJson = () => {
    const slug = generateSlug(schemaType) || 'schema';
    downloadJsonFile(`schema-${slug}.json`, jsonLdString + '\n');
    trackToolUsed('schema-markup-generator', `download-json:${schemaType}`);
  };

  const handleExportCsv = () => {
    const headers = ['Schema Type', 'Syntax Valid', 'Property / Field', 'Value'];
    const rows: Array<Array<unknown>> = Object.entries(jsonLdObject).map(([key, val]) => [
      schemaType,
      syntaxCheck.valid ? 'Valid JSON-LD' : `Errors: ${syntaxCheck.errors.join('; ')}`,
      key,
      typeof val === 'object' ? JSON.stringify(val) : String(val ?? ''),
    ]);
    downloadCsvFile(`schema-${generateSlug(schemaType) || 'jsonld'}.csv`, headers, rows);
  };

  const handleResetDefaults = () => {
    setFormState(createDefaultSchemaStates());
    setPendingDraft(null);
    setDraftAppliedNotice(null);
    setDataSource('Calculated locally (TypeScript)');
    setGeneratedAt(new Date().toISOString());
  };

  const handleAiAutoFill = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg(null);
    setDraftAppliedNotice(null);
    setIsLoading(true);
    try {
      const descToSend =
        pageDescription.trim() ||
        `${activeTypeMeta.label}: ${activeTypeMeta.description}`;

      const data = await streamSsePost(
        '/api/ai/generate-schema',
        {
          schemaType,
          details: {
            pageDescription: descToSend,
            pageUrl: pageUrlInput.trim(),
          },
        },
        {},
        20000
      );

      if (data && data.success && data.schema) {
        const draftSource: 'AI estimate' | 'Calculated locally (TypeScript)' =
          data.dataSource === 'Calculated locally (TypeScript)'
            ? 'Calculated locally (TypeScript)'
            : 'AI estimate';
        const draft = buildPendingDraftFromJsonLd(
          schemaType,
          data.schema,
          formState,
          draftSource,
          data.generatedAt || new Date().toISOString()
        );
        // Require explicit user review before updating output
        setPendingDraft(draft);
        trackToolUsed('schema-markup-generator', `ai-draft:${schemaType}`);
      } else {
        throw new Error('Invalid schema draft response received.');
      }
    } catch (err: any) {
      const msg = err?.message || 'Taking too long — please try again';
      setErrorMsg(msg);
      trackErrorShown('schema-markup-generator', msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyDraft = () => {
    if (!pendingDraft) return;
    setFormState(pendingDraft.nextState);
    setDataSource(pendingDraft.dataSource);
    setGeneratedAt(pendingDraft.generatedAt);
    setPendingDraft(null);
    setDraftAppliedNotice(`Applied reviewed draft fields to ${schemaType} output.`);
    trackToolUsed('schema-markup-generator', `apply-draft:${schemaType}`);
  };

  const handleDiscardDraft = () => {
    setPendingDraft(null);
  };

  return (
    <div className="space-y-6">
      {/* Above-the-Fold Tool Card: H1 + One-Line Description + Quick Selector / Copy */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
              {pageConfig?.h1 || 'Schema.org JSON-LD Structured Data Builder'}
            </h1>
            <p className="text-xs sm:text-sm text-text-muted mt-1 max-w-3xl font-normal">
              {pageConfig?.intro ||
                `Generate pretty-printed Schema.org JSON-LD across ${SCHEMA_TYPE_CATALOG.length} types with a built-in validator and AI draft review.`}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 w-full md:w-auto">
            <button
              id="schema-copy-top-btn"
              type="button"
              onClick={handleCopyCode}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 text-xs font-black text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied JSON-LD' : 'Copy JSON-LD'}</span>
            </button>
            <button
              id="schema-download-top-btn"
              type="button"
              onClick={handleDownloadJson}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 text-xs font-bold text-text bg-surface-2 hover:bg-surface-2 border border-border rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            >
              <Download className="w-4 h-4" />
              <span>Download .json</span>
            </button>
          </div>
        </div>

        {/* Supported Schema.org Type Selector */}
        <div className="pt-4 border-t border-border space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label
              htmlFor="schema-type-select"
              className="text-xs font-bold uppercase tracking-wider text-text"
            >
              Select Schema.org Type ({SCHEMA_TYPE_CATALOG.length} Supported)
            </label>
            <select
              id="schema-type-select"
              value={schemaType}
              onChange={(e) => handleSelectSchemaType(e.target.value as SchemaType)}
              className="w-full sm:w-72 px-3 py-2 text-xs font-semibold border border-input-border rounded-lg bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus focus:border-input-border-focus"
            >
              {SCHEMA_CATEGORIES.map((category) => (
                <optgroup key={category} label={category}>
                  {SCHEMA_TYPE_CATALOG.filter((item) => item.category === category).map((item) => (
                    <option key={item.type} value={item.type}>
                      {item.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SCHEMA_TYPE_CATALOG.map((item) => {
              const isSelected = schemaType === item.type;
              return (
                <button
                  key={item.type}
                  id={`schema-tab-${item.type}`}
                  type="button"
                  onClick={() => handleSelectSchemaType(item.type)}
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/40 ${
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-surface text-text border-border hover:bg-surface-2 hover:border-border'
                  }`}
                >
                  {item.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Required Notice for FAQPage and HowTo */}
      {showDeprecationNotice && (
        <div
          id="schema-deprecation-notice"
          role="note"
          className="p-4 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-xl text-amber-950 dark:text-amber-300 text-xs sm:text-sm flex items-start gap-3 shadow-xs"
        >
          <Info className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold text-amber-950 dark:text-amber-300">Search Engine Rich Result Notice</div>
            <p className="leading-relaxed">
              Google no longer shows FAQ or HowTo rich results for most sites. This markup can still help AI search engines and other search engines understand your page.
            </p>
          </div>
        </div>
      )}

      {/* Optional AI Auto-Fill with Mandatory User Review Before Output */}
      <div className="bg-surface border border-border rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-text flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Optional AI Auto-Fill for {activeTypeMeta.shortLabel}</span>
            </h2>
            <p className="text-xs text-text-muted mt-0.5">
              Describe your webpage to draft field values. Nothing updates your output until you review and apply the draft.
            </p>
          </div>
        </div>

        <form onSubmit={handleAiAutoFill} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-7">
              <label
                htmlFor="schema-ai-description"
                className="block text-xs font-semibold text-text mb-1"
              >
                Page Description
              </label>
              <textarea
                id="schema-ai-description"
                rows={2}
                value={pageDescription}
                onChange={(e) => setPageDescription(e.target.value)}
                placeholder={`Describe the ${activeTypeMeta.shortLabel} page (topic, pricing, dates, location, or key facts)...`}
                className="w-full px-3 py-2 text-xs border border-input-border rounded-lg bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus focus:border-input-border-focus"
              />
            </div>
            <div className="md:col-span-3">
              <label
                htmlFor="schema-ai-url"
                className="block text-xs font-semibold text-text mb-1"
              >
                Canonical URL (optional)
              </label>
              <input
                id="schema-ai-url"
                type="url"
                value={pageUrlInput}
                onChange={(e) => setPageUrlInput(e.target.value)}
                placeholder="https://example.com/page"
                className="w-full px-3 py-2 text-xs border border-input-border rounded-lg bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus focus:border-input-border-focus"
              />
            </div>
            <div className="md:col-span-2 flex items-end">
              <button
                id="schema-ai-autofill-btn"
                type="submit"
                disabled={isLoading}
                className="w-full min-h-[42px] px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              >
                <Sparkles className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>{isLoading ? 'Drafting...' : 'Draft Fields'}</span>
              </button>
            </div>
          </div>
        </form>

        {errorMsg && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg text-rose-800 dark:text-rose-300 text-xs flex items-center justify-between gap-2">
            <span className="font-medium">{errorMsg}</span>
            <button
              type="button"
              onClick={() => handleAiAutoFill()}
              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded font-bold text-xs shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {draftAppliedNotice && (
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg text-emerald-900 dark:text-emerald-300 text-xs flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{draftAppliedNotice}</span>
          </div>
        )}

        {/* Mandatory Review Panel Before Updating Output */}
        {pendingDraft && (
          <div
            id="schema-ai-review-panel"
            className="p-4 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 rounded-xl space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-text">
                  Review AI-Drafted Values Before Updating Output
                </h3>
                <p className="text-xs text-text-muted">
                  Source: <span className="font-semibold">{pendingDraft.dataSource}</span> — Inspect each field below and click Apply Draft to update the editor and JSON-LD output.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                <button
                  id="schema-apply-draft-btn"
                  type="button"
                  onClick={handleApplyDraft}
                  className="min-h-[38px] px-4 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Apply Draft to Output</span>
                </button>
                <button
                  id="schema-discard-draft-btn"
                  type="button"
                  onClick={handleDiscardDraft}
                  className="min-h-[38px] px-3 py-1.5 text-xs font-bold text-text bg-surface hover:bg-surface-2 border border-border rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Discard</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {pendingDraft.previewSummary.map((item, idx) => (
                <div
                  key={idx}
                  className="p-2.5 bg-surface border border-blue-200 dark:border-blue-800 rounded-lg text-xs"
                >
                  <div className="text-[11px] font-bold text-text-muted uppercase tracking-wider">
                    {item.label}
                  </div>
                  <div className="text-text font-medium mt-0.5 break-words">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main Editor + Output Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Type-Specific Form Fields */}
        <div className="lg:col-span-6 space-y-4 min-w-0">
          <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-text truncate">
                  Configure {activeTypeMeta.label}
                </h2>
                <p className="text-xs text-text-muted mt-0.5">{activeTypeMeta.description}</p>
              </div>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-2.5 py-1.5 text-xs font-semibold text-text-muted hover:text-text bg-surface-2 hover:bg-surface-2 rounded-lg transition-colors flex items-center gap-1 shrink-0 cursor-pointer"
                title="Reset sample values"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            <SchemaTypeForms
              schemaType={schemaType}
              state={formState}
              onChange={setFormState}
            />
          </div>
        </div>

        {/* Right Column: Pretty-Printed JSON-LD Output + Built-in Validator */}
        <div className="lg:col-span-6 space-y-4 min-w-0">
          <div className="bg-code-bg border border-code-border rounded-xl p-5 text-code-text shadow-md flex flex-col space-y-4">
            {/* Output Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-code-border">
              <div className="flex items-center gap-2">
                <Code className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs font-bold uppercase tracking-wider text-code-text">
                  JSON-LD Script Output
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  id="copy-schema-jsonld-btn"
                  type="button"
                  onClick={handleCopyCode}
                  className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy'}</span>
                </button>
                <button
                  id="download-schema-json-btn"
                  type="button"
                  onClick={handleDownloadJson}
                  className="px-3 py-1.5 text-xs font-bold text-code-text bg-white/10 hover:bg-white/15 border border-code-border rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .json</span>
                </button>
              </div>
            </div>

            {/* External Verification Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <a
                id="test-in-google-btn"
                href="https://search.google.com/test/rich-results"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors inline-flex items-center gap-1.5"
              >
                <span>Test in Google</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                id="validate-on-schema-org-btn"
                href="https://validator.schema.org"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 text-xs font-bold text-code-text bg-white/10 hover:bg-white/15 border border-code-border rounded-lg transition-colors inline-flex items-center gap-1.5"
              >
                <span>Validate on schema.org</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* Built-In Plain-Code Structured Data Validator */}
            <div id="schema-builtin-validator" className="space-y-2">
              <div
                className={`px-3.5 py-2.5 rounded-lg border text-xs flex items-start gap-2.5 ${
                  syntaxCheck.valid && warningIssues.length === 0
                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                    : syntaxCheck.valid
                    ? 'bg-amber-950/50 border-amber-500/40 text-amber-200'
                    : 'bg-rose-950/70 border-rose-500/50 text-rose-200'
                }`}
              >
                {syntaxCheck.valid && warningIssues.length === 0 ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      syntaxCheck.valid ? 'text-amber-400' : 'text-rose-400'
                    }`}
                  />
                )}
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="font-bold">
                    {errorIssues.length === 0 && warningIssues.length === 0
                      ? `Built-In Validator Passed (${syntaxCheck.parsedType})`
                      : `${errorIssues.length} Error(s) · ${warningIssues.length} Warning(s) (${
                          syntaxCheck.parsedType || 'Unknown'
                        })`}
                  </div>
                  <div className="text-[11px] opacity-85">
                    Checks JSON parsing, https://schema.org @context, required &amp; recommended fields, absolute URLs, ISO 8601 dates, and numeric currency prices.
                  </div>
                </div>
              </div>

              {/* Red Errors with Field Names */}
              {errorIssues.length > 0 && (
                <div className="p-3 rounded-lg bg-rose-950/70 border border-rose-500/50 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                    Errors (Must Fix)
                  </div>
                  {errorIssues.map((issue, i) => (
                    <div key={i} className="text-xs text-rose-200 flex items-start gap-2 break-words">
                      <span className="px-1.5 py-0.5 rounded bg-rose-900 border border-rose-500/40 font-mono text-[10px] text-rose-100 shrink-0">
                        {issue.field}
                      </span>
                      <span>{issue.message}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Amber Warnings with Field Names */}
              {warningIssues.length > 0 && (
                <div className="p-3 rounded-lg bg-amber-950/60 border border-amber-500/40 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    Warnings (Recommended)
                  </div>
                  {warningIssues.map((issue, i) => (
                    <div key={i} className="text-xs text-amber-200 flex items-start gap-2 break-words">
                      <span className="px-1.5 py-0.5 rounded bg-amber-900 border border-amber-500/40 font-mono text-[10px] text-amber-100 shrink-0">
                        {issue.field}
                      </span>
                      <span>{issue.message}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Pretty-Printed JSON-LD Code Block (lazy syntax highlighted) */}
            <Suspense
              fallback={
                <pre tabIndex={0} className="text-xs font-mono text-emerald-300 bg-code-bg p-4 rounded-lg overflow-x-auto max-h-[460px] min-h-[260px] border border-code-border select-all">
                  {scriptTagCode}
                </pre>
              }
            >
              <JsonLdCodeViewer jsonLdString={jsonLdString} />
            </Suspense>

            <div className="pt-2 border-t border-code-border text-[11px] text-code-muted space-y-1">
              <div className="font-semibold text-code-text">Deployment Instructions:</div>
              <p>1. Copy the snippet above and paste it inside the <code>&lt;head&gt;</code> element of your HTML page.</p>
              <p>2. Or click Download .json for raw structured data imports and automated schema pipelines.</p>
            </div>

            <ResultsMetaBar
              variant="dark"
              dataSource={dataSource}
              country="Global"
              generatedAt={generatedAt}
              onCopy={handleCopyCode}
              copied={copied}
              copyLabel="Copy Script"
              onExportCsv={handleExportCsv}
            />
          </div>
        </div>
      </div>

      {/* Programmatic Schema Type Landing Pages Directory */}
      <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-text">
              Dedicated Schema Markup Generators by Type
            </h2>
            <p className="text-xs text-text-muted">
              Open pre-selected builders with step-by-step schema documentation for specific structured data formats.
            </p>
          </div>
          {pagePath !== '/schema-markup-generator' && (
            <Link
              to="/schema-markup-generator"
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 shrink-0"
            >
              View All {SCHEMA_TYPE_CATALOG.length} Schema Types &rarr;
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {SCHEMA_SUBPAGE_ROUTES.map((sub) => {
            const isCurrent = pagePath === sub.path;
            return (
              <Link
                key={sub.path}
                to={sub.path}
                className={`p-3 rounded-lg border text-xs transition-colors flex flex-col gap-1 ${
                  isCurrent
                    ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-800 text-blue-900 dark:text-blue-300 font-semibold'
                    : 'bg-surface-2 border-border text-text hover:bg-surface hover:border-blue-300 dark:hover:border-blue-700'
                }`}
              >
                <span className="font-bold text-text">{sub.navLabel}</span>
                <span className="text-[11px] text-text-muted line-clamp-2">{sub.intro}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* SEO Content Section (unique 700+ word guide per landing page or main builder) */}
      <ToolSeoSection key={pagePath} contentLoader={loadSeoContent} />
    </div>
  );
};
