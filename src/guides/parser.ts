import { BRAND_NAME, SITE_NAME, SITE_URL, absoluteUrl } from '../config';
import { countWords, generateSlug } from '../utils/serpMetrics';

export interface GuideFaq {
  question: string;
  answer: string;
}

export interface GuideTocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface GuideFrontmatter {
  title: string;
  description: string;
  slug: string;
  date: string;
  updated: string;
  author: string;
  category: string;
  relatedTool: string;
  faqs: GuideFaq[];
}

export interface ParsedGuide extends GuideFrontmatter {
  rawMarkdown: string;
  bodyMarkdown: string;
  html: string;
  toc: GuideTocItem[];
  wordCount: number;
  readingTimeMinutes: number;
}

function escapeHtml(text: string): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripWrappingQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    return trimmed
      .slice(1, -1)
      .replace(/\\"/g, '"')
      .replace(/\\'/g, "'");
  }
  return trimmed;
}

export function normalizeToolPath(pathStr: string): string {
  const raw = String(pathStr || '').trim();
  if (!raw) return '/';
  const withSlash = raw.startsWith('/') ? raw : `/${raw}`;
  return withSlash === '/' ? '/' : withSlash.replace(/\/+$/, '');
}

/**
 * Parse YAML-style frontmatter cleanly from a Markdown document.
 * Supports top-level key: value strings and `faqs:` object arrays.
 */
export function parseFrontmatter(
  rawMarkdown: string,
  fallbackSlug = ''
): { frontmatter: GuideFrontmatter; body: string } {
  const normalized = String(rawMarkdown ?? '').replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);

  const rawFields: Record<string, string> = {};
  const faqs: GuideFaq[] = [];
  let body = normalized;

  if (match) {
    const yamlBlock = match[1];
    body = match[2] || '';
    const lines = yamlBlock.split('\n');

    let inFaqs = false;
    let currentFaq: Partial<GuideFaq> | null = null;

    for (const line of lines) {
      if (!line.trim() || line.trim().startsWith('#')) continue;

      const topMatch = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
      if (topMatch && !line.startsWith(' ') && !line.startsWith('\t')) {
        const key = topMatch[1];
        const val = topMatch[2] || '';
        if (currentFaq && currentFaq.question && currentFaq.answer) {
          faqs.push({ question: currentFaq.question, answer: currentFaq.answer });
          currentFaq = null;
        }
        if (key === 'faqs') {
          inFaqs = true;
        } else {
          inFaqs = false;
          rawFields[key] = stripWrappingQuotes(val);
        }
        continue;
      }

      if (inFaqs) {
        const itemStartMatch = line.match(/^\s*-\s+([A-Za-z0-9_]+):\s*(.*)$/);
        if (itemStartMatch) {
          if (currentFaq && currentFaq.question && currentFaq.answer) {
            faqs.push({ question: currentFaq.question, answer: currentFaq.answer });
          }
          currentFaq = {};
          const subKey = itemStartMatch[1];
          const subVal = stripWrappingQuotes(itemStartMatch[2]);
          if (subKey === 'question' || subKey === 'q') currentFaq.question = subVal;
          if (subKey === 'answer' || subKey === 'a') currentFaq.answer = subVal;
          continue;
        }

        const subPropMatch = line.match(/^\s+([A-Za-z0-9_]+):\s*(.*)$/);
        if (subPropMatch && currentFaq) {
          const subKey = subPropMatch[1];
          const subVal = stripWrappingQuotes(subPropMatch[2]);
          if (subKey === 'question' || subKey === 'q') currentFaq.question = subVal;
          if (subKey === 'answer' || subKey === 'a') currentFaq.answer = subVal;
        }
      }
    }

    if (currentFaq && currentFaq.question && currentFaq.answer) {
      faqs.push({ question: currentFaq.question, answer: currentFaq.answer });
    }
  }

  const title = rawFields.title || 'SEO Guide';
  const slug = generateSlug(rawFields.slug || fallbackSlug || title) || 'guide';

  return {
    frontmatter: {
      title,
      description: rawFields.description || '',
      slug,
      date: rawFields.date || '2026-11-01',
      updated: rawFields.updated || rawFields.date || '2026-11-16',
      author: rawFields.author || `${BRAND_NAME} Editorial Team`,
      category: rawFields.category || 'SEO Guides',
      relatedTool: normalizeToolPath(rawFields.relatedTool || '/'),
      faqs,
    },
    body: body.trim(),
  };
}

function sanitizeHref(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return null;
  return trimmed;
}

function formatInlineMarkdown(raw: string): string {
  // Extract inline code first to prevent formatting characters inside code spans
  const codeSegments: string[] = [];
  let withPlaceholders = raw.replace(/`([^`]+)`/g, (_m, code) => {
    const idx = codeSegments.length;
    codeSegments.push(`<code>${escapeHtml(code)}</code>`);
    return `%%CODE_${idx}%%`;
  });

  // Extract Markdown links before escaping remaining HTML characters
  const linkSegments: string[] = [];
  withPlaceholders = withPlaceholders.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, href) => {
    const safeHref = sanitizeHref(href);
    const idx = linkSegments.length;
    if (!safeHref) {
      linkSegments.push(escapeHtml(label));
    } else {
      const isExternal = /^https?:\/\//i.test(safeHref);
      const attrs = isExternal
        ? `href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer"`
        : `href="${escapeHtml(safeHref)}"`;
      linkSegments.push(`<a ${attrs}>${escapeHtml(label)}</a>`);
    }
    return `%%LINK_${idx}%%`;
  });

  let escaped = escapeHtml(withPlaceholders);
  escaped = escaped.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  escaped = escaped.replace(/(^|[\s(>])\*([^*\n]+)\*(?=[\s).,!?:;<]|$)/g, '$1<em>$2</em>');

  escaped = escaped.replace(/%%LINK_(\d+)%%/g, (_m, i) => linkSegments[Number(i)] || '');
  escaped = escaped.replace(/%%CODE_(\d+)%%/g, (_m, i) => codeSegments[Number(i)] || '');
  return escaped;
}

function isTableDividerRow(line: string): boolean {
  const stripped = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells = stripped.split('|').map((c) => c.trim());
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function splitTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

/**
 * Deterministically convert Markdown body to clean semantic HTML and build Table of Contents.
 */
export function renderMarkdownToHtml(markdownBody: string): { html: string; toc: GuideTocItem[] } {
  const lines = String(markdownBody ?? '').replace(/\r\n/g, '\n').split('\n');
  const htmlParts: string[] = [];
  const toc: GuideTocItem[] = [];
  const usedIds = new Map<string, number>();

  const nextHeadingId = (headingText: string): string => {
    const base = generateSlug(headingText) || 'section';
    const prev = usedIds.get(base) || 0;
    usedIds.set(base, prev + 1);
    return prev === 0 ? base : `${base}-${prev + 1}`;
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code blocks ```lang ... ```
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length && lines[i].trim().startsWith('```')) {
        i++;
      }
      const langAttr = lang ? ` data-lang="${escapeHtml(lang)}"` : '';
      htmlParts.push(`<pre${langAttr}><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      htmlParts.push('<hr />');
      i++;
      continue;
    }

    // Headings (## -> H2, ### -> H3, #### -> H4)
    const headingMatch = line.match(/^(#{1,4})\s+(.+?)\s*#*$/);
    if (headingMatch) {
      const rawLevel = headingMatch[1].length;
      const level = rawLevel === 1 ? 2 : (rawLevel as 2 | 3 | 4);
      const plainText = headingMatch[2].trim();
      const id = nextHeadingId(plainText);
      if (level === 2 || level === 3) {
        toc.push({ id, text: plainText, level });
      }
      htmlParts.push(`<h${level} id="${escapeHtml(id)}">${formatInlineMarkdown(plainText)}</h${level}>`);
      i++;
      continue;
    }

    // Markdown table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      lines[i + 1].trim().includes('|') &&
      isTableDividerRow(lines[i + 1])
    ) {
      const headers = splitTableCells(lines[i]);
      i += 2; // Skip header + divider
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        bodyRows.push(splitTableCells(lines[i]));
        i++;
      }
      const thead = `<thead><tr>${headers
        .map((h) => `<th>${formatInlineMarkdown(h)}</th>`)
        .join('')}</tr></thead>`;
      const tbody = `<tbody>${bodyRows
        .map(
          (row) =>
            `<tr>${headers
              .map((_, colIdx) => `<td>${formatInlineMarkdown(row[colIdx] || '')}</td>`)
              .join('')}</tr>`
        )
        .join('')}</tbody>`;
      htmlParts.push(`<table>${thead}${tbody}</table>`);
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      htmlParts.push(`<blockquote><p>${formatInlineMarkdown(quoteLines.join(' '))}</p></blockquote>`);
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(`<li>${formatInlineMarkdown(lines[i].trim().replace(/^[-*]\s+/, ''))}</li>`);
        i++;
      }
      htmlParts.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${formatInlineMarkdown(lines[i].trim().replace(/^\d+\.\s+/, ''))}</li>`);
        i++;
      }
      htmlParts.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Paragraph (gather consecutive plain text lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i];
      const curTrim = cur.trim();
      if (
        !curTrim ||
        curTrim.startsWith('```') ||
        /^#{1,4}\s+/.test(curTrim) ||
        /^[-*]\s+/.test(curTrim) ||
        /^\d+\.\s+/.test(curTrim) ||
        curTrim.startsWith('>') ||
        /^(-{3,}|\*{3,})$/.test(curTrim) ||
        (curTrim.includes('|') && i + 1 < lines.length && isTableDividerRow(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(curTrim);
      i++;
    }
    if (paraLines.length > 0) {
      htmlParts.push(`<p>${formatInlineMarkdown(paraLines.join(' '))}</p>`);
    }
  }

  return {
    html: htmlParts.join('\n'),
    toc,
  };
}

/**
 * Parse a complete Markdown guide into structured frontmatter, HTML, ToC, and deterministic reading metrics.
 */
export function parseGuideMarkdown(rawMarkdown: string, fallbackSlug = ''): ParsedGuide {
  const { frontmatter, body } = parseFrontmatter(rawMarkdown, fallbackSlug);
  const { html, toc } = renderMarkdownToHtml(body);
  const plainText = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');
  const wordCount = countWords(plainText);
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));

  return {
    ...frontmatter,
    rawMarkdown,
    bodyMarkdown: body,
    html,
    toc,
    wordCount,
    readingTimeMinutes,
  };
}

export function sortGuidesNewestFirst(guides: ParsedGuide[]): ParsedGuide[] {
  return [...guides].sort((a, b) => {
    const da = Date.parse(b.updated || b.date) || 0;
    const db = Date.parse(a.updated || a.date) || 0;
    if (da !== db) return da - db;
    return a.title.localeCompare(b.title);
  });
}

export function getGuidesForTool(guides: ParsedGuide[], toolPath: string): ParsedGuide[] {
  const target = normalizeToolPath(toolPath);
  return guides.filter((g) => normalizeToolPath(g.relatedTool) === target);
}

const TOOL_GUIDE_MATCH_SLUGS: Record<string, [string, string]> = {
  '/keyword-research': ['how-to-find-low-competition-keywords', 'how-long-should-a-meta-description-be'],
  '/keyword-generator': ['how-to-find-low-competition-keywords', 'what-is-llms-txt-website-guide'],
  '/keyword-explorer': ['how-to-find-low-competition-keywords', 'schema-markup-explained-types-google-shows'],
  '/website-traffic-checker': ['how-to-find-low-competition-keywords', 'robots-txt-examples-wordpress-shopify'],
  '/serp-snippet-preview': ['how-long-should-a-meta-description-be', 'schema-markup-explained-types-google-shows'],
  '/image-alt-text-generator': ['how-to-write-alt-text-for-seo', 'how-long-should-a-meta-description-be'],
  '/schema-markup-generator': ['schema-markup-explained-types-google-shows', 'what-is-llms-txt-website-guide'],
  '/content-audit': ['how-many-pages-is-1000-words', 'how-to-find-low-competition-keywords'],
  '/content-outline-generator': ['how-to-find-low-competition-keywords', 'how-many-pages-is-1000-words'],
  '/robots-txt-sitemap-generator': ['robots-txt-examples-wordpress-shopify', 'what-is-llms-txt-website-guide'],
  '/meta-tag-generator': ['how-long-should-a-meta-description-be', 'schema-markup-explained-types-google-shows'],
  '/title-meta-length-checker': ['how-long-should-a-meta-description-be', 'how-to-find-low-competition-keywords'],
  '/keyword-density-checker': ['how-to-find-low-competition-keywords', 'how-many-pages-is-1000-words'],
  '/heading-structure-checker': ['how-many-pages-is-1000-words', 'schema-markup-explained-types-google-shows'],
  '/word-counter': ['how-many-pages-is-1000-words', 'how-long-should-a-meta-description-be'],
  '/open-graph-generator': ['how-long-should-a-meta-description-be', 'how-to-write-alt-text-for-seo'],
  '/hreflang-tag-generator': ['how-to-add-hreflang-tags-correctly', 'robots-txt-examples-wordpress-shopify'],
  '/canonical-tag-generator': ['how-to-add-hreflang-tags-correctly', 'robots-txt-examples-wordpress-shopify'],
  '/redirect-generator': ['robots-txt-examples-wordpress-shopify', 'how-to-add-hreflang-tags-correctly'],
  '/url-slug-generator': ['how-to-find-low-competition-keywords', 'how-long-should-a-meta-description-be'],
  '/utm-builder': ['how-to-find-low-competition-keywords', 'how-to-add-hreflang-tags-correctly'],
  '/llms-txt-generator': ['what-is-llms-txt-website-guide', 'robots-txt-examples-wordpress-shopify'],
  '/http-status-checker': ['robots-txt-examples-wordpress-shopify', 'how-to-add-hreflang-tags-correctly'],
  '/redirect-checker': ['robots-txt-examples-wordpress-shopify', 'how-to-add-hreflang-tags-correctly'],
  '/robots-txt-tester': ['robots-txt-examples-wordpress-shopify', 'what-is-llms-txt-website-guide'],
  '/sitemap-validator': ['robots-txt-examples-wordpress-shopify', 'how-to-add-hreflang-tags-correctly'],
  '/meta-tag-analyzer': ['how-long-should-a-meta-description-be', 'schema-markup-explained-types-google-shows'],
  '/open-graph-checker': ['how-long-should-a-meta-description-be', 'how-to-write-alt-text-for-seo'],
  '/broken-link-checker': ['robots-txt-examples-wordpress-shopify', 'what-is-llms-txt-website-guide'],
  '/google-index-checker': ['robots-txt-examples-wordpress-shopify', 'schema-markup-explained-types-google-shows'],
  '/youtube-tag-generator': ['youtube-tags-do-they-matter', 'how-to-find-low-competition-keywords'],
  '/youtube-tag-generator-for-shorts': ['youtube-tags-do-they-matter', 'how-to-find-low-competition-keywords'],
  '/youtube-title-generator': ['youtube-tags-do-they-matter', 'how-long-should-a-meta-description-be'],
  '/youtube-description-generator': ['youtube-tags-do-they-matter', 'how-many-pages-is-1000-words'],
  '/youtube-hashtag-generator': ['youtube-tags-do-they-matter', 'how-to-find-low-competition-keywords'],
  '/blog-title-generator': ['how-long-should-a-meta-description-be', 'how-to-find-low-competition-keywords'],
  '/meta-description-generator': ['how-long-should-a-meta-description-be', 'how-to-find-low-competition-keywords'],
  '/faq-generator': ['schema-markup-explained-types-google-shows', 'how-many-pages-is-1000-words'],
  '/question-keyword-finder': ['how-to-find-low-competition-keywords', 'schema-markup-explained-types-google-shows'],
  '/keyword-cluster-tool': ['how-to-find-low-competition-keywords', 'how-many-pages-is-1000-words'],
  '/image-to-text': ['how-to-write-alt-text-for-seo', 'how-many-pages-is-1000-words'],
  '/image-translator': ['how-to-write-alt-text-for-seo', 'how-to-add-hreflang-tags-correctly'],
  '/text-to-image': ['how-to-write-alt-text-for-seo', 'what-is-llms-txt-website-guide'],
  '/image-compressor': ['how-to-write-alt-text-for-seo', 'how-long-should-a-meta-description-be'],
  '/compress-image-to-20kb': ['how-to-write-alt-text-for-seo', 'how-long-should-a-meta-description-be'],
  '/compress-image-to-50kb': ['how-to-write-alt-text-for-seo', 'how-long-should-a-meta-description-be'],
  '/compress-image-to-100kb': ['how-to-write-alt-text-for-seo', 'how-long-should-a-meta-description-be'],
  '/image-resizer': ['how-to-write-alt-text-for-seo', 'how-long-should-a-meta-description-be'],
  '/passport-size-photo-resizer': ['how-to-write-alt-text-for-seo', 'how-many-pages-is-1000-words'],
  '/image-converter': ['how-to-write-alt-text-for-seo', 'how-long-should-a-meta-description-be'],
  '/jpg-to-png': ['how-to-write-alt-text-for-seo', 'how-long-should-a-meta-description-be'],
  '/png-to-jpg': ['how-to-write-alt-text-for-seo', 'how-long-should-a-meta-description-be'],
  '/png-to-webp': ['how-to-write-alt-text-for-seo', 'robots-txt-examples-wordpress-shopify'],
  '/webp-to-jpg': ['how-to-write-alt-text-for-seo', 'how-long-should-a-meta-description-be'],
  '/image-to-word': ['how-to-write-alt-text-for-seo', 'how-many-pages-is-1000-words'],
  '/image-to-pdf': ['how-to-write-alt-text-for-seo', 'how-many-pages-is-1000-words'],
  '/pdf-to-word': ['how-many-pages-is-1000-words', 'what-is-llms-txt-website-guide'],
  '/word-to-pdf': ['how-many-pages-is-1000-words', 'what-is-llms-txt-website-guide'],
  '/merge-pdf': ['how-many-pages-is-1000-words', 'robots-txt-examples-wordpress-shopify'],
  '/split-pdf': ['how-many-pages-is-1000-words', 'what-is-llms-txt-website-guide'],
  '/rotate-pdf': ['how-many-pages-is-1000-words', 'how-to-write-alt-text-for-seo'],
  '/delete-pdf-pages': ['how-many-pages-is-1000-words', 'what-is-llms-txt-website-guide'],
  '/pdf-to-image': ['how-to-write-alt-text-for-seo', 'how-many-pages-is-1000-words'],
  '/pdf-to-text': ['how-many-pages-is-1000-words', 'what-is-llms-txt-website-guide'],
  '/ai-content-detector': ['how-many-pages-is-1000-words', 'what-is-llms-txt-website-guide'],
  '/ai-humanizer': ['how-many-pages-is-1000-words', 'how-to-find-low-competition-keywords'],
  '/paraphrasing-tool': ['how-many-pages-is-1000-words', 'how-long-should-a-meta-description-be'],
  '/grammar-checker': ['how-many-pages-is-1000-words', 'how-long-should-a-meta-description-be'],
  '/text-summarizer': ['how-many-pages-is-1000-words', 'what-is-llms-txt-website-guide'],
  '/article-rewriter': ['how-many-pages-is-1000-words', 'how-to-find-low-competition-keywords'],
  '/ai-essay-writer': ['how-many-pages-is-1000-words', 'how-to-find-low-competition-keywords'],
  '/invisible-character': ['how-many-pages-is-1000-words', 'youtube-tags-do-they-matter'],
  '/invisible-character-for-whatsapp': ['how-many-pages-is-1000-words', 'youtube-tags-do-they-matter'],
  '/invisible-character-for-free-fire': ['how-many-pages-is-1000-words', 'youtube-tags-do-they-matter'],
  '/case-converter': ['how-many-pages-is-1000-words', 'how-long-should-a-meta-description-be'],
  '/text-compare': ['how-many-pages-is-1000-words', 'what-is-llms-txt-website-guide'],
  '/remove-line-breaks': ['how-many-pages-is-1000-words', 'what-is-llms-txt-website-guide'],
  '/lorem-ipsum-generator': ['how-many-pages-is-1000-words', 'how-long-should-a-meta-description-be'],
  '/text-to-speech': ['how-many-pages-is-1000-words', 'youtube-tags-do-they-matter'],
  '/small-text-generator': ['youtube-tags-do-they-matter', 'how-many-pages-is-1000-words'],
  '/reverse-text': ['how-many-pages-is-1000-words', 'how-to-find-low-competition-keywords'],
  '/character-counter': ['how-long-should-a-meta-description-be', 'how-many-pages-is-1000-words'],
  '/jpg-to-pdf': ['how-to-write-alt-text-for-seo', 'how-many-pages-is-1000-words'],
  '/png-to-pdf': ['how-to-write-alt-text-for-seo', 'how-many-pages-is-1000-words'],
  '/pdf-to-jpg': ['how-to-write-alt-text-for-seo', 'how-many-pages-is-1000-words'],
  '/pdf-to-png': ['how-to-write-alt-text-for-seo', 'how-many-pages-is-1000-words'],
  '/compress-pdf': ['how-many-pages-is-1000-words', 'robots-txt-examples-wordpress-shopify'],
  '/text-to-pdf': ['how-many-pages-is-1000-words', 'what-is-llms-txt-website-guide'],
  '/excel-to-pdf': ['how-many-pages-is-1000-words', 'schema-markup-explained-types-google-shows'],
  '/pdf-to-excel': ['how-many-pages-is-1000-words', 'schema-markup-explained-types-google-shows'],
  '/image-to-excel': ['how-to-write-alt-text-for-seo', 'how-many-pages-is-1000-words'],
  '/background-remover': ['how-to-write-alt-text-for-seo', 'how-long-should-a-meta-description-be'],
  '/crop-image': ['how-to-write-alt-text-for-seo', 'how-long-should-a-meta-description-be'],
  '/rotate-image': ['how-to-write-alt-text-for-seo', 'how-long-should-a-meta-description-be'],
  '/qr-code-generator': ['how-to-find-low-competition-keywords', 'how-long-should-a-meta-description-be'],
  '/qr-code-scanner': ['robots-txt-examples-wordpress-shopify', 'what-is-llms-txt-website-guide'],
  '/readability-checker': ['how-many-pages-is-1000-words', 'how-long-should-a-meta-description-be'],
  '/sentence-counter': ['how-many-pages-is-1000-words', 'how-long-should-a-meta-description-be'],
  '/online-notepad': ['how-many-pages-is-1000-words', 'how-to-find-low-competition-keywords'],
};

export function getMatchedGuidesForTool(
  guides: ParsedGuide[],
  toolPath: string,
  limit = 2
): ParsedGuide[] {
  const target = normalizeToolPath(toolPath);
  const picked: ParsedGuide[] = [];
  const seenSlugs = new Set<string>();

  const pushUnique = (g: ParsedGuide | undefined) => {
    if (!g || seenSlugs.has(g.slug)) return;
    seenSlugs.add(g.slug);
    picked.push(g);
  };

  for (const g of guides) {
    if (normalizeToolPath(g.relatedTool) === target) {
      pushUnique(g);
    }
  }

  const mappedKey = target.startsWith('/schema-markup-generator/')
    ? '/schema-markup-generator'
    : target;
  const preferredSlugs = TOOL_GUIDE_MATCH_SLUGS[mappedKey] || [
    'how-to-find-low-competition-keywords',
    'how-long-should-a-meta-description-be',
  ];

  for (const slug of preferredSlugs) {
    if (picked.length >= limit) break;
    pushUnique(guides.find((g) => g.slug === slug));
  }

  for (const g of guides) {
    if (picked.length >= limit) break;
    pushUnique(g);
  }

  return picked.slice(0, limit);
}

export function filterGuides(
  guides: ParsedGuide[],
  category: string = 'All',
  query: string = ''
): ParsedGuide[] {
  const cleanCat = category.trim().toLowerCase();
  const cleanQ = query.trim().toLowerCase();

  return guides.filter((g) => {
    if (cleanCat && cleanCat !== 'all' && g.category.toLowerCase() !== cleanCat) {
      return false;
    }
    if (!cleanQ) return true;
    return (
      g.title.toLowerCase().includes(cleanQ) ||
      g.description.toLowerCase().includes(cleanQ) ||
      g.category.toLowerCase().includes(cleanQ) ||
      g.bodyMarkdown.toLowerCase().includes(cleanQ)
    );
  });
}

export function getRelatedGuides(
  guides: ParsedGuide[],
  currentSlug: string,
  limit = 3
): ParsedGuide[] {
  const current = guides.find((g) => g.slug === currentSlug);
  const others = guides.filter((g) => g.slug !== currentSlug);
  if (!current) return others.slice(0, limit);

  const sameCat = others.filter((g) => g.category === current.category);
  const diffCat = others.filter((g) => g.category !== current.category);
  return [...sameCat, ...diffCat].slice(0, limit);
}

export function buildArticleJsonLd(guide: ParsedGuide): Record<string, unknown> {
  const url = absoluteUrl(`/guides/${guide.slug}`);
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.description,
    url,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    image: absoluteUrl('/og-image.png'),
    datePublished: guide.date,
    dateModified: guide.updated || guide.date,
    articleSection: guide.category,
    wordCount: guide.wordCount,
    author: {
      '@type': 'Organization',
      name: guide.author,
      url: absoluteUrl('/about'),
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: absoluteUrl('/'),
      logo: {
        '@type': 'ImageObject',
        url: absoluteUrl('/icon-512.png'),
      },
    },
  };
}

export function buildGuideBreadcrumbJsonLd(guide: ParsedGuide): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: absoluteUrl('/'),
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Guides',
        item: absoluteUrl('/guides'),
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: guide.title,
        item: absoluteUrl(`/guides/${guide.slug}`),
      },
    ],
  };
}

export function buildGuideFaqJsonLd(guide: ParsedGuide): Record<string, unknown> | null {
  if (!guide.faqs || guide.faqs.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: guide.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

function escapeXml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toRfc822Date(dateStr: string): string {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toUTCString();
  }
  return parsed.toUTCString();
}

/**
 * Build RSS 2.0 XML feed for /guides/rss.xml.
 */
export function buildGuidesRssXml(guides: ParsedGuide[]): string {
  const sorted = sortGuidesNewestFirst(guides);
  const feedUrl = absoluteUrl('/guides/rss.xml');
  const guidesIndexUrl = absoluteUrl('/guides');
  const lastBuild =
    sorted.length > 0 ? toRfc822Date(sorted[0].updated || sorted[0].date) : new Date().toUTCString();

  const itemsXml = sorted
    .map((guide) => {
      const link = absoluteUrl(`/guides/${guide.slug}`);
      return `    <item>
      <title>${escapeXml(guide.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${escapeXml(toRfc822Date(guide.date))}</pubDate>
      <category>${escapeXml(guide.category)}</category>
      <description>${escapeXml(guide.description)}</description>
      <author>${escapeXml(guide.author)}</author>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)} Guides</title>
    <link>${escapeXml(guidesIndexUrl)}</link>
    <description>Practical SEO, keyword research, structured data, and technical webmaster guides from ${escapeXml(SITE_NAME)}.</description>
    <language>en-us</language>
    <lastBuildDate>${escapeXml(lastBuild)}</lastBuildDate>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
    <docs>${escapeXml(`${SITE_URL}/guides`)}</docs>
${itemsXml}
  </channel>
</rss>`;
}
