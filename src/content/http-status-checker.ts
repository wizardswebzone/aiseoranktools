import { ToolSeoContent } from './types';

export const httpStatusCheckerContent: ToolSeoContent = {
  toolName: 'HTTP Status Code Checker',
  path: '/http-status-checker',
  whatIs: {
    heading: 'What is the HTTP Status Code Checker?',
    paragraphs: [
      'The HTTP Status Code Checker is a diagnostic server-side tool that inspects live web URLs and displays the exact HTTP status code returned by the origin server, the full sequence of redirect hops, each hop’s Location header, per-hop latency in milliseconds, and the final resolved destination URL.',
      'Unlike browser address bars that hide intermediate 301 or 302 hops behind silent automatic redirects, search engine crawlers track every single hop along a redirect chain. Broken 404/410 pages, unexpected 500/503 server errors, or long 301-to-302-to-200 chains consume crawl budget and degrade user wait times. This utility lets you check either a single URL in detail or run a bulk batch audit of up to 20 URLs simultaneously.',
      'All requests route through a hardened SSRF-protected server fetcher with private-network IP filtering, DNS rebinding protection, per-IP rate limiting, and a 1-hour per-URL result cache so repeated checks load instantaneously without hammering external hosts.',
    ],
  },
  howToUse: {
    heading: 'How to use the HTTP Status Code Checker',
    steps: [
      {
        step: 1,
        title: 'Choose Single URL or Bulk Mode (up to 20 URLs)',
        description:
          'Enter one URL in Single mode or paste up to 20 URLs (one per line) into Bulk Mode to audit a list of landing pages, backlinks, or migration targets.',
      },
      {
        step: 2,
        title: 'Click Check Status',
        description:
          'The server sends a safe HTTP GET inspection request, traces every redirect hop manually, and measures exact response timing.',
      },
      {
        step: 3,
        title: 'Inspect the redirect chain & hop timings',
        description:
          'Expand any checked URL row to inspect each intermediate hop’s status code (301, 302, 307, 308), target Location header, and millisecond response time.',
      },
      {
        step: 4,
        title: 'Copy results or export to CSV',
        description:
          'Use the Copy Summary button for quick documentation or Export CSV to import full status codes, hop counts, and final URLs into your technical audit spreadsheet.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'An SEO specialist audits a legacy HTTP URL during a site migration audit to confirm whether it redirects cleanly to HTTPS in a single hop.',
    input: {
      'Target URL': 'http://example.com/pricing',
      'Check Mode': 'Single / Bulk HTTP Trace',
    },
    output: {
      'Hop 1': 'HTTP 301 -> Location: https://example.com/pricing (42ms)',
      'Hop 2': 'HTTP 200 OK — Final URL: https://example.com/pricing (68ms)',
      'Total Redirects': '1 hop (Total time: 110ms)',
    },
    explanation:
      'The trace confirms a single permanent 301 redirect directly to the final HTTPS 200 page without temporary 302 hops or unnecessary intermediate steps.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Check HTTP and trailing-slash variants in bulk mode: Often /page and /page/ trigger an extra hop before resolving, which wastes mobile latency.',
      'Watch out for soft 404 redirects returning 200 OK on missing pages or redirecting every deleted post straight to the homepage.',
      'Investigate intermittent 502, 503, or 429 responses: Temporary server errors during crawl windows can trigger de-indexing if they persist.',
      'Keep redirect chains to at most one hop: Multiple hops compound DNS, TLS, and server processing time on slow cellular networks.',
      'Distinguish 301/308 permanent redirects from 302/307 temporary redirects so canonical signals match your publishing intent.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'What do the different HTTP status code ranges mean for SEO?',
        answer:
          '2xx codes such as 200 OK signify healthy indexable pages, while 3xx codes like 301, 302, 307, and 308 forward requests along redirects. 4xx responses including 404 Not Found or 410 Gone indicate missing resources that drop from indexes, and 5xx errors signal origin server failures hurting crawl health.',
      },
      {
        question: 'How many URLs can I check at once in bulk mode?',
        answer:
          'Bulk mode audits up to 20 unique HTTP or HTTPS URLs in a single batch request while respecting target server safety. Individual URL lookup results stay cached on the server for one hour so repeated spot checks, team reviews, and CSV exports run rapidly without redundant origin requests.',
      },
      {
        question: 'Why do some firewalls return 403 Forbidden to automated status checkers?',
        answer:
          'Strict Web Application Firewalls, CDN bot-mitigation rules, or rate limiters sometimes challenge automated HTTP clients with 403 or 429 responses even when human desktop browsers load HTTP 200 normally. Always verify unexpected 403 flags directly in a real browser or allowlist verification user agents during migrations.',
      },
      {
        question: 'Does this tool store or log private internal URLs?',
        answer:
          'No, our SSRF-hardened server fetcher automatically rejects localhost, loopback addresses, RFC 1918 private network IPs, and cloud metadata endpoints before opening any socket. Public status check responses are held solely in short-term one-hour memory caching and are never written into permanent logs or shared across users.',
      },
      {
        question: 'Why inspect redirect hops instead of only the final 200 status?',
        answer:
          'Seeing only a final 200 OK hides costly intermediate detours such as an HTTP-to-HTTPS redirect followed by a non-www-to-www hop and a trailing-slash redirect. Tracing every intermediate hop exposes multi-hop latency bottlenecks and accidental 302 temporary redirects that weaken canonical signal consolidation during site migrations.',
      },
      {
        question: 'What is the difference between 404 Not Found and 410 Gone?',
        answer:
          'Both 404 and 410 remove missing pages from Google Search over time, yet they convey slightly different intent. A 404 indicates a URL is currently missing—perhaps temporarily or by mistake—while 410 explicitly signals permanent intentional deletion, prompting search crawlers to drop the retired URL faster.',
      },
      {
        question: 'Can a page return HTTP 200 OK and still be treated as a soft 404?',
        answer:
          'Yes, if a website displays a "Product Not Found" or empty error message while returning HTTP 200 OK—or bulk-redirects retired articles to the homepage—Google classifies it as a soft 404. Returning true 404 or 410 headers for removed pages avoids wasting crawl capacity on dead destinations.',
      },
      {
        question: 'How fast should a healthy HTTP 200 response return?',
        answer:
          'Well-configured web pages typically return initial HTTP response headers in under 200 to 400 milliseconds (Time to First Byte), though cross-continent hops can add minor network transit latency. Consistently seeing 1,000+ millisecond response times or 504 gateway timeouts indicates origin database bottlenecks or missing CDN edge caching.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'Redirect Checker',
        path: '/redirect-checker',
        description: 'Run automated diagnostics for redirect loops, 302s, HTTP-to-HTTPS, and www consistency.',
      },
      {
        name: 'Broken Link Checker',
        path: '/broken-link-checker',
        description: 'Scan up to 200 links inside any live page to uncover 4xx/5xx dead links.',
      },
      {
        name: 'Google Index Checker',
        path: '/google-index-checker',
        description: 'Check HTTP status alongside noindex headers, robots.txt, and canonical alignment.',
      },
      {
        name: 'Redirect Rule Generator',
        path: '/redirect-generator',
        description: 'Generate clean Apache, Nginx, Netlify, Vercel, or Cloudflare 301/302 redirect rules.',
      },
    ],
  },
};
