import { ToolSeoContent } from './types';

export const headingStructureCheckerContent: ToolSeoContent = {
  toolName: 'HTML Heading Structure Checker',
  path: '/heading-structure-checker',
  whatIs: {
    heading: 'What is the HTML Heading Structure Checker?',
    paragraphs: [
      'The HTML Heading Structure Checker is a deterministic HTML parser that extracts every <h1> through <h6> element from pasted page source in exact document order and renders an indented outline tree. Clear heading hierarchy helps both screen-reader users navigating by landmarks and search crawlers interpreting how subsections relate to the primary topic.',
      'Before extracting headings, the parser ignores HTML comments, <script> blocks, and <style> rules, strips nested inline formatting tags like <span> or <a>, and decodes common HTML entities. It automatically flags common structural problems including missing <h1> tags, multiple <h1> headings, empty heading elements, subheadings preceding the <h1>, and skipped heading levels.',
    ],
  },
  howToUse: {
    heading: 'How to use the HTML Heading Structure Checker',
    steps: [
      {
        step: 1,
        title: 'Copy HTML source from your page or CMS',
        description:
          'Right-click a published page and choose View Page Source (or copy HTML from your CMS/template editor) containing your main content markup.',
      },
      {
        step: 2,
        title: 'Paste the HTML into the input editor',
        description:
          'Paste the raw HTML fragment or full document into the left-hand code box. Parsing runs instantaneously in your browser.',
      },
      {
        step: 3,
        title: 'Inspect counts and the indented outline tree',
        description:
          'Review the total count per heading level (H1 through H6) and scan the indented visual tree to confirm sections nest logically.',
      },
      {
        step: 4,
        title: 'Resolve flagged errors and hierarchy warnings',
        description:
          'Address any red errors (such as missing H1) or amber warnings (such as jumping from H2 directly to H4 or leaving empty spacer headings).',
      },
      {
        step: 5,
        title: 'Copy the clean heading outline',
        description:
          'Click Copy Outline to export a plain-text indented list of every heading for editorial briefs, accessibility audits, or developer tickets.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A developer audits a blog article template where a designer chose <h4> purely for visual font sizing inside a section under an <h2>.',
    input: {
      'Pasted HTML': '<h1>Cloud Storage Guide</h1><h2>Security Features</h2><h4>Encryption at Rest</h4><h2>Pricing Plans</h2>',
    },
    output: {
      'Heading Counts': 'H1: 1, H2: 2, H3: 0, H4: 1',
      'Tree Sequence': 'H1 -> H2 -> H4 (flagged) -> H2',
      'Detected Warning': 'Skipped heading level at #3: H2 jumps directly to H4 ("Encryption at Rest").',
    },
    explanation:
      'Replacing the decorative <h4> tag with an <h3> styled with the desired CSS class preserves exact visual typography while restoring unbroken H1 -> H2 -> H3 accessibility and document structure.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Never select heading tags based on visual font size: Use CSS classes for typography styling and choose H2, H3, or H4 strictly according to outline depth.',
      'Audit theme headers and footers for hidden heading tags: Many CMS themes wrap the site navbar logo in <h1> or footer column titles in <h2>/<h3>, polluting your document outline.',
      'Avoid empty heading tags used for vertical spacing: Empty tags like <h2>&nbsp;</h2> confuse screen readers that announce headings to visually impaired visitors.',
      'Keep one primary <h1> describing the main topic: While HTML allows multiple H1s inside separate sections, sticking to a single clear H1 simplifies hierarchy auditing.',
      'Do not skip levels when stepping deeper into subsections: Stepping cleanly from H2 to H3 (and H3 to H4) creates predictable navigation. Stepping back up from H4 to H2 is completely valid.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Is skipping a heading level like H2 to H4 bad for SEO?',
        answer:
          'Skipping a heading level rarely causes a standalone ranking penalty, yet it breaks WCAG accessibility guidelines for screen-reader navigation and confuses automated outline parsers. Fixing skipped heading levels by swapping decorative H4 tags to styled H3 tags keeps your visual typography intact while making page structure clear.',
      },
      {
        question: 'Can a page have more than one H1 tag?',
        answer:
          'Modern search engines can parse documents containing multiple H1 elements without failing to index the content. However, keeping a single descriptive H1 dedicated to the primary page topic remains the cleanest standard for WCAG accessibility compliance, editorial clarity, and predictable outline extraction across assistive technologies and crawlers.',
      },
      {
        question: 'Is stepping back from H4 to H2 considered a skipped level?',
        answer:
          'No, heading hierarchies naturally step back up whenever you close a detailed subsection and open a new top-level section. Only downward jumps greater than one level, such as stepping straight from H1 to H3 or from H2 to H4, break sequential hierarchy and trigger a skipped-level warning.',
      },
      {
        question: 'Why does my template have extra H2s that I did not write in my article?',
        answer:
          'Navigation drawers, cookie consent modals, newsletter signup widgets, and related-post sidebars often inject heading tags outside your main editorial body. Pasting full rendered page source into this checker reveals hidden template headings so developers can replace layout labels with styled paragraph or span elements cleanly.',
      },
      {
        question: 'Does this checker execute any JavaScript inside pasted HTML?',
        answer:
          'No, pasted HTML is parsed strictly as plain text inside your browser using deterministic string extraction after stripping script blocks, style tags, and HTML comments. Nothing is injected into the live DOM or sent across external networks, making it safe for auditing private or unreleased page templates.',
      },
      {
        question: 'Can I inspect headings with nested icons or links inside them?',
        answer:
          'Yes, when your HTML includes nested anchor links, bold spans, badge counters, or inline SVG icons inside heading elements, the parser strips internal markup and decodes standard HTML entities to display clean readable heading text along with accurate hierarchy depth and character status.',
      },
      {
        question: 'Why should footer column titles not use H2 or H3 tags?',
        answer:
          'Footer labels like Quick Links, Company, or Legal describe site-wide navigation menus rather than topical sections of the article above them. Assigning H2 or H3 tags to footer columns pollutes the document outline for screen-reader users; styling paragraph or span tags looks identical visually without skewing hierarchy.',
      },
      {
        question: 'How should I handle empty spacer headings flagged by the checker?',
        answer:
          'Empty heading elements such as blank H2 tags inserted by rich-text editors to add vertical whitespace announce confusing blank stops to screen-reader visitors. Delete any empty heading tags in your CMS source view and control vertical spacing using CSS margin or padding rules on surrounding blocks instead.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Content Outline Generator',
        path: '/content-outline-generator',
        description: 'Plan structured H2 and H3 blog article outlines before drafting HTML.',
      },
      {
        name: 'Content Audit',
        path: '/content-audit',
        description: 'Analyze Markdown/HTML headings alongside keyword density and Flesch readability.',
      },
      {
        name: 'Meta Tag Analyzer',
        path: '/meta-tag-analyzer',
        description: 'Fetch any live webpage URL to audit headings alongside title, meta, and JSON-LD tags.',
      },
      {
        name: 'Word Counter',
        path: '/word-counter',
        description: 'Measure word count, sentences, paragraphs, and reading time for your copy.',
      },
    ],
  },
};
