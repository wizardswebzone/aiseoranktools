import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, FolderKanban, Search, Wrench, X } from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_HUBS,
  SCHEMA_SUBPAGE_ROUTES,
  TOOL_ROUTES,
} from '../seo/pages';
import { getAllGuidesBrowser } from '../guides/loadGuidesBrowser';

interface SearchEntry {
  kind: 'tool' | 'category' | 'guide';
  path: string;
  title: string;
  subtitle: string;
  badge: string;
  searchBlob: string;
}

interface CommandSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandSearchModal: React.FC<CommandSearchModalProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const allEntries: SearchEntry[] = useMemo(() => {
    const hubEntries: SearchEntry[] = CATEGORY_HUBS.map((h) => ({
      kind: 'category',
      path: h.path,
      title: h.name,
      subtitle: h.description,
      badge: 'Category Hub',
      searchBlob: `${h.name} ${h.description} ${h.path}`.toLowerCase(),
    }));

    const toolEntries: SearchEntry[] = [...TOOL_ROUTES, ...SCHEMA_SUBPAGE_ROUTES].map((t) => {
      const catName = t.toolCategory ? CATEGORIES[t.toolCategory]?.name || 'Tool' : 'Tool';
      return {
        kind: 'tool',
        path: t.path,
        title: t.navLabel,
        subtitle: t.metaDescription,
        badge: catName,
        searchBlob: `${t.navLabel} ${t.h1} ${t.metaDescription} ${catName} ${t.path}`.toLowerCase(),
      };
    });

    const guideEntries: SearchEntry[] = getAllGuidesBrowser().map((g) => ({
      kind: 'guide',
      path: `/guides/${g.slug}`,
      title: g.title,
      subtitle: g.description,
      badge: `Guide · ${g.category}`,
      searchBlob: `${g.title} ${g.description} ${g.category} ${g.slug}`.toLowerCase(),
    }));

    return [...hubEntries, ...toolEntries, ...guideEntries];
  }, []);

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      // Show top quick hubs + popular tools initially
      return [
        ...allEntries.filter((e) => e.kind === 'category'),
        ...allEntries.filter((e) => e.kind === 'tool').slice(0, 8),
        ...allEntries.filter((e) => e.kind === 'guide').slice(0, 4),
      ];
    }

    const terms = trimmed.split(/\s+/).filter(Boolean);
    return allEntries
      .filter((entry) => terms.every((term) => entry.searchBlob.includes(term)))
      .sort((a, b) => {
        const aTitleMatch = a.title.toLowerCase().includes(trimmed) ? 0 : 1;
        const bTitleMatch = b.title.toLowerCase().includes(trimmed) ? 0 : 1;
        if (aTitleMatch !== bTitleMatch) return aTitleMatch - bTitleMatch;
        return a.title.localeCompare(b.title);
      })
      .slice(0, 24);
  }, [query, allEntries]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      const timer = setTimeout(() => inputRef.current?.focus(), 10);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const activeEl = listRef.current.querySelector(`[data-search-idx="${activeIndex}"]`) as HTMLElement | null;
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, isOpen]);

  if (!isOpen) return null;

  const handleSelect = (path: string) => {
    navigate(path);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev + 1) % results.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
      }
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      handleSelect(results[activeIndex].path);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-20 px-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Global tool and guide search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border bg-input-bg focus-within:ring-2 focus-within:ring-input-border-focus focus-within:ring-inset">
          <Search className="w-5 h-5 text-text-muted shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${TOOL_ROUTES.length} SEO, Video, AI Writing, Image, PDF & Text tools or guides...`}
            aria-label="Search tools, categories, and guides"
            className="flex-1 bg-transparent border-0 text-sm sm:text-base text-input-text focus:outline-none focus:ring-0"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search query"
              className="p-1 rounded-lg text-text-muted hover:text-text cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-1 rounded-lg border border-border bg-surface-2 text-[11px] font-bold text-text-muted hover:text-text cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Results List */}
        <div ref={listRef} className="overflow-y-auto p-2.5 space-y-1 flex-1">
          {results.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-1.5">
              <p className="text-sm font-bold text-text">No matching tools or guides found</p>
              <p className="text-xs text-text-muted">
                Try keywords like &ldquo;compress&rdquo;, &ldquo;pdf&rdquo;, &ldquo;youtube&rdquo;, &ldquo;meta&rdquo;, or &ldquo;diff&rdquo;.
              </p>
            </div>
          ) : (
            results.map((item, idx) => {
              const isSelected = idx === activeIndex;
              const KindIcon =
                item.kind === 'category'
                  ? FolderKanban
                  : item.kind === 'guide'
                    ? BookOpen
                    : Wrench;

              return (
                <button
                  key={`${item.kind}-${item.path}`}
                  type="button"
                  data-search-idx={idx}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelect(item.path)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-surface-2 border-primary text-text'
                      : 'bg-transparent border-transparent hover:bg-surface-2 text-text'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-surface-2 border border-border flex items-center justify-center shrink-0 mt-0.5 text-primary">
                      <KindIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-text truncate">{item.title}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-surface-2 border border-border text-text-muted shrink-0">
                          {item.badge}
                        </span>
                      </div>
                      <p className="text-xs text-text-muted line-clamp-1 mt-0.5">{item.subtitle}</p>
                    </div>
                  </div>

                  <ArrowRight className="w-4 h-4 text-text-muted shrink-0" />
                </button>
              );
            })
          )}
        </div>

        {/* Keyboard Navigation Footer */}
        <div className="px-4 py-2.5 border-t border-border bg-surface-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-text-muted">
          <span>
            Use <strong className="text-text">&uarr; / &darr;</strong> to navigate &middot;{' '}
            <strong className="text-text">Enter</strong> to open
          </span>
          <span>
            Shortcut: <strong className="text-text">Ctrl+K</strong> / <strong className="text-text">&#8984;K</strong>
          </span>
        </div>
      </div>
    </div>
  );
};
