import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronRight,
  Clock,
  HelpCircle,
  ListTree,
  UserCheck,
  Wrench,
} from 'lucide-react';
import {
  getGuideBySlugBrowser,
  getRelatedGuidesBrowser,
} from '../guides/loadGuidesBrowser';
import { SEO_PAGES } from '../seo/pages';
import { NotFoundPage } from './NotFoundPage';
import { shouldShowServiceBoxForGuide } from '../config/services';
import { ServiceCtaBox } from '../components/ServiceCtaBox';
import { AdSlot } from '../components/AdSlot';

export const GuideArticlePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const proseRef = useRef<HTMLDivElement>(null);

  const guide = useMemo(() => (slug ? getGuideBySlugBrowser(slug) : undefined), [slug]);
  const relatedGuides = useMemo(
    () => (guide ? getRelatedGuidesBrowser(guide.slug, 3) : []),
    [guide]
  );

  useEffect(() => {
    const container = proseRef.current;
    if (!container) return;
    container.querySelectorAll('pre, table').forEach((el) => {
      if (!el.hasAttribute('tabindex')) {
        el.setAttribute('tabindex', '0');
      }
    });
  }, [guide?.slug]);

  if (!guide) {
    return <NotFoundPage />;
  }

  const relatedTool = SEO_PAGES[guide.relatedTool];
  const toolLabel = relatedTool?.navLabel || 'SEO Tool';
  const toolDescription =
    relatedTool?.metaDescription ||
    'Open our free browser-based SEO utility to apply these guidelines right away.';

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-4">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-text-muted"
      >
        <Link to="/" className="hover:text-primary transition-colors">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-text-muted" />
        <Link
          to="/guides"
          className="hover:text-primary transition-colors"
        >
          Guides
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-text-muted" />
        <span className="text-text truncate">{guide.title}</span>
      </nav>

      {/* Main Article Container */}
      <article className="bg-surface rounded-2xl border border-border p-6 sm:p-10 shadow-xs space-y-8">
        {/* Article Header */}
        <header className="space-y-4 pb-6 border-b border-border">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 text-xs font-extrabold uppercase tracking-wider border border-blue-200/70 dark:border-blue-800">
              <BookOpen className="w-3.5 h-3.5" />
              <span>{guide.category}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-text-muted">
              <Clock className="w-3.5 h-3.5 text-text-muted" />
              <span>
                {guide.readingTimeMinutes} min read ({guide.wordCount.toLocaleString()} words)
              </span>
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-text leading-tight">
            {guide.title}
          </h1>

          <p className="text-base sm:text-lg text-text-muted leading-relaxed">
            {guide.description}
          </p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-text-muted pt-1">
            <span>
              By{' '}
              <Link
                to="/about"
                className="font-bold text-primary hover:underline"
              >
                {guide.author}
              </Link>
            </span>
            <span aria-hidden="true" className="text-text-muted">
              •
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                Published <time dateTime={guide.date}>{guide.date}</time>
              </span>
            </span>
            <span aria-hidden="true" className="text-text-muted">
              •
            </span>
            <span>
              Last updated: <time dateTime={guide.updated}>{guide.updated}</time>
            </span>
          </div>
        </header>

        {/* Table of Contents */}
        {guide.toc.length > 0 && (
          <nav
            aria-label="Table of Contents"
            className="rounded-xl border border-border bg-surface-2 p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-text">
              <ListTree className="w-4 h-4 text-primary" />
              <span>Table of Contents</span>
            </div>
            <ul className="space-y-1.5 text-sm">
              {guide.toc.map((item) => (
                <li
                  key={item.id}
                  className={item.level === 3 ? 'pl-4 text-xs sm:text-sm' : 'font-semibold'}
                >
                  <a
                    href={`#${item.id}`}
                    className="text-text-muted hover:text-primary transition-colors leading-snug inline-block py-0.5"
                  >
                    {item.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {/* Guide Article Body (clean deterministic HTML) */}
        <div
          ref={proseRef}
          className="guide-prose text-text text-sm sm:text-base leading-relaxed space-y-4
            [&_h2]:text-xl sm:[&_h2]:text-2xl [&_h2]:font-black [&_h2]:text-text [&_h2]:tracking-tight [&_h2]:pt-6 [&_h2]:pb-1 [&_h2]:border-t [&_h2]:border-border [&_h2]:scroll-mt-24
            [&_h3]:text-lg [&_h3]:font-extrabold [&_h3]:text-text [&_h3]:pt-3 [&_h3]:scroll-mt-24
            [&_h4]:text-base [&_h4]:font-bold [&_h4]:text-text [&_h4]:pt-2
            [&_p]:leading-7
            [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2
            [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2
            [&_li]:leading-7
            [&_strong]:font-bold [&_strong]:text-text
            [&_a]:text-blue-600 dark:[&_a]:text-blue-400 [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:text-blue-700 dark:hover:[&_a]:text-blue-300
            [&_code]:font-mono [&_code]:text-[0.85em] [&_code]:bg-surface-2 [&_code]:text-text [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded
            [&_pre]:bg-code-bg [&_pre]:text-code-text [&_pre]:p-4 [&_pre]:rounded-xl [&_pre]:overflow-x-auto [&_pre]:border [&_pre]:border-code-border [&_pre]:my-4
            [&_pre_code]:bg-transparent [&_pre_code]:text-code-text [&_pre_code]:p-0 [&_pre_code]:text-xs sm:[&_pre_code]:text-sm
            [&_blockquote]:border-l-4 [&_blockquote]:border-blue-500 [&_blockquote]:bg-blue-50/50 dark:[&_blockquote]:bg-blue-950/40 [&_blockquote]:px-4 [&_blockquote]:py-3 [&_blockquote]:rounded-r-xl [&_blockquote]:italic
            [&_table]:w-full [&_table]:border-collapse [&_table]:text-xs sm:[&_table]:text-sm [&_table]:my-4 [&_table]:block [&_table]:overflow-x-auto
            [&_thead]:bg-surface-2
            [&_th]:text-left [&_th]:font-extrabold [&_th]:text-text [&_th]:p-3 [&_th]:border [&_th]:border-border
            [&_td]:p-3 [&_td]:border [&_td]:border-border [&_td]:align-top"
          dangerouslySetInnerHTML={{ __html: guide.html }}
        />

        {/* Highlighted CTA Box linking to relatedTool */}
        <aside
          aria-label="Related SEO Tool Call to Action"
          className="rounded-2xl border border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50 to-indigo-50/70 dark:from-blue-950/60 dark:to-surface-2 p-6 sm:p-7 space-y-4"
        >
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary text-white text-[11px] font-extrabold uppercase tracking-wider">
            <Wrench className="w-3.5 h-3.5" />
            <span>Free Interactive Tool</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-xl font-black text-text tracking-tight">
                Try the {toolLabel}
              </h2>
              <p className="text-sm text-text-muted leading-relaxed">
                {toolDescription}
              </p>
            </div>
            <Link
              to={guide.relatedTool}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-extrabold transition-colors shadow-sm shrink-0"
            >
              <span>Open {toolLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </aside>

        {shouldShowServiceBoxForGuide(guide) && (
          <ServiceCtaBox guideSlug={guide.slug} source="guide_article" />
        )}

        <AdSlot position="in-content" pagePath={`/guides/${guide.slug}`} />

        {/* Frequently Asked Questions */}
        {guide.faqs.length > 0 && (
          <section className="space-y-4 pt-6 border-t border-border">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-primary" />
              <h2 className="text-xl sm:text-2xl font-black text-text tracking-tight">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="space-y-2.5">
              {guide.faqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={faq.question}
                    className="rounded-xl border border-border overflow-hidden bg-surface"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full text-left p-4 flex items-center justify-between gap-3 font-bold text-sm text-text hover:text-primary hover:bg-surface-2 transition-colors cursor-pointer"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-text-muted transition-transform shrink-0 ${
                          isOpen ? 'rotate-180 text-primary' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 text-sm text-text-muted leading-relaxed border-t border-border">
                        <p className="pt-3">{faq.answer}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Author Box */}
        <aside
          aria-label="About the Author"
          className="rounded-xl border border-border bg-surface-2 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-text-muted">
              <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Written &amp; Reviewed By</span>
            </div>
            <h2 className="text-base font-black text-text">
              <Link to="/about" className="hover:text-primary hover:underline">
                {guide.author}
              </Link>
            </h2>
            <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
              Independent software engineers and technical SEO practitioners focused on practical documentation and browser-based diagnostic tooling.
            </p>
          </div>
          <Link
            to="/about"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-surface text-xs font-bold text-text hover:border-primary hover:text-primary shrink-0 transition-colors"
          >
            <span>Editorial Policy</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </aside>
      </article>

      {/* Related Guides */}
      {relatedGuides.length > 0 && (
        <section
          aria-label="Related Guides"
          className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xs space-y-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-black text-text tracking-tight">
              Related SEO Guides
            </h2>
            <Link
              to="/guides"
              className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
            >
              <span>Browse all guides</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {relatedGuides.map((rel) => (
              <Link
                key={rel.slug}
                to={`/guides/${rel.slug}`}
                className="group p-4 rounded-xl border border-border hover:border-primary hover:bg-surface-2 transition-all flex flex-col justify-between space-y-3"
              >
                <div className="space-y-1.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
                    {rel.category} • {rel.readingTimeMinutes} min read
                  </span>
                  <h3 className="text-sm font-extrabold text-text group-hover:text-primary leading-snug">
                    {rel.title}
                  </h3>
                  <p className="text-xs text-text-muted line-clamp-2 leading-relaxed">
                    {rel.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-primary pt-2 border-t border-border">
                  <span>Read guide</span>
                  <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
