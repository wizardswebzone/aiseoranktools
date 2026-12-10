import { ToolSeoContent } from './types';

export const robotsTxtSitemapGeneratorContent: ToolSeoContent = {
  toolName: 'Robots.txt & XML Sitemap Generator',
  path: '/robots-txt-sitemap-generator',
  whatIs: {
    heading: 'What is the Robots.txt & XML Sitemap Generator?',
    paragraphs: [
      'The Robots.txt & XML Sitemap Generator is a 100% free technical SEO utility that creates robots.txt crawl directives and XML sitemap files in your browser. Without a properly configured robots.txt file, search crawlers may spend time fetching private admin folders, internal search query results, or temporary shopping carts instead of your main articles and landing pages. This tool formats syntax-checked directives and explicit sitemap declarations to guide search crawlers to your indexable URLs while keeping non-public paths excluded.',
    ],
  },
  howToUse: {
    heading: 'How to use the Robots.txt & XML Sitemap Generator',
    steps: [
      {
        step: 1,
        title: 'Enter your canonical website domain URL',
        description:
          'Type your complete, secure website URL (including https:// and your exact subdomain) into the domain field. The tool uses this address to construct your exact XML sitemap location directive.',
      },
      {
        step: 2,
        title: 'Select your sitemap filename convention',
        description:
          'Choose your sitemap naming structure from the dropdown menu (e.g., standard "sitemap.xml", multi-index "sitemap_index.xml", or pages-specific "pages-sitemap.xml").',
      },
      {
        step: 3,
        title: 'Configure crawl protection rule toggles',
        description:
          'Toggle essential protection rules based on your site platform: allow critical admin-ajax scripts, protect WooCommerce checkout pages, block internal search queries (/?s=), and safeguard core private directories.',
      },
      {
        step: 4,
        title: 'Review the generated robots.txt output',
        description:
          'Inspect the real-time code preview window. Ensure the User-agent: * directive is followed by appropriate Disallow and Allow instructions and ends with the full Sitemap: URL declaration.',
      },
      {
        step: 5,
        title: 'Download or copy and deploy to your server',
        description:
          'Click "Download robots.txt" to save the file for uploading to your web server root directory (public_html), or click "Copy robots.txt" to paste directly into your platform technical SEO settings.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A webmaster launching a new content and e-commerce portal needs to prevent search engines from crawling checkout pages and duplicate search queries while ensuring fast indexing.',
    input: {
      'Website Domain': 'https://mysiteexample.com',
      'Sitemap Filename': 'sitemap_index.xml',
      'Protect WooCommerce Cart/Checkout': 'Enabled (Yes)',
      'Block Internal Search Queries': 'Enabled (Yes)',
    },
    output: {
      'Generated Directives':
        'User-agent: *\nDisallow: /admin/\nDisallow: /wp-admin/\nAllow: /wp-admin/admin-ajax.php\nDisallow: /?s=\nDisallow: /cart/\nDisallow: /checkout/\nAllow: /uploads/\nSitemap: https://mysiteexample.com/sitemap_index.xml',
      'Deployment Path': 'https://mysiteexample.com/robots.txt',
      'Crawl Budget Protection': 'Active • Duplicate search and cart URLs blocked',
    },
    explanation:
      'This configuration ensures Googlebot does not waste server resources crawling ephemeral shopping carts or duplicate search URLs, while keeping the door wide open for blog posts, products, media uploads, and sitemap indexing.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Never disallow CSS or JavaScript assets: Googlebot needs CSS and JS files to render pages and evaluate mobile responsiveness. Blocking /assets/ or /wp-includes/js/ can severely harm your search rankings.',
      'Do not use robots.txt for sensitive password protection: Disallow tells honest search crawlers not to index a URL; it does not block public access. Use HTTP authentication or server passwords for private data.',
      'Remember that robots.txt is case-sensitive: In robots.txt syntax, "Disallow: /Folder/" does not block "/folder/". Always double-check path capitalization against your actual server structure.',
      'Place the file strictly at the root domain: Robots.txt must be located at the root (example.com/robots.txt). Placing it in a subfolder (like example.com/blog/robots.txt) will be ignored by search bots.',
      'Submit your sitemap directly in Google Search Console: Adding the Sitemap line to robots.txt is helpful, and submitting your sitemap URL in Google Search Console notifies Google directly of its location.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'What is the purpose of a robots.txt file?',
        answer:
          'A robots.txt file is a standard plain-text directive file placed at the root directory of a website that instructs search engine crawlers like Googlebot which URL paths or asset directories they may request from your server. Website owners use it primarily to guide crawler traffic away from low-value utility URLs.',
      },
      {
        question: 'Does Disallow in robots.txt prevent a page from showing on Google?',
        answer:
          'Not always, because if external websites link directly to a disallowed URL with descriptive anchor text, Google can still index the URL in search results without crawling page contents. To exclude a page from search results reliably, allow crawling temporarily and place a noindex meta tag or X-Robots-Tag header.',
      },
      {
        question: 'What is an XML sitemap and why do I need one?',
        answer:
          'An XML sitemap is a machine-readable index file listing important canonical URLs across your website alongside optional lastmod modification dates. Publishing an accurate XML sitemap gives search crawlers a clean discovery roadmap so new articles, product launches, and updated guides get found faster without relying solely on deep internal links.',
      },
      {
        question: 'Why should I block internal search result pages (/?s=)?',
        answer:
          'Internal search result URLs frequently spawn thousands of thin, duplicate, or infinite parameter combinations that add zero standalone search value for external searchers. Disallowing internal search query paths in robots.txt keeps search bots focused on your high-value landing pages and editorial guides instead of wasting server bandwidth on query loops.',
      },
      {
        question: 'How do I check if my robots.txt file is functioning?',
        answer:
          'Open a browser tab and visit your exact root domain followed by /robots.txt over HTTPS to verify HTTP 200 plain-text delivery. Afterward, test specific URL paths in our Robots.txt Tester or review the Robots.txt report inside Google Search Console Settings to confirm essential assets remain accessible.',
      },
      {
        question: 'What is crawl budget and why does it matter?',
        answer:
          'Crawl budget describes the combination of crawl rate limit and crawl demand that determines how many URLs Googlebot fetches on your domain over time. On large e-commerce catalogs or multi-thousand-page sites, trimming duplicate cart, filter, and admin URLs in robots.txt focuses crawling on revenue-generating and updated pages.',
      },
      {
        question: 'Should I block JavaScript, CSS, or image folders in robots.txt?',
        answer:
          'No, modern Googlebot renders live webpages just like a headless browser to verify mobile layout, Core Web Vitals, and visible content. Blocking stylesheets, scripts, or product images in robots.txt prevents proper page rendering and can severely harm organic rankings across both desktop and mobile search results.',
      },
      {
        question: 'Can robots.txt block AI training bots separately from Google Search?',
        answer:
          'Yes, you can add dedicated User-agent blocks for specific crawlers—such as GPTBot or CCBot—above or below your wildcard User-agent rules. Keep in mind that robots.txt is voluntary for well-behaved crawlers; sensitive private files still require real server-side authentication rather than relying on Disallow lines.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Robots.txt Tester',
        path: '/robots-txt-tester',
        description: 'Test Googlebot longest-match rules, wildcards, and path exclusions before deploying.',
      },
      {
        name: 'Sitemap Validator',
        path: '/sitemap-validator',
        description: 'Validate XML sitemap syntax, loc URLs, and lastmod dates locally in your browser.',
      },
      {
        name: 'Schema Markup Generator',
        path: '/schema-markup-generator',
        description: 'Provide structured JSON-LD data to complement your crawlable sitemap architecture.',
      },
      {
        name: 'SERP Snippet Preview',
        path: '/serp-snippet-preview',
        description: 'Ensure the pages listed in your XML sitemap display compelling, 60-character Google title tags.',
      },
    ],
  },
};
