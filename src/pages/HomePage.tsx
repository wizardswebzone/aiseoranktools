import React, { startTransition, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  HelpCircle,
  Sparkles,
  ShieldCheck,
  Zap,
  Globe,
  Layers,
  Search,
} from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_HUBS,
  CATEGORY_TOOL_MAP,
  TOOL_CATEGORIES_ORDER,
  TOOL_ROUTES,
  getHubPathForToolCategory,
} from '../seo/pages';
import { HOME_INTRO, HOME_WHY_POINTS, HOME_FAQS } from '../content/home';
import { BRAND_NAME } from '../config';
import { AdSlot } from '../components/AdSlot';

interface HomePageProps {
  onOpenSearch?: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onOpenSearch }) => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [showBelowFold, setShowBelowFold] = useState(false);
  const belowFoldSentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (showBelowFold) return;
    const node = belowFoldSentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShowBelowFold(true);
      return;
    }

    let cleaned = false;
    let obs: IntersectionObserver | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const activate = () => {
      if (cleaned) return;
      cleaned = true;
      obs?.disconnect();
      if (timer) clearTimeout(timer);
      window.removeEventListener('scroll', activate);
      window.removeEventListener('wheel', activate);
      window.removeEventListener('touchstart', activate);
      startTransition(() => setShowBelowFold(true));
    };

    obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.05)) {
          activate();
        }
      },
      { threshold: 0.05 }
    );
    obs.observe(node);

    window.addEventListener('scroll', activate, { passive: true, once: true });
    window.addEventListener('wheel', activate, { passive: true, once: true });
    window.addEventListener('touchstart', activate, { passive: true, once: true });
    timer = setTimeout(activate, 3800);

    return () => {
      cleaned = true;
      obs?.disconnect();
      if (timer) clearTimeout(timer);
      window.removeEventListener('scroll', activate);
      window.removeEventListener('wheel', activate);
      window.removeEventListener('touchstart', activate);
    };
  }, [showBelowFold]);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const categories = TOOL_CATEGORIES_ORDER;

  return (
    <div className="space-y-12 py-2">
      {/* 1. Hero Overview */}
      <section className="bg-surface border border-border rounded-2xl p-6 sm:p-10 shadow-xs space-y-5">
        <div className="max-w-4xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary text-white font-extrabold text-xs uppercase tracking-wider shadow-sm shadow-blue-500/25 border border-primary">
            <Sparkles className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
            <span className="text-white font-extrabold tracking-wider">All-In-One Search Intelligence Suite</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-text leading-tight">
            Free AI SEO Tools for Keyword Research, Meta Tags &amp; Schema
          </h1>

          <p className="text-sm sm:text-base text-text-muted leading-relaxed font-normal">
            {HOME_INTRO}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-text-muted">
            <span className="flex items-center gap-1.5 font-semibold">
              <Zap className="w-4 h-4 text-primary" />
              <span>Instant Browser Execution</span>
            </span>
            <span className="flex items-center gap-1.5 font-semibold">
              <Globe className="w-4 h-4 text-primary" />
              <span>14 Global Search Markets</span>
            </span>
            <span className="flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{TOOL_ROUTES.length} Free Browser &amp; AI Tools</span>
            </span>
          </div>

          {/* Global Search Trigger + Category Hub Shortcuts */}
          <div className="pt-2 flex flex-wrap items-center gap-2.5">
            {onOpenSearch && (
              <button
                type="button"
                onClick={onOpenSearch}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>Search All {TOOL_ROUTES.length} Tools</span>
                <kbd className="px-1.5 py-0.5 rounded bg-primary-hover text-[10px] font-mono text-white border border-white/25">
                  Ctrl+K
                </kbd>
              </button>
            )}
            <Link
              to="/guides"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-border bg-surface-2 hover:bg-border text-text text-xs sm:text-sm font-bold transition-colors"
            >
              <span>Browse SEO Guides</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 1b. Category Hub Directory Cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-black text-text tracking-tight">
            Browse by Tool Category
          </h2>
          <span className="text-xs font-semibold text-text-muted">
            {CATEGORY_HUBS.length} Dedicated Suites &middot; {TOOL_ROUTES.length} Tools
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORY_HUBS.map((hub) => {
            const count = hub.toolCategories.reduce(
              (sum, ck) => sum + (CATEGORY_TOOL_MAP[ck]?.length || 0),
              0
            );
            return (
              <Link
                key={hub.path}
                to={hub.path}
                className="group bg-surface border border-border hover:border-primary rounded-2xl p-5 shadow-xs transition-all flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-black text-text group-hover:text-primary transition-colors">
                      {hub.name}
                    </h3>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-surface-2 text-text-muted border border-border">
                      {count} Tools
                    </span>
                  </div>
                  <p className="text-xs text-text-muted leading-relaxed line-clamp-2">
                    {hub.description}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                  <span>Open {hub.name}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {!showBelowFold ? (
        <div
          ref={belowFoldSentinelRef}
          className="cv-auto min-h-[2400px]"
          aria-hidden="true"
        />
      ) : (
      <>
      <AdSlot position="in-content" pagePath="/" />

      {/* 2. Grid of all tools grouped by category */}
      <section className="cv-auto space-y-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-primary" />
            <h2 className="text-2xl sm:text-3xl font-black text-text tracking-tight">
              Explore All {TOOL_ROUTES.length} Free SEO &amp; Utility Tools
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-text-muted">
            Select any specialized tool below to research keywords, audit content, preview SERP snippets, or generate syntax-checked Schema.org structured data.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {categories.map((catKey) => {
            const cat = CATEGORIES[catKey];
            const tools = CATEGORY_TOOL_MAP[catKey] || [];

            return (
              <div
                key={catKey}
                className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <h3 className="text-xs font-black uppercase tracking-[0.06em] leading-none">
                      <Link
                        to={getHubPathForToolCategory(catKey)}
                        className={`hover:underline ${
                          catKey === 'research'
                            ? 'text-blue-700 dark:text-blue-400'
                            : catKey === 'onpage'
                              ? 'text-violet-700 dark:text-violet-400'
                              : catKey === 'content'
                                ? 'text-amber-700 dark:text-amber-400'
                                : catKey === 'video'
                                  ? 'text-rose-700 dark:text-rose-400'
                                  : catKey === 'image'
                                    ? 'text-[#BE185D] dark:text-[#F472B6]'
                                    : catKey === 'pdf'
                                      ? 'text-[#B91C1C] dark:text-[#F87171]'
                                      : catKey === 'aiwriting'
                                        ? 'text-[#4338CA] dark:text-[#818CF8]'
                                        : catKey === 'text'
                                          ? 'text-[#334155] dark:text-[#94A3B8]'
                                          : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {cat.name}
                      </Link>
                    </h3>
                    <span className="text-[11px] text-text-muted font-semibold">
                      {tools.length} {tools.length === 1 ? 'Tool' : 'Tools'}
                    </span>
                  </div>

                  <div className="divide-y divide-border pt-1">
                    {tools.map((tool) => {
                      const Icon = tool.icon || Search;

                      return (
                        <Link
                          key={tool.path}
                          to={tool.path}
                          className="group py-3.5 flex items-start gap-3.5 hover:bg-surface-2 rounded-xl px-2.5 -mx-2.5 transition-colors"
                        >
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition-transform group-hover:scale-105"
                            style={{
                              backgroundColor: cat.bgVar,
                              color: cat.colorVar,
                            }}
                          >
                            <Icon className="w-4.5 h-4.5" />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-sm text-text group-hover:text-primary transition-colors truncate">
                                {tool.navLabel}
                              </h4>
                              {tool.isNew && (
                                <span className="text-[9px] font-black px-1.5 py-0.2 rounded-full uppercase bg-emerald-700 text-white shadow-2xs">
                                  New
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-text-muted mt-0.5 line-clamp-1 leading-relaxed">
                              {tool.metaDescription}
                            </p>
                          </div>

                          <div className="text-text-muted group-hover:text-primary transition-transform group-hover:translate-x-1 shrink-0 self-center">
                            <ArrowRight className="w-4 h-4" />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Why use AI SEO Rank Tools section with 4 points */}
      <section className="cv-auto bg-surface border border-border rounded-2xl p-6 sm:p-10 shadow-xs space-y-6">
        <div className="max-w-2xl space-y-2">
          <span className="text-xs font-bold uppercase tracking-[0.06em] text-primary">
            Platform Benefits
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-text tracking-tight">
            Why Use {BRAND_NAME}?
          </h2>
          <p className="text-xs sm:text-sm text-text-muted">
            Engineered from the ground up to give creators, agencies, and webmasters an uncompromised competitive edge in organic search.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
          {HOME_WHY_POINTS.map((point, index) => (
            <div
              key={index}
              className="p-5 rounded-xl border border-border bg-surface-2 space-y-2"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-primary text-white font-black text-xs flex items-center justify-center shrink-0">
                  {index + 1}
                </span>
                <h3 className="font-bold text-sm sm:text-base text-text">
                  {point.title}
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-text-muted pl-8 leading-relaxed">
                {point.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Frequently Asked Questions (5 general FAQs about the suite) */}
      <section className="cv-auto bg-surface border border-border rounded-2xl p-6 sm:p-10 shadow-xs space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-primary" />
            <h2 className="text-2xl sm:text-3xl font-black text-text tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-text-muted">
            Common questions regarding our search intelligence metrics, embedding guidelines, and privacy protections.
          </p>
        </div>

        <div className="space-y-3 pt-2">
          {HOME_FAQS.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;

            return (
              <div
                key={idx}
                className="rounded-xl border border-border overflow-hidden transition-all bg-surface"
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(idx)}
                  className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-3 font-bold text-xs sm:text-sm text-text hover:text-primary transition-colors cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-text-muted transition-transform shrink-0 ${
                      isOpen ? 'rotate-180 text-primary' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="p-4 pt-0 sm:p-5 sm:pt-0 text-xs sm:text-sm text-text-muted leading-relaxed border-t border-border space-y-2">
                    <p className="pt-3">{faq.answer}</p>
                    {faq.link && (
                      <p>
                        <Link
                          to={faq.link.path}
                          className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
                        >
                          <span>{faq.link.label}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
      </>
      )}
    </div>
  );
};
