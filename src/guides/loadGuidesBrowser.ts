import {
  filterGuides,
  getMatchedGuidesForTool,
  getRelatedGuides,
  ParsedGuide,
  parseGuideMarkdown,
  sortGuidesNewestFirst,
} from './parser';

const rawGuideModules = import.meta.glob('../content/guides/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

let cachedGuides: ParsedGuide[] | null = null;

export function getAllGuidesBrowser(): ParsedGuide[] {
  if (cachedGuides) return cachedGuides;
  const parsed = Object.entries(rawGuideModules).map(([filePath, raw]) => {
    const filename = filePath.split('/').pop() || '';
    const fallbackSlug = filename.replace(/\.md$/i, '');
    return parseGuideMarkdown(raw, fallbackSlug);
  });
  cachedGuides = sortGuidesNewestFirst(parsed);
  return cachedGuides;
}

export function getGuideBySlugBrowser(slug: string): ParsedGuide | undefined {
  const clean = slug.replace(/^\/+|\/+$/g, '');
  return getAllGuidesBrowser().find((g) => g.slug === clean);
}

export function getGuidesForToolBrowser(toolPath: string): ParsedGuide[] {
  const cleanTarget = toolPath === '/' ? '/' : `/${String(toolPath || '').replace(/^\/+|\/+$/g, '')}`;
  return getMatchedGuidesForTool(getAllGuidesBrowser(), cleanTarget, 2);
}

export function getGuideCategoriesBrowser(): string[] {
  const seen = new Set<string>();
  for (const g of getAllGuidesBrowser()) {
    if (g.category) seen.add(g.category);
  }
  return ['All', ...Array.from(seen).sort((a, b) => a.localeCompare(b))];
}

export function filterGuidesBrowser(category: string, query: string): ParsedGuide[] {
  return filterGuides(getAllGuidesBrowser(), category, query);
}

export function getRelatedGuidesBrowser(currentSlug: string, limit = 3): ParsedGuide[] {
  return getRelatedGuides(getAllGuidesBrowser(), currentSlug, limit);
}
