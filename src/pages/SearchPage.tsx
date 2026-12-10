import React, { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen, FolderKanban, Search, Wrench } from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_HUBS,
  SCHEMA_SUBPAGE_ROUTES,
  TOOL_ROUTES,
} from '../seo/pages';
import { getAllGuidesBrowser } from '../guides/loadGuidesBrowser';
import { BRAND_NAME } from '../config';

interface SearchResultItem {
  kind: 'tool' | 'category' | 'guide';
  path: string;
  title: string;
  subtitle: string;
  badge: string;
  searchBlob: string;
}

export const SearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';

  const allItems: SearchResultItem[] = useMemo(() => {
    const hubEntries: SearchResultItem[] = CATEGORY_HUBS.map((h) => ({
      kind: 'category',
      path: h.path,
      title: h.name,
      subtitle: h.description,
      badge: 'Category Hub',
      searchBlob: `${h.name} ${h.description} ${h.path}`.toLowerCase(),
    }));

    const toolEntries: SearchResultItem[] = [...TOOL_ROUTES, ...SCHEMA_SUBPAGE_ROUTES].map((t) => {
      const catName = t.toolCategory ? CATEGORIES[t.toolCategory]?.name || 'Tool' : 'Tool';
      return {
        kind: 'tool',
        path: t.path,
        title: t.navLabel,
        subtitle: t.metaDescription,
        badge: catName,
        searchBlob: `${t.navLabel} ${t.h1} ${t.metaDescription} ${t.intro} ${catName} ${t.path}`.toLowerCase(),
      };
    });

    const guideEntries: SearchResultItem[] = getAllGuidesBrowser().map((g) => ({
      kind: 'guide',
      path: `/guides/${g.slug}`,
      title: g.title,
      subtitle: g.description,
      badge: `Guide · ${g.category}`,
      searchBlob: `${g.title} ${g.description} ${g.category} ${g.slug}`.toLowerCase(),
    }));

    return [...hubEntries, ...toolEntries, ...guideEntries];
  }, []);

  const filteredItems = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return allItems;
    }

    const terms = trimmed.split(/\s+/).filter(Boolean);
    return allItems
      .filter((entry) => terms.every((term) => entry.searchBlob.includes(term)))
      .sort((a, b) => {
        const aTitleMatch = a.title.toLowerCase().includes(trimmed) ? 0 : 1;
        const bTitleMatch = b.title.toLowerCase().includes(trimmed) ? 0 : 1;
        if (aTitleMatch !== bTitleMatch) return aTitleMatch - bTitleMatch;
        return a.title.localeCompare(b.title);
      });
  }, [query, allItems]);

  const handleQueryChange = (value: string) => {
    if (value) {
      setSearchParams({ q: value }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 py-4">
      <div className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xs space-y-4">
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-text">
          Search {BRAND_NAME} Utilities &amp; Guides
        </h1>
        <p className="text-text-muted text-sm sm:text-base leading-relaxed">
          Filter across all {TOOL_ROUTES.length} browser-based and AI-assisted SEO, keyword research, video, AI writing, image, PDF, and text utilities as well as step-by-step guides.
        </p>

        <form
          onSubmit={(e) => e.preventDefault()}
          className="pt-1"
          role="search"
          aria-label="Site tools and guides search"
        >
          <label htmlFor="site-search-input" className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5">
            Search Keyword, Feature, or File Format
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="site-search-input"
              type="search"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="Search tools like keyword research, merge pdf, meta tags, or image compressor..."
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-input-border bg-input-bg text-input-text rounded-xl focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            />
          </div>
        </form>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-text">
            {query.trim()
              ? `${filteredItems.length} result${filteredItems.length === 1 ? '' : 's'} for "${query.trim()}"`
              : `All Categories, Tools & Guides (${filteredItems.length})`}
          </h2>
          {query.trim() && (
            <button
              type="button"
              onClick={() => handleQueryChange('')}
              className="text-xs font-bold text-primary hover:underline cursor-pointer"
            >
              Clear Search
            </button>
          )}
        </div>

        {filteredItems.length === 0 ? (
          <div className="bg-surface rounded-2xl border border-border p-8 text-center space-y-2">
            <p className="text-sm font-bold text-text">No matching tools or guides found</p>
            <p className="text-xs text-text-muted">
              Try searching a broader term like &ldquo;seo&rdquo;, &ldquo;schema&rdquo;, &ldquo;pdf&rdquo;, &ldquo;image&rdquo;, or &ldquo;youtube&rdquo;.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredItems.map((item) => {
              const Icon =
                item.kind === 'category'
                  ? FolderKanban
                  : item.kind === 'guide'
                    ? BookOpen
                    : Wrench;
              return (
                <Link
                  key={`${item.kind}-${item.path}`}
                  to={item.path}
                  className="bg-surface rounded-xl border border-border p-4 hover:border-primary hover:bg-surface-2 transition-all flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded bg-surface-2 border border-border text-text-muted">
                        <Icon className="w-3.5 h-3.5 text-primary" />
                        <span>{item.badge}</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-text-muted shrink-0" />
                    </div>
                    <h3 className="text-sm font-extrabold text-text leading-snug">{item.title}</h3>
                    <p className="text-xs text-text-muted line-clamp-2 leading-relaxed">{item.subtitle}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
