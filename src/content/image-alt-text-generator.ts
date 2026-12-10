import { ToolSeoContent } from './types';

export const imageAltTextGeneratorContent: ToolSeoContent = {
  toolName: 'Image Alt Text Generator',
  path: '/image-alt-text-generator',
  whatIs: {
    heading: 'What is the Image Alt Text Generator?',
    paragraphs: [
      'The Image Alt Text Generator is a specialized visual search optimization tool designed to craft accessible, descriptive alt tags and search-ready image filenames for Google Images and multimodal AI search models. While many website owners treat image alt text as an afterthought or repeat generic keywords, modern search engines utilize computer vision to verify whether image descriptions are genuine and helpful. This tool generates 5 distinct image archetypes—ranging from hero banners and step-by-step tutorial screenshots to process infographics and comparison tables—pairing each with low-difficulty long-tail keyphrases to maximize visual search discoverability and satisfy accessibility guidelines.',
    ],
  },
  howToUse: {
    heading: 'How to use the Image Alt Text Generator',
    steps: [
      {
        step: 1,
        title: 'Provide your primary focus keyphrase',
        description:
          'Enter the core topic or keyword of your page into the primary keyphrase input (e.g., "standing desk setup", "technical SEO checklist", or "sourdough bread baking").',
      },
      {
        step: 2,
        title: 'Add your article title and context',
        description:
          'Include your complete page title and select your content format (such as Tutorial, SaaS Tool, or Affiliate Review) to provide the AI engine with contextual semantic awareness.',
      },
      {
        step: 3,
        title: 'Generate the 5 Power Image Alt Tags',
        description:
          'Click the generate button to create 5 distinct, highly descriptive image alt descriptions strictly between 80 and 150 characters, complete with hyphenated .webp filename suggestions.',
      },
      {
        step: 4,
        title: 'Test custom alt tags in the Interactive Quality Tester',
        description:
          'Paste any custom alt tag into the real-time quality tester to evaluate character length, keyword stuffing risks, and multimodal recognition scores.',
      },
      {
        step: 5,
        title: 'Copy or export your image tags and filenames',
        description:
          'Use the "Copy All 5" button to copy clean HTML snippets directly into your CMS media library, or click "Export TXT" to share with your content creation and design teams.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A fitness and ergonomics blogger is publishing a detailed guide reviewing dual-motor electric standing desks.',
    input: {
      'Target Keyword': 'electric standing desk',
      'Article Title': 'Adjustable Dual-Motor Ergonomic Standing Desk Review 2026',
      'Content Format': 'Affiliate Review / Product Guide',
    },
    output: {
      'Hero Image Alt Text':
        'Dual-motor electric standing desk in modern home office with cable management tray and dual monitor setup for ergonomic posture',
      'Recommended Filename': 'dual-motor-electric-standing-desk-home-office-setup.webp',
      'Infographic Alt Text':
        'Comparison matrix infographic diagram showing height adjustment range, motor speed, and weight capacity for electric standing desks',
      'Recommended Filename 2': 'electric-standing-desk-height-range-comparison-chart.webp',
      'Target Long-Tail Keyphrase': 'electric standing desk for ergonomic home office (KD 17 • Easy)',
    },
    explanation:
      'The generated alt tags describe the visual elements of the image realistically while naturally incorporating low-difficulty, high-intent keywords that rank well in Google Images and multimodal search overviews.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Write natural descriptions rather than comma-stuffed keyword lists: Screen readers read alt text aloud to visually impaired users. A stuffed list like "desk, standing desk, cheap desk, best desk" creates a dreadful user experience and can trigger search spam filters.',
      'Always rename your image files before uploading: Generic camera filenames like "IMG_4921.png" miss an easy search signal. Rename files to clean, hyphenated lowercase names like "ergonomic-standing-desk-setup.webp".',
      'Keep alt descriptions between 80 and 150 characters: Descriptions under 40 characters often lack sufficient visual detail, while descriptions exceeding 175 characters may overwhelm screen readers.',
      'Never include raw file extensions in alt text: Avoid text like "alt=\'standing desk photo.jpg\'". Screen readers literally announce the word "dot J-P-G", creating confusion for listeners.',
      'Specify width and height attributes in your HTML: Providing explicit image dimensions prevents Cumulative Layout Shift (CLS), improving your Core Web Vitals performance score.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'What is the primary purpose of image alt text?',
        answer:
          'Image alt text serves two primary purposes: accessibility and search engine indexing. It provides a text alternative for visually impaired users utilizing screen readers, and it helps search engine crawlers understand the content and visual subject matter of an image to rank it appropriately in Google Images and AI Overviews.',
      },
      {
        question: 'Should decorative images have alt text?',
        answer:
          'Decorative images—such as geometric background patterns, subtle dividers, or visual icons that convey no substantive information—should use an empty alt attribute (alt="") or be implemented via CSS background images. This signals to screen readers to skip the element rather than announcing distracting filenames.',
      },
      {
        question: 'How do multimodal search engines like Google Lens evaluate images?',
        answer:
          'Modern multimodal engines combine computer vision algorithms with surrounding textual context and alt text. If your image depicts an office desk, Google computer vision identifies the objects and cross-references your alt tag and caption. Accurate, descriptive alt tags significantly increase your eligibility for visual citations in AI search overviews.',
      },
      {
        question: 'Why is .webp the recommended image file format?',
        answer:
          'WebP is a modern image format developed by Google that provides superior lossless and lossy compression compared to traditional PNG and JPEG formats. WebP images are typically 25% to 35% smaller in file size while preserving high visual quality, which directly reduces page load times and boosts mobile Core Web Vitals.',
      },
      {
        question: 'Can image alt text help my website rank for regular web searches?',
        answer:
          'Yes. While alt text is most influential for Google Images rankings, Google also considers image alt tags as contextual topical signals for the overall web page. High-quality, relevant images with descriptive alt text reinforce topical authority and enhance reader dwell time, which indirectly supports overall rankings.',
      },
      {
        question: 'How many images should I include in a standard blog post?',
        answer:
          'For a standard 1,500 to 2,000-word article, including 3 to 5 relevant visual assets—such as a featured hero banner, a practical walkthrough screenshot, and a summary diagram or comparison table—breaks up long walls of text, increases user engagement, and offers multiple visual search entry points.',
      },
      {
        question: 'Should alt text begin with "Image of" or "Photo of"?',
        answer:
          'No, omit redundant prefixes like "image of" or "picture of" because screen readers already announce that the element is a graphic before reading your alt string. Jump straight into describing the concrete subject, action, and setting so listeners and image crawlers receive maximum context without filler.',
      },
      {
        question: 'Can I use the exact same alt text on two different product images?',
        answer:
          'No, duplicating identical alt text across multiple images confuses screen-reader users and wastes opportunities to describe distinct visual angles or features. Write unique alt attributes tailored to what each specific photo shows, such as side profiles, close-up controls, packaging details, or real-world usage scenes.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Image Compressor',
        path: '/image-compressor',
        description: 'Compress generated WebP, JPG, and PNG assets smaller without visible quality loss.',
      },
      {
        name: 'Schema Markup Generator',
        path: '/schema-markup-generator',
        description: 'Pair your visual assets with Schema.org ImageObject structured data for Google Discover cards.',
      },
      {
        name: 'SERP Snippet Preview',
        path: '/serp-snippet-preview',
        description: 'Ensure your article title and meta description match the visual topics of your images.',
      },
      {
        name: 'Content Audit',
        path: '/content-audit',
        description: 'Audit your draft to ensure keywords and media captions blend naturally into the body copy.',
      },
    ],
  },
};
