import React, { startTransition, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  HelpCircle,
  Lightbulb,
  ArrowRight,
  ChevronDown,
  Sparkles,
  CheckCircle2,
  ListOrdered,
  BookOpen,
} from 'lucide-react';
import { ToolSeoContent } from '../content/types';
import type { ParsedGuide } from '../guides/parser';
import {
  AUTHOR_TEAM_NAME,
  AUTHOR_TEAM_PATH,
  LAST_UPDATED_DATE,
  LAST_UPDATED_ISO,
} from '../seo/pages';
import { AdSlot } from './AdSlot';
import { RecommendedTool } from './RecommendedTool';

interface ToolSeoSectionProps {
  content?: ToolSeoContent;
  contentLoader?: () => Promise<ToolSeoContent>;
  ariaLabel?: string;
  pagePath?: string;
}

export const ToolSeoSection: React.FC<ToolSeoSectionProps> = ({
  content: staticContent,
  contentLoader,
  ariaLabel,
  pagePath,
}) => {
  const location = useLocation();
  const effectivePath = pagePath || staticContent?.path || location.pathname;
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [loadedContent, setLoadedContent] = useState<ToolSeoContent | undefined>(staticContent);
  const [matchingGuides, setMatchingGuides] = useState<ParsedGuide[]>([]);
  const sectionRef = useRef<HTMLElement>(null);

  const content = staticContent ?? loadedContent;

  useEffect(() => {
    setLoadedContent(staticContent);
  }, [staticContent]);

  useEffect(() => {
    if (!isReady || content || !contentLoader) return;
    let cancelled = false;
    contentLoader()
      .then((resolved) => {
        if (!cancelled) {
          startTransition(() => setLoadedContent(resolved));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isReady, content, contentLoader]);

  useEffect(() => {
    if (!isReady || !content?.path) return;
    let cancelled = false;
    import('../guides/loadGuidesBrowser')
      .then(({ getGuidesForToolBrowser }) => {
        if (!cancelled) {
          startTransition(() => setMatchingGuides(getGuidesForToolBrowser(content.path)));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isReady, content?.path]);

  useEffect(() => {
    if (isReady) return;
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsReady(true);
      return;
    }

    let cleaned = false;
    let observer: IntersectionObserver | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

    const activate = () => {
      if (cleaned) return;
      cleaned = true;
      observer?.disconnect();
      if (fallbackTimer) clearTimeout(fallbackTimer);
      window.removeEventListener('scroll', activate);
      window.removeEventListener('wheel', activate);
      window.removeEventListener('touchstart', activate);
      startTransition(() => setIsReady(true));
    };

    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.25)) {
          activate();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(node);

    window.addEventListener('scroll', activate, { passive: true, once: true });
    window.addEventListener('wheel', activate, { passive: true, once: true });
    window.addEventListener('touchstart', activate, { passive: true, once: true });
    fallbackTimer = setTimeout(activate, 3800);

    return () => {
      cleaned = true;
      observer?.disconnect();
      if (fallbackTimer) clearTimeout(fallbackTimer);
      window.removeEventListener('scroll', activate);
      window.removeEventListener('wheel', activate);
      window.removeEventListener('touchstart', activate);
    };
  }, [isReady]);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  return (
    <section
      ref={sectionRef}
      aria-label={ariaLabel || (content ? `${content.toolName} Guide & Documentation` : 'Tool Guide & Documentation')}
      className="cv-auto mt-12 pt-8 border-t border-border space-y-10 min-h-[900px]"
    >
      {/* Reserved Below-Result Monetization Strip */}
      <div className="space-y-6">
        <AdSlot position="below-result" pagePath={effectivePath} />
        <RecommendedTool pagePath={effectivePath} />
      </div>

      {!isReady || !content ? (
        <div className="bg-surface border border-border rounded-2xl p-6 sm:p-10 shadow-xs min-h-[860px]" />
      ) : (
      <>
      {/* Main Content Container */}
      <div className="bg-surface border border-border rounded-2xl p-6 sm:p-10 shadow-xs space-y-10">
        {/* Author & Last Updated Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold uppercase tracking-wider border border-blue-200/80 dark:border-blue-800">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Complete Guide &amp; Knowledge Base</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted font-medium">
            <span>
              By{' '}
              <Link
                to={AUTHOR_TEAM_PATH}
                className="font-bold text-primary hover:underline"
              >
                {AUTHOR_TEAM_NAME}
              </Link>
            </span>
            <span aria-hidden="true" className="text-text-muted">
              •
            </span>
            <time dateTime={LAST_UPDATED_ISO}>Last updated: {LAST_UPDATED_DATE}</time>
          </div>
        </div>

        {/* 1. What is the [Tool Name]? */}
        <div className="space-y-3">
          <h2 className="text-xl sm:text-2xl font-black text-text tracking-tight">
            {content.whatIs.heading}
          </h2>
          {content.whatIs.paragraphs.map((p, i) => (
            <p key={i} className="text-sm sm:text-base text-text-muted leading-relaxed font-normal">
              {p}
            </p>
          ))}
        </div>

        {/* 2. How to use the [Tool Name] */}
        <div className="space-y-4 pt-6 border-t border-border">
          <div className="flex items-center gap-2">
            <ListOrdered className="w-5 h-5 text-primary" />
            <h2 className="text-xl sm:text-2xl font-black text-text tracking-tight">
              {content.howToUse.heading}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {content.howToUse.steps.map((st) => (
              <div
                key={st.step}
                className="p-4 sm:p-5 rounded-xl border border-border bg-surface-2 hover:bg-surface hover:border-primary/40 hover:shadow-xs transition-all space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-primary text-white font-black text-xs flex items-center justify-center shrink-0">
                    {st.step}
                  </span>
                  <h3 className="text-sm font-bold text-text">{st.title}</h3>
                </div>
                <p className="text-xs sm:text-sm text-text-muted pl-8 leading-relaxed">
                  {st.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Example */}
        <div className="space-y-4 pt-6 border-t border-border">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-xl sm:text-2xl font-black text-text tracking-tight">
              {content.example.heading}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-text-muted font-medium">
            <strong className="text-text">Scenario:</strong> {content.example.scenario}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            {/* Input Card */}
            <div className="p-4 sm:p-5 rounded-xl bg-surface-2 border border-border space-y-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted block">
                Sample Input Parameters
              </span>
              <div className="space-y-2 text-xs">
                {Object.entries(content.example.input).map(([key, value]) => (
                  <div key={key} className="flex flex-col sm:flex-row sm:justify-between py-1 border-b border-border gap-0.5">
                    <span className="text-text-muted font-semibold">{key}:</span>
                    <span className="text-text font-bold font-mono">{value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Output Card */}
            <div className="p-4 sm:p-5 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800 space-y-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300 block">
                Generated Output Result
              </span>
              <div className="space-y-2 text-xs">
                {Object.entries(content.example.output).map(([key, value]) => (
                  <div key={key} className="flex flex-col sm:flex-row sm:justify-between py-1 border-b border-blue-200/50 dark:border-blue-800/60 gap-0.5">
                    <span className="text-text-muted font-medium">{key}:</span>
                    <span className="text-blue-900 dark:text-blue-200 font-bold">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-text-muted bg-surface-2 p-3.5 rounded-lg border border-border leading-relaxed">
            <strong className="text-text">Why this matters:</strong> {content.example.explanation}
          </p>
        </div>

        {/* 4. Tips & common mistakes */}
        <div className="space-y-4 pt-6 border-t border-border">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <h2 className="text-xl sm:text-2xl font-black text-text tracking-tight">
              {content.tipsAndMistakes.heading}
            </h2>
          </div>
          <ul className="space-y-3 text-xs sm:text-sm text-text-muted">
            {content.tipsAndMistakes.items.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 p-3 rounded-lg bg-surface-2 border border-border"
              >
                <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
                <span className="leading-relaxed text-text">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* 5. Frequently Asked Questions */}
        <div className="space-y-4 pt-6 border-t border-border">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-primary" />
            <h2 className="text-xl sm:text-2xl font-black text-text tracking-tight">
              {content.faqs.heading}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-text-muted">
            Clear, authoritative answers to common search optimization and usage questions.
          </p>

          <div className="space-y-2.5 pt-1">
            {content.faqs.items.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-border overflow-hidden transition-all bg-surface"
                >
                  <button
                    type="button"
                    onClick={() => toggleFaq(idx)}
                    aria-expanded={isOpen}
                    className="w-full text-left p-4 sm:p-4.5 flex items-center justify-between gap-3 font-bold text-xs sm:text-sm text-text hover:text-primary hover:bg-surface-2 transition-colors cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-text-muted transition-transform shrink-0 ${
                        isOpen ? 'rotate-180 text-primary' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="p-4 pt-0 sm:p-4.5 sm:pt-0 text-xs sm:text-sm text-text-muted leading-relaxed border-t border-border">
                      <p className="pt-3">{faq.answer}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 6. Guides for this tool */}
        {matchingGuides.length > 0 && (
          <div className="space-y-4 pt-6 border-t border-border">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary" />
                <h2 className="text-xl sm:text-2xl font-black text-text tracking-tight">
                  Guides for this tool
                </h2>
              </div>
              <Link
                to="/guides"
                className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
              >
                <span>All Guides</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {matchingGuides.map((g) => (
                <Link
                  key={g.slug}
                  to={`/guides/${g.slug}`}
                  className="group p-4 sm:p-5 rounded-xl border border-blue-200/80 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/30 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:border-primary transition-all flex flex-col justify-between space-y-2.5"
                >
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                      {g.category} • {g.readingTimeMinutes} min read
                    </span>
                    <h3 className="font-extrabold text-sm sm:text-base text-text group-hover:text-primary transition-colors">
                      {g.title}
                    </h3>
                    <p className="text-xs text-text-muted leading-relaxed line-clamp-2">
                      {g.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-primary pt-2 border-t border-blue-200/50 dark:border-blue-800/60">
                    <span>Read {g.category} Guide</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        <AdSlot position="in-content" pagePath={effectivePath} />

        {/* 7. Related tools */}
        <div className="space-y-4 pt-6 border-t border-border">
          <h2 className="text-xl sm:text-2xl font-black text-text tracking-tight">
            {content.relatedTools.heading}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            {content.relatedTools.items.map((t) => (
              <Link
                key={t.path}
                to={t.path}
                className="group p-4 rounded-xl border border-border bg-surface hover:border-primary hover:bg-surface-2 transition-all flex flex-col justify-between space-y-2.5 shadow-2xs"
              >
                <div>
                  <h3 className="font-extrabold text-sm text-text group-hover:text-primary transition-colors">
                    {t.name}
                  </h3>
                  <p className="text-xs text-text-muted mt-1 leading-relaxed line-clamp-2">
                    {t.description}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-primary pt-2 border-t border-border">
                  <span>Open {t.name}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
      </>
      )}
    </section>
  );
};
