import fs from 'fs';
import path from 'path';
import {
  buildArticleJsonLd,
  buildGuideBreadcrumbJsonLd,
  buildGuideFaqJsonLd,
  buildGuidesRssXml,
  getMatchedGuidesForTool,
  getRelatedGuides,
  ParsedGuide,
  parseGuideMarkdown,
  sortGuidesNewestFirst,
} from '../src/guides/parser';
import { StructuredDataBlock } from '../src/seo/structuredData';
import { SEO_PAGES } from '../src/seo/pages';
import { BRAND_NAME } from '../src/config';

const GUIDES_DIR = path.resolve(process.cwd(), 'src/content/guides');

let cachedGuides: ParsedGuide[] | null = null;
let cachedSignature = '';

function computeDirectorySignature(): string {
  if (!fs.existsSync(GUIDES_DIR)) return '';
  const files = fs
    .readdirSync(GUIDES_DIR)
    .filter((f) => f.endsWith('.md'))
    .sort();
  return files
    .map((f) => {
      const stat = fs.statSync(path.join(GUIDES_DIR, f));
      return `${f}:${stat.mtimeMs}:${stat.size}`;
    })
    .join('|');
}

export function getAllGuidesServer(): ParsedGuide[] {
  const signature = computeDirectorySignature();
  if (cachedGuides && signature === cachedSignature) {
    return cachedGuides;
  }
  if (!fs.existsSync(GUIDES_DIR)) {
    cachedGuides = [];
    cachedSignature = '';
    return cachedGuides;
  }

  const files = fs
    .readdirSync(GUIDES_DIR)
    .filter((f) => f.endsWith('.md'))
    .sort();

  const parsed = files.map((filename) => {
    const raw = fs.readFileSync(path.join(GUIDES_DIR, filename), 'utf-8');
    const fallbackSlug = filename.replace(/\.md$/i, '');
    return parseGuideMarkdown(raw, fallbackSlug);
  });

  cachedGuides = sortGuidesNewestFirst(parsed);
  cachedSignature = signature;
  return cachedGuides;
}

export function getGuideBySlugServer(slugOrPath: string): ParsedGuide | undefined {
  const cleanSlug = slugOrPath.replace(/^\/guides\//i, '').replace(/^\/+|\/+$/g, '');
  if (!cleanSlug || cleanSlug.includes('/')) return undefined;
  return getAllGuidesServer().find((g) => g.slug === cleanSlug);
}

export function getGuidesForToolServer(toolPath: string): ParsedGuide[] {
  return getMatchedGuidesForTool(getAllGuidesServer(), toolPath, 2);
}

export function getGuidePageJsonLdBlocks(guide: ParsedGuide): StructuredDataBlock[] {
  const blocks: StructuredDataBlock[] = [
    { label: 'Article JSON-LD', data: buildArticleJsonLd(guide) },
    { label: 'BreadcrumbList JSON-LD', data: buildGuideBreadcrumbJsonLd(guide) },
  ];
  const faqBlock = buildGuideFaqJsonLd(guide);
  if (faqBlock) {
    blocks.push({ label: 'Guide FAQPage JSON-LD', data: faqBlock });
  }
  return blocks;
}

export function getGuidesRssFeedServer(): string {
  return buildGuidesRssXml(getAllGuidesServer());
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderGuidesIndexSsrMain(guides: ParsedGuide[]): string {
  const categories = Array.from(new Set(guides.map((g) => g.category))).sort((a, b) =>
    a.localeCompare(b)
  );
  const categoryLinks = categories
    .map(
      (cat) =>
        `<span style="display:inline-block; background:var(--surface-2, #f1f5f9); color:var(--text, #334155); border:1px solid var(--border, #e2e8f0); padding:0.3rem 0.7rem; border-radius:0.5rem; font-size:0.8rem; font-weight:700; margin-right:0.5rem; margin-bottom:0.5rem;">${escapeHtml(cat)}</span>`
    )
    .join('');

  const cardsHtml = guides
    .map(
      (g) => `
      <article style="background:var(--surface, #ffffff); border:1px solid var(--border, #e2e8f0); border-radius:12px; padding:1.25rem; margin-bottom:1rem;">
        <div style="font-size:0.75rem; font-weight:800; color:var(--cat-research, #2563eb); text-transform:uppercase; margin-bottom:0.35rem;">${escapeHtml(g.category)} &bull; ${g.readingTimeMinutes} min read</div>
        <h2 style="margin:0 0 0.5rem 0; font-size:1.25rem; font-weight:800;">
          <a href="/guides/${escapeHtml(g.slug)}" style="color:var(--text, #0f172a); text-decoration:none;">${escapeHtml(g.title)}</a>
        </h2>
        <p style="color:var(--text-muted, #475569); font-size:0.95rem; line-height:1.6; margin:0 0 0.75rem 0;">${escapeHtml(g.description)}</p>
        <div style="font-size:0.8rem; color:var(--text-muted, #64748b);">
          <time datetime="${escapeHtml(g.updated)}">Last updated: ${escapeHtml(g.updated)}</time>
        </div>
      </article>`
    )
    .join('\n');

  return `
    <main style="max-width: 80rem; margin: 0 auto; padding: 1.5rem; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
      <h1 style="font-size: 2.2rem; font-weight: 900; color: var(--text, #0f172a); margin-bottom: 0.75rem;">SEO &amp; Content Marketing Guides</h1>
      <p style="font-size: 1.05rem; color: var(--text-muted, #334155); line-height: 1.65; margin-bottom: 1.5rem;">
        Practical walkthroughs covering meta descriptions, alt text, keyword research, Schema.org rich results, robots.txt, hreflang, YouTube SEO, and llms.txt.
      </p>
      <div style="margin-bottom: 1.75rem;">
        ${categoryLinks}
        <a href="/guides/rss.xml" style="color:var(--cat-research, #2563eb); font-size:0.85rem; font-weight:700; text-decoration:underline; margin-left:0.5rem;">RSS Feed</a>
      </div>
      <section aria-label="All Guides">
        ${cardsHtml}
      </section>
    </main>
  `;
}

export function renderGuideDetailSsrMain(
  guide: ParsedGuide,
  allGuides: ParsedGuide[]
): string {
  const relatedToolConfig = SEO_PAGES[guide.relatedTool];
  const toolLabel = relatedToolConfig?.navLabel || 'SEO Tool';
  const toolIntro =
    relatedToolConfig?.metaDescription ||
    'Open our free browser tool to test and generate these configurations immediately.';

  const tocHtml =
    guide.toc.length > 0
      ? `
      <nav aria-label="Table of Contents" style="background:var(--surface-2, #f8fafc); border:1px solid var(--border, #e2e8f0); border-radius:12px; padding:1.25rem; margin-bottom:2rem;">
        <h2 style="font-size:0.95rem; font-weight:800; text-transform:uppercase; letter-spacing:0.05em; color:var(--text, #0f172a); margin:0 0 0.75rem 0;">Table of Contents</h2>
        <ul style="list-style:none; padding:0; margin:0;">
          ${guide.toc
            .map(
              (item) =>
                `<li style="margin-bottom:0.4rem; padding-left:${item.level === 3 ? '1rem' : '0'};">
                  <a href="#${escapeHtml(item.id)}" style="color:var(--cat-research, #2563eb); text-decoration:none; font-weight:600;">${escapeHtml(item.text)}</a>
                </li>`
            )
            .join('')}
        </ul>
      </nav>`
      : '';

  const relatedGuides = getRelatedGuides(allGuides, guide.slug, 3);
  const relatedHtml = relatedGuides
    .map(
      (rel) =>
        `<li style="margin-bottom:0.65rem;"><a href="/guides/${escapeHtml(rel.slug)}" style="color:var(--cat-research, #2563eb); font-weight:700; text-decoration:underline;">${escapeHtml(rel.title)}</a> &mdash; <span style="color:var(--text-muted, #475569);">${escapeHtml(rel.description)}</span></li>`
    )
    .join('');

  const faqsHtml =
    guide.faqs.length > 0
      ? `<section style="margin-top:2.5rem; padding-top:1.5rem; border-top:1px solid var(--border, #e2e8f0);">
          <h2 style="font-size:1.5rem; font-weight:800; color:var(--text, #0f172a); margin-bottom:1rem;">Frequently Asked Questions</h2>
          ${guide.faqs
            .map(
              (f) => `<article style="margin-bottom:1rem; padding:1rem; background:var(--surface, #ffffff); border:1px solid var(--border, #e2e8f0); border-radius:8px;">
                <h3 style="margin:0 0 0.4rem 0; font-size:1.05rem; font-weight:700; color:var(--text, #0f172a);">${escapeHtml(f.question)}</h3>
                <p style="margin:0; color:var(--text-muted, #334155); line-height:1.6;">${escapeHtml(f.answer)}</p>
              </article>`
            )
            .join('')}
        </section>`
      : '';

  return `
    <main style="max-width: 80rem; margin: 0 auto; padding: 1.5rem; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
      <nav aria-label="Breadcrumb" style="font-size:0.85rem; color:var(--text-muted, #475569); margin-bottom:1rem;">
        <a href="/" style="color:var(--cat-research, #2563eb); text-decoration:none;">Home</a> &rsaquo;
        <a href="/guides" style="color:var(--cat-research, #2563eb); text-decoration:none;">Guides</a> &rsaquo;
        <span>${escapeHtml(guide.title)}</span>
      </nav>

      <article>
        <div style="font-size:0.8rem; font-weight:800; color:var(--cat-research, #2563eb); text-transform:uppercase; margin-bottom:0.5rem;">
          ${escapeHtml(guide.category)} &bull; ${guide.readingTimeMinutes} min read (${guide.wordCount} words)
        </div>
        <h1 style="font-size: 2.25rem; font-weight: 900; color: var(--text, #0f172a); margin: 0 0 0.75rem 0; line-height: 1.2;">${escapeHtml(guide.title)}</h1>
        <p style="font-size: 1.05rem; color: var(--text-muted, #334155); line-height: 1.65; margin-bottom: 1rem;">${escapeHtml(guide.description)}</p>
        <div style="font-size:0.85rem; color:var(--text-muted, #475569); margin-bottom:1.5rem;">
          <span>Published: <time datetime="${escapeHtml(guide.date)}">${escapeHtml(guide.date)}</time></span>
          &bull;
          <span>Last updated: <time datetime="${escapeHtml(guide.updated)}">${escapeHtml(guide.updated)}</time></span>
        </div>

        ${tocHtml}

        <div style="line-height:1.75; color:var(--text, #1e293b);">
          ${guide.html}
        </div>

        <aside aria-label="Related Tool Call to Action" style="margin-top:2.25rem; background:var(--cat-research-bg, #eff6ff); border:1px solid var(--border, #bfdbfe); border-radius:12px; padding:1.5rem;">
          <div style="font-size:0.75rem; font-weight:800; color:var(--cat-research, #1d4ed8); text-transform:uppercase; margin-bottom:0.35rem;">Recommended Free Tool</div>
          <h2 style="font-size:1.25rem; font-weight:800; color:var(--text, #0f172a); margin:0 0 0.5rem 0;">Try the ${escapeHtml(toolLabel)}</h2>
          <p style="color:var(--text-muted, #334155); margin:0 0 1rem 0;">${escapeHtml(toolIntro)}</p>
          <a href="${escapeHtml(guide.relatedTool)}" style="display:inline-block; background:#2563eb; color:#ffffff; padding:0.6rem 1.1rem; border-radius:8px; font-weight:700; text-decoration:none;">Open ${escapeHtml(toolLabel)} &rarr;</a>
        </aside>

        ${faqsHtml}

        <aside aria-label="About the Author" style="margin-top:2rem; background:var(--surface-2, #f8fafc); border:1px solid var(--border, #e2e8f0); border-radius:12px; padding:1.25rem;">
          <div style="font-size:0.75rem; font-weight:800; color:var(--text-muted, #475569); text-transform:uppercase; margin-bottom:0.25rem;">About the Author</div>
          <p style="margin:0 0 0.4rem 0; font-weight:800; color:var(--text, #0f172a);">
            <a href="/about" style="color:var(--cat-research, #2563eb); text-decoration:underline;">${escapeHtml(guide.author)}</a>
          </p>
          <p style="margin:0; font-size:0.9rem; color:var(--text-muted, #475569);">
            Written and reviewed by the ${escapeHtml(BRAND_NAME)} editorial team following current search engine documentation and practical testing standards. <a href="/about" style="color:var(--cat-research, #2563eb); font-weight:700;">Read about our editorial methodology &rarr;</a>
          </p>
        </aside>

        <section aria-label="Related Guides" style="margin-top:2.5rem; padding-top:1.5rem; border-top:1px solid var(--border, #e2e8f0);">
          <h2 style="font-size:1.35rem; font-weight:800; color:var(--text, #0f172a); margin-bottom:0.85rem;">Related Guides</h2>
          <ul style="padding-left:1.25rem; line-height:1.7;">
            ${relatedHtml}
          </ul>
        </section>
      </article>
    </main>
  `;
}
