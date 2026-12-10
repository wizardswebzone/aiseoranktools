import dns from 'dns/promises';
import net from 'net';
import { hashCacheKey } from '../security/middleware';
import { isBlockedIp } from '../security/safeFetch';
import type { TrafficEstimatePayload } from './types';

export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
export const ONE_DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_TRAFFIC_CHECKS_PER_DAY = 10;

export class InvalidDomainError extends Error {
  public readonly statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'InvalidDomainError';
    this.statusCode = statusCode;
  }
}

const RESERVED_TLDS = new Set([
  'local',
  'localhost',
  'internal',
  'intranet',
  'corp',
  'home',
  'lan',
  'arpa',
  'localdomain',
  'invalid',
  'test',
  'example',
]);

/**
 * Normalizes a user-supplied domain or URL to a canonical root/subdomain hostname
 * and enforces strict hostname rules (blocking IPs, localhost, and private/internal hosts).
 */
export function normalizeAndValidateDomain(rawInput: string): string {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) {
    throw new InvalidDomainError('Please enter a valid domain name (for example, example.com).');
  }
  if (trimmed.length > 255) {
    throw new InvalidDomainError('Domain name is too long.');
  }
  if (/[\s\u0000-\u001F]/.test(trimmed)) {
    throw new InvalidDomainError('Domain name cannot contain spaces or control characters.');
  }

  // Strip optional http(s) scheme, userinfo, port, path/query if pasted from browser bar
  let candidate = trimmed;
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) {
    candidate = `https://${candidate}`;
  } else if (!/^https?:\/\//i.test(candidate)) {
    throw new InvalidDomainError('Only standard domain names or http/https URLs are supported.');
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new InvalidDomainError('Please enter a valid domain name (for example, example.com).');
  }

  if (parsed.username || parsed.password) {
    throw new InvalidDomainError('Domain input cannot contain credentials.');
  }

  const rawHost = parsed.hostname.replace(/\.+$/, '').toLowerCase();
  if (!rawHost) {
    throw new InvalidDomainError('Please enter a valid domain name.');
  }

  // Reject IPv6 literal brackets or raw IPv4 / IPv6 addresses
  const unbracketed = rawHost.replace(/^\[|\]$/g, '');
  if (net.isIP(unbracketed) !== 0) {
    throw new InvalidDomainError('IP addresses are not allowed. Please enter a public domain name.');
  }
  // Reject integer/octal/hex IP obfuscations like 2130706433 or 0x7f000001
  if (/^(0x[0-9a-f]+|0[0-7]+|\d+)$/i.test(unbracketed)) {
    throw new InvalidDomainError('IP addresses are not allowed. Please enter a public domain name.');
  }

  if (unbracketed === 'localhost' || unbracketed.endsWith('.localhost')) {
    throw new InvalidDomainError('Localhost and private hosts cannot be checked.');
  }

  const labels = unbracketed.split('.');
  if (labels.length < 2) {
    throw new InvalidDomainError('Please enter a complete domain with a valid extension (e.g. example.com).');
  }

  const tld = labels[labels.length - 1];
  if (!/^[a-z]{2,63}$|^xn--[a-z0-9-]{2,59}$/i.test(tld) || RESERVED_TLDS.has(tld)) {
    throw new InvalidDomainError('Private, local, or reserved top-level domains are not allowed.');
  }

  for (const label of labels) {
    if (
      !label ||
      label.length > 63 ||
      !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)
    ) {
      throw new InvalidDomainError('Domain format is invalid. Use letters, numbers, hyphens, and dots only.');
    }
  }

  // Strip leading www. for normalized analytics consistency
  return unbracketed.startsWith('www.') && labels.length > 2
    ? unbracketed.slice(4)
    : unbracketed;
}

/**
 * Validates syntax and verifies via DNS that the hostname does not resolve to any loopback,
 * link-local, or private IPv4/IPv6 network address.
 */
export async function validateDomainWithDns(
  rawInput: string,
  lookupImpl: typeof dns.lookup = dns.lookup
): Promise<string> {
  const domain = normalizeAndValidateDomain(rawInput);

  try {
    const records = await lookupImpl(domain, { all: true });
    for (const rec of records) {
      if (isBlockedIp(rec.address)) {
        throw new InvalidDomainError('Private or internal network hosts cannot be checked.');
      }
    }
  } catch (err) {
    if (err instanceof InvalidDomainError) {
      throw err;
    }
    // If DNS lookup transiently fails or domain is unregistered, keep syntax validation intact;
    // providers will return empty/no-data cleanly rather than hitting private IPs.
  }

  return domain;
}

interface TrafficCacheEntry {
  expiresAt: number;
  payload: TrafficEstimatePayload;
}

export class TrafficEstimateCache {
  private readonly store = new Map<string, TrafficCacheEntry>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;

  constructor(options?: { ttlMs?: number; maxEntries?: number }) {
    this.ttlMs = options?.ttlMs ?? SEVEN_DAYS_MS;
    this.maxEntries = options?.maxEntries ?? 1000;
  }

  static makeKey(domain: string, countryCode: string): string {
    return hashCacheKey('traffic-v1', domain.toLowerCase().trim(), (countryCode || 'ww').toLowerCase().trim());
  }

  get(domain: string, countryCode: string, now = Date.now()): TrafficEstimatePayload | undefined {
    const key = TrafficEstimateCache.makeKey(domain, countryCode);
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (now >= entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    // Refresh insertion order for LRU behavior
    this.store.delete(key);
    this.store.set(key, entry);
    return { ...entry.payload, cached: true };
  }

  set(domain: string, countryCode: string, payload: TrafficEstimatePayload, now = Date.now()): void {
    const key = TrafficEstimateCache.makeKey(domain, countryCode);
    if (this.store.size >= this.maxEntries && !this.store.has(key)) {
      const oldest = this.store.keys().next().value;
      if (oldest !== undefined) {
        this.store.delete(oldest);
      }
    }
    this.store.set(key, {
      expiresAt: now + this.ttlMs,
      payload: { ...payload, cached: false },
    });
  }

  clear(): void {
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }
}

interface DailyRateRecord {
  count: number;
  resetAt: number;
}

export class TrafficDailyRateLimiter {
  private readonly store = new Map<string, DailyRateRecord>();
  private readonly maxPerDay: number;
  private readonly windowMs: number;

  constructor(maxPerDay = MAX_TRAFFIC_CHECKS_PER_DAY, windowMs = ONE_DAY_MS) {
    this.maxPerDay = maxPerDay;
    this.windowMs = windowMs;
  }

  consume(
    ip: string,
    units = 1,
    now = Date.now()
  ): { allowed: boolean; remaining: number; resetAt: number; message?: string } {
    const safeIp = ip || 'unknown';
    let rec = this.store.get(safeIp);
    if (!rec || now >= rec.resetAt) {
      rec = { count: 0, resetAt: now + this.windowMs };
      this.store.set(safeIp, rec);
    }

    if (rec.count + units > this.maxPerDay) {
      return {
        allowed: false,
        remaining: Math.max(0, this.maxPerDay - rec.count),
        resetAt: rec.resetAt,
        message: `Daily traffic lookup limit reached (${this.maxPerDay} checks per IP per day). Please try again tomorrow.`,
      };
    }

    rec.count += units;
    return {
      allowed: true,
      remaining: Math.max(0, this.maxPerDay - rec.count),
      resetAt: rec.resetAt,
    };
  }

  peek(ip: string, now = Date.now()): { remaining: number; resetAt: number } {
    const safeIp = ip || 'unknown';
    const rec = this.store.get(safeIp);
    if (!rec || now >= rec.resetAt) {
      return { remaining: this.maxPerDay, resetAt: now + this.windowMs };
    }
    return { remaining: Math.max(0, this.maxPerDay - rec.count), resetAt: rec.resetAt };
  }
}
