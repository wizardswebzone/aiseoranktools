import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Rss,
  Search,
  Wrench,
  X,
} from 'lucide-react';
import {
  filterGuidesBrowser,
  getAllGuidesBrowser,
  getGuideCategoriesBrowser,
} from '../guides/loadGuidesBrowser';
import { SEO_PAGES } from '../seo/pages';

export const GuidesPage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const allGuides = useMemo(() => getAllGuidesBrowser(), []);
  const categories = useMemo(() => getGuideCategoriesBrowser(), []);
  const filteredGuides = useMemo(
    () => filterGuidesBrowser(selectedCategory, searchQuery),
    [selectedCategory, searchQuery]
  );

  return (
    <div className="max-w-6xl mx-auto space-y-8 py-4">
      {/* Hero Header */}
      <div className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold uppercase tracking-wider border border-blue-200/60 dark:border-blue-800">
            <BookOpen className="w-3.5 h-3.5" />
            <span>SEO &amp; Content Marketing Guides</span>
          </div>

          <a
            href="/guides/rss.xml"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-xs font-bold hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors"
          >
            <Rss className="w-3.5 h-3.5" />
            <span>RSS Feed</span>
          </a>
        </div>

        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-text">
          Practical SEO Guides &amp; Technical Walkthroughs
        </h1>
        <p className="text-text-muted text-sm sm:text-base leading-relaxed max-w-3xl">
          Step-by-step field guides written by our editorial team ({allGuides.length} guides). Every guide pairs real-world examples with our free browser-based SEO utilities—no empty ranking promises.
        </p>

        {/* Search + Category Filters */}
        <div className="pt-2 space-y-4">
          <div className="relative max-w-xl">
            <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search guides by topic, keyword, robots.txt, hreflang, schema..."
              aria-label="Search SEO guides"
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-input-border bg-input-bg text-sm text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus focus:border-input-border-focus"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter guides by category">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer border ${
                    active
                      ? 'bg-primary text-white border-primary shadow-xs'
                      : 'bg-surface-2 text-text border-border hover:border-primary hover:text-primary'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs font-semibold text-text-muted px-1">
        <span>
          Showing {filteredGuides.length} of {allGuides.length} guides
          {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
          {searchQuery.trim() ? ` matching "${searchQuery.trim()}"` : ''}
        </span>
      </div>

      {/* Guides Grid */}
      {filteredGuides.length === 0 ? (
        <div className="bg-surface rounded-2xl border border-border p-10 text-center space-y-4">
          <p className="text-sm font-semibold text-text-muted">
            No guides matched your current search or category filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold cursor-pointer transition-colors"
          >
            <span>Reset Filters</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredGuides.map((guide) => {
            const relatedTool = SEO_PAGES[guide.relatedTool];
            return (
              <article
                key={guide.slug}
                className="group bg-surface rounded-2xl border border-border p-6 shadow-xs hover:border-primary transition-all flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 text-[11px] font-extrabold uppercase tracking-wider border border-blue-200/70 dark:border-blue-800">
                      {guide.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-text-muted">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{guide.readingTimeMinutes} min read</span>
                    </span>
                  </div>

                  <h2 className="text-xl font-black text-text tracking-tight leading-snug group-hover:text-primary transition-colors">
                    <Link to={`/guides/${guide.slug}`} className="focus:outline-none">
                      {guide.title}
                    </Link>
                  </h2>

                  <p className="text-sm text-text-muted leading-relaxed">
                    {guide.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-text-muted font-medium">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <time dateTime={guide.updated}>Updated {guide.updated}</time>
                    </span>
                    {relatedTool && (
                      <Link
                        to={guide.relatedTool}
                        className="inline-flex items-center gap-1 text-text-muted hover:text-primary font-semibold"
                      >
                        <Wrench className="w-3 h-3" />
                        <span>{relatedTool.navLabel}</span>
                      </Link>
                    )}
                  </div>

                  <Link
                    to={`/guides/${guide.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-primary hover:underline"
                  >
                    <span>Read guide</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
