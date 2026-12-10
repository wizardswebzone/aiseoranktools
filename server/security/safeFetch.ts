import dns from 'dns/promises';
import http from 'http';
import https from 'https';
import net from 'net';
import { BOT_USER_AGENT, SITE_URL } from '../../src/config';

const DEFAULT_MAX_REDIRECTS = 5;
const TIMEOUT_MS = 10_000;
const MAX_BODY_BYTES = 5 * 1024 * 1024; // 5MB cap for sitemaps / large HTML pages

const ALLOWED_CONTENT_TYPES = [
  'text/html',
  'text/plain',
  'text/xml',
  'application/xml',
  'application/rss+xml',
  'application/atom+xml',
  'application/xhtml+xml',
  'application/json',
];

const ALLOWED_IMAGE_CONTENT_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'image/avif',
];

export interface SafeFetchHop {
  url: string;
  status: number;
  location: string | null;
  responseTimeMs: number;
  headers: Record<string, string>;
}

export interface SafeFetchOptions {
  method?: 'GET' | 'HEAD';
  followRedirects?: boolean;
  maxRedirects?: number;
  readBody?: boolean;
  allowAnyContentType?: boolean;
  allowImageContentTypes?: boolean;
  readBinaryBuffer?: boolean;
  maxBodyBytes?: number;
  timeoutMs?: number;
  detectRedirectLoop?: boolean;
}

export interface SafeFetchResult {
  status: number;
  url: string;
  initialUrl: string;
  contentType: string;
  body: string;
  buffer?: Buffer;
  headers: Record<string, string>;
  responseTimeMs: number;
  redirectChain: SafeFetchHop[];
  hasRedirectLoop: boolean;
  loopTargetUrl: string | null;
  redirectCount: number;
}

export class UnsafeUrlError extends Error {
  public readonly statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'UnsafeUrlError';
    this.statusCode = statusCode;
  }
}

function ipv4ToInt(ip: string): number {
  const parts = ip.split('.').map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return -1;
  }
  return (((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]) >>> 0;
}

function inCidr4(ipInt: number, base: string, prefixLen: number): boolean {
  const baseInt = ipv4ToInt(base);
  if (ipInt < 0 || baseInt < 0) return true;
  const mask = prefixLen === 0 ? 0 : (~((1 << (32 - prefixLen)) - 1) >>> 0);
  return (ipInt & mask) === (baseInt & mask);
}

export function isBlockedIpv4(ip: string): boolean {
  const ipInt = ipv4ToInt(ip);
  if (ipInt < 0) return true;
  return (
    inCidr4(ipInt, '0.0.0.0', 8) ||      // Unspecified / "this" network
    inCidr4(ipInt, '10.0.0.0', 8) ||     // Private RFC 1988
    inCidr4(ipInt, '100.64.0.0', 10) ||  // Carrier-grade NAT
    inCidr4(ipInt, '127.0.0.0', 8) ||    // Loopback
    inCidr4(ipInt, '169.254.0.0', 16) || // Link-local & cloud metadata (169.254.169.254)
    inCidr4(ipInt, '172.16.0.0', 12) ||  // Private RFC 1988
    inCidr4(ipInt, '192.0.0.0', 24) ||   // IETF Protocol Assignments
    inCidr4(ipInt, '192.0.2.0', 24) ||   // TEST-NET-1
    inCidr4(ipInt, '192.168.0.0', 16) || // Private RFC 1988
    inCidr4(ipInt, '198.18.0.0', 15) ||  // Benchmarking
    inCidr4(ipInt, '198.51.100.0', 24) ||
    inCidr4(ipInt, '203.0.113.0', 24) ||
    inCidr4(ipInt, '224.0.0.0', 4) ||    // Multicast
    inCidr4(ipInt, '240.0.0.0', 4)       // Reserved / broadcast
  );
}

function normalizeIpv6Hex(hexParts: string[]): number[] {
  const groups: number[] = [];
  for (const part of hexParts) {
    groups.push(parseInt(part, 16) || 0);
  }
  return groups;
}

function extractMappedIpv4(ip: string): string | null {
  const lower = ip.toLowerCase().replace(/^\[|\]$/g, '');
  if (lower.startsWith('::ffff:')) {
    const rest = lower.slice('::ffff:'.length);
    if (net.isIPv4(rest)) return rest;
    const hexMatch = rest.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
    }
  }
  return null;
}

export function isBlockedIp(rawIp: string): boolean {
  const ip = rawIp.trim().replace(/^\[|\]$/g, '').split('%')[0];
  const ipType = net.isIP(ip);
  if (ipType === 0) return true;

  if (ipType === 4) {
    return isBlockedIpv4(ip);
  }

  const mapped4 = extractMappedIpv4(ip);
  if (mapped4) {
    return isBlockedIpv4(mapped4);
  }

  const lower = ip.toLowerCase();
  if (lower === '::' || lower === '::1') return true;

  const [leftRaw, rightRaw] = lower.split('::');
  const left = leftRaw ? leftRaw.split(':').filter(Boolean) : [];
  const right = rightRaw ? rightRaw.split(':').filter(Boolean) : [];
  if (lower.includes('::')) {
    const missing = 8 - (left.length + right.length);
    if (missing < 0) return true;
    const expanded = [
      ...normalizeIpv6Hex(left),
      ...new Array(missing).fill(0),
      ...normalizeIpv6Hex(right),
    ];
    if (expanded.length !== 8) return true;
    const firstWord = expanded[0];
    if (expanded.slice(0, 7).every((w) => w === 0) && (expanded[7] === 0 || expanded[7] === 1)) {
      return true;
    }
    if ((firstWord & 0xfe00) === 0xfc00) return true;
    if ((firstWord & 0xffc0) === 0xfe80) return true;
    if ((firstWord & 0xff00) === 0xff00) return true;
    return false;
  }

  const words = normalizeIpv6Hex(lower.split(':'));
  if (words.length !== 8) return true;
  const firstWord = words[0];
  if (words.slice(0, 7).every((w) => w === 0) && (words[7] === 0 || words[7] === 1)) return true;
  if ((firstWord & 0xfe00) === 0xfc00) return true;
  if ((firstWord & 0xffc0) === 0xfe80) return true;
  if ((firstWord & 0xff00) === 0xff00) return true;
  return false;
}

function isGoogleSearchUrl(parsedUrl: URL): boolean {
  const host = parsedUrl.hostname.toLowerCase();
  if (/^(?:www\.|ipv4\.|ipv6\.)?google\.[a-z.]{2,10}$/i.test(host)) {
    const p = parsedUrl.pathname.toLowerCase();
    if (p === '/search' || p.startsWith('/search/') || p === '/url') {
      return true;
    }
  }
  return false;
}

interface ResolvedEndpoint {
  address: string;
  family: 4 | 6;
}

interface ValidatedTarget {
  parsedUrl: URL;
  resolvedAddress: string;
  family: 4 | 6;
  candidates: ResolvedEndpoint[];
}

async function validateAndResolveUrl(rawUrl: string): Promise<ValidatedTarget> {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    throw new UnsafeUrlError('Invalid URL format. Include https:// or http://.', 400);
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new UnsafeUrlError('Only http and https URLs are allowed.', 400);
  }

  if (parsedUrl.username || parsedUrl.password) {
    throw new UnsafeUrlError('Credentials inside URLs are not allowed.', 400);
  }

  if (isGoogleSearchUrl(parsedUrl)) {
    throw new UnsafeUrlError('Scraping Google Search result pages is strictly prohibited.', 403);
  }

  if (parsedUrl.port !== '') {
    if (parsedUrl.port !== '80' && parsedUrl.port !== '443') {
      throw new UnsafeUrlError('Only ports 80 and 443 are allowed.', 400);
    }
    if (parsedUrl.protocol === 'http:' && parsedUrl.port !== '80') {
      throw new UnsafeUrlError('HTTP requests may only use port 80.', 400);
    }
    if (parsedUrl.protocol === 'https:' && parsedUrl.port !== '443') {
      throw new UnsafeUrlError('HTTPS requests may only use port 443.', 400);
    }
  }

  const hostname = parsedUrl.hostname.replace(/^\[|\]$/g, '');
  if (
    !hostname ||
    hostname.toLowerCase() === 'localhost' ||
    hostname.toLowerCase().endsWith('.localhost') ||
    hostname.toLowerCase().endsWith('.internal') ||
    hostname.toLowerCase().endsWith('.local')
  ) {
    throw new UnsafeUrlError('Localhost and internal hostnames are blocked.', 403);
  }

  if (net.isIP(hostname) !== 0) {
    if (isBlockedIp(hostname)) {
      throw new UnsafeUrlError('Private, loopback, or link-local IP addresses are blocked.', 403);
    }
    const family: 4 | 6 = net.isIP(hostname) === 6 ? 6 : 4;
    return {
      parsedUrl,
      resolvedAddress: hostname,
      family,
      candidates: [{ address: hostname, family }],
    };
  }

  let records: Array<{ address: string; family: number }>;
  try {
    records = await dns.lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new UnsafeUrlError(`Could not resolve hostname "${hostname}".`, 400);
  }

  if (!records || records.length === 0) {
    throw new UnsafeUrlError('Hostname did not resolve to any IP address.', 400);
  }

  for (const rec of records) {
    if (isBlockedIp(rec.address)) {
      throw new UnsafeUrlError('Target resolves to a restricted network address.', 403);
    }
  }

  // Deduplicate and order IPv4 addresses ahead of IPv6 so IPv4-only egress containers do not fail with ENETUNREACH
  const seen = new Set<string>();
  const ipv4: ResolvedEndpoint[] = [];
  const ipv6: ResolvedEndpoint[] = [];
  for (const rec of records) {
    if (seen.has(rec.address)) continue;
    seen.add(rec.address);
    const fam: 4 | 6 = rec.family === 6 ? 6 : 4;
    if (fam === 4) {
      ipv4.push({ address: rec.address, family: 4 });
    } else {
      ipv6.push({ address: rec.address, family: 6 });
    }
  }
  const candidates = [...ipv4, ...ipv6];
  const primary = candidates[0];
  return {
    parsedUrl,
    resolvedAddress: primary.address,
    family: primary.family,
    candidates,
  };
}

function isAllowedContentType(
  rawHeader: string | undefined,
  options: SafeFetchOptions
): boolean {
  if (options.allowAnyContentType) return true;
  if (!rawHeader) return false;
  const mime = rawHeader.split(';')[0].trim().toLowerCase();
  if (ALLOWED_CONTENT_TYPES.includes(mime)) return true;
  if (options.allowImageContentTypes && ALLOWED_IMAGE_CONTENT_TYPES.includes(mime)) {
    return true;
  }
  return false;
}

function normalizeHeaders(raw: http.IncomingHttpHeaders): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (val === undefined) continue;
    out[key.toLowerCase()] = Array.isArray(val) ? val.join(', ') : String(val);
  }
  return out;
}

function singleHopAttempt(
  target: ValidatedTarget,
  endpoint: ResolvedEndpoint,
  deadlineMs: number,
  method: 'GET' | 'HEAD' = 'GET'
): Promise<http.IncomingMessage> {
  return new Promise((resolve, reject) => {
    const remaining = deadlineMs - Date.now();
    if (remaining <= 0) {
      reject(new UnsafeUrlError('Request timed out.', 504));
      return;
    }

    const isHttps = target.parsedUrl.protocol === 'https:';
    const lib = isHttps ? https : http;
    const port = target.parsedUrl.port ? Number(target.parsedUrl.port) : isHttps ? 443 : 80;

    const req = lib.request(
      {
        hostname: target.parsedUrl.hostname,
        port,
        path: `${target.parsedUrl.pathname}${target.parsedUrl.search}`,
        method,
        // Pin DNS lookup directly to the verified IP to prevent DNS rebinding (supporting Node 20+/22+ opts.all)
        lookup: (_host, opts, cb) => {
          if (opts && (opts as any).all) {
            (cb as any)(null, [{ address: endpoint.address, family: endpoint.family }]);
            return;
          }
          cb(null, endpoint.address, endpoint.family);
        },
        headers: {
          'User-Agent': `${BOT_USER_AGENT} (+${SITE_URL}/about)`,
          Accept:
            'text/html, application/xhtml+xml, text/plain, application/xml, text/xml, application/json, image/*;q=0.9, */*;q=0.8',
          'Accept-Encoding': 'identity',
        },
        timeout: remaining,
      },
      (res) => resolve(res)
    );

    req.on('timeout', () => {
      req.destroy(new UnsafeUrlError('Target server took too long to respond.', 504));
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.end();
  });
}

async function singleHopRequest(
  target: ValidatedTarget,
  deadlineMs: number,
  method: 'GET' | 'HEAD' = 'GET'
): Promise<http.IncomingMessage> {
  const candidates = target.candidates.length > 0
    ? target.candidates
    : [{ address: target.resolvedAddress, family: target.family }];

  let lastErr: any = null;
  for (let i = 0; i < candidates.length; i++) {
    try {
      return await singleHopAttempt(target, candidates[i], deadlineMs, method);
    } catch (err: any) {
      lastErr = err;
      if (err instanceof UnsafeUrlError && err.statusCode === 504 && Date.now() >= deadlineMs) {
        throw err;
      }
      const code = String(err?.code || '');
      // Retry alternate verified IP if this endpoint failed at socket connection level
      if (
        i < candidates.length - 1 &&
        (!code || /ENETUNREACH|EHOSTUNREACH|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|EADDRNOTAVAIL/i.test(code))
      ) {
        continue;
      }
    }
  }

  if (lastErr instanceof UnsafeUrlError) {
    throw lastErr;
  }
  throw new UnsafeUrlError('Unable to fetch the requested URL.', 502);
}

function readBoundedBuffer(
  res: http.IncomingMessage,
  deadlineMs: number,
  maxBytes: number,
  truncateOnLimit = false
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;

    const timer = setInterval(() => {
      if (!settled && Date.now() > deadlineMs) {
        settled = true;
        clearInterval(timer);
        res.destroy();
        reject(new UnsafeUrlError('Response download timed out.', 504));
      }
    }, 250);

    res.on('data', (chunk: Buffer) => {
      if (settled) return;
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        if (truncateOnLimit) {
          const allowed = chunk.subarray(0, Math.max(0, maxBytes - (totalBytes - chunk.length)));
          if (allowed.length > 0) chunks.push(allowed);
          settled = true;
          clearInterval(timer);
          res.destroy();
          resolve(Buffer.concat(chunks));
          return;
        }
        settled = true;
        clearInterval(timer);
        res.destroy();
        reject(
          new UnsafeUrlError(
            `Response exceeded the ${(maxBytes / (1024 * 1024)).toFixed(1)}MB maximum size limit.`,
            413
          )
        );
        return;
      }
      chunks.push(chunk);
    });

    res.on('end', () => {
      if (settled) return;
      settled = true;
      clearInterval(timer);
      resolve(Buffer.concat(chunks));
    });

    res.on('close', () => {
      if (settled) return;
      if (truncateOnLimit && chunks.length > 0) {
        settled = true;
        clearInterval(timer);
        resolve(Buffer.concat(chunks));
      }
    });

    res.on('error', () => {
      if (settled) return;
      settled = true;
      clearInterval(timer);
      reject(new UnsafeUrlError('Failed reading remote response.', 502));
    });
  });
}

export async function safeFetch(
  rawUrl: string,
  options: SafeFetchOptions = {}
): Promise<SafeFetchResult> {
  const method = options.method ?? 'GET';
  const followRedirects = options.followRedirects ?? true;
  const maxRedirects = Math.min(10, Math.max(0, options.maxRedirects ?? DEFAULT_MAX_REDIRECTS));
  const readBody = options.readBody ?? true;
  const maxBodyBytes = options.maxBodyBytes ?? MAX_BODY_BYTES;
  const timeoutMs = options.timeoutMs ?? TIMEOUT_MS;
  const detectLoop = options.detectRedirectLoop ?? false;

  const overallStart = Date.now();
  const deadlineMs = overallStart + timeoutMs;
  let currentUrl = rawUrl;
  const redirectChain: SafeFetchHop[] = [];
  const visitedUrls = new Set<string>();

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const hopStart = Date.now();
    const target = await validateAndResolveUrl(currentUrl);
    const canonicalCurrent = target.parsedUrl.toString();

    if (visitedUrls.has(canonicalCurrent)) {
      if (detectLoop) {
        return {
          status: redirectChain[redirectChain.length - 1]?.status || 302,
          url: canonicalCurrent,
          initialUrl: rawUrl,
          contentType: '',
          body: '',
          headers: redirectChain[redirectChain.length - 1]?.headers || {},
          responseTimeMs: Date.now() - overallStart,
          redirectChain,
          hasRedirectLoop: true,
          loopTargetUrl: canonicalCurrent,
          redirectCount: redirectChain.filter((h) => h.status >= 300 && h.status < 400).length,
        };
      }
      throw new UnsafeUrlError('Redirect loop detected while fetching URL.', 400);
    }
    visitedUrls.add(canonicalCurrent);

    const res = await singleHopRequest(target, deadlineMs, method);
    const hopDuration = Date.now() - hopStart;
    const status = res.statusCode || 0;
    const headers = normalizeHeaders(res.headers);
    const rawLocation = headers.location || null;

    let resolvedLocation: string | null = null;
    if (rawLocation) {
      try {
        resolvedLocation = new URL(rawLocation, canonicalCurrent).toString();
      } catch {
        resolvedLocation = rawLocation;
      }
    }

    redirectChain.push({
      url: canonicalCurrent,
      status,
      location: resolvedLocation,
      responseTimeMs: hopDuration,
      headers,
    });

    // Handle HTTP redirects manually and re-validate every hop
    if (followRedirects && status >= 300 && status < 400 && rawLocation) {
      res.destroy();
      let nextUrl: string;
      try {
        nextUrl = new URL(rawLocation, canonicalCurrent).toString();
      } catch {
        throw new UnsafeUrlError('Invalid redirect location header.', 400);
      }

      if (visitedUrls.has(nextUrl)) {
        if (detectLoop) {
          return {
            status,
            url: nextUrl,
            initialUrl: rawUrl,
            contentType: headers['content-type'] || '',
            body: '',
            headers,
            responseTimeMs: Date.now() - overallStart,
            redirectChain,
            hasRedirectLoop: true,
            loopTargetUrl: nextUrl,
            redirectCount: redirectChain.length,
          };
        }
        throw new UnsafeUrlError('Redirect loop detected while fetching URL.', 400);
      }

      if (hop === maxRedirects) {
        if (detectLoop) {
          return {
            status,
            url: nextUrl,
            initialUrl: rawUrl,
            contentType: headers['content-type'] || '',
            body: '',
            headers,
            responseTimeMs: Date.now() - overallStart,
            redirectChain,
            hasRedirectLoop: false,
            loopTargetUrl: null,
            redirectCount: redirectChain.length,
          };
        }
        throw new UnsafeUrlError(`Too many redirects (maximum ${maxRedirects} allowed).`, 400);
      }

      currentUrl = nextUrl;
      continue;
    }

    const rawContentType = headers['content-type'] || '';
    const contentType = rawContentType.split(';')[0].trim().toLowerCase();

    if (!readBody) {
      res.destroy();
      return {
        status,
        url: canonicalCurrent,
        initialUrl: rawUrl,
        contentType,
        body: '',
        headers,
        responseTimeMs: Date.now() - overallStart,
        redirectChain,
        hasRedirectLoop: false,
        loopTargetUrl: null,
        redirectCount: Math.max(0, redirectChain.length - 1),
      };
    }

    if (!isAllowedContentType(rawContentType, options)) {
      res.destroy();
      throw new UnsafeUrlError(
        `Unsupported response content type "${contentType || 'unknown'}".`,
        415
      );
    }

    const buf = await readBoundedBuffer(
      res,
      deadlineMs,
      maxBodyBytes,
      Boolean(options.readBinaryBuffer)
    );

    return {
      status,
      url: canonicalCurrent,
      initialUrl: rawUrl,
      contentType,
      body: options.readBinaryBuffer ? '' : buf.toString('utf-8'),
      buffer: options.readBinaryBuffer ? buf : undefined,
      headers,
      responseTimeMs: Date.now() - overallStart,
      redirectChain,
      hasRedirectLoop: false,
      loopTargetUrl: null,
      redirectCount: Math.max(0, redirectChain.length - 1),
    };
  }

  throw new UnsafeUrlError('Too many redirects.', 400);
}
