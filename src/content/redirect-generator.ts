import { ToolSeoContent } from './types';

export const redirectGeneratorContent: ToolSeoContent = {
  toolName: '301 & 302 Redirect Rule Generator',
  path: '/redirect-generator',
  whatIs: {
    heading: 'What is the 301 & 302 Redirect Rule Generator?',
    paragraphs: [
      'The 301 & 302 Redirect Rule Generator is a technical migration utility that converts old-to-new URL mappings into deployment-ready syntax for five major hosting environments: Apache (.htaccess RewriteRule), Nginx (server block rewrite rules), Netlify (_redirects), Vercel (vercel.json redirects array), and Cloudflare Pages (_redirects).',
      'During website redesigns, URL slug cleanups, or domain consolidations, manually typing dozens of regex rules risks syntax crashes or redirect loops. This browser tool supports both interactive single-rule row editing and bulk CSV import (source,destination,status), detects self-redirect loops automatically, and formats valid configuration files locally.',
      'Whether migrating ten legacy blog posts or importing hundreds of retired product SKUs from an inventory spreadsheet, generating deterministic redirect maps ahead of launch helps prevent 404 crawl spikes and guides returning visitors smoothly to updated content.',
    ],
  },
  howToUse: {
    heading: 'How to use the 301 & 302 Redirect Rule Generator',
    steps: [
      {
        step: 1,
        title: 'Choose Single Rule Builder or Bulk CSV Import mode',
        description:
          'Add rules individually with path inputs for small changes, or switch to Bulk CSV Import to paste hundreds of spreadsheet rows (`source,destination,301`).',
      },
      {
        step: 2,
        title: 'Select 301 Permanent or 302 Temporary status',
        description:
          'Use 301 for permanently moved pages and site migrations so search engines transfer ranking signals, or choose 302 for seasonal campaigns and short maintenance detours.',
      },
      {
        step: 3,
        title: 'Pick your server or edge hosting platform',
        description:
          'Switch output tabs between Apache .htaccess, Nginx, Netlify, Vercel vercel.json, and Cloudflare to preview platform-specific formatting instantly.',
      },
      {
        step: 4,
        title: 'Review self-loop or malformed row warnings',
        description:
          'Inspect any flagged alerts catching identical source/destination paths or missing columns before deploying to production.',
      },
      {
        step: 5,
        title: 'Copy rules or download the config file',
        description:
          'Click Copy Rules or Download Config File to save .htaccess, _redirects, nginx.conf snippet, or vercel.json directly to your project repository.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A SaaS site restructures its documentation URLs under Vercel and also needs a temporary 302 promotion redirect during a spring launch.',
    input: {
      'Rule 1 (301 Permanent)': '/docs/v1/install -> /docs/getting-started',
      'Rule 2 (302 Temporary)': '/spring-offer -> /pricing',
      'Target Platform': 'Vercel (vercel.json)',
    },
    output: {
      'Rule 1 Output': '{ "source": "/docs/v1/install", "destination": "/docs/getting-started", "permanent": true }',
      'Rule 2 Output': '{ "source": "/spring-offer", "destination": "/pricing", "permanent": false }',
    },
    explanation:
      'Vercel maps HTTP 301 to "permanent": true and HTTP 302 to "permanent": false inside a valid vercel.json object, while Apache, Nginx, Netlify, and Cloudflare outputs adapt automatically if you switch tabs.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Avoid multi-hop redirect chains (A -> B -> C): Always point legacy URL A directly to final destination C to preserve crawl efficiency and keep page load latency low.',
      'Check for redirect loops before pushing .htaccess or Nginx updates: A rule redirecting /blog back onto /blog causes infinite browser errors and drops indexed pages.',
      'Preserve trailing-slash consistency on sources and destinations: Decide on trailing slashes once so a single redirect step settles immediately onto HTTP 200.',
      'Test Apache and Nginx regex escaping with special characters: Dots and question marks carry regex meaning; this generator escapes path meta-characters cleanly.',
      'Always map discontinued pages to the closest relevant topic—not blindly to the homepage: Search engines may treat bulk unrelated homepage redirects as soft 404s.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'When should I choose a 301 redirect instead of a 302 redirect?',
        answer:
          'Choose a 301 permanent redirect whenever a page has moved permanently, such as URL restructuring, deleting duplicate posts, or merging domains, so search signals consolidate onto the new address. Reserve 302 redirects strictly for temporary detours like A/B tests, regional promo banners, or brief maintenance windows.',
      },
      {
        question: 'Can I paste full URLs instead of relative paths into CSV bulk mode?',
        answer:
          'Yes, when your migration spreadsheet includes complete source URLs with protocol and domain, our parser extracts the clean relative source path automatically while keeping external cross-domain destination URLs intact. This saves hours of manual spreadsheet cleanup before exporting rules for Apache, Nginx, Netlify, Vercel, or Cloudflare.',
      },
      {
        question: 'Where do Netlify and Cloudflare _redirects files live in a project?',
        answer:
          'Save the plain-text _redirects file inside your static public assets folder—such as public/_redirects in Vite, React, Next.js, or Astro repositories—so the build step copies it directly to the deployed root directory. Edge platforms automatically parse root _redirects files without touching application code.',
      },
      {
        question: 'How does Vercel represent 301 vs 302 redirects in vercel.json?',
        answer:
          'Inside vercel.json configuration files, each redirect entry accepts a boolean "permanent" property instead of raw numeric status codes. Setting "permanent": true instructs Vercel edge nodes to serve permanent HTTP 308/301 caching behavior, while setting "permanent": false issues a temporary non-cached redirect for short campaigns.',
      },
      {
        question: 'Do Apache .htaccess rules require mod_rewrite enabled?',
        answer:
          'Yes, RewriteEngine On and RewriteRule directives rely on Apache mod_rewrite, which comes enabled by default on almost all standard Apache, cPanel, and shared Linux web hosts. Always place generated migration rules near the top of .htaccess above CMS catch-all rewrite blocks so redirects match before application routing.',
      },
      {
        question: 'Are bulk CSV lists processed privately without uploading to a server?',
        answer:
          'Yes, CSV row parsing, self-loop validation, regex special-character escaping, and platform config generation for Apache, Nginx, Netlify, Vercel, and Cloudflare execute completely inside your browser memory. Private site architecture maps, staging slugs, and unreleased launch paths never leave your computer or touch external server logs.',
      },
      {
        question: 'Why should I avoid multi-hop redirect chains after a migration?',
        answer:
          'Multi-hop chains where URL A redirects to URL B which then redirects to URL C add unnecessary network latency on mobile connections and dilute crawl efficiency. Whenever you rename a previously redirected page again, update the original rule so every legacy path points straight to the final live URL.',
      },
      {
        question: 'How can I verify that deployed redirects return the right HTTP status code?',
        answer:
          'After deploying your .htaccess, Nginx, Netlify, or Vercel rules, test live legacy URLs with our HTTP Redirect Checker. Inspecting live response headers confirms each rule returns HTTP 301 or 302 cleanly without looping, landing on a 404, or stripping important query parameters during transit.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'HTTP Redirect Checker',
        path: '/redirect-checker',
        description: 'Trace live server redirect hops and status codes after deploying your new rules.',
      },
      {
        name: 'Canonical Tag Generator',
        path: '/canonical-tag-generator',
        description: 'Consolidate accessible duplicate URLs when a server redirect is not appropriate.',
      },
      {
        name: 'URL Slug Generator',
        path: '/url-slug-generator',
        description: 'Design clean new URL slugs before mapping legacy URLs in the redirect builder.',
      },
      {
        name: 'Robots.txt & Sitemap Generator',
        path: '/robots-txt-sitemap-generator',
        description: 'Update your XML sitemap to list only final HTTP 200 destination URLs after migrations.',
      },
    ],
  },
};
