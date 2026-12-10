import React, { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, BookOpen, Layers, Search, Sparkles, X } from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_HUBS,
  CATEGORY_TOOL_MAP,
  getCategoryHubByPath,
  getPageConfig,
} from '../seo/pages';
import { NotFoundPage } from './NotFoundPage';

export const CategoryPage: React.FC = () => {
  const location = useLocation();
  const [filterQuery, setFilterQuery] = useState('');

  const pageConfig = getPageConfig(location.pathname);
  const hub = getCategoryHubByPath(location.pathname);

  const groupedTools = useMemo(() => {
    if (!hub) return [];
    const q = filterQuery.trim().toLowerCase();
    return hub.toolCategories
      .map((catKey) => {
        const catInfo = CATEGORIES[catKey];
        const tools = (CATEGORY_TOOL_MAP[catKey] || []).filter((t) => {
          if (!q) return true;
          return (
            t.navLabel.toLowerCase().includes(q) ||
            t.h1.toLowerCase().includes(q) ||
            t.metaDescription.toLowerCase().includes(q) ||
            t.path.toLowerCase().includes(q)
          );
        });
        return { catKey, catInfo, tools };
      })
      .filter((g) => g.tools.length > 0);
  }, [hub, filterQuery]);

  const totalHubTools = useMemo(() => {
    if (!hub) return 0;
    return hub.toolCategories.reduce(
      (sum, catKey) => sum + (CATEGORY_TOOL_MAP[catKey]?.length || 0),
      0
    );
  }, [hub]);

  if (!hub || !pageConfig) {
    return <NotFoundPage />;
  }

  return (
    <div className="space-y-8 py-2">
      {/* Category Hero */}
      <section className="bg-surface border border-border rounded-2xl p-6 sm:p-8 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-surface-2 border border-border text-xs font-extrabold uppercase tracking-wider text-text">
            <Layers className="w-3.5 h-3.5 text-primary" />
            <span>{hub.name} Directory</span>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-surface-2 border border-border text-text-muted">
            {totalHubTools} Free Browser &amp; AI Tools
          </span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-text">
          {pageConfig.h1}
        </h1>
        <p className="text-sm sm:text-base text-text-muted max-w-3xl leading-relaxed">
          {pageConfig.intro}
        </p>

        {/* Filter Within Category */}
        <div className="pt-2 max-w-xl relative">
          <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-[calc(50%+4px)] -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder={`Filter ${hub.name.toLowerCase()} by name or keyword...`}
            aria-label={`Filter ${hub.name}`}
            className="w-full pl-10 pr-10 py-2.5 rounded-xl border text-sm"
          />
          {filterQuery && (
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              aria-label="Clear filter"
              className="absolute right-3 top-[calc(50%+4px)] -translate-y-1/2 text-text-muted hover:text-text cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>

      {/* Tool Groups */}
      {groupedTools.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-text-muted">
            No tools matched &ldquo;{filterQuery}&rdquo; in {hub.name}.
          </p>
          <button
            type="button"
            onClick={() => setFilterQuery('')}
            className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold cursor-pointer"
          >
            Show All {totalHubTools} Tools
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedTools.map(({ catKey, catInfo, tools }) => (
            <section key={catKey} className="space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <h2 className="text-lg sm:text-xl font-black text-text flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                    style={{ backgroundColor: catInfo.colorVar }}
                  />
                  <span>{catInfo.name}</span>
                </h2>
                <span className="text-xs font-semibold text-text-muted">
                  {tools.length} {tools.length === 1 ? 'Tool' : 'Tools'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {tools.map((tool) => {
                  const Icon = tool.icon || Sparkles;
                  return (
                    <Link
                      key={tool.path}
                      to={tool.path}
                      className="group bg-surface border border-border hover:border-primary rounded-2xl p-5 shadow-xs transition-all flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
                            style={{
                              backgroundColor: catInfo.bgVar,
                              color: catInfo.colorVar,
                            }}
                          >
                            <Icon className="w-5 h-5" />
                          </div>
                          {tool.isNew && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-md uppercase bg-emerald-700 text-white">
                              New
                            </span>
                          )}
                        </div>

                        <h3 className="text-base font-extrabold text-text group-hover:text-primary transition-colors">
                          {tool.navLabel}
                        </h3>
                        <p className="text-xs text-text-muted leading-relaxed line-clamp-3">
                          {tool.metaDescription}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-border text-xs font-bold text-primary">
                        <span>Open Tool</span>
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Explore Other Category Hubs */}
      <section className="bg-surface border border-border rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-black text-text">
            Browse Other Tool Categories
          </h2>
          <Link
            to="/guides"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Read SEO &amp; Marketing Guides</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {CATEGORY_HUBS.filter((h) => h.path !== hub.path).map((other) => {
            const count = other.toolCategories.reduce(
              (sum, ck) => sum + (CATEGORY_TOOL_MAP[ck]?.length || 0),
              0
            );
            return (
              <Link
                key={other.path}
                to={other.path}
                className="p-4 rounded-xl bg-surface-2 hover:bg-border/60 border border-border transition-colors flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-text">{other.name}</div>
                  <div className="text-xs text-text-muted truncate">{count} Free Tools</div>
                </div>
                <ArrowRight className="w-4 h-4 text-text-muted shrink-0" />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};
