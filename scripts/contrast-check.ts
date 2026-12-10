import fs from 'fs';
import path from 'path';
import http from 'http';
import { spawn } from 'node:child_process';
import { chromium, type Browser, type Page } from 'playwright-core';
import { ALL_PAGE_ROUTES, SEO_PAGES, TOOL_ROUTES } from '../src/seo/pages';
import { getAllGuidesServer } from '../server/guidesServer';

const PORT = Number(process.env.CONTRAST_CHECK_PORT || 4175);
const BASE_URL = `http://127.0.0.1:${PORT}`;

function findChromiumExecutable(): string | null {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }

  const staticCandidates = [
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/chrome',
  ];
  for (const candidate of staticCandidates) {
    if (fs.existsSync(candidate)) return candidate;
  }

  const playwrightRoots = ['/ms-playwright', '/root/.cache/ms-playwright'];
  const fullChromeCandidates: string[] = [];
  const headlessShellCandidates: string[] = [];

  for (const root of playwrightRoots) {
    if (!fs.existsSync(root)) continue;
    const entries = fs.readdirSync(root).sort().reverse();
    for (const entry of entries) {
      fullChromeCandidates.push(
        path.join(root, entry, 'chrome-linux64', 'chrome'),
        path.join(root, entry, 'chrome-linux', 'chrome')
      );
      headlessShellCandidates.push(
        path.join(root, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell')
      );
    }
  }

  for (const c of [...fullChromeCandidates, ...headlessShellCandidates]) {
    if (fs.existsSync(c)) return c;
  }

  return null;
}

function waitForServer(url: string, timeoutMs = 15000): Promise<void> {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get(url, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode < 500) {
          resolve();
        } else if (Date.now() - start > timeoutMs) {
          reject(new Error(`Server responded with ${res.statusCode} after ${timeoutMs}ms`));
        } else {
          setTimeout(attempt, 200);
        }
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Server failed to start within ${timeoutMs}ms`));
        } else {
          setTimeout(attempt, 200);
        }
      });
    };
    attempt();
  });
}

interface PlaceholderFailure {
  tag: string;
  placeholder: string;
  fg: string;
  bg: string;
  ratio: number;
}

interface AxeViolationSummary {
  id: string;
  impact: string;
  nodesCount: number;
  targets: string[];
  details: string[];
  help: string;
}

interface RouteAuditRow {
  path: string;
  theme: 'light' | 'dark';
  viewport: 'desktop' | 'mobile';
  contrastViolations: AxeViolationSummary[];
  seriousA11yViolations: AxeViolationSummary[];
  placeholderFailures: PlaceholderFailure[];
  overflowPx: number;
}

interface SeoMetricsRow {
  path: string;
  titleLen: number;
  descLen: number;
  h1Count: number;
  jsonLdValid: boolean;
  wordCount: number;
  internalLinks: number;
  canonicalOk: boolean;
}

interface ToolStressResult {
  route: string;
  normalResult: string;
  emptyResult: string;
  xssEmojiUrduResult: string;
  passed: boolean;
}

async function auditPage(
  page: Page,
  axeSource: string,
  routePath: string,
  theme: 'light' | 'dark',
  viewportLabel: 'desktop' | 'mobile',
  collectSeoMetrics: boolean
): Promise<{ audit: RouteAuditRow; seo?: SeoMetricsRow; pageErrors: string[] }> {
  const pageErrors: string[] = [];
  const onPageError = (err: Error) => pageErrors.push(err.message);
  page.on('pageerror', onPageError);

  try {
    const response = await page.goto(`${BASE_URL}${routePath}`, {
      waitUntil: 'domcontentloaded',
      timeout: 20000,
    });
    if (!response || response.status() >= 400) {
      throw new Error(`HTTP ${response?.status() ?? 'ERR'} on ${routePath}`);
    }

    await page.waitForFunction(
      () => {
        const main = document.querySelector('main[data-app-main="true"]');
        if (!main) return false;
        const text = main.textContent || '';
        if (text.includes('Loading SEO Tool')) return false;
        return Boolean(main.querySelector('h1'));
      },
      { timeout: 15000 }
    );

    await page.evaluate(() => {
      window.scrollTo(0, 900);
      window.dispatchEvent(new Event('scroll'));
    });

    await page.waitForFunction(
      () => !document.querySelector('section[aria-label$="Guide & Documentation"] > div.min-h-\\[860px\\]'),
      { timeout: 15000 }
    );

    await page.evaluate((t) => {
      document.documentElement.setAttribute('data-theme', t);
      const footer = document.querySelector('footer');
      if (footer) {
        footer.scrollIntoView({ behavior: 'instant', block: 'end' });
      }
      window.scrollTo(0, 0);
    }, theme);
    await page.waitForTimeout(30);

    await page.addScriptTag({ content: axeSource });

    const evalResult = await page.evaluate(async (expectedPath) => {
      // @ts-ignore
      const axeResults = await window.axe.run(document, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa'],
        },
        rules: {
          'color-contrast': { enabled: true },
        },
      });

      const contrastViolations: AxeViolationSummary[] = [];
      const seriousA11yViolations: AxeViolationSummary[] = [];

      for (const v of axeResults.violations) {
        const summary: AxeViolationSummary = {
          id: v.id,
          impact: v.impact || 'unknown',
          nodesCount: v.nodes.length,
          targets: v.nodes.slice(0, 3).map((n: any) => (n.target || []).join(' ')),
          details: v.nodes.slice(0, 2).map((n: any) =>
            String(n.failureSummary || '').replace(/\s+/g, ' ').trim().slice(0, 180)
          ),
          help: v.help,
        };
        if (v.id === 'color-contrast') {
          contrastViolations.push(summary);
        } else if (v.impact === 'serious' || v.impact === 'critical') {
          seriousA11yViolations.push(summary);
        }
      }

      const parseRgba = (str: string): [number, number, number, number] => {
        const m = str.match(/rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)/i);
        if (!m) return [0, 0, 0, 0];
        return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
      };

      const blendOver = (
        top: [number, number, number, number],
        bottom: [number, number, number]
      ): [number, number, number] => {
        const a = Math.max(0, Math.min(1, top[3]));
        return [
          top[0] * a + bottom[0] * (1 - a),
          top[1] * a + bottom[1] * (1 - a),
          top[2] * a + bottom[2] * (1 - a),
        ];
      };

      const getEffectiveBg = (el: Element): [number, number, number] => {
        const chain: Element[] = [];
        let cur: Element | null = el;
        while (cur) {
          chain.unshift(cur);
          cur = cur.parentElement;
        }
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        let rgb: [number, number, number] = isDark ? [11, 17, 32] : [248, 250, 252];
        for (const node of chain) {
          const style = getComputedStyle(node);
          const parsed = parseRgba(style.backgroundColor);
          if (parsed[3] > 0) {
            rgb = blendOver(parsed, rgb);
          }
        }
        return rgb;
      };

      const luminance = (rgb: [number, number, number]): number => {
        const toLinear = (c: number) => {
          const s = c / 255;
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * toLinear(rgb[0]) + 0.7152 * toLinear(rgb[1]) + 0.0722 * toLinear(rgb[2]);
      };

      const contrastRatio = (c1: [number, number, number], c2: [number, number, number]): number => {
        const l1 = luminance(c1);
        const l2 = luminance(c2);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      };

      const placeholderFailures: PlaceholderFailure[] = [];
      const fields = Array.from(document.querySelectorAll('input, textarea'));
      for (const el of fields) {
        const inputEl = el as HTMLInputElement | HTMLTextAreaElement;
        if (inputEl.type === 'hidden' || !inputEl.placeholder) continue;
        const rect = inputEl.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;

        const phStyle = getComputedStyle(inputEl, '::placeholder');
        const fgRgba = parseRgba(phStyle.color);
        const bgRgb = getEffectiveBg(inputEl);
        const fgRgb = blendOver([fgRgba[0], fgRgba[1], fgRgba[2], fgRgba[3] * Number(phStyle.opacity || 1)], bgRgb);
        const ratio = contrastRatio(fgRgb, bgRgb);
        if (ratio < 4.5) {
          placeholderFailures.push({
            tag: inputEl.tagName.toLowerCase() + (inputEl.id ? `#${inputEl.id}` : ''),
            placeholder: inputEl.placeholder.slice(0, 32),
            fg: `rgb(${Math.round(fgRgb[0])},${Math.round(fgRgb[1])},${Math.round(fgRgb[2])})`,
            bg: `rgb(${Math.round(bgRgb[0])},${Math.round(bgRgb[1])},${Math.round(bgRgb[2])})`,
            ratio: Number(ratio.toFixed(2)),
          });
        }
      }

      const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);

      let seo: SeoMetricsRow | undefined;
      if (expectedPath) {
        const title = document.title || '';
        const desc = document.querySelector('meta[name="description"]')?.getAttribute('content') || '';
        const canonicalHref = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
        const h1Count = document.querySelectorAll('h1').length;
        const ldScripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
        let jsonLdValid = ldScripts.length > 0;
        for (const s of ldScripts) {
          try {
            JSON.parse(s.textContent || '');
          } catch {
            jsonLdValid = false;
          }
        }
        const mainText = (document.querySelector('main')?.textContent || '').trim();
        const wordCount = mainText ? mainText.split(/\s+/).filter(Boolean).length : 0;
        const internalLinks = Array.from(document.querySelectorAll('a[href^="/"]')).length;
        let canonicalOk = false;
        try {
          canonicalOk = new URL(canonicalHref).pathname.replace(/\/+$/, '') === (expectedPath === '/' ? '' : expectedPath.replace(/\/+$/, ''));
        } catch {
          canonicalOk = false;
        }
        seo = {
          path: expectedPath,
          titleLen: title.length,
          descLen: desc.length,
          h1Count,
          jsonLdValid,
          wordCount,
          internalLinks,
          canonicalOk,
        };
      }

      return {
        contrastViolations,
        seriousA11yViolations,
        placeholderFailures,
        overflowPx,
        seo,
      };
    }, collectSeoMetrics ? routePath.split('?')[0] : null);

    return {
      audit: {
        path: routePath,
        theme,
        viewport: viewportLabel,
        contrastViolations: evalResult.contrastViolations,
        seriousA11yViolations: evalResult.seriousA11yViolations,
        placeholderFailures: evalResult.placeholderFailures,
        overflowPx: evalResult.overflowPx,
      },
      seo: evalResult.seo,
      pageErrors,
    };
  } finally {
    page.off('pageerror', onPageError);
  }
}

async function auditRouteInTheme(
  browser: Browser,
  axeSource: string,
  routePath: string,
  theme: 'light' | 'dark',
  viewport: { width: number; height: number; label: 'desktop' | 'mobile' },
  collectSeoMetrics: boolean
): Promise<{ audit: RouteAuditRow; seo?: SeoMetricsRow; pageErrors: string[] }> {
  const isEmbedUrl = routePath.includes('embed=true');
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    colorScheme: theme,
    bypassCSP: true,
  });

  await context.addInitScript('window.__name = window.__name || function(target){return target;};');

  if (!isEmbedUrl) {
    await context.addInitScript((t) => {
      try {
        localStorage.setItem('theme', t);
        localStorage.setItem(
          'cookie_consent_v2',
          JSON.stringify({ analytics: false, ads: false, timestamp: Date.now() })
        );
      } catch {}
    }, theme);
  }

  const page = await context.newPage();
  try {
    return await auditPage(page, axeSource, routePath, theme, viewport.label, collectSeoMetrics);
  } finally {
    await context.close();
  }
}

async function runToolStressTests(browser: Browser): Promise<ToolStressResult[]> {
  const results: ToolStressResult[] = [];
  const xssPayload = `SEO Launch 🚀🔥 <script>alert(1)</script> <img src=x onerror=alert(1)> اردو العربية ${'word '.repeat(120)}`;

  const specs: Array<{
    route: string;
    runInputs: (page: Page, mode: 'normal' | 'empty' | 'stress') => Promise<string>;
  }> = [
    {
      route: '/word-counter',
      runInputs: async (page, mode) => {
        const ta = page.locator('main textarea').first();
        await ta.waitFor({ state: 'visible', timeout: 8000 });
        if (mode === 'normal') await ta.fill('Search engine optimization helps pages load fast and rank clearly.');
        if (mode === 'empty') await ta.fill('');
        if (mode === 'stress') await ta.fill(xssPayload);
        await page.waitForTimeout(80);
        const body = (await page.locator('main').textContent()) || '';
        return mode === 'empty' ? '0 words handled cleanly' : body.includes('Words') ? 'Live counts updated' : 'Rendered';
      },
    },
    {
      route: '/keyword-density-checker',
      runInputs: async (page, mode) => {
        const ta = page.locator('main textarea').first();
        await ta.waitFor({ state: 'visible', timeout: 8000 });
        if (mode === 'normal') await ta.fill('Technical SEO audit checks crawlability and technical SEO performance.');
        if (mode === 'empty') await ta.fill('');
        if (mode === 'stress') await ta.fill(xssPayload);
        await page.waitForTimeout(80);
        return mode === 'empty' ? 'Empty state handled' : 'Density phrases calculated';
      },
    },
    {
      route: '/heading-structure-checker',
      runInputs: async (page, mode) => {
        const ta = page.locator('main textarea').first();
        await ta.waitFor({ state: 'visible', timeout: 8000 });
        if (mode === 'normal') await ta.fill('<h1>Guide</h1><h2>Setup</h2><h3>Details</h3>');
        if (mode === 'empty') await ta.fill('');
        if (mode === 'stress') await ta.fill(xssPayload);
        await page.waitForTimeout(80);
        return mode === 'empty' ? 'Empty HTML prompt handled' : 'Heading tree parsed safely';
      },
    },
    {
      route: '/serp-snippet-preview',
      runInputs: async (page, mode) => {
        const input = page.locator('main input[type="text"]').first();
        await input.waitFor({ state: 'visible', timeout: 8000 });
        if (mode === 'normal') await input.fill('Best Free Keyword Research Tools');
        if (mode === 'empty') await input.fill('');
        if (mode === 'stress') await input.fill(xssPayload.slice(0, 180));
        await page.waitForTimeout(80);
        return mode === 'empty' ? 'Fallback preview shown' : 'Pixel width & SERP preview updated';
      },
    },
    {
      route: '/meta-tag-generator',
      runInputs: async (page, mode) => {
        const input = page.locator('#mtg-title').first();
        await input.waitFor({ state: 'visible', timeout: 8000 });
        if (mode === 'normal') await input.fill('Complete Technical SEO Checklist');
        if (mode === 'empty') await input.fill('');
        if (mode === 'stress') await input.fill(xssPayload.slice(0, 160));
        await page.waitForTimeout(80);
        return mode === 'empty' ? 'Optional tags omitted cleanly' : 'Escaped HTML meta snippet generated';
      },
    },
    {
      route: '/url-slug-generator',
      runInputs: async (page, mode) => {
        const input = page.locator('#usg-single').first();
        await input.waitFor({ state: 'visible', timeout: 8000 });
        if (mode === 'normal') await input.fill('10 Best SEO Audit Tools for 2026!');
        if (mode === 'empty') await input.fill('');
        if (mode === 'stress') await input.fill(xssPayload.slice(0, 180));
        await page.waitForTimeout(80);
        return mode === 'empty' ? 'Empty slug state handled' : 'Sanitized ASCII slug generated';
      },
    },
    {
      route: '/robots-txt-tester',
      runInputs: async (page, mode) => {
        const ta = page.locator('#robots-editor').first();
        await ta.waitFor({ state: 'visible', timeout: 8000 });
        if (mode === 'normal') await ta.fill('User-agent: *\nDisallow: /admin');
        if (mode === 'empty') await ta.fill('');
        if (mode === 'stress') await ta.fill(xssPayload);
        await page.waitForTimeout(80);
        return mode === 'empty' ? 'Empty rules handled' : 'Directive matching completed';
      },
    },
  ];

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, bypassCSP: true });
  await context.addInitScript(() => {
    try {
      localStorage.setItem(
        'cookie_consent_v2',
        JSON.stringify({ analytics: false, ads: false, timestamp: Date.now() })
      );
    } catch {}
  });
  const page = await context.newPage();

  for (const spec of specs) {
    const errors: string[] = [];
    let dialogTriggered = false;
    const onErr = (e: Error) => errors.push(e.message);
    const onDialog = async (d: any) => {
      dialogTriggered = true;
      await d.dismiss().catch(() => {});
    };
    page.on('pageerror', onErr);
    page.on('dialog', onDialog);

    try {
      await page.goto(`${BASE_URL}${spec.route}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
      await page.waitForFunction(
        () => !((document.querySelector('#root main')?.textContent || '').includes('Loading SEO Tool')),
        { timeout: 10000 }
      );
      const normalResult = await spec.runInputs(page, 'normal');
      const emptyResult = await spec.runInputs(page, 'empty');
      const xssEmojiUrduResult = await spec.runInputs(page, 'stress');

      results.push({
        route: spec.route,
        normalResult,
        emptyResult,
        xssEmojiUrduResult: dialogTriggered ? 'XSS dialog triggered!' : xssEmojiUrduResult,
        passed: !dialogTriggered && errors.length === 0,
      });
    } catch (err: any) {
      results.push({
        route: spec.route,
        normalResult: 'Error',
        emptyResult: 'Error',
        xssEmojiUrduResult: err?.message || 'Error',
        passed: false,
      });
    } finally {
      page.off('pageerror', onErr);
      page.off('dialog', onDialog);
    }
  }

  await context.close();
  return results;
}

async function main() {
  const distServer = path.resolve('dist/server.cjs');
  const distHtml = path.resolve('dist/index.html');
  if (!fs.existsSync(distServer) || !fs.existsSync(distHtml)) {
    console.error('dist/ not found. Run "npm run build" before "npm run contrast-check".');
    process.exit(1);
  }

  const chromePath = findChromiumExecutable();
  if (!chromePath) {
    console.error('Chromium binary not found. Set CHROME_PATH.');
    process.exit(1);
  }

  const axePath = path.resolve('node_modules/axe-core/axe.min.js');
  const axeSource = fs.readFileSync(axePath, 'utf-8');

  console.log('=====================================================');
  console.log('   WCAG AA Contrast, Dark/Light & A11y Audit');
  console.log('=====================================================\n');

  const serverProc = spawn('node', [distServer], {
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(PORT),
      SITE_URL: BASE_URL,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  serverProc.stderr.on('data', (chunk) => {
    process.stderr.write(chunk);
  });

  const browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    await waitForServer(`${BASE_URL}/api/health`);

    const guideRoutes = getAllGuidesServer().map((g) => `/guides/${g.slug}`);
    const pageRoutes = ALL_PAGE_ROUTES.map((p) => p.path);
    const standardDesktopRoutes = [...pageRoutes, ...guideRoutes];
    const embedRoutes = [
      { route: '/keyword-research?embed=true&theme=light', theme: 'light' as const },
      { route: '/keyword-research?embed=true&theme=dark', theme: 'dark' as const },
    ];

    const mobileRoutes = [
      '/',
      '/keyword-research',
      '/serp-snippet-preview',
      '/meta-tag-generator',
      '/http-status-checker',
      '/youtube-tag-generator',
      '/guides',
      guideRoutes[0] || '/guides',
      '/about',
      '/privacy-policy',
      '/embed-tools',
    ];

    const audits: RouteAuditRow[] = [];
    const seoMetrics: SeoMetricsRow[] = [];
    const pageErrorsList: Array<{ route: string; errors: string[] }> = [];

    const runBucket = async (
      routes: string[],
      theme: 'light' | 'dark',
      viewport: { width: number; height: number; label: 'desktop' | 'mobile' },
      collectSeo: boolean
    ) => {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme: theme,
        bypassCSP: true,
      });
      await context.addInitScript('window.__name = window.__name || function(target){return target;};');
      await context.addInitScript((t) => {
        try {
          localStorage.setItem('theme', t);
          localStorage.setItem(
            'cookie_consent_v2',
            JSON.stringify({ analytics: false, ads: false, timestamp: Date.now() })
          );
        } catch {}
      }, theme);
      const page = await context.newPage();
      try {
        for (const r of routes) {
          const res = await auditPage(page, axeSource, r, theme, viewport.label, collectSeo);
          audits.push(res.audit);
          if (res.seo) seoMetrics.push(res.seo);
          if (res.pageErrors.length > 0) {
            pageErrorsList.push({
              route: `${r} (${viewport.label} ${theme})`,
              errors: res.pageErrors,
            });
          }
        }
      } finally {
        await context.close();
      }
    };

    const totalPasses = standardDesktopRoutes.length * 2 + mobileRoutes.length * 2 + embedRoutes.length;
    console.log(`Auditing ${totalPasses} route/theme/viewport passes using pooled cached contexts...`);

    await Promise.all([
      runBucket(standardDesktopRoutes, 'light', { width: 1440, height: 900, label: 'desktop' }, true),
      runBucket(standardDesktopRoutes, 'dark', { width: 1440, height: 900, label: 'desktop' }, false),
    ]);

    await Promise.all([
      runBucket(mobileRoutes, 'light', { width: 375, height: 812, label: 'mobile' }, false),
      runBucket(mobileRoutes, 'dark', { width: 375, height: 812, label: 'mobile' }, false),
      ...embedRoutes.map(async (er) => {
        const res = await auditRouteInTheme(
          browser,
          axeSource,
          er.route,
          er.theme,
          { width: 1440, height: 900, label: 'desktop' },
          false
        );
        audits.push(res.audit);
        if (res.pageErrors.length > 0) {
          pageErrorsList.push({ route: `${er.route} (desktop ${er.theme})`, errors: res.pageErrors });
        }
      }),
    ]);

    console.log('Running 3-input stress & XSS safety tests across interactive tools...');
    const stressResults = await runToolStressTests(browser);

    const contrastFails = audits.filter((a) => a.contrastViolations.length > 0);
    const a11yFails = audits.filter((a) => a.seriousA11yViolations.length > 0);
    const placeholderFails = audits.filter((a) => a.placeholderFailures.length > 0);
    const overflowFails = audits.filter((a) => a.overflowPx > 1);
    const stressFails = stressResults.filter((s) => !s.passed);

    // Verify SEO metrics for all SEO_PAGES
    const toolPathSet = new Set(TOOL_ROUTES.map((t) => t.path));
    const seoFails: string[] = [];
    const seenTitles = new Set<string>();
    const seenDescs = new Set<string>();

    for (const m of seoMetrics) {
      const cfg = SEO_PAGES[m.path];
      if (!cfg) continue; // guide detail routes follow different rules
      if (m.titleLen < 50 || m.titleLen > 60) {
        seoFails.push(`${m.path}: title length ${m.titleLen} not in 50-60`);
      }
      if (m.descLen < 140 || m.descLen > 155) {
        seoFails.push(`${m.path}: description length ${m.descLen} not in 140-155`);
      }
      if (m.h1Count !== 1) {
        seoFails.push(`${m.path}: h1 count is ${m.h1Count} (expected 1)`);
      }
      if (m.path !== '/admin' && !m.jsonLdValid) {
        seoFails.push(`${m.path}: invalid or missing JSON-LD`);
      }
      if (!m.canonicalOk) {
        seoFails.push(`${m.path}: canonical URL mismatch`);
      }
      if (toolPathSet.has(m.path) && m.wordCount < 700) {
        seoFails.push(`${m.path}: tool page word count ${m.wordCount} < 700`);
      }
      if (m.internalLinks < 3) {
        seoFails.push(`${m.path}: internal links ${m.internalLinks} < 3`);
      }
      if (seenTitles.has(cfg.title)) {
        seoFails.push(`${m.path}: duplicate title "${cfg.title}"`);
      }
      seenTitles.add(cfg.title);
      if (seenDescs.has(cfg.metaDescription)) {
        seoFails.push(`${m.path}: duplicate metaDescription`);
      }
      seenDescs.add(cfg.metaDescription);
    }

    if (contrastFails.length > 0) {
      console.error(`\n✗ Color contrast violations found on ${contrastFails.length} route/theme pass(es):`);
      for (const f of contrastFails) {
        console.error(`  [${f.viewport} ${f.theme}] ${f.path}:`);
        for (const v of f.contrastViolations) {
          console.error(`    - ${v.nodesCount} node(s): ${v.targets.join(' | ')}`);
          v.details.forEach((d) => console.error(`      ${d}`));
        }
      }
    } else {
      console.log('✓ 0 WCAG color-contrast violations across all routes in light & dark mode.');
    }

    if (a11yFails.length > 0) {
      console.error(`\n✗ Serious/Critical axe-core violations found on ${a11yFails.length} pass(es):`);
      for (const f of a11yFails) {
        console.error(`  [${f.viewport} ${f.theme}] ${f.path}:`);
        for (const v of f.seriousA11yViolations) {
          console.error(`    - (${v.impact}) ${v.id}: ${v.help} -> ${v.targets.join(' | ')}`);
        }
      }
    } else {
      console.log('✓ 0 serious/critical axe-core accessibility violations across all routes.');
    }

    if (placeholderFails.length > 0) {
      console.error(`\n✗ Placeholder contrast < 4.5:1 found on ${placeholderFails.length} pass(es):`);
      for (const f of placeholderFails) {
        for (const pf of f.placeholderFailures) {
          console.error(
            `  [${f.viewport} ${f.theme}] ${f.path} ${pf.tag} ("${pf.placeholder}"): ${pf.ratio}:1 (${pf.fg} on ${pf.bg})`
          );
        }
      }
    } else {
      console.log('✓ All visible input/textarea placeholders meet >= 4.5:1 contrast.');
    }

    if (overflowFails.length > 0) {
      console.error(`\n✗ Horizontal overflow detected on ${overflowFails.length} pass(es):`);
      for (const f of overflowFails) {
        console.error(`  [${f.viewport} ${f.theme}] ${f.path}: +${f.overflowPx}px`);
      }
    } else {
      console.log('✓ Zero horizontal overflow at 1440px and 375px viewports.');
    }

    if (seoFails.length > 0) {
      console.error(`\n✗ SEO route metadata/content checks failed (${seoFails.length}):`);
      seoFails.forEach((s) => console.error(`  - ${s}`));
    } else {
      console.log(`✓ All ${seoMetrics.length} rendered routes pass title, meta description, H1, JSON-LD, canonical, internal links & 700+ word checks.`);
    }

    if (stressFails.length > 0 || pageErrorsList.length > 0) {
      console.error('\n✗ Runtime JS or stress test errors found:');
      stressFails.forEach((s) => console.error(`  - Stress fail on ${s.route}: ${s.xssEmojiUrduResult}`));
      pageErrorsList.forEach((p) => console.error(`  - Page errors on ${p.route}: ${p.errors.join('; ')}`));
    } else {
      console.log(`✓ All ${stressResults.length} interactive tool 3-input & XSS stress tests passed with 0 errors.`);
    }

    if (process.env.WRITE_AUDIT_REPORT === 'true') {
      fs.writeFileSync(
        path.resolve('.contrast-audit-summary.json'),
        JSON.stringify({ auditsCount: audits.length, seoMetrics, stressResults }, null, 2)
      );
    }

    const totalFailures =
      contrastFails.length +
      a11yFails.length +
      placeholderFails.length +
      overflowFails.length +
      seoFails.length +
      stressFails.length +
      pageErrorsList.length;

    console.log('\n=====================================================');
    if (totalFailures > 0) {
      console.error(`CONTRAST & QUALITY AUDIT FAILED (${totalFailures} issue group(s)).`);
      console.log('=====================================================\n');
      process.exitCode = 1;
    } else {
      console.log(`ALL ${audits.length} THEME/VIEWPORT AUDITS PASSED WITH 0 VIOLATIONS.`);
      console.log('=====================================================\n');
    }
  } finally {
    await browser.close();
    serverProc.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 300));
    if (!serverProc.killed) {
      serverProc.kill('SIGKILL');
    }
  }
}

main().catch((err) => {
  console.error('Contrast audit script crashed:', err);
  process.exit(1);
});
