import { describe, expect, it } from 'vitest';
import { ALL_PAGE_ROUTES, SEO_PAGES } from '../../seo/pages';
import { TOOL_CONTENT_MAP } from '../../content';
import { getAllGuidesServer, getGuidesForToolServer } from '../../../server/guidesServer';

const FORBIDDEN_STRINGS = ['run.app', 'ai.studio', 'aiseoranktool.com', 'aiseoranktools.com'];

const NEW_PRESET_PATHS = [
  '/compress-image-to-20kb',
  '/compress-image-to-50kb',
  '/compress-image-to-100kb',
  '/passport-size-photo-resizer',
  '/invisible-character-for-whatsapp',
  '/invisible-character-for-free-fire',
  '/youtube-tag-generator-for-shorts',
];

const NEW_BATCH_TOOL_PATHS = [
  '/jpg-to-pdf',
  '/png-to-pdf',
  '/pdf-to-jpg',
  '/pdf-to-png',
  '/compress-pdf',
  '/text-to-pdf',
  '/excel-to-pdf',
  '/pdf-to-excel',
  '/image-to-excel',
  '/background-remover',
  '/crop-image',
  '/rotate-image',
  '/qr-code-generator',
  '/qr-code-scanner',
  '/readability-checker',
  '/sentence-counter',
  '/online-notepad',
];

const PRIORITY_KEYWORD_SPECS: Array<{
  path: string;
  primary: string;
  secondary: string[];
  exactTitlePrefix?: string;
  exactH1Prefix?: string;
}> = [
  {
    path: '/word-counter',
    primary: 'word counter',
    secondary: ['word count', 'words counter', 'word count online'],
  },
  {
    path: '/character-counter',
    primary: 'character counter',
    secondary: ['character count', 'char count', 'letter counter', 'how many characters is this'],
  },
  {
    path: '/image-to-text',
    primary: 'image to text',
    secondary: [
      'image to text converter',
      'copy text from image',
      'extract text from image',
      'picture to text',
      'photo to text',
      'take text from image',
      'get text from screenshot',
    ],
  },
  {
    path: '/pdf-to-word',
    primary: 'pdf to word',
    secondary: ['pdf to docx', 'pdf to word converter', 'convert pdf to word free'],
  },
  {
    path: '/word-to-pdf',
    primary: 'word to pdf',
    secondary: ['free', 'online'],
  },
  {
    path: '/merge-pdf',
    primary: 'merge pdf',
    secondary: ['free', 'online'],
  },
  {
    path: '/ai-content-detector',
    primary: 'ai checker',
    secondary: ['ai detector', 'ai content detector', 'chatgpt detector'],
    exactTitlePrefix: 'AI Checker & AI Content Detector - Free',
  },
  {
    path: '/ai-humanizer',
    primary: 'ai humanizer',
    secondary: ['humanize ai', 'humanize ai text', 'humanizer'],
  },
  {
    path: '/text-to-image',
    primary: 'ai image generator',
    secondary: ['text to image', 'ai photo generator', 'free ai image generator'],
    exactTitlePrefix: 'AI Image Generator (Text to Image) - Free',
    exactH1Prefix: 'AI Image Generator (Text to Image) - Free',
  },
  {
    path: '/youtube-tag-generator',
    primary: 'youtube tag generator',
    secondary: ['tag generator', 'youtube tags', 'youtube tag generator for shorts'],
  },
];

describe('SEO Content, Metadata & Internal Linking Audit', () => {
  const validPaths = new Set(ALL_PAGE_ROUTES.map((p) => p.path));
  const guides = getAllGuidesServer();

  it('enforces unique 50-60 char titles and 140-155 char meta descriptions across all routes and guides', () => {
    const titles = new Map<string, string>();
    const metas = new Map<string, string>();

    for (const page of ALL_PAGE_ROUTES) {
      expect(
        page.title.length,
        `${page.path} title "${page.title}" length=${page.title.length}`
      ).toBeGreaterThanOrEqual(50);
      expect(
        page.title.length,
        `${page.path} title "${page.title}" length=${page.title.length}`
      ).toBeLessThanOrEqual(60);

      expect(
        page.metaDescription.length,
        `${page.path} meta length=${page.metaDescription.length}`
      ).toBeGreaterThanOrEqual(140);
      expect(
        page.metaDescription.length,
        `${page.path} meta length=${page.metaDescription.length}`
      ).toBeLessThanOrEqual(155);

      expect(titles.has(page.title), `Duplicate title on ${page.path} and ${titles.get(page.title)}`).toBe(false);
      titles.set(page.title, page.path);

      expect(
        metas.has(page.metaDescription),
        `Duplicate metaDescription on ${page.path} and ${metas.get(page.metaDescription)}`
      ).toBe(false);
      metas.set(page.metaDescription, page.path);
    }

    for (const guide of guides) {
      expect(
        guide.title.length,
        `Guide ${guide.slug} title "${guide.title}" length=${guide.title.length}`
      ).toBeGreaterThanOrEqual(50);
      expect(
        guide.title.length,
        `Guide ${guide.slug} title "${guide.title}" length=${guide.title.length}`
      ).toBeLessThanOrEqual(60);

      expect(
        guide.description.length,
        `Guide ${guide.slug} description length=${guide.description.length}`
      ).toBeGreaterThanOrEqual(140);
      expect(
        guide.description.length,
        `Guide ${guide.slug} description length=${guide.description.length}`
      ).toBeLessThanOrEqual(155);

      expect(titles.has(guide.title), `Duplicate guide title on ${guide.slug}`).toBe(false);
      titles.set(guide.title, `/guides/${guide.slug}`);

      expect(metas.has(guide.description), `Duplicate guide description on ${guide.slug}`).toBe(false);
      metas.set(guide.description, `/guides/${guide.slug}`);
    }
  });

  it('requires 8 search-question FAQs (40-80 word answers), 4 distinct related tools, and >=2 guides per tool', () => {
    const toolKeys = Object.keys(TOOL_CONTENT_MAP);
    expect(toolKeys.length).toBeGreaterThanOrEqual(91);

    for (const path of toolKeys) {
      const content = TOOL_CONTENT_MAP[path];
      expect(content.faqs.items, `${path} must have 8 FAQs`).toHaveLength(8);

      content.faqs.items.forEach((faq, idx) => {
        expect(faq.question.trim().endsWith('?'), `${path} FAQ #${idx + 1} question must end with ?`).toBe(true);
        const wordCount = faq.answer.trim().split(/\s+/).length;
        expect(wordCount, `${path} FAQ #${idx + 1} answer words=${wordCount}`).toBeGreaterThanOrEqual(40);
        expect(wordCount, `${path} FAQ #${idx + 1} answer words=${wordCount}`).toBeLessThanOrEqual(80);
      });

      expect(content.relatedTools.items, `${path} must have 4 relatedTools`).toHaveLength(4);
      const seenRelated = new Set<string>();
      for (const rel of content.relatedTools.items) {
        expect(rel.path, `${path} relatedTools self-link`).not.toBe(path);
        expect(validPaths.has(rel.path), `${path} invalid related tool path ${rel.path}`).toBe(true);
        expect(seenRelated.has(rel.path), `${path} duplicate related tool ${rel.path}`).toBe(false);
        seenRelated.add(rel.path);
      }

      const matchedGuides = getGuidesForToolServer(path);
      expect(matchedGuides.length, `${path} matched guides=${matchedGuides.length}`).toBeGreaterThanOrEqual(2);

      const rawLower = JSON.stringify(content).toLowerCase();
      for (const forbidden of FORBIDDEN_STRINGS) {
        expect(rawLower.includes(forbidden), `${path} contains forbidden string "${forbidden}"`).toBe(false);
      }
    }
  });

  it('includes all 7 new long-tail preset pages (>=700 words each) and the 1,000-words guide', () => {
    for (const presetPath of NEW_PRESET_PATHS) {
      const page = SEO_PAGES[presetPath];
      const content = TOOL_CONTENT_MAP[presetPath];
      expect(page, `Missing SEO_PAGES entry for ${presetPath}`).toBeDefined();
      expect(content, `Missing TOOL_CONTENT_MAP entry for ${presetPath}`).toBeDefined();

      const rawText = [page.h1, page.intro, JSON.stringify(content)]
        .join(' ')
        .replace(/"[^"]+":/g, ' ');
      const wordCount = rawText.trim().split(/\s+/).length;
      expect(wordCount, `${presetPath} wordCount=${wordCount}`).toBeGreaterThanOrEqual(700);
    }

    const guide = guides.find((g) => g.slug === 'how-many-pages-is-1000-words');
    expect(guide).toBeDefined();
    expect(guide!.wordCount).toBeGreaterThanOrEqual(600);
    for (const forbidden of FORBIDDEN_STRINGS) {
      for (const g of guides) {
        expect(g.rawMarkdown.toLowerCase().includes(forbidden)).toBe(false);
      }
    }
  });

  it('includes all 17 new PDF, Image, and Text tools in navigation menus and with >=700 words each', () => {
    for (const toolPath of NEW_BATCH_TOOL_PATHS) {
      const page = SEO_PAGES[toolPath];
      const content = TOOL_CONTENT_MAP[toolPath];
      expect(page, `Missing SEO_PAGES entry for ${toolPath}`).toBeDefined();
      expect(page.isSubpage, `${toolPath} must appear in main menus (isSubpage should be falsy)`).toBeFalsy();
      expect(content, `Missing TOOL_CONTENT_MAP entry for ${toolPath}`).toBeDefined();

      const rawText = [page.h1, page.intro, JSON.stringify(content)]
        .join(' ')
        .replace(/"[^"]+":/g, ' ');
      const wordCount = rawText.trim().split(/\s+/).length;
      expect(wordCount, `${toolPath} wordCount=${wordCount}`).toBeGreaterThanOrEqual(700);
    }
  });

  it('places primary and secondary keywords cleanly across title, H1, opening sentences, H2s, and FAQs for priority pages', () => {
    for (const spec of PRIORITY_KEYWORD_SPECS) {
      const page = SEO_PAGES[spec.path];
      const content = TOOL_CONTENT_MAP[spec.path];
      expect(page).toBeDefined();
      expect(content).toBeDefined();

      const pri = spec.primary.toLowerCase();
      expect(page.title.toLowerCase().startsWith(pri), `${spec.path} title="${page.title}"`).toBe(true);
      if (spec.exactTitlePrefix) {
        expect(page.title.startsWith(spec.exactTitlePrefix)).toBe(true);
      }
      if (spec.exactH1Prefix) {
        expect(page.h1.startsWith(spec.exactH1Prefix)).toBe(true);
      }
      expect(page.h1.toLowerCase()).toContain(pri);

      const firstIntroSentence = (page.intro.split(/[.!?]/)[0] || '').toLowerCase();
      expect(firstIntroSentence, `${spec.path} intro first sentence`).toContain(pri);

      const firstWhatSentence = (content.whatIs.paragraphs[0]?.split(/[.!?]/)[0] || '').toLowerCase();
      expect(firstWhatSentence, `${spec.path} whatIs first sentence`).toContain(pri);

      const headingsText = [
        content.whatIs.heading,
        content.howToUse.heading,
        content.example.heading,
        content.tipsAndMistakes.heading,
        content.faqs.heading,
        content.relatedTools.heading,
      ]
        .join(' | ')
        .toLowerCase();

      expect(headingsText, `${spec.path} H2 headings missing primary "${pri}"`).toContain(pri);

      const headingsAndFaqsText = `${headingsText} ${JSON.stringify(content.faqs)}`.toLowerCase();
      for (const sec of spec.secondary) {
        expect(
          headingsAndFaqsText,
          `${spec.path} missing secondary keyword "${sec}" in H2s/FAQs`
        ).toContain(sec.toLowerCase());
      }
    }
  });
});
