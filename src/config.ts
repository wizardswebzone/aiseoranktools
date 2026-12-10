// Central single source of truth for site URL and domain configuration
declare global {
  interface Window {
    __SITE_URL__?: string;
    __CONTACT_EMAIL__?: string;
  }
}

export const LEGACY_SITE_URL = 'https://remix-ranktool-seo-monetization-suite-4082.ai.studio';
export const FUTURE_SITE_URL = 'https://aiseoranktools.com';
export const RUN_APP_HOST_SUFFIX = '.run.app';

const rawUrl =
  typeof window !== 'undefined' && window.__SITE_URL__
    ? window.__SITE_URL__
    : typeof process !== 'undefined' && process.env?.SITE_URL
    ? process.env.SITE_URL
    : LEGACY_SITE_URL;

export const SITE_URL: string = rawUrl.replace(/\/+$/, '');
export const BRAND_NAME = 'AI SEO Rank Tools';
export const SITE_NAME = BRAND_NAME;
export const BOT_USER_AGENT = 'AISEORankToolsBot/1.0';

const rawContactEmail =
  typeof window !== 'undefined' && window.__CONTACT_EMAIL__
    ? window.__CONTACT_EMAIL__
    : typeof process !== 'undefined' && process.env?.CONTACT_EMAIL?.trim()
    ? process.env.CONTACT_EMAIL.trim()
    : 'contact@aiseoranktools.com';

export const CONTACT_EMAIL = rawContactEmail;

// Editable list of official social profile URLs used in Organization JSON-LD sameAs
export const SOCIAL_PROFILES: string[] = [];

export const GOOGLE_OAUTH_CALLBACK_PATH = '/api/auth/google/callback';

export function getGoogleOAuthRedirectUri(): string {
  return absoluteUrl(GOOGLE_OAUTH_CALLBACK_PATH);
}

export function getAllowedOAuthOrigins(): string[] {
  return Array.from(new Set([SITE_URL, FUTURE_SITE_URL]));
}

/**
 * Returns an absolute URL using SITE_URL as the base.
 * Enforces no trailing slash on any path (including root SITE_URL), while preserving query parameters and hashes.
 */
export function absoluteUrl(path: string = ''): string {
  if (!path || path === '/') {
    return SITE_URL;
  }
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const match = cleanPath.match(/^([^?#]*)(.*)$/);
  const pathname = match ? match[1] : cleanPath;
  const suffix = match ? match[2] : '';
  const normalizedPathname = pathname.length > 1 ? pathname.replace(/\/+$/, '') || '/' : pathname;
  if (normalizedPathname === '/' && !suffix) {
    return SITE_URL;
  }
  return `${SITE_URL}${normalizedPathname}${suffix}`;
}
