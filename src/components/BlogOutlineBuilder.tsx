import React, { useState } from 'react';
import {
  Check,
  Copy,
  FileCode,
  HelpCircle,
  ListOrdered,
  Sparkles,
  Target,
} from 'lucide-react';
import { BlogOutlineResult } from '../types';
import { streamSsePost } from '../utils/apiClient';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import { downloadCsvFile, generateSlug } from '../utils/seoDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

export const BlogOutlineBuilder: React.FC = () => {
  const [topic, setTopic] = useState('How to Build a Profitable SEO Tool Website');
  const [keyword, setKeyword] = useState('profitable seo tool website');
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');
  const [streamPreview, setStreamPreview] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isExample, setIsExample] = useState(true);
  const [copiedType, setCopiedType] = useState<string | null>(null);

  const [result, setResult] = useState<BlogOutlineResult>({
    title: 'How to Build a High-Traffic, Profitable SEO Tool Website in 2026',
    searchIntent: 'Informational & Commercial Investigation',
    targetWordCount: '2,200 - 3,000 words',
    dataSource: 'AI estimate',
    generatedAt: '2026-11-08T12:00:00.000Z',
    outline: [
      { heading: 'Introduction: Why Interactive Tool Websites Outrank Static Blogs', level: 'H2', notes: 'Explain 5-minute+ average dwell times, natural editorial backlinks, and why Google search algorithms favor utilities.' },
      { heading: '1. Selecting a High-RPM, High-Search SEO Tool Niche', level: 'H2', notes: 'Keyword research suites, schema builders, metadata preview tools, and keyword density checkers.' },
      { heading: 'High-Paying Advertiser Categories vs General Niches', level: 'H3', notes: 'Compare web hosting, SaaS, and VPN ad categories ($25-$55 RPM) with general consumer niches.' },
      { heading: '2. Setting Up High-Performance Web Architecture', level: 'H2', notes: 'Fast edge-hosted infrastructure, sub-second TTFB, and Core Web Vitals optimization.' },
      { heading: '3. Embedding Your Interactive SEO Suite into Any Web Page', level: 'H2', notes: 'Responsive container styling, iframe sandboxing, and clipboard API support.' },
      { heading: '4. Proven Monetization Channels for Search Utilities', level: 'H2', notes: 'Google AdSense leaderboards, premium programmatic ad networks, and recurring software affiliate programs.' },
      { heading: 'Strategic Placement of Above-the-Fold Ad Units', level: 'H3', notes: 'Optimizing viewability scores and click-through rates without obstructing utility usage.' },
      { heading: '5. Fast-Track Google Ranking Action Plan (On-Page & Off-Page)', level: 'H2', notes: 'Targeting zero-competition long-tail keywords, structured data schemas, and developer directory citations.' },
      { heading: 'Frequently Asked Questions (Google People Also Ask)', level: 'H2', notes: 'Structured FAQPage schema targeting Google Position 0 rich snippets.' },
      { heading: 'Conclusion & Next Steps to Launch Your Tool', level: 'H2', notes: 'Actionable 7-day launch checklist and revenue tracking.' },
    ],
    faqs: [
      {
        question: 'Can you earn passive income from an online SEO tool website?',
        answer: 'Yes. Online search tools provide high utility, which means users bookmark the page, return weekly, spend 3 to 10 minutes per visit, and generate high ad impressions and affiliate conversions.',
      },
      {
        question: 'How do interactive tool websites rank so well on Google?',
        answer: 'Search engines evaluate user engagement signals such as bounce rate, session duration, and return visits. Interactive tools naturally maximize these metrics, signaling superior topical satisfaction.',
      },
      {
        question: 'How much traffic is required to earn $1,000+ per month?',
        answer: 'In the SEO and webmaster software niche where RPMs average $25 to $45, you need approximately 25,000 to 40,000 monthly pageviews to generate $1,000/month from ad networks and affiliate commissions.',
      },
      {
        question: 'What are the top monetization networks for webmaster tools?',
        answer: 'Google AdSense provides immediate monetization with easy approval. Once your site reaches consistent traffic, premium programmatic ad networks deliver 2x to 3x higher RPM payouts.',
      },
    ],
  });

  const handleGenerateOutline = async () => {
    if (!topic.trim()) return;
    setErrorMsg(null);
    setLiveStatus('Connecting to outline generator stream...');
    setStreamPreview('');
    setIsLoading(true);
    try {
      const data = await streamSsePost<BlogOutlineResult>(
        '/api/ai/generate-outline',
        { topic: topic.trim(), keyword: keyword.trim() },
        {
          onStatus: (msg) => {
            if (msg) setLiveStatus(msg);
          },
          onChunk: (_delta, partialText) => {
            if (partialText) setStreamPreview(partialText.slice(-260));
          },
        },
        55000
      );
      if (data && data.outline && data.outline.length > 0) {
        setResult(data);
        setIsExample(false);
        trackToolUsed('content-outline-generator');
        return;
      } else {
        throw new Error('Invalid outline response received');
      }
    } catch (err: any) {
      const msg = err?.message || 'Taking too long — please try again';
      setErrorMsg(msg);
      trackErrorShown('content-outline-generator', msg);
    } finally {
      setIsLoading(false);
      setLiveStatus('');
      setStreamPreview('');
    }

    // Client-side fallback if network or API was unavailable
    const cleanKeyword = (keyword || topic || 'SEO Strategy').trim();
    setResult({
      title: `The Complete Guide to ${cleanKeyword} in 2026`,
      searchIntent: 'Informational & Commercial Investigation',
      targetWordCount: '1,800 - 2,500 words',
      outline: [
        { heading: `Introduction: What is ${cleanKeyword}?`, level: 'H2', notes: 'Hook the reader, define core problem, and outline benefits.' },
        { heading: `Why ${cleanKeyword} is Crucial for Website Success`, level: 'H2', notes: 'Statistics, search engine impact, and common misconceptions.' },
        { heading: `Step 1: Setting Up Your Foundation`, level: 'H3', notes: 'Core prerequisites, tools required, and initial setup.' },
        { heading: `Step 2: Best Practice Implementation`, level: 'H3', notes: 'Actionable execution steps with screenshots/examples.' },
        { heading: `Step 3: Measuring Results and Analytics`, level: 'H3', notes: 'KPIs to track, conversion metrics, and monitoring tools.' },
        { heading: `Common Mistakes to Avoid in 2026`, level: 'H2', notes: 'Top 4 pitfalls that hurt rankings and how to prevent them.' },
        { heading: `Frequently Asked Questions (People Also Ask)`, level: 'H2', notes: 'Rich snippet questions to capture Google PAA boxes.' },
        { heading: `Conclusion & Next Steps`, level: 'H2', notes: 'Summary bullet points and clear call to action.' },
      ],
      faqs: [
        {
          question: `How long does it take to see results from ${cleanKeyword}?`,
          answer: `Most websites begin noticing initial ranking movements within 4 to 8 weeks, with substantial organic traffic growth occurring between 3 to 6 months after proper indexing.`,
        },
        {
          question: `Can I implement ${cleanKeyword} without coding skills?`,
          answer: `Yes, modern website builders and SEO tools make it possible to implement these strategies without touching any code.`,
        },
        {
          question: `What are the top tools needed for ${cleanKeyword}?`,
          answer: `Essential tools include Google Search Console, an SEO audit tool, a keyword research utility, and a structured data generator.`,
        },
      ],
    });
  };

  // Convert outline into Gutenberg Blocks
  const generateGutenbergBlocks = () => {
    let html = `<!-- wp:heading {"level":1} -->\n<h1>${result.title}</h1>\n<!-- /wp:heading -->\n\n`;

    result.outline.forEach((item) => {
      const levelNum = item.level === 'H3' ? 3 : 2;
      html += `<!-- wp:heading {"level":${levelNum}} -->\n<h${levelNum}>${item.heading}</h${levelNum}>\n<!-- /wp:heading -->\n\n`;
      html += `<!-- wp:paragraph -->\n<p>${item.notes}</p>\n<!-- /wp:paragraph -->\n\n`;
    });

    html += `<!-- wp:heading {"level":2} -->\n<h2>Frequently Asked Questions</h2>\n<!-- /wp:heading -->\n\n`;
    result.faqs.forEach((faq) => {
      html += `<!-- wp:heading {"level":3} -->\n<h3>${faq.question}</h3>\n<!-- /wp:heading -->\n\n`;
      html += `<!-- wp:paragraph -->\n<p>${faq.answer}</p>\n<!-- /wp:paragraph -->\n\n`;
    });

    return html;
  };

  const handleCopyMarkdown = () => {
    let md = `# ${result.title}\n\n`;
    md += `**Search Intent:** ${result.searchIntent} | **Target Word Count:** ${result.targetWordCount}\n\n`;
    result.outline.forEach((item) => {
      md += `${item.level === 'H3' ? '###' : '##'} ${item.heading}\n*${item.notes}*\n\n`;
    });
    md += `## Frequently Asked Questions\n\n`;
    result.faqs.forEach((f) => {
      md += `**Q: ${f.question}**\nA: ${f.answer}\n\n`;
    });

    navigator.clipboard.writeText(md);
    trackResultCopied('content-outline-generator', 'markdown');
    setCopiedType('markdown');
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleCopyGutenberg = () => {
    const blocks = generateGutenbergBlocks();
    navigator.clipboard.writeText(blocks);
    trackResultCopied('content-outline-generator', 'gutenberg');
    setCopiedType('gutenberg');
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleExportCsv = () => {
    const headers = ['Type', 'Level', 'Heading / Question', 'Notes / Answer'];
    const rows: Array<Array<unknown>> = [
      ['Title', 'H1', result.title, `${result.searchIntent} | ${result.targetWordCount}`],
      ...result.outline.map((sec) => ['Outline Section', sec.level, sec.heading, sec.notes]),
      ...result.faqs.map((f) => ['FAQ', 'Q&A', f.question, f.answer]),
    ];
    downloadCsvFile(`content-outline-${generateSlug(keyword || topic) || 'outline'}.csv`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Top Tool Card Above The Fold */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
              SEO Content Outline &amp; FAQ Builder
            </h1>
            <p className="text-xs sm:text-sm text-text-muted mt-1 max-w-2xl font-normal">
              Produce comprehensive article outlines with targeted H2 and H3 headings structured for search intent and topical authority.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="min-h-[44px] px-3.5 py-2 text-xs font-semibold text-text bg-surface-2 hover:bg-surface-2 rounded-lg transition-colors border border-border flex items-center gap-1.5 cursor-pointer"
            >
              {copiedType === 'markdown' ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedType === 'markdown' ? 'Copied MD!' : 'Copy Markdown'}</span>
            </button>

            <button
              id="copy-gutenberg-blocks-btn"
              type="button"
              onClick={handleCopyGutenberg}
              className="min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              {copiedType === 'gutenberg' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedType === 'gutenberg' ? 'Copied HTML!' : 'Copy HTML / Blocks'}</span>
            </button>
          </div>
        </div>

        {/* Input Form Stacked on Mobile */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleGenerateOutline();
          }}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-border"
        >
          <div className="md:col-span-6">
            <label htmlFor="outline-topic" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Blog Post Topic / Idea
            </label>
            <input
              id="outline-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Best affiliate programs for content websites"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-surface"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="outline-keyword" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Primary Focus Keyphrase
            </label>
            <input
              id="outline-keyword"
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="e.g. affiliate programs for websites"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-surface"
            />
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              id="generate-outline-btn"
              type="submit"
              disabled={isLoading || !topic.trim()}
              className="w-full min-h-[44px] px-4 py-2 text-xs font-black text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isLoading ? 'Structuring...' : 'Build Outline'}</span>
            </button>
          </div>
        </form>

        {errorMsg && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg text-rose-800 dark:text-rose-300 text-xs flex items-center justify-between gap-2">
            <span className="font-medium">{errorMsg}</span>
            <button
              type="button"
              onClick={handleGenerateOutline}
              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded font-bold text-xs shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Output Display */}
      {isLoading ? (
        <LoadingSkeleton
          liveStatus={liveStatus || undefined}
          streamPreview={streamPreview || undefined}
          steps={[
            'Analyzing topic search intent & competitors…',
            'Structuring hierarchical H2 and H3 headings…',
            'Generating Google People Also Ask FAQs…',
            'Validating comprehensive semantic depth…',
          ]}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[460px]">
          {/* Left Column: Outline */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-border flex-wrap gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                      Recommended H1 Title
                    </span>
                    {isExample && (
                      <span className="text-[10px] bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                        Example result
                      </span>
                    )}
                  </div>
                  <h2 className="text-base font-extrabold text-text mt-0.5">
                    {result.title}
                  </h2>
                </div>
              </div>

            <div className="flex items-center gap-4 text-xs text-text-muted py-1">
              <div className="flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Intent: <strong>{result.searchIntent}</strong></span>
              </div>
              <div className="flex items-center gap-1.5">
                <ListOrdered className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Length: <strong>{result.targetWordCount}</strong></span>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <span className="text-xs font-bold text-text uppercase tracking-wider block">
                Article Outline ({result.outline.length} Headings)
              </span>

              {result.outline.map((sec, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-lg border transition-all ${
                    sec.level === 'H2'
                      ? 'bg-surface-2 border-border'
                      : 'bg-surface border-dashed border-border ml-4'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                        sec.level === 'H2'
                          ? 'bg-blue-600 text-white'
                          : 'bg-surface-2 text-text border border-border'
                      }`}
                    >
                      {sec.level}
                    </span>
                    <span className="text-xs font-bold text-text">
                      {sec.heading}
                    </span>
                  </div>
                  <p className="text-xs text-text-muted mt-1 pl-7">
                    {sec.notes}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: FAQ Rich Snippets */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-sm font-bold text-text">
                People Also Ask (FAQ Rich Snippets)
              </h2>
            </div>
            <p className="text-xs text-text-muted">
              Answer these questions in your article or guide to qualify for Google accordion snippets.
            </p>

            <div className="space-y-3">
              {result.faqs.map((faq, idx) => (
                <div key={idx} className="p-3 bg-surface-2 rounded-lg border border-border space-y-1.5">
                  <div className="text-xs font-bold text-text flex items-start gap-1.5">
                    <span className="text-blue-600 dark:text-blue-400 font-bold shrink-0">Q:</span>
                    <span>{faq.question}</span>
                  </div>
                  <div className="text-xs text-text-muted pl-4 leading-relaxed">
                    {faq.answer}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <ResultsMetaBar
                dataSource={result.dataSource || 'AI estimate'}
                country="Global"
                generatedAt={result.generatedAt}
                isExample={isExample}
                onCopy={handleCopyMarkdown}
                copied={copiedType === 'markdown'}
                copyLabel="Copy Markdown"
                onExportCsv={handleExportCsv}
              />
            </div>
          </div>
        </div>
      </div>
      )}

      {/* SEO Content Section */}
      <ToolSeoSection
        contentLoader={() =>
          import('../content/content-outline-generator').then((m) => m.contentOutlineGeneratorContent)
        }
      />
    </div>
  );
};
