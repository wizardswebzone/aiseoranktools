import crypto from 'crypto';
import type express from 'express';
import {
  FUTURE_SITE_URL,
  GOOGLE_OAUTH_CALLBACK_PATH,
  LEGACY_SITE_URL,
  SITE_URL,
  getGoogleOAuthRedirectUri,
} from '../../src/config';
import type { GscPeriodSummary, GscReportPayload, GscSiteProperty } from './types';

export const GSC_OAUTH_SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';

interface OAuthStateRecord {
  redirectUri: string;
  createdAt: number;
}

interface EphemeralGscSession {
  accessToken: string;
  expiresAt: number;
}

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const oauthStateStore = new Map<string, OAuthStateRecord>();
// Ephemeral session-only access tokens kept strictly in memory (never written to disk or DB)
const gscSessionStore = new Map<string, EphemeralGscSession>();

function getGoogleOAuthCredentials(): { clientId: string; clientSecret: string } | null {
  const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export function isGscOAuthConfigured(): boolean {
  return getGoogleOAuthCredentials() !== null;
}

function purgeExpiredStores(): void {
  const now = Date.now();
  for (const [k, v] of oauthStateStore.entries()) {
    if (now - v.createdAt > STATE_TTL_MS) {
      oauthStateStore.delete(k);
    }
  }
  for (const [k, v] of gscSessionStore.entries()) {
    if (now >= v.expiresAt) {
      gscSessionStore.delete(k);
    }
  }
}

function isOriginSafeForRedirect(rawOrigin: string, req: express.Request): boolean {
  try {
    const parsed = new URL(rawOrigin);
    if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
      return false;
    }
    const host = parsed.host.toLowerCase();
    const permittedHosts = new Set<string>();
    const addHost = (urlStr?: string) => {
      if (!urlStr) return;
      try {
        permittedHosts.add(new URL(urlStr).host.toLowerCase());
      } catch {}
    };
    addHost(SITE_URL);
    addHost(FUTURE_SITE_URL);
    addHost(LEGACY_SITE_URL);
    addHost(process.env.APP_URL);
    if (process.env.APP_URL) {
      try {
        const appHost = new URL(process.env.APP_URL).host.toLowerCase();
        if (appHost.startsWith('ais-dev-')) {
          permittedHosts.add(appHost.replace(/^ais-dev-/, 'ais-pre-'));
        } else if (appHost.startsWith('ais-pre-')) {
          permittedHosts.add(appHost.replace(/^ais-pre-/, 'ais-dev-'));
        }
      } catch {}
    }
    const reqHost = (req.get('x-forwarded-host') || req.get('host') || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    if (reqHost) permittedHosts.add(reqHost);

    return permittedHosts.has(host) || host.startsWith('localhost:') || host === 'localhost';
  } catch {
    return false;
  }
}

/**
 * Resolves the exact Google OAuth callback URL matching the caller's environment
 * (APP_URL in AI Studio preview, SITE_URL on custom domain, or validated browser origin).
 */
export function resolveGscRedirectUri(req: express.Request): string {
  const clientOrigin = typeof req.query.origin === 'string' ? req.query.origin.trim() : '';
  if (clientOrigin && isOriginSafeForRedirect(clientOrigin, req)) {
    const cleanOrigin = new URL(clientOrigin).origin;
    return `${cleanOrigin}${GOOGLE_OAUTH_CALLBACK_PATH}`;
  }
  const appUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (appUrl && /^https?:\/\//i.test(appUrl)) {
    return `${appUrl}${GOOGLE_OAUTH_CALLBACK_PATH}`;
  }
  return getGoogleOAuthRedirectUri();
}

export function createGscAuthUrl(req: express.Request): {
  configured: boolean;
  url?: string;
  redirectUri: string;
  message?: string;
} {
  purgeExpiredStores();
  const redirectUri = resolveGscRedirectUri(req);
  const creds = getGoogleOAuthCredentials();
  if (!creds) {
    return {
      configured: false,
      redirectUri,
      message:
        'Google Search Console OAuth is not configured on this server yet (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET missing).',
    };
  }

  const state = crypto.randomBytes(24).toString('hex');
  oauthStateStore.set(state, { redirectUri, createdAt: Date.now() });

  const params = new URLSearchParams({
    client_id: creds.clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: GSC_OAUTH_SCOPE,
    access_type: 'online',
    include_granted_scopes: 'false',
    prompt: 'consent select_account',
    state,
  });

  return {
    configured: true,
    redirectUri,
    url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
  };
}

export async function handleGscOAuthCallback(
  req: express.Request,
  res: express.Response
): Promise<void> {
  purgeExpiredStores();

  const renderPopupHtml = (payload: Record<string, unknown>, messageText: string, ok: boolean) => {
    const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
    const safeMsg = messageText
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.status(ok ? 200 : 400).send(`<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>Google Search Console Authentication</title></head>
<body style="font-family:system-ui,-apple-system,sans-serif;padding:24px;text-align:center;color:#0f172a;background:#f8fafc;">
  <p style="font-weight:600;margin-bottom:8px;">${safeMsg}</p>
  <p style="font-size:13px;color:#475569;">This window will close automatically.</p>
  <script>
    (function () {
      var data = ${safeJson};
      try {
        if (window.opener) {
          window.opener.postMessage(data, '*');
        }
      } catch (e) {}
      setTimeout(function () { window.close(); }, 350);
    })();
  </script>
</body>
</html>`);
  };

  const oauthError = typeof req.query.error === 'string' ? req.query.error : '';
  if (oauthError) {
    renderPopupHtml(
      { type: 'GSC_OAUTH_ERROR', error: 'Google authorization was cancelled or denied.' },
      'Google Search Console authorization was cancelled.',
      false
    );
    return;
  }

  const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';
  const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';
  const stateRec = state ? oauthStateStore.get(state) : undefined;
  if (!code || !state || !stateRec) {
    renderPopupHtml(
      { type: 'GSC_OAUTH_ERROR', error: 'Invalid or expired OAuth state parameter.' },
      'Authorization session expired. Please close this window and try again.',
      false
    );
    return;
  }
  oauthStateStore.delete(state);

  const creds = getGoogleOAuthCredentials();
  if (!creds) {
    renderPopupHtml(
      { type: 'GSC_OAUTH_ERROR', error: 'Google OAuth credentials are missing on the server.' },
      'Server OAuth configuration is incomplete.',
      false
    );
    return;
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        redirect_uri: stateRec.redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
      signal: AbortSignal.timeout(12000),
    });

    if (!tokenRes.ok) {
      renderPopupHtml(
        { type: 'GSC_OAUTH_ERROR', error: 'Failed to exchange Google OAuth authorization code.' },
        'Could not complete Google Search Console sign-in.',
        false
      );
      return;
    }

    const tokenJson = (await tokenRes.json()) as {
      access_token?: string;
      expires_in?: number;
      scope?: string;
    };

    if (!tokenJson.access_token) {
      renderPopupHtml(
        { type: 'GSC_OAUTH_ERROR', error: 'No access token was returned by Google.' },
        'No access token received from Google.',
        false
      );
      return;
    }

    const sessionToken = crypto.randomBytes(32).toString('hex');
    const ttlSec = Math.min(3600, Math.max(300, Number(tokenJson.expires_in || 3500)));
    gscSessionStore.set(sessionToken, {
      accessToken: tokenJson.access_token,
      expiresAt: Date.now() + ttlSec * 1000,
    });

    renderPopupHtml(
      { type: 'GSC_OAUTH_SUCCESS', sessionToken },
      'Connected to Google Search Console!',
      true
    );
  } catch {
    renderPopupHtml(
      { type: 'GSC_OAUTH_ERROR', error: 'Network error while connecting to Google OAuth.' },
      'Connection error while signing in to Google Search Console.',
      false
    );
  }
}

function getBearerSessionToken(req: express.Request): string | null {
  const auth = req.get('authorization') || '';
  const match = auth.match(/^Bearer\s+([A-Za-z0-9._-]+)$/i);
  return match ? match[1] : null;
}

function getValidAccessToken(req: express.Request): string | null {
  purgeExpiredStores();
  const token = getBearerSessionToken(req);
  if (!token) return null;
  const session = gscSessionStore.get(token);
  if (!session || Date.now() >= session.expiresAt) {
    if (session) gscSessionStore.delete(token);
    return null;
  }
  return session.accessToken;
}

export async function listVerifiedGscSites(req: express.Request): Promise<{
  status: number;
  body: { sites?: GscSiteProperty[]; error?: string };
}> {
  const accessToken = getValidAccessToken(req);
  if (!accessToken) {
    return {
      status: 401,
      body: { error: 'Search Console session expired or disconnected. Please reconnect.' },
    };
  }

  const res = await fetch('https://www.googleapis.com/webmasters/v3/sites', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(12000),
  });

  if (res.status === 401 || res.status === 403) {
    return {
      status: 401,
      body: { error: 'Google Search Console authorization expired or lacks permission.' },
    };
  }
  if (!res.ok) {
    return {
      status: 502,
      body: { error: 'Unable to retrieve your Google Search Console properties right now.' },
    };
  }

  const json = (await res.json()) as {
    siteEntry?: Array<{ siteUrl?: string; permissionLevel?: string }>;
  };

  const sites: GscSiteProperty[] = (json.siteEntry || [])
    .filter((s) => Boolean(s.siteUrl) && s.permissionLevel !== 'siteUnverifiedUser')
    .map((s) => ({
      siteUrl: String(s.siteUrl),
      permissionLevel: String(s.permissionLevel || 'siteOwner'),
    }));

  return { status: 200, body: { sites } };
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

async function queryGscAnalytics(
  accessToken: string,
  siteUrl: string,
  body: Record<string, unknown>
): Promise<any[]> {
  const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(
    siteUrl
  )}/searchAnalytics/query`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    throw new Error(`Search Console API returned HTTP ${res.status}`);
  }
  const json = (await res.json()) as { rows?: any[] };
  return Array.isArray(json.rows) ? json.rows : [];
}

async function buildGscPeriodSummary(
  accessToken: string,
  siteUrl: string,
  label: string,
  startDate: string,
  endDate: string
): Promise<GscPeriodSummary> {
  const [dateRowsRes, queryRowsRes, pageRowsRes] = await Promise.allSettled([
    queryGscAnalytics(accessToken, siteUrl, {
      startDate,
      endDate,
      dimensions: ['date'],
      rowLimit: 500,
    }),
    queryGscAnalytics(accessToken, siteUrl, {
      startDate,
      endDate,
      dimensions: ['query'],
      rowLimit: 10,
    }),
    queryGscAnalytics(accessToken, siteUrl, {
      startDate,
      endDate,
      dimensions: ['page'],
      rowLimit: 10,
    }),
  ]);

  const dateRows = dateRowsRes.status === 'fulfilled' ? dateRowsRes.value : [];
  const queryRows = queryRowsRes.status === 'fulfilled' ? queryRowsRes.value : [];
  const pageRows = pageRowsRes.status === 'fulfilled' ? pageRowsRes.value : [];

  let totalClicks = 0;
  let totalImpressions = 0;
  let weightedPosSum = 0;

  const dailySeries = dateRows
    .map((r: any) => {
      const clicks = Math.round(Number(r?.clicks ?? 0));
      const impressions = Math.round(Number(r?.impressions ?? 0));
      const pos = Number(r?.position ?? 0);
      totalClicks += clicks;
      totalImpressions += impressions;
      weightedPosSum += pos * Math.max(1, impressions);
      return {
        date: String(r?.keys?.[0] ?? ''),
        clicks,
        impressions,
      };
    })
    .filter((d) => Boolean(d.date))
    .sort((a, b) => a.date.localeCompare(b.date));

  const ctr =
    totalImpressions > 0 ? Number(((totalClicks / totalImpressions) * 100).toFixed(2)) : 0;
  const weightDenom = totalImpressions > 0 ? totalImpressions : Math.max(1, dateRows.length);
  const position = dateRows.length > 0 ? Number((weightedPosSum / weightDenom).toFixed(1)) : 0;

  const topQueries = queryRows.slice(0, 10).map((r: any) => ({
    query: String(r?.keys?.[0] ?? ''),
    clicks: Math.round(Number(r?.clicks ?? 0)),
    impressions: Math.round(Number(r?.impressions ?? 0)),
    ctr: Number((Number(r?.ctr ?? 0) * 100).toFixed(2)),
    position: Number(Number(r?.position ?? 0).toFixed(1)),
  }));

  const topPages = pageRows.slice(0, 10).map((r: any) => ({
    page: String(r?.keys?.[0] ?? ''),
    clicks: Math.round(Number(r?.clicks ?? 0)),
    impressions: Math.round(Number(r?.impressions ?? 0)),
    ctr: Number((Number(r?.ctr ?? 0) * 100).toFixed(2)),
    position: Number(Number(r?.position ?? 0).toFixed(1)),
  }));

  return {
    label,
    startDate,
    endDate,
    clicks: totalClicks,
    impressions: totalImpressions,
    ctr,
    position,
    dailySeries,
    topQueries,
    topPages,
  };
}

export async function fetchGscReport(
  req: express.Request,
  rawSiteUrl: string
): Promise<{ status: number; body: GscReportPayload | { error: string } }> {
  const accessToken = getValidAccessToken(req);
  if (!accessToken) {
    return {
      status: 401,
      body: { error: 'Search Console session expired or disconnected. Please reconnect.' },
    };
  }

  const siteUrl = String(rawSiteUrl || '').trim();
  if (!siteUrl || siteUrl.length > 300) {
    return { status: 400, body: { error: 'Please select a valid verified site property.' } };
  }

  // GSC data typically lags 2 days behind today
  const end = new Date();
  end.setDate(end.getDate() - 2);
  const start28 = new Date(end);
  start28.setDate(start28.getDate() - 27);
  const start12m = new Date(end);
  start12m.setFullYear(start12m.getFullYear() - 1);
  start12m.setDate(start12m.getDate() + 1);

  try {
    const [last28Days, last12Months] = await Promise.all([
      buildGscPeriodSummary(
        accessToken,
        siteUrl,
        'Last 28 Days',
        toIsoDate(start28),
        toIsoDate(end)
      ),
      buildGscPeriodSummary(
        accessToken,
        siteUrl,
        'Last 12 Months',
        toIsoDate(start12m),
        toIsoDate(end)
      ),
    ]);

    return {
      status: 200,
      body: {
        siteUrl,
        fetchedAt: new Date().toISOString(),
        last28Days,
        last12Months,
      },
    };
  } catch (err: any) {
    return {
      status: 502,
      body: {
        error:
          err?.message ||
          'Failed to load Search Console analytics for the selected property.',
      },
    };
  }
}

export async function disconnectGscSession(req: express.Request): Promise<void> {
  const token = getBearerSessionToken(req);
  if (!token) return;
  const session = gscSessionStore.get(token);
  gscSessionStore.delete(token);

  if (session?.accessToken) {
    try {
      await fetch(
        `https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(session.accessToken)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          signal: AbortSignal.timeout(5000),
        }
      );
    } catch {
      // Best-effort token revocation; local session memory is already deleted
    }
  }
}
