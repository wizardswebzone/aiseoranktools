import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';

const PORT = Number(process.env.LHCI_PORT || 4173);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const MAX_INITIAL_JS_GZIP_BYTES = 150 * 1024; // 150 KB

const ROUTE_TARGETS = [
  { path: '/', manifestKey: 'src/pages/HomePage.tsx' },
  { path: '/image-to-text', manifestKey: 'src/components/ImageToTextTool.tsx' },
  { path: '/pdf-to-word', manifestKey: 'src/components/PdfToWordTool.tsx' },
  { path: '/word-counter', manifestKey: 'src/components/WordCounterTool.tsx' },
  { path: '/keyword-research', manifestKey: 'src/components/KeywordResearch.tsx' },
  { path: '/serp-snippet-preview', manifestKey: 'src/components/SeoMetaOptimizer.tsx' },
];
const TARGET_PATHS = ROUTE_TARGETS.map((r) => r.path);

function measureInitialJsBudgets() {
  const manifestPath = path.resolve('dist/.vite/manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error('Missing dist/.vite/manifest.json. Run npm run build first.');
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

  const collectStaticJsFiles = (startKey, seenChunks = new Set(), jsFiles = new Set()) => {
    if (!startKey || seenChunks.has(startKey)) return jsFiles;
    seenChunks.add(startKey);
    const entry = manifest[startKey];
    if (!entry) return jsFiles;
    if (entry.file && entry.file.endsWith('.js')) {
      jsFiles.add(entry.file);
    }
    if (Array.isArray(entry.imports)) {
      for (const depKey of entry.imports) {
        collectStaticJsFiles(depKey, seenChunks, jsFiles);
      }
    }
    return jsFiles;
  };

  const gzipCache = new Map();
  const getGzipBytes = (relFile) => {
    if (gzipCache.has(relFile)) return gzipCache.get(relFile);
    const fullPath = path.resolve('dist', relFile);
    const raw = fs.readFileSync(fullPath);
    const gzBytes = zlib.gzipSync(raw, { level: 9 }).length;
    gzipCache.set(relFile, gzBytes);
    return gzBytes;
  };

  const entryKey = manifest['index.html'] ? 'index.html' : 'src/main.tsx';
  const shellFiles = collectStaticJsFiles(entryKey);
  let shellGzipBytes = 0;
  for (const file of shellFiles) {
    shellGzipBytes += getGzipBytes(file);
  }

  console.log(`\n=== Initial JS Bundle Sizes (Gzipped, Budget < ${(MAX_INITIAL_JS_GZIP_BYTES / 1024).toFixed(0)} KB) ===`);
  console.log(`Shared Shell (${entryKey}): ${(shellGzipBytes / 1024).toFixed(2)} KB gz (${shellFiles.size} chunks)`);

  let failed = false;
  for (const target of ROUTE_TARGETS) {
    const unionFiles = new Set(shellFiles);
    collectStaticJsFiles(target.manifestKey, new Set(), unionFiles);
    let totalBytes = 0;
    for (const file of unionFiles) {
      totalBytes += getGzipBytes(file);
    }
    const kb = (totalBytes / 1024).toFixed(2);
    const ok = totalBytes < MAX_INITIAL_JS_GZIP_BYTES;
    if (!ok) failed = true;
    console.log(
      `${target.path.padEnd(24)} ${kb.padStart(7)} KB gz  [${ok ? 'PASS' : 'FAIL (> 150 KB)'}]`
    );
  }
  console.log('==================================================================\n');
  return !failed;
}

function findChromiumExecutable() {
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

  // Search Playwright browser cache directories (prefer full chrome over headless-shell)
  const playwrightRoots = ['/ms-playwright', '/root/.cache/ms-playwright'];
  const fullChromeCandidates = [];
  const headlessShellCandidates = [];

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

function waitForServer(url, timeoutMs = 15000) {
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
          setTimeout(attempt, 250);
        }
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Server failed to start within ${timeoutMs}ms`));
        } else {
          setTimeout(attempt, 250);
        }
      });
    };
    attempt();
  });
}

function runCommand(cmd, args, env) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      stdio: 'inherit',
      env,
    });
    child.on('exit', (code) => resolve(code ?? 1));
  });
}

function summarizeAndVerifyResults(outputDir) {
  if (!fs.existsSync(outputDir)) return false;
  const files = fs
    .readdirSync(outputDir)
    .filter((f) => f.startsWith('lhr-') && f.endsWith('.json'))
    .sort();

  if (files.length === 0) return false;

  let allPassed = true;
  console.log('\n=== Lighthouse Mobile Summary ===');
  for (const file of files) {
    try {
      const lhr = JSON.parse(fs.readFileSync(path.join(outputDir, file), 'utf-8'));
      const url = new URL(lhr.finalDisplayedUrl || lhr.requestedUrl).pathname;
      const perf = Math.round((lhr.categories?.performance?.score ?? 0) * 100);
      const seo = Math.round((lhr.categories?.seo?.score ?? 0) * 100);
      const lcpVal = lhr.audits?.['largest-contentful-paint']?.numericValue ?? Infinity;
      const clsVal = lhr.audits?.['cumulative-layout-shift']?.numericValue ?? Infinity;
      const tbtVal = lhr.audits?.['total-blocking-time']?.numericValue ?? Infinity;

      const lcp = lhr.audits?.['largest-contentful-paint']?.displayValue || 'n/a';
      const cls = lhr.audits?.['cumulative-layout-shift']?.displayValue || 'n/a';
      const tbt = lhr.audits?.['total-blocking-time']?.displayValue || 'n/a';
      const fcp = lhr.audits?.['first-contentful-paint']?.displayValue || 'n/a';

      const failures = [];
      if (perf < 90) failures.push(`Perf ${perf} < 90`);
      if (seo < 100) failures.push(`SEO ${seo} < 100`);
      if (lcpVal >= 2000) failures.push(`LCP ${Math.round(lcpVal)}ms >= 2000ms`);
      if (clsVal >= 0.05) failures.push(`CLS ${clsVal.toFixed(3)} >= 0.05`);
      if (tbtVal >= 200) failures.push(`TBT ${Math.round(tbtVal)}ms >= 200ms`);

      const status = failures.length === 0 ? 'PASS' : `FAIL (${failures.join(', ')})`;
      if (failures.length > 0) allPassed = false;

      console.log(
        `${url.padEnd(24)} Perf: ${String(perf).padStart(3)} | SEO: ${String(seo).padStart(3)} | FCP: ${fcp} | LCP: ${lcp} | CLS: ${cls} | TBT: ${tbt} | ${status}`
      );
    } catch {
      allPassed = false;
    }
  }
  console.log('=================================\n');
  return allPassed;
}

async function main() {
  const distServer = path.resolve('dist/server.cjs');
  const distHtml = path.resolve('dist/index.html');
  if (!fs.existsSync(distServer) || !fs.existsSync(distHtml)) {
    console.log('Production dist/ not found. Running npm run build first...');
    const buildRes = spawnSync('npm', ['run', 'build'], { stdio: 'inherit' });
    if (buildRes.status !== 0) {
      process.exit(buildRes.status ?? 1);
    }
  }

  const bundleOk = measureInitialJsBudgets();

  const chromePath = findChromiumExecutable();
  if (!chromePath) {
    console.error('Could not find Chromium/Chrome executable for Lighthouse CI. Set CHROME_PATH.');
    process.exit(1);
  }

  const lhciDir = path.resolve('.lighthouseci');
  fs.rmSync(lhciDir, { recursive: true, force: true });

  const serverEnv = {
    ...process.env,
    NODE_ENV: 'production',
    PORT: String(PORT),
    SITE_URL: BASE_URL,
  };

  console.log(`Starting production server at ${BASE_URL} for Lighthouse CI...`);
  const serverProc = spawn('node', [distServer], {
    env: serverEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  serverProc.stderr.on('data', (chunk) => {
    process.stderr.write(chunk);
  });

  try {
    await waitForServer(`${BASE_URL}/api/health`);

    const lhciBin = path.resolve('node_modules/.bin/lhci');
    const urlArgs = TARGET_PATHS.flatMap((p) => ['--collect.url', `${BASE_URL}${p}`]);
    const isHeadlessShell = path.basename(chromePath).includes('headless-shell');
    const extraCollectArgs = isHeadlessShell
      ? [
          '--collect.headful',
          '--collect.settings.chromeFlags=--headless --no-sandbox --disable-dev-shm-usage --disable-gpu',
        ]
      : [];

    const lhciEnv = {
      ...process.env,
      CHROME_PATH: chromePath,
      LHCI_NO_LIGHTHOUSERC: 'false',
    };

    const collectCode = await runCommand(
      lhciBin,
      ['collect', '--config=.lighthouserc.json', ...urlArgs, ...extraCollectArgs],
      lhciEnv
    );
    if (collectCode !== 0) {
      process.exitCode = collectCode;
      return;
    }

    const saveCode = await runCommand(
      lhciBin,
      ['upload', '--config=.lighthouserc.json'],
      lhciEnv
    );
    let metricsOk = false;
    if (saveCode === 0) {
      metricsOk = summarizeAndVerifyResults(lhciDir);
    }

    const assertCode = await runCommand(
      lhciBin,
      ['assert', '--config=.lighthouserc.json'],
      lhciEnv
    );

    if (!bundleOk || !metricsOk || assertCode !== 0) {
      process.exitCode = assertCode !== 0 ? assertCode : 1;
    } else {
      process.exitCode = 0;
    }
  } finally {
    serverProc.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 300));
    if (!serverProc.killed) {
      serverProc.kill('SIGKILL');
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
