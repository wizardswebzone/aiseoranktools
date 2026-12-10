import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Code2, Copy, HelpCircle, RefreshCw, Sparkles } from 'lucide-react';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';
import { buildFaqPageSchemaFromItems, FaqItem } from '../utils/aiToolsDeterministic';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ResultsMetaBar } from './ResultsMetaBar';
import { ToolSeoSection } from './ToolSeoSection';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

const TurnstilePrompt = React.lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);

const INITIAL_FAQS: FaqItem[] = [
  {
    question: 'What is a headless CMS and how is it different from a traditional CMS?',
    answer:
      'A headless CMS separates back-end content storage from the front-end presentation layer, delivering structured content via APIs to websites, mobile apps, and kiosks instead of rendering tightly coupled HTML templates.',
  },
  {
    question: 'Does moving to a headless CMS affect search engine indexing?',
    answer:
      'When paired with server-side rendering (SSR) or static site generation (SSG), search engine crawlers receive complete HTML immediately, preserving metadata, canonicals, and internal links cleanly.',
  },
  {
    question: 'How long does a typical headless CMS migration take?',
    answer:
      'Small marketing sites can migrate content models and templates in 2 to 4 weeks, while large multi-region enterprise sites with custom integrations often require 8 to 16 weeks.',
  },
  {
    question: 'Can non-technical marketers still preview drafts before publishing?',
    answer:
      'Yes. Modern headless platforms provide visual preview links and draft webhooks so editors can inspect staging routes before pushing updates live.',
  },
  {
    question: 'What structured data should accompany a product or knowledge base FAQ?',
    answer:
      'Adding valid FAQPage JSON-LD structured data helps AI search engines and answer engines parse clear question-and-answer pairs alongside your visible on-page headings.',
  },
];

export const FaqGeneratorTool: React.FC = () => {
  const [topic, setTopic] = useState('Headless CMS migration for marketing websites');
  const [audience, setAudience] = useState('Web developers & digital marketers');
  const [count, setCount] = useState(5);
  const [includeSchema, setIncludeSchema] = useState(true);
  const [faqs, setFaqs] = useState<FaqItem[]>(INITIAL_FAQS);
  const [dataSource, setDataSource] = useState('AI estimate');
  const [generatedAt, setGeneratedAt] = useState('2026-11-10T12:00:00.000Z');
  const [isExample, setIsExample] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');
  const [streamPreview, setStreamPreview] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<'md' | 'jsonld' | null>(null);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
    pendingRegenerate: boolean;
  } | null>(null);

  const schemaBundle = useMemo(() => buildFaqPageSchemaFromItems(faqs), [faqs]);

  const runGenerate = async (regenerate = false, turnstileToken?: string) => {
    if (!topic.trim()) return;
    setErrorMsg(null);
    setTurnstileState(null);
    setLiveStatus('Streaming generated Q&A pairs...');
    setStreamPreview('');
    setIsLoading(true);
    try {
      const data = await streamSsePost<any>(
        '/api/ai/faq-generate',
        {
          topic: topic.trim(),
          audience: audience.trim(),
          count,
          regenerate,
        },
        {
          turnstileToken,
          onStatus: (msg) => {
            if (msg) setLiveStatus(msg);
          },
          onChunk: (_delta, partialText) => {
            if (partialText) setStreamPreview(partialText.slice(-260));
          },
        }
      );
      if (data && Array.isArray(data.faqs)) {
        setFaqs(data.faqs);
        setDataSource(data.dataSource || 'AI estimate');
        setGeneratedAt(data.generatedAt || new Date().toISOString());
        setIsExample(false);
        trackToolUsed('faq-generator', regenerate ? 'regenerate' : 'generate');
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          pendingRegenerate: regenerate,
        });
      } else {
        const msg = err?.message || 'Failed to generate FAQs. Please try again.';
        setErrorMsg(msg);
        trackErrorShown('faq-generator', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus('');
      setStreamPreview('');
    }
  };

  const handleCopyMarkdown = () => {
    const md = faqs.map((f) => `### ${f.question}\n\n${f.answer}`).join('\n\n');
    navigator.clipboard.writeText(md);
    trackResultCopied('faq-generator', 'markdown');
    setCopiedKey('md');
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleCopyJsonLd = () => {
    navigator.clipboard.writeText(schemaBundle.scriptTag);
    trackResultCopied('faq-generator', 'faqpage-jsonld');
    setCopiedKey('jsonld');
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-[#FEF3C7] text-[#D97706] dark:bg-[rgba(245,158,11,0.22)] dark:text-[#FBBF24]">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
                AI FAQ Generator &amp; FAQPage JSON-LD Builder
              </h1>
              <p className="text-xs sm:text-sm text-text-muted mt-1 max-w-2xl">
                Create helpful Frequently Asked Questions and concise answers for any topic, plus optional syntax-validated FAQPage JSON-LD structured data.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => runGenerate(true)}
              disabled={isLoading || !topic.trim()}
              className="min-h-[44px] px-3.5 py-2 text-xs font-bold text-text bg-surface-2 hover:bg-surface-2 disabled:opacity-50 rounded-lg border border-border transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Regenerate</span>
            </button>
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-amber-700 hover:bg-amber-800 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              {copiedKey === 'md' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'md' ? 'Copied FAQs!' : 'Copy Markdown'}</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runGenerate(false);
          }}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3 border-t border-border"
        >
          <div className="md:col-span-5">
            <label htmlFor="faq-gen-topic" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Topic, Service, or Product
            </label>
            <input
              id="faq-gen-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Cloud payroll software for remote teams"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="faq-gen-audience" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Audience (Optional)
            </label>
            <input
              id="faq-gen-audience"
              type="text"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="e.g. Small business owners"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="faq-gen-count" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Count
            </label>
            <select
              id="faq-gen-count"
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 py-2 text-xs font-bold border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
            >
              {[4, 5, 6, 8, 10].map((n) => (
                <option key={n} value={n}>
                  {n} FAQs
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={isLoading || !topic.trim()}
              className="w-full min-h-[44px] px-4 py-2 text-xs font-black text-white bg-amber-700 hover:bg-amber-800 disabled:opacity-50 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isLoading ? 'Generating...' : 'Generate FAQs'}</span>
            </button>
          </div>
        </form>

        <div className="flex items-center justify-between flex-wrap gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-bold text-text cursor-pointer">
            <input
              type="checkbox"
              checked={includeSchema}
              onChange={(e) => setIncludeSchema(e.target.checked)}
              className="w-4 h-4 rounded border-border text-amber-600 dark:text-amber-400 focus:ring-amber-500"
            />
            <span>Include optional FAQPage JSON-LD structured data</span>
          </label>
        </div>

        {turnstileState && (
          <React.Suspense fallback={null}>
            <TurnstilePrompt
              siteKey={turnstileState.siteKey}
              message={turnstileState.message}
              onVerified={(token) => runGenerate(turnstileState.pendingRegenerate, token)}
              onDismiss={() => setTurnstileState(null)}
            />
          </React.Suspense>
        )}

        {errorMsg && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg text-rose-800 dark:text-rose-300 text-xs flex items-center justify-between gap-2">
            <span className="font-medium">{errorMsg}</span>
            <button
              type="button"
              onClick={() => runGenerate(false)}
              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded font-bold text-xs shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {isLoading ? (
        <LoadingSkeleton
          liveStatus={liveStatus || undefined}
          streamPreview={streamPreview || undefined}
          steps={[
            'Identifying top user questions around your topic…',
            'Writing concise, accurate Q&A responses…',
            'Generating & syntax-checking FAQPage JSON-LD schema…',
          ]}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[420px]">
          <div className={`${includeSchema ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4`}>
            <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-border flex-wrap">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-black text-text">
                    Questions &amp; Answers ({faqs.length})
                  </h2>
                  {isExample && (
                    <span className="text-[10px] bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                      Example result
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                {faqs.map((faq, idx) => (
                  <div
                    key={`${idx}-${faq.question}`}
                    className="p-4 rounded-xl bg-surface-2 border border-border space-y-1.5"
                  >
                    <h3 className="text-sm font-extrabold text-text">{faq.question}</h3>
                    <p className="text-xs sm:text-sm text-text-muted leading-relaxed">{faq.answer}</p>
                  </div>
                ))}
              </div>

              <ResultsMetaBar
                dataSource={dataSource as any}
                country="Global"
                generatedAt={generatedAt}
                isExample={isExample}
                onCopy={handleCopyMarkdown}
                copied={copiedKey === 'md'}
                copyLabel="Copy Markdown"
              />
            </div>
          </div>

          {includeSchema && (
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Code2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <h2 className="text-sm font-black text-text">FAQPage JSON-LD</h2>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded border ${
                      schemaBundle.isValid
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                        : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                    }`}
                  >
                    {schemaBundle.isValid ? 'Valid JSON-LD' : 'Syntax Warning'}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-300 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    Google no longer shows FAQ or HowTo rich results for most sites. This markup can still help AI search engines and other search engines understand your page.
                  </p>
                </div>

                <pre tabIndex={0} className="p-3.5 rounded-xl bg-code-bg text-code-text border border-code-border text-[11px] font-mono overflow-x-auto max-h-[380px]">
                  <code>{schemaBundle.scriptTag}</code>
                </pre>

                <button
                  type="button"
                  onClick={handleCopyJsonLd}
                  className="w-full min-h-[42px] px-4 py-2 text-xs font-bold text-white bg-primary hover:bg-primary-hover rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'jsonld' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'jsonld' ? 'Copied JSON-LD Script!' : 'Copy JSON-LD Script'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <ToolSeoSection
        contentLoader={() =>
          import('../content/faq-generator').then((m) => m.faqGeneratorContent)
        }
      />
    </div>
  );
};
