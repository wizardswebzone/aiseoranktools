import { describe, expect, it } from 'vitest';
import {
  buildArticleJsonLd,
  buildGuideBreadcrumbJsonLd,
  buildGuideFaqJsonLd,
  buildGuidesRssXml,
  filterGuides,
  getGuidesForTool,
  getRelatedGuides,
  normalizeToolPath,
  parseFrontmatter,
  parseGuideMarkdown,
  renderMarkdownToHtml,
  sortGuidesNewestFirst,
} from '../../guides/parser';
import { SITE_URL } from '../../config';

const SAMPLE_GUIDE_MD = `---
title: "Practical Canonical Tag Checklist"
description: "Learn when to add self-referencing canonical tags and avoid duplicate URL signals."
slug: "practical-canonical-checklist"
date: "2026-10-15"
updated: "2026-11-12"
author: "AI SEO Rank Tools Editorial Team"
category: "Technical SEO"
relatedTool: "/meta-tag-analyzer"
faqs:
  - question: "Should paginated pages canonicalize to page 1?"
    answer: "No. Point each paginated URL's canonical tag to itself rather than collapsing page 2 onto page 1."
  - question: "Do canonical tags require absolute URLs?"
    answer: "Always use full https:// absolute URLs inside rel=canonical link tags."
---

Every indexable page benefits from clear canonical tags.

## Primary Section

Use **absolute URLs** and inspect output with [Meta Tag Analyzer](/meta-tag-analyzer).

### Subsection Details

Check HTTP \`200 OK\` status codes carefully.

| Check | Status |
| --- | --- |
| Self canonical | Pass |

\`\`\`html
<link rel="canonical" href="https://example.com/page" />
\`\`\`
`;

describe('Guides Markdown Parser & Helpers', () => {
  it('parses frontmatter fields including FAQs cleanly', () => {
    const { frontmatter, body } = parseFrontmatter(SAMPLE_GUIDE_MD);
    expect(frontmatter.title).toBe('Practical Canonical Tag Checklist');
    expect(frontmatter.slug).toBe('practical-canonical-checklist');
    expect(frontmatter.date).toBe('2026-10-15');
    expect(frontmatter.updated).toBe('2026-11-12');
    expect(frontmatter.author).toBe('AI SEO Rank Tools Editorial Team');
    expect(frontmatter.category).toBe('Technical SEO');
    expect(frontmatter.relatedTool).toBe('/meta-tag-analyzer');
    expect(frontmatter.faqs).toHaveLength(2);
    expect(frontmatter.faqs[0].question).toContain('paginated');
    expect(body).toContain('## Primary Section');
  });

  it('normalizes tool paths reliably', () => {
    expect(normalizeToolPath('meta-tag-analyzer/')).toBe('/meta-tag-analyzer');
    expect(normalizeToolPath('/keyword-research///')).toBe('/keyword-research');
    expect(normalizeToolPath('/')).toBe('/');
  });

  it('renders headings, tables, code blocks, links, and ToC items while stripping unsafe href protocols', () => {
    const { html, toc } = renderMarkdownToHtml(
      `## Heading One\n### Subheading Alpha\n[Safe](/about) and [Bad](javascript:alert(1))\n\n## Heading One`
    );
    expect(toc).toEqual([
      { id: 'heading-one', text: 'Heading One', level: 2 },
      { id: 'subheading-alpha', text: 'Subheading Alpha', level: 3 },
      { id: 'heading-one-2', text: 'Heading One', level: 2 },
    ]);
    expect(html).toContain('<h2 id="heading-one">Heading One</h2>');
    expect(html).toContain('<a href="/about">Safe</a>');
    expect(html).not.toContain('javascript:');
  });

  it('escapes raw HTML in paragraphs and fenced code blocks', () => {
    const parsed = parseGuideMarkdown(SAMPLE_GUIDE_MD);
    expect(parsed.html).toContain('<table>');
    expect(parsed.html).toContain('<pre data-lang="html"><code>&lt;link rel=&quot;canonical&quot;');
    expect(parsed.wordCount).toBeGreaterThan(20);
    expect(parsed.readingTimeMinutes).toBeGreaterThanOrEqual(1);
  });

  it('filters guides by category and search query case-insensitively', () => {
    const g1 = parseGuideMarkdown(SAMPLE_GUIDE_MD);
    const g2 = parseGuideMarkdown(
      `---\ntitle: "YouTube Title Tips"\ndescription: "Write better titles"\nslug: "yt-tips"\ndate: "2026-11-01"\nupdated: "2026-11-10"\ncategory: "Video SEO"\nrelatedTool: "/youtube-title-generator"\n---\nVideo titles need clarity.`
    );
    const all = sortGuidesNewestFirst([g1, g2]);
    expect(all[0].slug).toBe('practical-canonical-checklist');
    expect(filterGuides(all, 'Technical SEO', '')).toHaveLength(1);
    expect(filterGuides(all, 'All', 'youtube')).toHaveLength(1);
    expect(filterGuides(all, 'On-Page SEO', 'youtube')).toHaveLength(0);
  });

  it('matches guides for a specific tool and resolves related guides excluding current slug', () => {
    const g1 = parseGuideMarkdown(SAMPLE_GUIDE_MD);
    const g2 = parseGuideMarkdown(
      `---\ntitle: "Meta Title Length Guide"\ndescription: "Pixel width guide"\nslug: "meta-title-length"\ndate: "2026-11-01"\nupdated: "2026-11-08"\ncategory: "Technical SEO"\nrelatedTool: "/title-meta-length-checker"\n---\nTitle pixels matter.`
    );
    const list = [g1, g2];
    expect(getGuidesForTool(list, '/meta-tag-analyzer').map((g) => g.slug)).toEqual([
      'practical-canonical-checklist',
    ]);
    expect(getRelatedGuides(list, 'practical-canonical-checklist', 3).map((g) => g.slug)).toEqual([
      'meta-title-length',
    ]);
  });

  it('builds valid Article, BreadcrumbList, and FAQPage JSON-LD with absolute SITE_URL links', () => {
    const guide = parseGuideMarkdown(SAMPLE_GUIDE_MD);
    const article = buildArticleJsonLd(guide) as Record<string, unknown>;
    const breadcrumb = buildGuideBreadcrumbJsonLd(guide) as Record<string, unknown>;
    const faq = buildGuideFaqJsonLd(guide) as Record<string, unknown>;

    expect(article['@context']).toBe('https://schema.org');
    expect(article['@type']).toBe('Article');
    expect(article.url).toBe(`${SITE_URL}/guides/practical-canonical-checklist`);
    expect((article.author as Record<string, unknown>).url).toBe(`${SITE_URL}/about`);

    expect(breadcrumb['@type']).toBe('BreadcrumbList');
    expect(faq['@type']).toBe('FAQPage');
  });

  it('builds valid RSS 2.0 XML feed for all guides', () => {
    const guide = parseGuideMarkdown(SAMPLE_GUIDE_MD);
    const xml = buildGuidesRssXml([guide]);
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<rss version="2.0"');
    expect(xml).toContain(`<link>${SITE_URL}/guides/practical-canonical-checklist</link>`);
    expect(xml).toContain('<guid isPermaLink="true">');
    expect(xml).toContain('Practical Canonical Tag Checklist');
  });
});
