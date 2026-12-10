import fs from 'fs';
import path from 'path';
import http from 'http';
import { spawn, spawnSync } from 'node:child_process';

const PORT = Number(process.env.SECURITY_CHECK_PORT || 4176);
const BASE_URL = `http://127.0.0.1:${PORT}`;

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

function httpRequest(
  urlPath: string,
  options: { method?: string; headers?: Record<string, string>; body?: string } = {}
): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      `${BASE_URL}${urlPath}`,
      {
        method: options.method || 'GET',
        headers: options.headers || {},
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode || 0,
            headers: res.headers,
            body: data,
          });
        });
      }
    );
    req.on('error', reject);
    req.setTimeout(8000, () => {
      req.destroy();
      reject(new Error(`Timeout calling ${urlPath}`));
    });
    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

async function main() {
  const failures: string[] = [];

  console.log('=====================================================');
  console.log('   Production Security Verification Suite');
  console.log('=====================================================\n');

  // 1. Run bundle secret scan on dist/
  console.log('[1/4] Scanning dist/ bundle for exposed secrets...');
  const secretScan = spawnSync('npx', ['tsx', 'scripts/check-bundle-secrets.ts'], {
    stdio: 'inherit',
  });
  if (secretScan.status !== 0) {
    failures.push('Bundle secret scan failed.');
  }

  const distServer = path.resolve('dist/server.cjs');
  if (!fs.existsSync(distServer)) {
    console.error('dist/server.cjs is missing. Run npm run build first.');
    process.exit(1);
  }

  console.log(`\n[2/4] Booting isolated production server on ${BASE_URL}...`);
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

  try {
    await waitForServer(`${BASE_URL}/api/health`);

    // 2. Check core security headers on /
    console.log('[3/4] Verifying HTTP security headers & /admin isolation...');
    const homeRes = await httpRequest('/');
    const csp = String(homeRes.headers['content-security-policy'] || '');
    const xcto = String(homeRes.headers['x-content-type-options'] || '');
    const referrer = String(homeRes.headers['referrer-policy'] || '');
    const permissions = String(homeRes.headers['permissions-policy'] || '');

    if (!csp.includes("object-src 'none'")) {
      failures.push('CSP missing "object-src \'none\'" directive on /.');
    } else {
      console.log('  ✓ CSP includes object-src \'none\'.');
    }

    if (!csp.includes("base-uri 'self'")) {
      failures.push('CSP missing "base-uri \'self\'" directive on /.');
    } else {
      console.log('  ✓ CSP includes base-uri \'self\'.');
    }

    if (xcto.toLowerCase() !== 'nosniff') {
      failures.push(`Expected X-Content-Type-Options: nosniff, got "${xcto}".`);
    } else {
      console.log('  ✓ X-Content-Type-Options: nosniff present.');
    }

    if (!referrer.includes('strict-origin-when-cross-origin')) {
      failures.push(`Expected Referrer-Policy strict-origin-when-cross-origin, got "${referrer}".`);
    } else {
      console.log('  ✓ Referrer-Policy: strict-origin-when-cross-origin present.');
    }

    if (!permissions.includes('camera=()')) {
      failures.push(`Expected Permissions-Policy header, got "${permissions}".`);
    } else {
      console.log('  ✓ Permissions-Policy present.');
    }

    // Check /admin headers
    const adminRes = await httpRequest('/admin');
    const adminRobots = String(adminRes.headers['x-robots-tag'] || '').toLowerCase();
    const adminCache = String(adminRes.headers['cache-control'] || '').toLowerCase();
    if (!adminRobots.includes('noindex') || !adminRobots.includes('nofollow')) {
      failures.push(`/admin missing X-Robots-Tag: noindex, nofollow (got "${adminRobots}").`);
    } else {
      console.log('  ✓ /admin returns X-Robots-Tag: noindex, nofollow.');
    }
    if (!adminCache.includes('no-store')) {
      failures.push(`/admin missing Cache-Control: private, no-store (got "${adminCache}").`);
    } else {
      console.log('  ✓ /admin returns Cache-Control: private, no-store.');
    }

    // 3. Cross-site Origin rejection & missing Origin rejection
    console.log('\n[4/4] Verifying Origin protection & SSRF guards...');
    const evilOriginRes = await httpRequest('/api/ai/keyword-research', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil.example',
      },
      body: JSON.stringify({ keyword: 'seo tools' }),
    });
    if (evilOriginRes.status !== 403) {
      failures.push(`Expected HTTP 403 for cross-site Origin https://evil.example, got ${evilOriginRes.status}.`);
    } else {
      console.log('  ✓ Cross-site Origin https://evil.example rejected with 403.');
    }

    const noOriginRes = await httpRequest('/api/ai/keyword-research', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keyword: 'seo tools' }),
    });
    if (noOriginRes.status !== 403) {
      failures.push(`Expected HTTP 403 for missing Origin/Referer, got ${noOriginRes.status}.`);
    } else {
      console.log('  ✓ Missing Origin/Referer rejected with 403.');
    }

    // 4. SSRF tests on /api/url-tools/http-status and /api/url-tools/redirect-check
    const ssrfTargets = [
      'http://127.0.0.1',
      'http://localhost:3000',
      'http://169.254.169.254/latest/meta-data/',
    ];

    for (const targetUrl of ssrfTargets) {
      const ssrfRes = await httpRequest('/api/url-tools/http-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: BASE_URL,
        },
        body: JSON.stringify({ urls: targetUrl }),
      });
      if (ssrfRes.status !== 400 && ssrfRes.status !== 403) {
        failures.push(`SSRF probe on /http-status for "${targetUrl}" returned HTTP ${ssrfRes.status} (expected 400 or 403).`);
      } else {
        console.log(`  ✓ SSRF target blocked (${ssrfRes.status}): ${targetUrl}`);
      }
    }

    const redirectSsrfRes = await httpRequest('/api/url-tools/redirect-check', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: BASE_URL,
      },
      body: JSON.stringify({ url: 'http://169.254.169.254/latest/meta-data/' }),
    });
    if (redirectSsrfRes.status !== 400 && redirectSsrfRes.status !== 403) {
      failures.push(`SSRF probe on /redirect-check returned HTTP ${redirectSsrfRes.status} (expected 400 or 403).`);
    } else {
      console.log(`  ✓ SSRF target blocked on /redirect-check (${redirectSsrfRes.status}).`);
    }
  } finally {
    serverProc.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 300));
    if (!serverProc.killed) {
      serverProc.kill('SIGKILL');
    }
  }

  console.log('\n=====================================================');
  if (failures.length > 0) {
    console.error(`SECURITY CHECK FAILED (${failures.length} issue(s)):`);
    failures.forEach((f, idx) => console.error(`  ${idx + 1}. ${f}`));
    console.log('=====================================================\n');
    process.exit(1);
  }
  console.log('ALL SECURITY CHECKS PASSED: 0 issues detected.');
  console.log('=====================================================\n');
}

main().catch((err) => {
  console.error('Security check crashed:', err);
  process.exit(1);
});
