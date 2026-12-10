import { ToolSeoContent } from './types';

export const redirectCheckerContent: ToolSeoContent = {
  toolName: 'Redirect Checker',
  path: '/redirect-checker',
  whatIs: {
    heading: 'What is the Redirect Chain, Loop & Host Consistency Checker?',
    paragraphs: [
      'The Redirect Checker is a technical URL diagnostic tool designed to uncover hidden redirect defects across live domains and landing pages. Beyond displaying each hop in a redirect chain, it automatically runs consistency audits for redirect loops, temporary 302 or 307 redirects that should be permanent 301s, HTTP-to-HTTPS upgrade enforcement, and www versus non-www host canonicalization.',
      'Website migrations, CDN proxies, WordPress plugins, and load balancers frequently create subtle configuration conflicts—such as Cloudflare redirecting HTTP to HTTPS at the edge while an origin server rule bounces www back to apex using a 302 status code. Left unchecked, multi-hop chains slow Largest Contentful Paint (LCP), redirect loops break site access completely, and inconsistent www/non-www URLs split search signals across duplicate hostnames.',
      'This tool fetches your target URL plus its HTTP, apex HTTPS, and www HTTPS counterparts through an SSRF-safe server proxy with per-IP rate limiting and 1-hour URL caching, presenting clear Pass, Warning, and Failure diagnostics alongside a hop-by-hop trace table.',
    ],
  },
  howToUse: {
    heading: 'How to use the Redirect Checker',
    steps: [
      {
        step: 1,
        title: 'Enter the URL to inspect',
        description:
          'Paste any full HTTP or HTTPS URL (for example an old campaign link, homepage domain, or migrated article path) into the analyzer input.',
      },
      {
        step: 2,
        title: 'Click Trace Redirects',
        description:
          'The backend traces up to 10 hops while also probing the http:// version, bare apex HTTPS host, and www HTTPS host in parallel.',
      },
      {
        step: 3,
        title: 'Review automated diagnostic flags',
        description:
          'Check the diagnostic summary cards for infinite redirect loops, temporary 302/307 warnings, multi-hop chains, HTTP-to-HTTPS status, and www consistency.',
      },
      {
        step: 4,
        title: 'Export hop trace and findings',
        description:
          'Copy the diagnostic summary or export the full hop-by-hop table to CSV to share directly with your DevOps or hosting team.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A webmaster configures an HTTPS redirect in Nginx but leaves an older CMS plugin redirecting www to non-www with a temporary 302 status.',
    input: {
      'Inspected URL': 'http://www.example.com/services',
    },
    output: {
      'Hop Chain': '301 (http://www. -> https://www.) -> 302 (https://www. -> https://example.com/services) -> 200 OK',
      'Detected Findings': 'Multi-hop chain (2 hops) + Temporary 302 redirect on host canonicalization',
      'HTTP -> HTTPS': 'Passes (301 permanent upgrade)',
    },
    explanation:
      'The checker pinpoints that while HTTP upgrades cleanly via 301, the second hop from www to non-www uses a temporary 302 and adds an unnecessary round trip. Combining both into a single 301 rule resolves the issue.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Never chain HTTP -> HTTPS and non-www -> www across two separate hops: Point both http://example.com and http://www.example.com straight to the final canonical https:// target in one 301 hop.',
      'Check SSL/edge settings when diagnosing ERR_TOO_MANY_REDIRECTS: Flexible SSL modes forwarding HTTPS visitors over HTTP to an origin forcing HTTPS create classic infinite loops.',
      'Replace legacy 302 redirects used after URL migrations with permanent 301 or 308 status codes so search engines consolidate URL equity cleanly.',
      'Ensure both www and apex HTTPS URLs do not both return HTTP 200 with identical HTML without a host-level 301 redirect.',
      'Re-check trailing slash behavior after fixing host redirects so /about and /about/ do not add an extra hop.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Why does having a 302 redirect instead of a 301 matter for SEO?',
        answer:
          'A 302 status tells search crawlers a move is only temporary, encouraging search engines to keep the original URL indexed rather than transferring canonical signals onto the destination. Permanent site migrations, deleted URL replacements, and HTTP-to-HTTPS host upgrades should always return 301 or 308 permanent redirect headers.',
      },
      {
        question: 'How does the Redirect Checker detect a redirect loop?',
        answer:
          'As our server proxy follows each manual redirect hop up to a safety limit of 10 steps, it records every normalized destination URL visited along the path. Whenever a server Location header points back to a URL already seen in the active trace, the checker halts cleanly and flags the exact loop.',
      },
      {
        question: 'Does it matter whether a domain uses www or non-www?',
        answer:
          'Search engines treat www and bare apex root domains identically, provided your infrastructure enforces one single preferred canonical host cleanly. Both HTTP and alternate host versions should issue a single direct 301 redirect onto your chosen hostname rather than serving identical duplicate HTTP 200 pages across both subdomains.',
      },
      {
        question: 'How long are redirect check results cached?',
        answer:
          'Redirect traces and host-consistency probes are cached per URL in short-lived server memory for one hour to keep audits fast and avoid overloading origin web servers. If you just updated Cloudflare, Nginx, or Apache redirect rules, allow cache expiry or verify individual endpoints directly with HTTP Status Checker.',
      },
      {
        question: 'What is the difference between 301/302 and 308/307?',
        answer:
          'Status 308 is the strict permanent counterpart to 301 that guarantees browsers preserve the HTTP request method such as POST across the redirect, whereas 307 is the strict temporary counterpart to 302. For ordinary webpage GET navigation, both 301 and 308 pass full permanent consolidation signals smoothly.',
      },
      {
        question: 'Why do HTTP-to-HTTPS upgrades sometimes create two-hop redirect chains?',
        answer:
          'Two-hop chains often occur when an edge CDN upgrades `http://domain.com` to `https://domain.com`, and then an origin server rule bounces `https://domain.com` to `https://www.domain.com`. Consolidating both host canonicalization and HTTPS enforcement at the edge eliminates the middle hop and cuts mobile connection latency.',
      },
      {
        question: 'How do trailing-slash redirects interact with host redirects?',
        answer:
          'If a user requests `http://example.com/blog/` on a site whose canonical format uses no trailing slash over www HTTPS, messy rules can bounce three separate times before landing. Writing unified edge or server rewrite rules jumps directly from the incoming legacy variant straight to the final HTTP 200 URL.',
      },
      {
        question: 'Can a redirect loop happen because of Cloudflare SSL settings?',
        answer:
          'Yes, Cloudflare’s legacy "Flexible" SSL mode sends unencrypted HTTP requests back to an origin server even when visitors connected over HTTPS. If your origin server enforces HTTPS redirects, it keeps bouncing Cloudflare back to HTTPS infinitely; switching edge SSL mode to "Full (strict)" resolves that loop immediately.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'HTTP Status Checker',
        path: '/http-status-checker',
        description: 'Check single or bulk lists of up to 20 URLs for HTTP status codes and response times.',
      },
      {
        name: '301 & 302 Redirect Generator',
        path: '/redirect-generator',
        description: 'Build single or bulk Apache, Nginx, Netlify, Vercel, and Cloudflare redirect configs.',
      },
      {
        name: 'Canonical Tag Generator',
        path: '/canonical-tag-generator',
        description: 'Create canonical link tags alongside host-level redirects.',
      },
      {
        name: 'Google Index Checker',
        path: '/google-index-checker',
        description: 'Verify whether redirects or canonical mismatches block page indexing.',
      },
    ],
  },
};
