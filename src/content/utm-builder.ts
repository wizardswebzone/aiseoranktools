import { ToolSeoContent } from './types';

export const utmBuilderContent: ToolSeoContent = {
  toolName: 'UTM Campaign URL Builder & QR Code Generator',
  path: '/utm-builder',
  whatIs: {
    heading: 'What is the UTM Campaign URL Builder?',
    paragraphs: [
      'The UTM Campaign URL Builder creates standardized Urchin Tracking Module (UTM) query parameters for Google Analytics 4 (GA4), Plausible, Matomo, and CRM attribution reporting—paired with instant client-side QR code generation in downloadable PNG and SVG formats. Consistent UTM tagging eliminates "(direct) / (none)" dark traffic blind spots when links are shared across paid ads, newsletters, social posts, and offline print materials.',
      'The builder preserves existing non-UTM query parameters and hash fragments (#section), offers one-click channel presets for Facebook, Google Ads, and Email Newsletters, enforces lowercase formatting with clean underscore or hyphen spacing, and supports Bulk URL mode for tagging multiple landing pages simultaneously.',
      'Marketing teams, event organizers, and newsletter publishers can quickly enforce unified naming conventions across paid acquisition, email drips, partner placements, and physical print QR codes without managing complex spreadsheets or exposing campaign links to external URL shorteners.',
    ],
  },
  howToUse: {
    heading: 'How to use the UTM Campaign URL Builder',
    steps: [
      {
        step: 1,
        title: 'Enter your destination URL (or switch to Bulk Mode)',
        description:
          'Paste your landing page URL in Single URL mode, or toggle Bulk URLs to tag a list of multiple destination links at once.',
      },
      {
        step: 2,
        title: 'Click a channel preset or fill UTM fields manually',
        description:
          'Use quick presets for Facebook, Google Ads, or Newsletter to prefill standard utm_source and utm_medium values, or enter custom source, medium, campaign, term, and content parameters.',
      },
      {
        step: 3,
        title: 'Configure lowercase & whitespace normalization',
        description:
          'Keep Force Lowercase enabled so "LinkedIn" and "linkedin" never fracture GA4 reporting tables, and choose underscore (_) or hyphen (-) spacing.',
      },
      {
        step: 4,
        title: 'Copy the generated campaign URL',
        description:
          'Verify that existing query strings and anchor hashes stay intact, then click Copy Campaign URL.',
      },
      {
        step: 5,
        title: 'Download the live QR code (PNG or SVG)',
        description:
          'In Single Mode, use the auto-generated scannable QR code on flyers, event slides, packaging, or receipts and export high-resolution PNG or vector SVG files.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A growth marketer creates a tagged tracking link and printable booth QR code for a weekly newsletter CTA pointing to a pricing FAQ anchor.',
    input: {
      'Destination URL': 'https://example.com/pricing?currency=usd#faq',
      'utm_source': 'newsletter',
      'utm_medium': 'email',
      'utm_campaign': 'weekly_digest',
      'utm_content': 'hero_cta',
    },
    output: {
      'Generated URL': 'https://example.com/pricing?currency=usd&utm_source=newsletter&utm_medium=email&utm_campaign=weekly_digest&utm_content=hero_cta#faq',
      'QR Code Asset': 'Instant scannable PNG & SVG downloaded locally',
    },
    explanation:
      'Existing ?currency=usd stays intact alongside the four clean lowercase UTM parameters, while #faq remains anchored at the very end of the URL as required by browser URL specifications.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Never use UTM tags on internal website links: Putting utm_source parameters on internal header or banner links overwrites the visitor’s original organic or ad attribution mid-session.',
      'Enforce strict lowercase naming conventions: Analytics platforms treat utm_source=Facebook and utm_source=facebook as two separate traffic sources.',
      'Align utm_medium with GA4 Default Channel Grouping rules: Standard values such as "cpc", "email", "paid_social", "social", and "referral" map cleanly into built-in GA4 channels.',
      'Never store personal data (email addresses, names, phone numbers) in UTM parameters: Sending PII in URLs violates analytics terms of service and exposes data in browser history.',
      'Ensure canonical tags strip UTM parameters: Tagged campaign links should always point rel="canonical" back to the clean parameter-free URL.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Which UTM parameters are required versus optional?',
        answer:
          'Three parameters—utm_source (traffic referrer), utm_medium (marketing channel such as cpc or email), and utm_campaign (specific promotion identifier)—are standard for accurate GA4 channel grouping. Optional parameters utm_term and utm_content help distinguish paid search keywords, ad creatives, or competing call-to-action button placements during split tests.',
      },
      {
        question: 'Can I put UTM parameters on QR codes for print flyers or events?',
        answer:
          'Yes, assigning dedicated UTM tags like utm_source=event_flyer&utm_medium=qr&utm_campaign=trade_show to your QR code destination lets Google Analytics separate offline print scans from direct traffic. Download the built-in vector SVG QR code for flyers, signage, or packaging so offline conversion tracking works seamlessly alongside digital ads.',
      },
      {
        question: 'Does this builder preserve existing query parameters and #hash anchors?',
        answer:
          'Yes, standard browser URL parsing retains any existing non-UTM query keys—such as currency, product variant, or language parameters—without overwriting them. Hash fragments such as #pricing or #faq are automatically moved to the very end after all UTM query parameters so deep-page jump links continue working properly.',
      },
      {
        question: 'Should I choose PNG or SVG when downloading a QR code?',
        answer:
          'Download PNG for quick slide decks, Notion documents, email graphics, and social shares at fixed resolution. Choose SVG whenever sending assets to print shops for brochures, posters, event banners, or product boxes, because vector paths scale cleanly to any physical print dimension without blurriness or jagged pixels.',
      },
      {
        question: 'Do UTM parameters hurt search engine rankings?',
        answer:
          'No, search engines expect campaign attribution parameters on external ad and social links and do not penalize UTM-tagged URLs. Simply make sure every landing page includes a clean self-referencing rel="canonical" link tag pointing back to the parameter-free URL so authority never splits across tagged campaign variations.',
      },
      {
        question: 'Are my campaign URLs or QR codes sent to any external server?',
        answer:
          'No, both campaign URL assembly—including Bulk Mode spreadsheet generation—and QR code matrix rendering execute 100% locally in your browser using deterministic TypeScript. Upcoming product launch URLs, private partner tracking codes, and internal campaign naming conventions never leave your device or touch external APIs.',
      },
      {
        question: 'Why should UTM values always use lowercase letters?',
        answer:
          'Analytics platforms including Google Analytics 4 treat URL query values as case-sensitive strings. Tagging one newsletter link as utm_source=Newsletter and another as utm_source=newsletter splits traffic across two separate rows in reports; enforcing lowercase ensures unified attribution totals across teams and channels.',
      },
      {
        question: 'Should I add UTM parameters to internal links on my own website?',
        answer:
          'Never place UTM parameters on internal banners, header menus, or blog CTAs pointing between pages on your own site. Clicking an internal UTM link overwrites the visitor’s original organic search or paid ad attribution mid-session, corrupting conversion reports and inflating internal referrals artificially.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Canonical Tag Generator',
        path: '/canonical-tag-generator',
        description: 'Verify canonical tags ignore utm_* parameters cleanly.',
      },
      {
        name: 'URL Slug Generator',
        path: '/url-slug-generator',
        description: 'Create short, readable destination paths before building campaign links.',
      },
      {
        name: 'Redirect Generator',
        path: '/redirect-generator',
        description: 'Create clean vanity shortlinks redirecting to tagged campaign destinations.',
      },
      {
        name: 'Open Graph Generator',
        path: '/open-graph-generator',
        description: 'Customize how your campaign URLs preview across Facebook, LinkedIn, X, and WhatsApp.',
      },
    ],
  },
};
