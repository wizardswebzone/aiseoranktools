import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { SEO_PAGES } from '../src/seo/pages';
import { SITE_URL, absoluteUrl } from '../src/config';

dotenv.config();

export interface IndexNowPayload {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
}

export const INDEXNOW_ENDPOINTS = [
  'https://www.bing.com/indexnow',
  'https://yandex.com/indexnow',
];

export function getIndexNowUrls(): string[] {
  return Object.values(SEO_PAGES)
    .filter((p) => p.path !== '/admin')
    .map((p) => absoluteUrl(p.path));
}

export function buildIndexNowPayload(
  key: string,
  siteUrl: string = SITE_URL,
  urls: string[] = getIndexNowUrls()
): IndexNowPayload {
  const cleanKey = key.trim();
  const parsed = new URL(siteUrl.replace(/\/+$/, ''));
  return {
    host: parsed.host,
    key: cleanKey,
    keyLocation: `${parsed.origin}/${cleanKey}.txt`,
    urlList: urls,
  };
}

export function writeIndexNowKeyFile(key: string, targetDir = path.resolve(process.cwd(), 'public')): string {
  const cleanKey = key.trim();
  if (!/^[A-Za-z0-9-]{8,128}$/.test(cleanKey)) {
    throw new Error(
      'INDEXNOW_KEY must be 8-128 characters using letters, numbers, or hyphens only.'
    );
  }
  fs.mkdirSync(targetDir, { recursive: true });
  const filePath = path.join(targetDir, `${cleanKey}.txt`);
  fs.writeFileSync(filePath, cleanKey, 'utf-8');
  return filePath;
}

async function submitToEndpoint(
  endpoint: string,
  payload: IndexNowPayload
): Promise<{ endpoint: string; status: number; ok: boolean; body: string }> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });
  const body = await res.text().catch(() => '');
  return {
    endpoint,
    status: res.status,
    ok: res.status >= 200 && res.status < 300,
    body,
  };
}

async function main() {
  const key = (process.env.INDEXNOW_KEY || '').trim();
  if (!key) {
    console.error('Error: INDEXNOW_KEY environment variable is not set.');
    console.error('Set INDEXNOW_KEY (8-128 alphanumeric/hyphen characters) in your environment and retry.');
    process.exit(1);
  }

  const keyFilePath = writeIndexNowKeyFile(key);
  console.log(`Generated IndexNow key file: ${path.relative(process.cwd(), keyFilePath)}`);

  const urls = getIndexNowUrls();
  const payload = buildIndexNowPayload(key, SITE_URL, urls);

  console.log(`Submitting ${urls.length} sitemap URLs for host "${payload.host}"...`);
  console.log(`Key location: ${payload.keyLocation}`);

  const results = await Promise.all(
    INDEXNOW_ENDPOINTS.map((endpoint) => submitToEndpoint(endpoint, payload))
  );

  let anySuccess = false;
  for (const r of results) {
    if (r.ok) {
      anySuccess = true;
      console.log(`  ✓ ${r.endpoint} -> HTTP ${r.status}`);
    } else {
      console.error(`  ✗ ${r.endpoint} -> HTTP ${r.status} ${r.body.slice(0, 200)}`);
    }
  }

  if (!anySuccess) {
    console.error('IndexNow submission failed for all endpoints.');
    process.exit(1);
  }
}

const isCli =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.includes('indexnow');

if (isCli) {
  main().catch((err) => {
    console.error('IndexNow error:', err);
    process.exit(1);
  });
}
