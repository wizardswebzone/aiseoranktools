import fs from 'fs';
import path from 'path';
import http from 'http';
import { LEGACY_SITE_URL, SITE_URL } from '../src/config';
import { SEO_PAGES } from '../src/seo/pages';
import { getAllGuidesServer } from '../server/guidesServer';

const FORBIDDEN_STRINGS = ['run.app', 'ai.studio', 'aiseoranktool.com', 'aiseoranktools.com'];
const EXEMPT_FILES = [path.resolve(process.cwd(), 'src/config.ts')];
const TEXT_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.html',
  '.md',
  '.json',
  '.css',
  '.svg',
  '.txt',
  '.xml',
]);
const PORT = Number(process.env.CHECK_LINKS_PORT || 3000);

const failures: string[] = [];

console.log('=====================================================');
console.log('   AI SEO Rank Tools Verification: check-links suite');
console.log(`   Target SITE_URL: ${SITE_URL}`);
console.log(`   Server endpoint: http://127.0.0.1:${PORT}`);
console.log('=====================================================\n');

// 1. Static codebase scan
console.log('[Step 1] Scanning codebase for forbidden hardcoded domains...');

function walkDir(dir: string, callback: (filePath: string) => void) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== '.git' && entry.name !== 'dist') {
        walkDir(fullPath, callback);
      }
    } else if (TEXT_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      callback(fullPath);
    }
  }
}

const filesToScan: string[] = [];
walkDir(path.resolve(process.cwd(), 'src'), (f) => filesToScan.push(f));
walkDir(path.resolve(process.cwd(), 'server'), (f) => filesToScan.push(f));
walkDir(path.resolve(process.cwd(), 'public'), (f) => filesToScan.push(f));
for (const rootFile of ['server.ts', 'index.html', 'metadata.json', 'README.md']) {
  const full = path.resolve(process.cwd(), rootFile);
  if (fs.existsSync(full)) filesToScan.push(full);
}

let hardcodedViolations = 0;

for (const file of filesToScan) {
  if (EXEMPT_FILES.includes(file)) continue;

  const content = fs.readFileSync(file, 'utf-8');
  const lines = content.split('\n');

  lines.forEach((line, index) => {
    for (const forbidden of FORBIDDEN_STRINGS) {
      if (line.includes(forbidden)) {
        if (line.includes('Remove every reference') || line.includes('FORBIDDEN_STRINGS')) continue;
        const relativePath = path.relative(process.cwd(), file);
        failures.push(`Forbidden domain "${forbidden}" found in ${relativePath}:${index + 1}: ${line.trim()}`);
        hardcodedViolations++;
      }
    }
  });
}

if (hardcodedViolations === 0) {
  console.log(`  ✓ Scanned ${filesToScan.length} files: 0 hardcoded domain references outside src/config.ts.`);
} else {
  console.error(`  ✗ Found ${hardcodedViolations} forbidden domain reference(s)!`);
}

// 2. HTTP Route Verification against running server
console.log('\n[Step 2] Testing HTTP routes, canonicals, og:url, sitemap & JSON-LD...');

function fetchUrl(urlPath: string): Promise<{ status: number; body: string; headers: http.IncomingHttpHeaders }> {
  return new Promise((resolve, reject) => {
    const req = http.get(`http://127.0.0.1:${PORT}${urlPath}`, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => resolve({ status: res.statusCode || 0, body: data, headers: res.headers }));
    });
    req.on('error', (err) => reject(err));
    req.setTimeout(8000, () => {
      req.destroy();
      reject(new Error(`Timeout fetching ${urlPath}`));
    });
  });
}

function isOriginMatched(value: string): boolean {
  return value === SITE_URL || value.startsWith(`${SITE_URL}/`) || value.startsWith(`${SITE_URL}?`);
}

function hasDisallowedTrailingSlash(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.pathname.length > 1 && parsed.pathname.endsWith('/');
  } catch {
    return false;
  }
}

function collectJsonLdUrlIssues(node: unknown, route: string, pathTrace: string, out: string[]) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    node.forEach((item, idx) => collectJsonLdUrlIssues(item, route, `${pathTrace}[${idx}]`, out));
    return;
  }
  const obj = node as Record<string, unknown>;
  const urlKeys = new Set(['url', 'item', 'logo', 'image', 'target', '@id']);
  for (const [k, v] of Object.entries(obj)) {
    if (urlKeys.has(k) && typeof v === 'string' && v.startsWith('http')) {
      if (!isOriginMatched(v)) {
        out.push(`${route} JSON-LD ${pathTrace}.${k}="${v}" does not start with ${SITE_URL}`);
      } else if (hasDisallowedTrailingSlash(v)) {
        out.push(`${route} JSON-LD ${pathTrace}.${k}="${v}" has a disallowed trailing slash`);
      }
    } else if (v && typeof v === 'object') {
      collectJsonLdUrlIssues(v, route, `${pathTrace}.${k}`, out);
    }
  }
}

async function runHttpChecks() {
  const routesToTest = Object.values(SEO_PAGES).map((p) => p.path);
  const guides = getAllGuidesServer();
  for (const g of guides) {
    routesToTest.push(`/guides/${g.slug}`);
  }
  const nonHtmlRoutes = new Set(['/guides/rss.xml', '/robots.txt', '/sitemap.xml', '/llms.txt', '/ads.txt']);
  routesToTest.push('/guides/rss.xml', '/robots.txt', '/sitemap.xml', '/llms.txt', '/ads.txt');

  let passedRoutes = 0;
  let canonicalVerified = 0;
  let ogUrlVerified = 0;
  let jsonLdBlocksVerified = 0;
  let sitemapUrlCount = 0;

  const isLegacySwitchedOff = SITE_URL !== LEGACY_SITE_URL;
  const legacyHostname = new URL(LEGACY_SITE_URL).hostname;

  for (const r of routesToTest) {
    try {
      const res = await fetchUrl(r);
      if (res.status !== 200) {
        failures.push(`Route ${r} returned HTTP status ${res.status} (expected 200)`);
      } else {
        passedRoutes++;
      }

      if (isLegacySwitchedOff && (res.body.includes(legacyHostname) || res.body.includes(LEGACY_SITE_URL))) {
        failures.push(`Route ${r} still contains legacy address (${legacyHostname}) when SITE_URL=${SITE_URL}`);
      }

      if (r === '/robots.txt') {
        if (!res.body.includes(`Sitemap: ${SITE_URL}/sitemap.xml`)) {
          failures.push(`/robots.txt does not contain correctly formatted Sitemap directive starting with ${SITE_URL}`);
        }
        if (!res.body.includes('Disallow: /admin')) {
          failures.push(`/robots.txt does not disallow /admin`);
        }
      } else if (r === '/ads.txt') {
        if (!res.body.includes(SITE_URL)) {
          failures.push(`/ads.txt does not reference ${SITE_URL}`);
        }
      } else if (r === '/sitemap.xml') {
        const locMatches = Array.from(res.body.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1]);
        sitemapUrlCount = locMatches.length;
        if (sitemapUrlCount === 0) {
          failures.push(`/sitemap.xml contains 0 <loc> entries`);
        }
        for (const loc of locMatches) {
          if (!isOriginMatched(loc)) {
            failures.push(`/sitemap.xml <loc>${loc}</loc> does not start with ${SITE_URL}`);
          } else if (hasDisallowedTrailingSlash(loc)) {
            failures.push(`/sitemap.xml <loc>${loc}</loc> has a disallowed trailing slash`);
          }
        }
        if (!res.body.includes(`<loc>${SITE_URL}</loc>`)) {
          failures.push(`/sitemap.xml does not contain clean root <loc>${SITE_URL}</loc>`);
        }
        if (res.body.includes('/admin')) {
          failures.push(`/sitemap.xml contains /admin which must be excluded!`);
        }
        for (const g of guides) {
          if (!res.body.includes(`<loc>${SITE_URL}/guides/${g.slug}</loc>`)) {
            failures.push(`/sitemap.xml missing guide URL /guides/${g.slug}`);
          }
        }
      } else if (r === '/guides/rss.xml') {
        if (!res.body.includes('<rss version="2.0"')) {
          failures.push(`/guides/rss.xml missing <rss version="2.0"> root element`);
        }
        if (!res.body.includes(`<link>${SITE_URL}/guides/${guides[0]?.slug}</link>`)) {
          failures.push(`/guides/rss.xml missing guide <link> using SITE_URL`);
        }
      } else if (r === '/llms.txt') {
        if (!res.body.includes(SITE_URL)) {
          failures.push(`/llms.txt does not contain absolute URLs starting with ${SITE_URL}`);
        }
      } else if (!nonHtmlRoutes.has(r) && r !== '/admin') {
        // HTML page verification: canonical, og:url, JSON-LD URLs
        const canonicalMatch = res.body.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i);
        if (!canonicalMatch || !isOriginMatched(canonicalMatch[1])) {
          failures.push(`Route ${r} missing valid canonical starting with ${SITE_URL} (got ${canonicalMatch?.[1] || 'none'})`);
        } else if (hasDisallowedTrailingSlash(canonicalMatch[1])) {
          failures.push(`Route ${r} canonical "${canonicalMatch[1]}" has a disallowed trailing slash`);
        } else {
          canonicalVerified++;
        }

        const ogUrlMatch = res.body.match(/<meta\s+property=["']og:url["']\s+content=["']([^"']+)["']/i);
        if (!ogUrlMatch || !isOriginMatched(ogUrlMatch[1])) {
          failures.push(`Route ${r} missing valid og:url starting with ${SITE_URL} (got ${ogUrlMatch?.[1] || 'none'})`);
        } else if (hasDisallowedTrailingSlash(ogUrlMatch[1])) {
          failures.push(`Route ${r} og:url "${ogUrlMatch[1]}" has a disallowed trailing slash`);
        } else {
          ogUrlVerified++;
        }

        const jsonLdRegex = /<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
        const jsonLdBlocks = Array.from(res.body.matchAll(jsonLdRegex));
        if (jsonLdBlocks.length === 0) {
          failures.push(`Route ${r} has no JSON-LD blocks`);
        } else {
          jsonLdBlocks.forEach((m, idx) => {
            try {
              const parsed = JSON.parse(m[1]);
              jsonLdBlocksVerified++;
              const urlIssues: string[] = [];
              collectJsonLdUrlIssues(parsed, r, `block[${idx}]`, urlIssues);
              failures.push(...urlIssues);
            } catch (e: any) {
              failures.push(`Route ${r} JSON-LD block[${idx}] invalid JSON: ${e.message}`);
            }
          });
        }
      }
    } catch (err: any) {
      failures.push(`Failed to fetch ${r}: ${err.message}`);
    }
  }

  console.log(`  ✓ HTTP 200 verified on ${passedRoutes}/${routesToTest.length} public routes (incl. /search, /ads.txt, /sitemap.xml, /robots.txt, /llms.txt).`);
  console.log(`  ✓ Canonical tags verified starting with ${SITE_URL}: ${canonicalVerified} HTML routes.`);
  console.log(`  ✓ og:url meta tags verified starting with ${SITE_URL}: ${ogUrlVerified} HTML routes.`);
  console.log(`  ✓ Sitemap URLs verified starting with ${SITE_URL}: ${sitemapUrlCount} <loc> entries.`);
  console.log(`  ✓ JSON-LD URLs verified starting with ${SITE_URL}: ${jsonLdBlocksVerified} structured-data blocks.`);
  if (isLegacySwitchedOff) {
    console.log(`  ✓ Zero legacy occurrences (${legacyHostname}) across all HTML, sitemap, robots, ads, llms, and RSS outputs.`);
  }

  // Check 404 response
  try {
    const res404 = await fetchUrl('/non-existent-test-route-404-check');
    if (res404.status === 404) {
      console.log('  ✓ Unknown route correctly returned HTTP 404.');
    } else {
      failures.push(`Unknown route returned HTTP status ${res404.status} (expected 404)`);
    }
  } catch (err: any) {
    failures.push(`Failed to verify 404 route: ${err.message}`);
  }

  // Check 301 trailing-slash redirect
  try {
    const resSlash = await fetchUrl('/about/?utm_source=test');
    if (resSlash.status === 301 && resSlash.headers.location === '/about?utm_source=test') {
      console.log('  ✓ Trailing-slash route correctly 301-redirected to /about?utm_source=test.');
    } else {
      failures.push(
        `Trailing-slash route returned HTTP ${resSlash.status} Location=${resSlash.headers.location || 'none'} (expected 301 -> /about?utm_source=test)`
      );
    }
  } catch (err: any) {
    failures.push(`Failed to verify trailing-slash 301 redirect: ${err.message}`);
  }

  // Summary
  console.log('\n=====================================================');
  if (failures.length === 0) {
    console.log('  ALL CHECKS PASSED: 0 errors detected.');
    console.log('=====================================================\n');
    process.exit(0);
  } else {
    console.error(`  FAILED: ${failures.length} issue(s) detected:`);
    failures.forEach((f, idx) => console.error(`   ${idx + 1}. ${f}`));
    console.log('=====================================================\n');
    process.exit(1);
  }
}

runHttpChecks().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
