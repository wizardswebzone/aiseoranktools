import crypto from 'crypto';
import type express from 'express';
import helmet from 'helmet';
import { CONTACT_EMAIL, FUTURE_SITE_URL, SITE_URL } from '../../src/config';
import { SiteConfig } from '../../src/types';

// Ephemeral fallback secret per process boot if SESSION_SECRET env var isn't set
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');
function getSessionSecret(): string {
  return process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : EPHEMERAL_SECRET;
}

// --- Privacy Helper: SHA-256 Cache Keys (never store raw keywords in keys or logs) ---
export function hashCacheKey(prefix: string, ...parts: string[]): string {
  const digest = crypto
    .createHash('sha256')
    .update(parts.map((p) => p.trim().toLowerCase()).join('|'))
    .digest('hex');
  return `${prefix}:${digest}`;
}

// --- Safe IP Extraction ---
export function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || '127.0.0.1';
}

// --- Cookie Parsing & HMAC Signing ---
export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function signValue(value: string): string {
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(value)
    .digest('base64url');
  return `${value}.${sig}`;
}

function verifySignedValue(signed: string | undefined): string | null {
  if (!signed) return null;
  const dotIdx = signed.lastIndexOf('.');
  if (dotIdx <= 0) return null;
  const value = signed.slice(0, dotIdx);
  const expected = signValue(value);
  const a = Buffer.from(signed, 'utf-8');
  const b = Buffer.from(expected, 'utf-8');
  if (a.length !== b.length) return null;
  return crypto.timingSafeEqual(a, b) ? value : null;
}

export function timingSafeCompareStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf-8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf-8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

// --- Turnstile Feature Detection & Session Counting ---
export function isTurnstileConfigured(): boolean {
  const siteKey = (process.env.TURNSTILE_SITE_KEY || '').trim();
  const secret = (process.env.TURNSTILE_SECRET || '').trim();
  return Boolean(siteKey && secret);
}

interface AiSessionRecord {
  count: number;
  expiresAt: number;
}

const aiSessions = new Map<string, AiSessionRecord>();
const AI_SESSION_COOKIE = 'aiseo_ai_sid';
const AI_SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const TURNSTILE_THRESHOLD = 5;

function getOrCreateAiSession(req: express.Request, res: express.Response): { id: string; record: AiSessionRecord } {
  const now = Date.now();
  const cookies = parseCookies(req.headers.cookie);
  const existingId = verifySignedValue(cookies[AI_SESSION_COOKIE]);

  if (existingId) {
    const rec = aiSessions.get(existingId);
    if (rec && rec.expiresAt > now) {
      return { id: existingId, record: rec };
    }
  }

  // Bound memory size
  if (aiSessions.size >= 10000) {
    const oldest = aiSessions.keys().next().value;
    if (oldest) aiSessions.delete(oldest);
  }

  const newId = crypto.randomBytes(24).toString('hex');
  const record: AiSessionRecord = { count: 0, expiresAt: now + AI_SESSION_TTL_MS };
  aiSessions.set(newId, record);

  res.cookie(AI_SESSION_COOKIE, signValue(newId), {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    maxAge: AI_SESSION_TTL_MS,
    path: '/api',
  });

  return { id: newId, record };
}

async function verifyTurnstileToken(token: string, ip: string): Promise<boolean> {
  const secret = (process.env.TURNSTILE_SECRET || '').trim();
  if (!secret) return true;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const body = new URLSearchParams({
      secret,
      response: token,
      remoteip: ip,
    });
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: controller.signal,
    });
    if (!response.ok) return false;
    const data = (await response.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function enforceTurnstileAfterFiveRequests(
  req: express.Request,
  res: express.Response,
  turnstileToken?: string
): Promise<{ allowed: boolean; status?: number; payload?: Record<string, unknown> }> {
  const { record } = getOrCreateAiSession(req, res);
  record.count += 1;

  // Skip Turnstile verification cleanly if TURNSTILE_SITE_KEY or TURNSTILE_SECRET is not set
  if (!isTurnstileConfigured()) {
    return { allowed: true };
  }

  if (record.count <= TURNSTILE_THRESHOLD) {
    return { allowed: true };
  }

  const token = (turnstileToken || req.get('x-turnstile-token') || '').trim();
  if (!token) {
    return {
      allowed: false,
      status: 403,
      payload: {
        error: 'Human verification required after 5 AI requests in a session.',
        turnstileRequired: true,
        siteKey: process.env.TURNSTILE_SITE_KEY,
      },
    };
  }

  const verified = await verifyTurnstileToken(token, getClientIp(req));
  if (!verified) {
    return {
      allowed: false,
      status: 403,
      payload: {
        error: 'Human verification failed. Please complete the challenge and try again.',
        turnstileRequired: true,
        siteKey: process.env.TURNSTILE_SITE_KEY,
      },
    };
  }

  return { allowed: true };
}

// --- Rate Limiting ---
// 1. AI Rate Limit: 10 requests / 10 mins, 60 requests / day per IP
interface AiRateRecord {
  tenMinCount: number;
  tenMinReset: number;
  dailyCount: number;
  dailyReset: number;
}
const aiRateStore = new Map<string, AiRateRecord>();

// 2. Non-AI Rate Limit: 60 requests / minute per IP
interface GeneralRateRecord {
  minCount: number;
  minReset: number;
}
const generalRateStore = new Map<string, GeneralRateRecord>();

export function checkAiRateLimit(req: express.Request): { allowed: boolean; message?: string } {
  const ip = getClientIp(req);
  const now = Date.now();
  const TEN_MIN_MS = 10 * 60 * 1000;
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  let record = aiRateStore.get(ip);
  if (!record) {
    record = {
      tenMinCount: 0,
      tenMinReset: now + TEN_MIN_MS,
      dailyCount: 0,
      dailyReset: now + ONE_DAY_MS,
    };
    aiRateStore.set(ip, record);
  }

  if (now > record.tenMinReset) {
    record.tenMinCount = 0;
    record.tenMinReset = now + TEN_MIN_MS;
  }

  if (now > record.dailyReset) {
    record.dailyCount = 0;
    record.dailyReset = now + ONE_DAY_MS;
  }

  if (record.tenMinCount >= 10) {
    return {
      allowed: false,
      message: 'Rate limit exceeded: Maximum 10 AI requests per 10 minutes. Please wait a few minutes and try again.',
    };
  }

  if (record.dailyCount >= 60) {
    return {
      allowed: false,
      message: 'Daily rate limit reached: Maximum 60 AI requests per 24 hours. Please return tomorrow.',
    };
  }

  record.tenMinCount++;
  record.dailyCount++;
  return { allowed: true };
}

export function aiRateTrackedIpCount(): number {
  return aiRateStore.size;
}

export function nonAiRateLimitMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  // AI endpoints have their own dedicated 10/10min + 60/day limiter
  if (req.path.startsWith('/ai/')) {
    return next();
  }

  const ip = getClientIp(req);
  const now = Date.now();
  const ONE_MIN_MS = 60 * 1000;

  let record = generalRateStore.get(ip);
  if (!record || now > record.minReset) {
    record = { minCount: 0, minReset: now + ONE_MIN_MS };
    generalRateStore.set(ip, record);
  }

  if (record.minCount >= 60) {
    return res.status(429).json({
      error: 'Too many requests: Maximum 60 API requests per minute allowed. Please slow down.',
    });
  }

  record.minCount++;
  next();
}

function getFutureOrigin(): string {
  return new URL(FUTURE_SITE_URL).origin;
}

function getFutureHost(): string {
  return new URL(FUTURE_SITE_URL).host.toLowerCase();
}

function getSiteOrigin(): string | null {
  try {
    return new URL(SITE_URL).origin;
  } catch {
    return null;
  }
}

// --- Origin & Referer Protection for /api/* and strict CORS ---
function parseAllowedHosts(): Set<string> {
  const hosts = new Set<string>();

  const addOriginOrHost = (raw: string | undefined) => {
    if (!raw) return;
    const trimmed = raw.trim();
    if (!trimmed) return;
    try {
      const u = trimmed.includes('://') ? new URL(trimmed) : new URL(`https://${trimmed}`);
      if (u.host) hosts.add(u.host.toLowerCase());
    } catch {
      // Ignore malformed env entries
    }
  };

  addOriginOrHost(SITE_URL);
  addOriginOrHost(FUTURE_SITE_URL);
  addOriginOrHost(process.env.APP_URL);

  // Support AI Studio paired ais-pre <-> ais-dev shared/dev preview hosts automatically
  if (process.env.APP_URL) {
    try {
      const appHost = new URL(process.env.APP_URL).host.toLowerCase();
      if (appHost.startsWith('ais-dev-')) {
        hosts.add(appHost.replace(/^ais-dev-/, 'ais-pre-'));
      } else if (appHost.startsWith('ais-pre-')) {
        hosts.add(appHost.replace(/^ais-pre-/, 'ais-dev-'));
      }
    } catch {}
  }

  for (const item of (process.env.NG_ALLOWED_HOSTS || '').split(',')) {
    addOriginOrHost(item);
  }

  const embedList = (process.env.ALLOWED_EMBED_ORIGINS || '').split(',');
  for (const item of embedList) {
    addOriginOrHost(item);
  }

  return hosts;
}

function isLoopbackRemote(req: express.Request): boolean {
  const remote = req.socket.remoteAddress || '';
  return remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
}

function isOriginPermitted(rawOrigin: string, req: express.Request): boolean {
  try {
    const parsed = new URL(rawOrigin);
    const sourceHost = parsed.host.toLowerCase();
    const allowedHosts = parseAllowedHosts();
    if (allowedHosts.has(sourceHost)) {
      return true;
    }
    const forwardedHost = (req.get('x-forwarded-host') || req.get('host') || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    if (forwardedHost && sourceHost === forwardedHost) {
      return true;
    }
    if (
      isLoopbackRemote(req) &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function corsMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const originHeader = req.get('origin');
  res.vary('Origin');

  if (originHeader && isOriginPermitted(originHeader, req)) {
    res.setHeader('Access-Control-Allow-Origin', originHeader);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-CSRF-Token, X-Turnstile-Token'
    );
  }

  if (req.method === 'OPTIONS') {
    if (originHeader && !isOriginPermitted(originHeader, req)) {
      return res.status(403).json({ error: 'Forbidden: CORS Origin not permitted.' });
    }
    return res.status(204).end();
  }

  next();
}

export function apiOriginCheckMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  // Allow health probes and Google OAuth redirect callbacks without first-party Origin/Referer
  if (
    req.method === 'GET' &&
    (req.path === '/health' ||
      req.path === '/auth/google/callback' ||
      req.path === '/auth/google/callback/')
  ) {
    return next();
  }

  const originHeader = req.get('origin');
  const refererHeader = req.get('referer');

  if (originHeader) {
    if (!isOriginPermitted(originHeader, req)) {
      return res.status(403).json({ error: 'Forbidden: Origin not permitted.' });
    }
    return next();
  }

  if (refererHeader) {
    if (!isOriginPermitted(refererHeader, req)) {
      return res.status(403).json({ error: 'Forbidden: Referer not permitted.' });
    }
    return next();
  }

  return res.status(403).json({ error: 'Forbidden: Valid Origin or Referer required.' });
}

const THEME_INIT_INLINE_SCRIPT =
  "(function(){try{var p=new URLSearchParams(window.location.search);var pt=p.get('theme');var em=p.get('embed')==='true'||window.location.pathname.indexOf('/embed/')===0;var t=(em&&(pt==='dark'||pt==='light'))?pt:(localStorage.getItem('theme')||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));document.documentElement.setAttribute('data-theme',t);var m=document.querySelector('meta[name=\"theme-color\"]');if(m){m.setAttribute('content',t==='dark'?'#0B1120':'#2563EB');}}catch(e){}})();";

function cspSha256(scriptBody: string): string {
  return `'sha256-${crypto.createHash('sha256').update(scriptBody, 'utf8').digest('base64')}'`;
}

const THEME_INIT_CSP_HASH = cspSha256(THEME_INIT_INLINE_SCRIPT);
const SITE_URL_CSP_HASH = cspSha256(`window.__SITE_URL__ = ${JSON.stringify(SITE_URL)};`);
const CONTACT_EMAIL_CSP_HASH = cspSha256(`window.__CONTACT_EMAIL__ = ${JSON.stringify(CONTACT_EMAIL)};`);

// --- Security Headers (Helmet + Permissions-Policy + Embed Frame-Ancestors Exception) ---
export function securityHeadersMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');

  const isEmbedWidget = req.path.startsWith('/embed/') || req.path === '/embed' || req.query.embed === 'true';
  const turnstileOn = isTurnstileConfigured();
  const gaOn = Boolean((process.env.GA_MEASUREMENT_ID || '').trim());
  const adsenseOn = Boolean((process.env.ADSENSE_CLIENT_ID || '').trim());

  const futureOrigin = getFutureOrigin();
  const siteOrigin = getSiteOrigin();
  const primaryDomains = Array.from(
    new Set([futureOrigin, ...(siteOrigin && siteOrigin !== futureOrigin ? [siteOrigin] : [])])
  );
  const scriptSrc = [
    "'self'",
    "'wasm-unsafe-eval'",
    'https://cdn.jsdelivr.net',
    'https://staticimgly.com',
    THEME_INIT_CSP_HASH,
    SITE_URL_CSP_HASH,
    CONTACT_EMAIL_CSP_HASH,
  ];
  const connectSrc = [
    "'self'",
    'https://cdn.jsdelivr.net',
    'https://staticimgly.com',
    'https://*.staticimgly.com',
    'https://firestore.googleapis.com',
    'https://*.googleapis.com',
    'https://identitytoolkit.googleapis.com',
    'https://securetoken.googleapis.com',
    'blob:',
    'data:',
    ...primaryDomains,
  ];
  const workerSrc = ["'self'", 'blob:', 'https://cdn.jsdelivr.net', 'https://staticimgly.com'];
  const frameSrc = ["'self'"];

  if (gaOn) {
    scriptSrc.push('https://www.googletagmanager.com');
    connectSrc.push(
      'https://www.google-analytics.com',
      'https://*.google-analytics.com',
      'https://*.analytics.google.com',
      'https://www.googletagmanager.com'
    );
  }

  if (adsenseOn) {
    scriptSrc.push(
      'https://pagead2.googlesyndication.com',
      'https://partner.googleadservices.com',
      'https://www.googletagservices.com',
      'https://adservice.google.com'
    );
    connectSrc.push(
      'https://pagead2.googlesyndication.com',
      'https://googleads.g.doubleclick.net',
      'https://ep1.adtrafficquality.google',
      'https://ep2.adtrafficquality.google'
    );
    frameSrc.push(
      'https://googleads.g.doubleclick.net',
      'https://tpc.googlesyndication.com',
      'https://ep2.adtrafficquality.google'
    );
  }

  if (turnstileOn) {
    scriptSrc.push('https://challenges.cloudflare.com');
    connectSrc.push('https://challenges.cloudflare.com');
    frameSrc.push('https://challenges.cloudflare.com');
  }

  // In development Vite middleware injects inline preamble for @vite/client / react-refresh
  if (process.env.NODE_ENV !== 'production') {
    scriptSrc.push("'unsafe-inline'");
  }

  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';

  const helmetHandler = helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc,
        styleSrc: ["'self'", "'unsafe-inline'"],
        fontSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        connectSrc,
        workerSrc,
        frameSrc,
        frameAncestors: isEmbedWidget
          ? ['*']
          : ["'self'", futureOrigin, ...(getFutureHost() ? [] : []), 'https://aistudio.google.com'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        upgradeInsecureRequests: isHttps ? [] : null,
      },
    },
    strictTransportSecurity: {
      maxAge: 31536000,
      includeSubDomains: true,
    },
    xContentTypeOptions: true,
    referrerPolicy: {
      policy: 'strict-origin-when-cross-origin',
    },
    frameguard: isEmbedWidget || Boolean(process.env.APP_URL) ? false : { action: 'sameorigin' },
  });

  helmetHandler(req, res, next);
}

// --- Hardened Admin Authentication, Lockout, Session Cookie & CSRF ---
interface AdminFailureRecord {
  failures: number;
  lockedUntil: number;
}

interface AdminSessionRecord {
  csrfToken: string;
  ip: string;
  expiresAt: number;
}

const ADMIN_SESSION_COOKIE = 'aiseo_admin_sid';
const ADMIN_SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const MAX_LOGIN_FAILURES = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

const adminFailureStore = new Map<string, AdminFailureRecord>();
const adminSessionStore = new Map<string, AdminSessionRecord>();
let serverStoredSiteConfig: SiteConfig | null = null;

export function getAdminConfiguredPassword(): string | null {
  const envPw = (process.env.ADMIN_PASSWORD || '').trim();
  if (envPw) return envPw;
  // In non-production dev environments without ADMIN_PASSWORD set, retain dev fallback; fail closed in production
  if (process.env.NODE_ENV !== 'production') {
    return 'admin123';
  }
  return null;
}

export function checkAdminLockout(req: express.Request): { locked: boolean; retryAfterSec?: number } {
  const ip = getClientIp(req);
  const rec = adminFailureStore.get(ip);
  if (!rec) return { locked: false };
  const now = Date.now();
  if (rec.lockedUntil > now) {
    return { locked: true, retryAfterSec: Math.ceil((rec.lockedUntil - now) / 1000) };
  }
  if (rec.lockedUntil !== 0 && rec.lockedUntil <= now) {
    adminFailureStore.delete(ip);
  }
  return { locked: false };
}

export function recordAdminLoginFailure(req: express.Request): { lockedNow: boolean } {
  const ip = getClientIp(req);
  const now = Date.now();
  const current = adminFailureStore.get(ip) || { failures: 0, lockedUntil: 0 };
  if (current.lockedUntil > now) {
    return { lockedNow: true };
  }
  current.failures += 1;
  if (current.failures >= MAX_LOGIN_FAILURES) {
    current.lockedUntil = now + LOCKOUT_MS;
    adminFailureStore.set(ip, current);
    return { lockedNow: true };
  }
  adminFailureStore.set(ip, current);
  return { lockedNow: false };
}

export function clearAdminLoginFailures(req: express.Request): void {
  adminFailureStore.delete(getClientIp(req));
}

export function createAdminSession(req: express.Request, res: express.Response): { csrfToken: string } {
  // Evict expired sessions periodically
  const now = Date.now();
  for (const [k, v] of adminSessionStore.entries()) {
    if (v.expiresAt <= now) adminSessionStore.delete(k);
  }

  const sessionId = crypto.randomBytes(32).toString('hex');
  const csrfToken = crypto.randomBytes(32).toString('hex');

  adminSessionStore.set(sessionId, {
    csrfToken,
    ip: getClientIp(req),
    expiresAt: now + ADMIN_SESSION_TTL_MS,
  });

  res.cookie(ADMIN_SESSION_COOKIE, signValue(sessionId), {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    maxAge: ADMIN_SESSION_TTL_MS,
    path: '/api/admin',
  });

  return { csrfToken };
}

export function getValidAdminSession(req: express.Request): { sessionId: string; session: AdminSessionRecord } | null {
  const cookies = parseCookies(req.headers.cookie);
  const rawId = verifySignedValue(cookies[ADMIN_SESSION_COOKIE]);
  if (!rawId) return null;

  const session = adminSessionStore.get(rawId);
  if (!session || session.expiresAt <= Date.now()) {
    if (session) adminSessionStore.delete(rawId);
    return null;
  }
  return { sessionId: rawId, session };
}

export function destroyAdminSession(req: express.Request, res: express.Response): void {
  const cookies = parseCookies(req.headers.cookie);
  const rawId = verifySignedValue(cookies[ADMIN_SESSION_COOKIE]);
  if (rawId) {
    adminSessionStore.delete(rawId);
  }
  res.clearCookie(ADMIN_SESSION_COOKIE, {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/api/admin',
  });
}

export function requireAdminAuthAndCsrf(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const active = getValidAdminSession(req);
  if (!active) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }

  const headerToken = (req.get('x-csrf-token') || '').trim();
  if (!headerToken || !timingSafeCompareStrings(headerToken, active.session.csrfToken)) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token.' });
  }

  (req as express.Request & { adminSession?: AdminSessionRecord }).adminSession = active.session;
  next();
}

export function getServerSiteConfig(): SiteConfig | null {
  return serverStoredSiteConfig;
}

export function setServerSiteConfig(config: SiteConfig | null): void {
  serverStoredSiteConfig = config;
}
