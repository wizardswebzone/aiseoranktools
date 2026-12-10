import React, { startTransition, useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Share2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Sun,
  Moon,
  Menu,
  X,
  Search,
  Sparkles,
  Compass,
  Monitor,
  Image as ImageIcon,
  ClipboardCheck,
  ListTree,
  Braces,
  FileCode,
} from 'lucide-react';
import { HeaderConfig } from '../types';
import {
  CATEGORIES,
  CATEGORY_HUBS,
  CATEGORY_TOOL_MAP,
  TOOL_CATEGORIES_ORDER,
  TOOL_ROUTES,
  getHubPathForToolCategory,
} from '../seo/pages';
import { BRAND_NAME } from '../config';

interface NavbarProps {
  headerConfig: HeaderConfig;
  onOpenSearch?: () => void;
}

const CATEGORY_STYLES = {
  research: {
    name: 'Research',
    iconBg: 'bg-blue-500/15 text-blue-600 dark:bg-blue-400/20 dark:text-blue-400 border border-blue-200/80 dark:border-blue-800/60',
    dot: 'bg-blue-600 dark:bg-blue-400',
    activeBadge: 'bg-blue-600 text-white shadow-xs',
    textTag: 'text-blue-600 dark:text-blue-400',
  },
  onpage: {
    name: 'On-Page',
    iconBg: 'bg-purple-500/15 text-purple-600 dark:bg-purple-400/20 dark:text-purple-400 border border-purple-200/80 dark:border-purple-800/60',
    dot: 'bg-purple-600 dark:bg-purple-400',
    activeBadge: 'bg-purple-600 text-white shadow-xs',
    textTag: 'text-purple-600 dark:text-purple-400',
  },
  content: {
    name: 'Content',
    iconBg: 'bg-amber-500/15 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60',
    dot: 'bg-amber-700 dark:bg-amber-400',
    activeBadge: 'bg-amber-700 text-white shadow-xs',
    textTag: 'text-amber-700 dark:text-amber-400',
  },
  video: {
    name: 'Video',
    iconBg: 'bg-[#FFE4E6] text-[#E11D48] dark:bg-[rgba(244,63,94,0.15)] dark:text-[#FB7185] border border-rose-200/80 dark:border-rose-800/60',
    dot: 'bg-[#E11D48] dark:bg-[#FB7185]',
    activeBadge: 'bg-[#E11D48] text-white shadow-xs',
    textTag: 'text-[#BE123C] dark:text-[#FB7185]',
  },
  technical: {
    name: 'Technical',
    iconBg: 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60',
    dot: 'bg-emerald-700 dark:bg-emerald-400',
    activeBadge: 'bg-emerald-700 text-white shadow-xs',
    textTag: 'text-emerald-700 dark:text-emerald-400',
  },
  image: {
    name: 'Image',
    iconBg: 'bg-[#FCE7F3] text-[#DB2777] dark:bg-[rgba(236,72,153,0.15)] dark:text-[#F472B6] border border-pink-200/80 dark:border-pink-800/60',
    dot: 'bg-[#DB2777] dark:bg-[#F472B6]',
    activeBadge: 'bg-[#DB2777] text-white shadow-xs',
    textTag: 'text-[#BE185D] dark:text-[#F472B6]',
  },
  pdf: {
    name: 'PDF',
    iconBg: 'bg-[#FEE2E2] text-[#DC2626] dark:bg-[rgba(239,68,68,0.15)] dark:text-[#F87171] border border-red-200/80 dark:border-red-800/60',
    dot: 'bg-[#DC2626] dark:bg-[#F87171]',
    activeBadge: 'bg-[#DC2626] text-white shadow-xs',
    textTag: 'text-[#B91C1C] dark:text-[#F87171]',
  },
  aiwriting: {
    name: 'AI Writing',
    iconBg: 'bg-[#E0E7FF] text-[#4F46E5] dark:bg-[rgba(99,102,241,0.15)] dark:text-[#818CF8] border border-indigo-200/80 dark:border-indigo-800/60',
    dot: 'bg-[#4F46E5] dark:bg-[#818CF8]',
    activeBadge: 'bg-[#4F46E5] text-white shadow-xs',
    textTag: 'text-[#4338CA] dark:text-[#818CF8]',
  },
  text: {
    name: 'Text Tools',
    iconBg: 'bg-[#F1F5F9] text-[#475569] dark:bg-[rgba(148,163,184,0.15)] dark:text-[#94A3B8] border border-border',
    dot: 'bg-[#475569] dark:bg-[#94A3B8]',
    activeBadge: 'bg-[#475569] text-white shadow-xs',
    textTag: 'text-[#334155] dark:text-[#94A3B8]',
  },
};

export const Navbar: React.FC<NavbarProps> = React.memo(({ headerConfig, onOpenSearch }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;

  // State
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [megaHubFilter, setMegaHubFilter] = useState<string>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showAllCarousel, setShowAllCarousel] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  // Theme state
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      const attr = document.documentElement.getAttribute('data-theme');
      if (attr === 'dark' || attr === 'light') return attr;
      const saved = localStorage.getItem('theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setThemeState(next);
    try {
      localStorage.setItem('theme', next);
      document.documentElement.setAttribute('data-theme', next);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', next === 'dark' ? '#0B1120' : '#2563EB');
      }
    } catch {}
  };

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onSysChange = () => {
      try {
        if (!localStorage.getItem('theme')) {
          setThemeState(mq.matches ? 'dark' : 'light');
        }
      } catch {}
    };
    mq.addEventListener?.('change', onSysChange);
    return () => mq.removeEventListener?.('change', onSysChange);
  }, []);

  // Carousel scroll checker
  const checkScroll = useCallback(() => {
    if (carouselRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
      setCanScrollLeft(scrollLeft > 8);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 8);
    }
  }, []);

  useEffect(() => {
    window.addEventListener('resize', checkScroll, { passive: true });
    return () => {
      window.removeEventListener('resize', checkScroll);
    };
  }, [checkScroll]);

  // Expand remaining offscreen carousel items after initial paint settles or immediately on interaction
  useEffect(() => {
    if (showAllCarousel) return;
    const timer = setTimeout(() => {
      startTransition(() => setShowAllCarousel(true));
    }, 3800);
    return () => clearTimeout(timer);
  }, [showAllCarousel]);

  // Center active tool into view after all carousel items are mounted and browser is idle
  useEffect(() => {
    if (!showAllCarousel) return;
    let cancelled = false;
    const win = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const runMeasure = () => {
      if (cancelled) return;
      const container = carouselRef.current;
      if (container) {
        const activeEl = container.querySelector('[data-active="true"]') as HTMLElement | null;
        if (activeEl) {
          const cRect = container.getBoundingClientRect();
          const aRect = activeEl.getBoundingClientRect();
          if (aRect.left < cRect.left || aRect.right > cRect.right) {
            activeEl.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'center' });
          }
        }
      }
      checkScroll();
    };

    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(runMeasure, { timeout: 1000 });
      return () => {
        cancelled = true;
        win.cancelIdleCallback?.(id);
      };
    }
    const timer = setTimeout(runMeasure, 60);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [currentPath, checkScroll, showAllCarousel]);

  const scrollCarousel = (direction: 'left' | 'right') => {
    if (!showAllCarousel) {
      setShowAllCarousel(true);
    }
    if (carouselRef.current) {
      const scrollAmount = direction === 'left' ? -280 : 280;
      carouselRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
      setTimeout(checkScroll, 250);
    }
  };

  const handleCarouselClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const anchor = (e.target as HTMLElement | null)?.closest('a[data-nav-path]') as HTMLAnchorElement | null;
      const path = anchor?.getAttribute('data-nav-path');
      if (path) {
        e.preventDefault();
        navigate(path);
      }
    },
    [navigate]
  );

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Close menus on navigation
  useEffect(() => {
    setDropdownOpen(false);
    setMobileMenuOpen(false);
  }, [currentPath]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  // Grouped for mega menu from central route registry
  const categoriesList = TOOL_CATEGORIES_ORDER;

  // Memoize carousel pills; initially mount visible horizontal window and expand remaining offscreen pills post-idle
  const visibleCarouselRoutes = showAllCarousel ? TOOL_ROUTES : TOOL_ROUTES.slice(0, 8);
  const carouselItems = useMemo(
    () =>
      visibleCarouselRoutes.map((tool) => {
        const Icon = tool.icon || Search;
        const isActive =
          currentPath === tool.path ||
          (tool.path === '/schema-markup-generator' &&
            currentPath.startsWith('/schema-markup-generator/'));
        const catKey = tool.toolCategory || 'research';
        const style = CATEGORY_STYLES[catKey];

        return (
          <a
            key={tool.path}
            href={tool.path}
            data-nav-path={tool.path}
            data-active={isActive ? 'true' : 'false'}
            className={`group flex items-center gap-2 px-3 py-1.5 rounded-full text-xs transition-all shrink-0 whitespace-nowrap cursor-pointer ${
              isActive
                ? 'bg-surface border-2 border-primary shadow-xs ring-2 ring-primary/20'
                : 'bg-surface hover:bg-bg border border-border shadow-2xs'
            }`}
          >
            {/* Bright Vibrant Icon Badge */}
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 ${style.iconBg}`}
            >
              <Icon className="w-3.5 h-3.5" />
            </div>

            {/* Tool Label with crisp typography */}
            <span
              className={`font-bold transition-colors ${
                isActive ? 'text-primary font-extrabold' : 'text-text group-hover:text-primary'
              }`}
            >
              {tool.navLabel}
            </span>

            {/* New badge */}
            {tool.isNew && (
              <span className="text-[9px] font-black px-1.5 py-0.2 rounded-full uppercase bg-emerald-700 text-white shadow-2xs">
                New
              </span>
            )}
          </a>
        );
      }),
    [currentPath, visibleCarouselRoutes]
  );

  return (
    <header className="sticky top-0 z-40 bg-surface border-b border-border shadow-xs">
      {/* 1. Main Top Navigation Row (higher z-index so dropdown always paints over carousel row) */}
      <div className="relative z-30 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Logo & Brand Identity */}
          <Link to="/" className="flex items-center shrink-0 group min-w-0">
            <img
              src="/logo-light.svg"
              alt={headerConfig.brandName || BRAND_NAME}
              width={740}
              height={128}
              className="brand-logo-light h-7 sm:h-9 w-auto max-w-[185px] sm:max-w-none object-contain"
            />
            <img
              src="/logo-dark.svg"
              alt={headerConfig.brandName || BRAND_NAME}
              width={740}
              height={128}
              className="brand-logo-dark h-7 sm:h-9 w-auto max-w-[185px] sm:max-w-none object-contain"
            />
          </Link>

          {/* Right Controls: Desktop Nav + Theme Toggle + Mobile Menu Button */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Desktop Navigation Links */}
            <div className="hidden lg:flex items-center gap-1.5">
              {/* All Tools Mega Menu Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    dropdownOpen
                      ? 'bg-primary text-white shadow-xs border border-primary'
                      : 'text-text hover:text-primary hover:bg-surface-2 border border-border'
                  }`}
                  aria-expanded={dropdownOpen}
                  aria-haspopup="true"
                >
                  <span>All Tools</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Mega Menu Dropdown Panel */}
                {dropdownOpen && (
                  <>
                    {/* Click-away backdrop overlay */}
                    <div
                      className="fixed inset-0 z-40 bg-black/30 dark:bg-black/60"
                      onClick={() => setDropdownOpen(false)}
                      aria-hidden="true"
                    />

                    <div className="absolute right-0 top-full mt-2.5 w-[920px] max-w-[calc(100vw-2rem)] max-h-[82vh] overflow-y-auto bg-surface rounded-2xl shadow-2xl border border-border p-6 z-50">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 mb-4 border-b border-border">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-primary" />
                          <span className="text-xs font-black text-text uppercase tracking-wider">
                            All Search, AI Writing, Video, Image, PDF &amp; Text Tools
                          </span>
                        </div>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary text-white shadow-2xs">
                          {TOOL_ROUTES.length} Free Utilities
                        </span>
                      </div>

                      {/* Category Hubs & Quick Filter Bar */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-border">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setMegaHubFilter('all')}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                              megaHubFilter === 'all'
                                ? 'bg-primary text-white'
                                : 'bg-surface-2 text-text hover:bg-border'
                            }`}
                          >
                            All Groups
                          </button>
                          {CATEGORY_HUBS.map((hub) => (
                            <button
                              key={hub.path}
                              type="button"
                              onClick={() => setMegaHubFilter(hub.path)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                megaHubFilter === hub.path
                                  ? 'bg-primary text-white'
                                  : 'bg-surface-2 text-text hover:bg-border'
                              }`}
                            >
                              {hub.name}
                            </button>
                          ))}
                        </div>
                        {megaHubFilter !== 'all' && (
                          <Link
                            to={megaHubFilter}
                            onClick={() => setDropdownOpen(false)}
                            className="text-xs font-bold text-primary hover:underline"
                          >
                            Open {CATEGORY_HUBS.find((h) => h.path === megaHubFilter)?.name} Hub &rarr;
                          </Link>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-x-5 gap-y-5">
                        {categoriesList
                          .filter((catKey) => {
                            if (megaHubFilter === 'all') return true;
                            const hub = CATEGORY_HUBS.find((h) => h.path === megaHubFilter);
                            return hub ? hub.toolCategories.includes(catKey) : true;
                          })
                          .map((catKey) => {
                          const style = CATEGORY_STYLES[catKey];
                          const catInfo = CATEGORIES[catKey];
                          const catTools = CATEGORY_TOOL_MAP[catKey] || [];
                          const hubPath = getHubPathForToolCategory(catKey);

                          return (
                            <div key={catKey} className="space-y-2">
                              <div className="flex items-center justify-between px-2">
                                <Link
                                  to={hubPath}
                                  onClick={() => setDropdownOpen(false)}
                                  className={`flex items-center gap-1.5 text-xs font-black uppercase tracking-wider hover:underline ${style.textTag}`}
                                >
                                  <span className={`w-2 h-2 rounded-full ${style.dot}`}></span>
                                  <span>{catInfo.name}</span>
                                </Link>
                                <span className="text-[10px] font-bold text-text-muted">
                                  {catTools.length}
                                </span>
                              </div>

                              <div className="space-y-1">
                                {catTools.map((tool) => {
                                  const Icon = tool.icon || Search;
                                  const isActive =
                                    currentPath === tool.path ||
                                    (tool.path === '/schema-markup-generator' &&
                                      currentPath.startsWith('/schema-markup-generator/'));

                                  return (
                                    <Link
                                      key={tool.path}
                                      to={tool.path}
                                      onClick={() => setDropdownOpen(false)}
                                      className={`flex items-start gap-2.5 p-2 rounded-xl text-xs transition-colors group ${
                                        isActive
                                          ? 'bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 font-bold'
                                          : 'text-text hover:bg-surface-2 border border-transparent font-medium'
                                      }`}
                                    >
                                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${style.iconBg}`}>
                                        <Icon className="w-3.5 h-3.5" />
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5">
                                          <span className="truncate font-bold text-text group-hover:text-primary">
                                            {tool.navLabel}
                                          </span>
                                          {tool.isNew && (
                                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase bg-emerald-700 text-white shadow-2xs shrink-0">
                                              New
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-[11px] text-text-muted line-clamp-1 leading-snug mt-0.5">
                                          {tool.metaDescription}
                                        </p>
                                      </div>
                                    </Link>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Guides */}
              <Link
                to="/guides"
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-text hover:text-primary hover:bg-surface-2 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5 text-text-muted" />
                <span>Guides</span>
              </Link>

              {/* Desktop Global Search Trigger (Ctrl+K) */}
              {onOpenSearch && (
                <button
                  type="button"
                  onClick={onOpenSearch}
                  aria-label="Search tools and guides (Ctrl+K)"
                  className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-surface-2 hover:bg-border text-xs font-bold text-text transition-colors cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5 text-text-muted" />
                  <span>Search</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-surface border border-border text-[10px] font-mono text-text-muted">
                    Ctrl+K
                  </kbd>
                </button>
              )}

              {/* Embed Tools */}
              <Link
                to="/embed-tools"
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-primary hover:bg-primary-hover rounded-xl transition-colors shadow-xs"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Embed Tools</span>
              </Link>
            </div>

            {/* Mobile Search Icon */}
            {onOpenSearch && (
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label="Search tools and guides"
                className="w-9 h-9 rounded-xl border border-border bg-surface hover:bg-surface-2 text-text flex lg:hidden items-center justify-center transition-colors cursor-pointer shadow-2xs"
              >
                <Search className="w-4 h-4" />
              </button>
            )}

            {/* Dark / Light Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-9 h-9 rounded-xl border border-border bg-surface hover:bg-surface-2 text-text flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-text" />
              )}
            </button>

            {/* Mobile Menu Hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="w-9 h-9 rounded-xl border border-border bg-surface hover:bg-surface-2 text-text flex lg:hidden items-center justify-center transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* 2. Interactive Tools Carousel Header Bar (lower z-index than top nav dropdown) */}
      <div className="relative z-10 border-t border-border bg-surface-2">
        <div className="max-w-7xl mx-auto px-2 sm:px-4 flex items-center relative">
          {/* Left Carousel Scroll Arrow */}
          <button
            type="button"
            onClick={() => scrollCarousel('left')}
            disabled={!canScrollLeft}
            aria-label="Scroll tools left"
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-border bg-surface text-text hover:text-primary shadow-xs flex items-center justify-center shrink-0 z-10 transition-all cursor-pointer ${
              canScrollLeft ? 'opacity-100 hover:scale-105' : 'opacity-30 cursor-not-allowed'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Left subtle gradient fade mask */}
          {canScrollLeft && (
            <div className="absolute left-9 sm:left-12 top-0 bottom-0 w-6 bg-gradient-to-r from-surface-2 to-transparent pointer-events-none z-10" />
          )}

          {/* Carousel Track with all tools */}
          <div
            ref={carouselRef}
            onClick={handleCarouselClick}
            onScroll={() => {
              if (!showAllCarousel) setShowAllCarousel(true);
              checkScroll();
            }}
            onPointerEnter={() => {
              if (!showAllCarousel) setShowAllCarousel(true);
            }}
            onTouchStart={() => {
              if (!showAllCarousel) setShowAllCarousel(true);
            }}
            onFocusCapture={() => {
              if (!showAllCarousel) setShowAllCarousel(true);
            }}
            className="flex-1 overflow-x-auto scroll-smooth no-scrollbar flex items-center gap-2 py-2 px-2"
          >
            {carouselItems}
          </div>

          {/* Right subtle gradient fade mask */}
          {canScrollRight && (
            <div className="absolute right-9 sm:right-12 top-0 bottom-0 w-6 bg-gradient-to-l from-surface-2 to-transparent pointer-events-none z-10" />
          )}

          {/* Right Carousel Scroll Arrow */}
          <button
            type="button"
            onClick={() => scrollCarousel('right')}
            disabled={!canScrollRight}
            aria-label="Scroll tools right"
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-border bg-surface text-text hover:text-primary shadow-xs flex items-center justify-center shrink-0 z-10 transition-all cursor-pointer ${
              canScrollRight ? 'opacity-100 hover:scale-105' : 'opacity-30 cursor-not-allowed'
            }`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3. Mobile Slide-In Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 top-16 z-50 bg-black/60 flex lg:hidden">
          <div className="bg-surface w-full max-w-sm h-full shadow-2xl border-r border-border p-5 overflow-y-auto space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <span className="text-xs font-black uppercase tracking-wider text-text">
                SEO Tools Navigation
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-text-muted hover:text-text hover:bg-surface-2 cursor-pointer"
                aria-label="Close mobile menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Category Hubs Quick Links in Mobile Drawer */}
            <div className="space-y-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-text-muted block">
                Category Hubs
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {CATEGORY_HUBS.map((hub) => (
                  <Link
                    key={hub.path}
                    to={hub.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-2.5 py-1.5 rounded-lg bg-surface-2 text-xs font-bold text-text hover:text-primary truncate"
                  >
                    {hub.name}
                  </Link>
                ))}
              </div>
            </div>

            {/* Grouped Categories */}
            <div className="space-y-5">
              {categoriesList.map((catKey) => {
                const style = CATEGORY_STYLES[catKey];
                const catInfo = CATEGORIES[catKey];
                const catTools = CATEGORY_TOOL_MAP[catKey] || [];

                return (
                  <div key={catKey} className="space-y-2">
                    <span className={`text-xs font-black uppercase tracking-[0.06em] block ${style.textTag}`}>
                      {catInfo.name}
                    </span>

                    <div className="space-y-1 pl-1">
                      {catTools.map((tool) => {
                        const Icon = tool.icon || Search;
                        const isActive =
                          currentPath === tool.path ||
                          (tool.path === '/schema-markup-generator' &&
                            currentPath.startsWith('/schema-markup-generator/'));

                        return (
                          <Link
                            key={tool.path}
                            to={tool.path}
                            onClick={() => setMobileMenuOpen(false)}
                            className={`flex items-center justify-between p-2 rounded-xl text-xs font-semibold transition-colors ${
                              isActive
                                ? 'bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold border border-blue-200 dark:border-blue-800'
                                : 'text-text hover:bg-surface-2 border border-transparent'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${style.iconBg}`}>
                                <Icon className="w-3.5 h-3.5" />
                              </div>
                              <span className="truncate">{tool.navLabel}</span>
                            </div>
                            {tool.isNew && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase bg-emerald-700 text-white shrink-0">
                                New
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Links at Bottom */}
            <div className="pt-4 border-t border-border space-y-2">
              <Link
                to="/guides"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 p-2.5 rounded-xl text-xs font-bold text-text hover:bg-surface-2"
              >
                <BookOpen className="w-4 h-4 text-text-muted" />
                <span>Guides &amp; Tutorials</span>
              </Link>
              <Link
                to="/embed-tools"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 p-2.5 rounded-xl text-xs font-bold text-white bg-primary hover:bg-primary-hover shadow-xs"
              >
                <Share2 className="w-4 h-4" />
                <span>Embed Tools</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
});
