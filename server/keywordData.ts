import fs from "fs";
import path from "path";
import { z } from "zod";

export type KeywordDataSourceLabel = "Data: Google Ads via DataForSEO" | "AI estimate";

export interface KeywordMetricRecord {
  keyword: string;
  countryCode: string;
  volume: number;
  cpc: number;
  competition: number; // 0..1 normalized
  competitionLevel: "Low" | "Medium" | "High";
  kd: number | null;
  source: KeywordDataSourceLabel;
  cachedAt: string;
}

export interface KeywordDataProvider {
  readonly name: string;
  readonly sourceLabel: KeywordDataSourceLabel;
  isConfigured(): boolean;
  fetchKeywordMetrics(
    keywords: string[],
    countryCode: string
  ): Promise<Map<string, KeywordMetricRecord>>;
}

export const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export const DATAFORSEO_LOCATION_MAP: Record<
  string,
  { locationCode: number; languageCode: string; name: string }
> = {
  us: { locationCode: 2840, languageCode: "en", name: "United States" },
  gb: { locationCode: 2826, languageCode: "en", name: "United Kingdom" },
  ca: { locationCode: 2124, languageCode: "en", name: "Canada" },
  au: { locationCode: 2036, languageCode: "en", name: "Australia" },
  de: { locationCode: 2276, languageCode: "de", name: "Germany" },
  fr: { locationCode: 2250, languageCode: "fr", name: "France" },
  in: { locationCode: 2356, languageCode: "en", name: "India" },
  br: { locationCode: 2076, languageCode: "pt", name: "Brazil" },
  es: { locationCode: 2724, languageCode: "es", name: "Spain" },
  it: { locationCode: 2380, languageCode: "it", name: "Italy" },
  nl: { locationCode: 2528, languageCode: "nl", name: "Netherlands" },
  sg: { locationCode: 2702, languageCode: "en", name: "Singapore" },
  ae: { locationCode: 2784, languageCode: "en", name: "United Arab Emirates" },
  pk: { locationCode: 2586, languageCode: "en", name: "Pakistan" },
};

const KeywordMetricValidationSchema = z.object({
  keyword: z.string().min(1),
  countryCode: z.string().min(2),
  volume: z.number().finite().min(0).max(500_000_000),
  cpc: z.number().finite().min(0).max(500),
  competition: z.number().finite().min(0).max(1),
  competitionLevel: z.enum(["Low", "Medium", "High"]),
  kd: z.number().finite().min(0).max(100).nullable(),
  source: z.enum(["Data: Google Ads via DataForSEO", "AI estimate"]),
  cachedAt: z.string().min(1),
});

interface CachedMetricEnvelope {
  expiresAt: number;
  record: KeywordMetricRecord;
}

/**
 * 30-day persistent/in-memory cache keyed by normalized `keyword + countryCode`.
 */
export class KeywordProviderCache {
  private readonly ttlMs: number;
  private readonly store: Map<string, CachedMetricEnvelope> = new Map();
  private readonly persistPath: string | null;
  private loaded = false;

  constructor(options?: { ttlMs?: number; persistPath?: string | null }) {
    this.ttlMs = options?.ttlMs ?? THIRTY_DAYS_MS;
    this.persistPath =
      options?.persistPath === undefined
        ? path.join(process.cwd(), ".cache", "keyword-metrics-30d.json")
        : options.persistPath;
  }

  static makeKey(keyword: string, countryCode: string): string {
    return `${keyword.toLowerCase().trim()}::${(countryCode || "us").toLowerCase().trim()}`;
  }

  private ensureLoaded(): void {
    if (this.loaded) return;
    this.loaded = true;
    if (!this.persistPath) return;

    try {
      if (fs.existsSync(this.persistPath)) {
        const raw = fs.readFileSync(this.persistPath, "utf-8");
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          const now = Date.now();
          for (const [k, v] of Object.entries(parsed)) {
            const env = v as CachedMetricEnvelope;
            if (env && typeof env.expiresAt === "number" && env.expiresAt > now && env.record) {
              this.store.set(k, env);
            }
          }
        }
      }
    } catch {
      // Ignore corrupt/unavailable cache file
    }
  }

  private flush(): void {
    if (!this.persistPath) return;
    try {
      const dir = path.dirname(this.persistPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const serializable: Record<string, CachedMetricEnvelope> = {};
      const now = Date.now();
      for (const [k, v] of this.store.entries()) {
        if (v.expiresAt > now) {
          serializable[k] = v;
        }
      }
      fs.writeFileSync(this.persistPath, JSON.stringify(serializable), "utf-8");
    } catch {
      // Non-fatal in read-only environments
    }
  }

  get(keyword: string, countryCode: string, nowMs: number = Date.now()): KeywordMetricRecord | null {
    this.ensureLoaded();
    const key = KeywordProviderCache.makeKey(keyword, countryCode);
    const entry = this.store.get(key);
    if (!entry) return null;
    if (nowMs >= entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.record;
  }

  set(record: KeywordMetricRecord, nowMs: number = Date.now()): void {
    this.ensureLoaded();
    const validated = KeywordMetricValidationSchema.safeParse(record);
    if (!validated.success) return;

    const key = KeywordProviderCache.makeKey(record.keyword, record.countryCode);
    this.store.set(key, {
      expiresAt: nowMs + this.ttlMs,
      record: validated.data,
    });
    this.flush();
  }

  size(): number {
    this.ensureLoaded();
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
    this.loaded = true;
    this.flush();
  }
}

export interface DataForSeoProviderOptions {
  login?: string;
  password?: string;
  cache?: KeywordProviderCache;
  fetchImpl?: typeof fetch;
  nowFn?: () => number;
}

/**
 * DataForSEO provider integrating:
 * 1) Google Ads Search Volume endpoint (/v3/keywords_data/google_ads/search_volume/live)
 * 2) DataForSEO Labs Keyword Difficulty endpoint (/v3/dataforseo_labs/google/keyword_difficulty/live)
 * Cached for 30 days per keyword + country.
 */
export class DataForSeoKeywordProvider implements KeywordDataProvider {
  public readonly name = "DataForSEO";
  public readonly sourceLabel: KeywordDataSourceLabel = "Data: Google Ads via DataForSEO";

  private readonly loginOverride?: string;
  private readonly passwordOverride?: string;
  private readonly cache: KeywordProviderCache;
  private readonly fetchImpl: typeof fetch;
  private readonly nowFn: () => number;

  constructor(options: DataForSeoProviderOptions = {}) {
    this.loginOverride = options.login;
    this.passwordOverride = options.password;
    this.cache = options.cache || new KeywordProviderCache();
    this.fetchImpl = options.fetchImpl || fetch;
    this.nowFn = options.nowFn || (() => Date.now());
  }

  private getCredentials(): { login: string; password: string } | null {
    const login = (this.loginOverride ?? process.env.DATAFORSEO_LOGIN ?? "").trim();
    const password = (this.passwordOverride ?? process.env.DATAFORSEO_PASSWORD ?? "").trim();
    if (!login || !password) return null;
    return { login, password };
  }

  isConfigured(): boolean {
    return this.getCredentials() !== null;
  }

  async fetchKeywordMetrics(
    keywords: string[],
    countryCode: string = "us"
  ): Promise<Map<string, KeywordMetricRecord>> {
    const result = new Map<string, KeywordMetricRecord>();
    const creds = this.getCredentials();
    if (!creds) return result;

    const cCode = (countryCode || "us").toLowerCase().trim();
    const loc = DATAFORSEO_LOCATION_MAP[cCode] || DATAFORSEO_LOCATION_MAP.us;
    const uniqueKeywords = Array.from(
      new Set(
        keywords
          .map((k) => k.trim())
          .filter((k) => k.length > 0 && k.length <= 80)
      )
    ).slice(0, 50);

    if (uniqueKeywords.length === 0) return result;

    const nowMs = this.nowFn();
    const missingKeywords: string[] = [];

    for (const kw of uniqueKeywords) {
      const cached = this.cache.get(kw, cCode, nowMs);
      if (cached) {
        result.set(kw.toLowerCase(), cached);
      } else {
        missingKeywords.push(kw);
      }
    }

    if (missingKeywords.length === 0) {
      return result;
    }

    const authHeader =
      "Basic " + Buffer.from(`${creds.login}:${creds.password}`).toString("base64");

    const headers = {
      Authorization: authHeader,
      "Content-Type": "application/json",
    };

    try {
      // Query Google Ads Search Volume + DataForSEO Labs Keyword Difficulty in parallel
      const [volumeRes, kdRes] = await Promise.all([
        this.fetchImpl(
          "https://api.dataforseo.com/v3/keywords_data/google_ads/search_volume/live",
          {
            method: "POST",
            headers,
            body: JSON.stringify([
              {
                keywords: missingKeywords,
                location_code: loc.locationCode,
                language_code: loc.languageCode,
              },
            ]),
          }
        ),
        this.fetchImpl(
          "https://api.dataforseo.com/v3/dataforseo_labs/google/keyword_difficulty/live",
          {
            method: "POST",
            headers,
            body: JSON.stringify([
              {
                keywords: missingKeywords,
                location_code: loc.locationCode,
                language_code: loc.languageCode,
              },
            ]),
          }
        ).catch(() => null),
      ]);

      const kdByKeyword = new Map<string, number>();
      if (kdRes && kdRes.ok) {
        const kdJson: any = await kdRes.json().catch(() => null);
        const kdItems = kdJson?.tasks?.[0]?.result?.[0]?.items || kdJson?.tasks?.[0]?.result || [];
        if (Array.isArray(kdItems)) {
          for (const item of kdItems) {
            const kwText = typeof item?.keyword === "string" ? item.keyword.toLowerCase().trim() : "";
            const kdVal = Number(item?.keyword_difficulty);
            if (kwText && Number.isFinite(kdVal) && kdVal >= 0 && kdVal <= 100) {
              kdByKeyword.set(kwText, Math.round(kdVal));
            }
          }
        }
      }

      if (volumeRes.ok) {
        const volJson: any = await volumeRes.json().catch(() => null);
        const volItems = volJson?.tasks?.[0]?.result || [];
        const isoNow = new Date(nowMs).toISOString();

        if (Array.isArray(volItems)) {
          for (const item of volItems) {
            const rawKw = typeof item?.keyword === "string" ? item.keyword.trim() : "";
            if (!rawKw) continue;
            const lowerKw = rawKw.toLowerCase();

            const rawVol = Number(item?.search_volume ?? 0);
            const rawCpc = Number(item?.cpc ?? 0);
            const rawCompIndex = Number(item?.competition_index);
            const rawCompStr = String(item?.competition || "").toUpperCase();

            const volume =
              Number.isFinite(rawVol) && rawVol >= 0 && rawVol <= 500_000_000
                ? Math.round(rawVol)
                : 0;
            const cpc =
              Number.isFinite(rawCpc) && rawCpc >= 0 && rawCpc <= 500
                ? Number(rawCpc.toFixed(2))
                : 0;

            let competition = 0.5;
            if (Number.isFinite(rawCompIndex) && rawCompIndex >= 0 && rawCompIndex <= 100) {
              competition = Number((rawCompIndex / 100).toFixed(2));
            } else if (rawCompStr === "LOW") {
              competition = 0.25;
            } else if (rawCompStr === "HIGH") {
              competition = 0.82;
            }

            const competitionLevel: "Low" | "Medium" | "High" =
              rawCompStr === "HIGH" || competition >= 0.67
                ? "High"
                : rawCompStr === "LOW" || competition <= 0.33
                ? "Low"
                : "Medium";

            const kdFromLabs = kdByKeyword.has(lowerKw) ? kdByKeyword.get(lowerKw)! : null;

            const record: KeywordMetricRecord = {
              keyword: rawKw,
              countryCode: cCode,
              volume,
              cpc,
              competition,
              competitionLevel,
              kd: kdFromLabs,
              source: this.sourceLabel,
              cachedAt: isoNow,
            };

            const validated = KeywordMetricValidationSchema.safeParse(record);
            if (validated.success) {
              this.cache.set(validated.data, nowMs);
              result.set(lowerKw, validated.data);
            }
          }
        }
      }
    } catch {
      // Return any cached matches collected before the failed call
    }

    return result;
  }
}

export const defaultKeywordDataProvider = new DataForSeoKeywordProvider();
