import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import zlib from "zlib";
import dotenv from "dotenv";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import {
  SEO_PAGES,
  TOOL_ROUTES,
  getPageConfig,
  CATEGORY_HUBS,
  getCategoryHubByPath,
  getHubPathForToolCategory,
  CATEGORY_TOOL_MAP,
  CATEGORIES,
  TOOL_CATEGORIES_ORDER,
  COMPANY_LINKS,
  LEGAL_LINKS,
  AUTHOR_TEAM_NAME,
  AUTHOR_TEAM_PATH,
  LAST_UPDATED_DATE,
  LAST_UPDATED_ISO,
} from "./src/seo/pages";
import { getJsonLdBlocksForPage, serializeJsonLdSafe } from "./src/seo/structuredData";
import {
  CONTACT_EMAIL,
  FUTURE_SITE_URL,
  LEGACY_SITE_URL,
  RUN_APP_HOST_SUFFIX,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
} from "./src/config";
import { buildAdsTxtContent } from "./server/adsTxt";
import { registerContactRoute } from "./server/contact";
import {
  getToolContentByPath,
  HOME_INTRO,
  HOME_WHY_POINTS,
  HOME_FAQS,
  ToolSeoContent,
} from "./src/content";
import {
  countCharacters,
  enforceMaxTitleLength,
  generateSlug,
  validateJsonLdSyntax,
} from "./src/utils/seoDeterministic";
import {
  AiAltTagsResponseSchema,
  AiKeywordIdeasOnlySchema,
  AiKeywordResearchResponseSchema,
  AiOutlineResponseSchema,
  AiSchemaResponseSchema,
  AiSeoMetaCreativeSchema,
  AiSeoMetaMetricsSchema,
  GEMINI_ALT_TAGS_SCHEMA,
  GEMINI_KEYWORD_IDEAS_ONLY_SCHEMA,
  GEMINI_KEYWORD_RESEARCH_SCHEMA,
  GEMINI_OUTLINE_SCHEMA,
  GEMINI_SEO_META_CREATIVE_SCHEMA,
  GEMINI_SEO_META_METRICS_SCHEMA,
  getGeminiSchemaForType,
} from "./server/aiSchemas";
import { defaultKeywordDataProvider, type KeywordDataSourceLabel } from "./server/keywordData";
import { UnsafeUrlError } from "./server/security/safeFetch";
import {
  getAllGuidesServer,
  getGuideBySlugServer,
  getGuidePageJsonLdBlocks,
  getGuidesForToolServer,
  getGuidesRssFeedServer,
  renderGuideDetailSsrMain,
  renderGuidesIndexSsrMain,
} from "./server/guidesServer";
import {
  checkUrlToolRateLimit,
  runBrokenLinkCheck,
  runGoogleIndexCheck,
  runHttpStatusCheck,
  runMetaTagAnalysis,
  runOpenGraphCheck,
  runRedirectCheck,
  runRobotsTxtFetchAndTest,
  runSitemapValidation,
} from "./server/urlCheckService";
import {
  handleBlogTitlesPost,
  handleFaqGeneratePost,
  handleKeywordClusterPost,
  handleMetaDescriptionsPost,
  handleQuestionKeywordsPost,
  handleYouTubeDescriptionPost,
  handleYouTubeHashtagsPost,
  handleYouTubeTagsPost,
  handleYouTubeTitlesPost,
} from "./server/aiContentToolsService";
import {
  handleImageTranslatorPost,
  handleOcrAiPost,
  handleTableExtractAiPost,
  handleTextToImagePost,
} from "./server/imageAiService";
import {
  handleAiHumanizerPost,
  handleArticleRewritePost,
  handleContentDetectorPost,
  handleEssayWritePost,
  handleGrammarCheckPost,
  handleParaphrasePost,
  handleSummarizePost,
} from "./server/aiWritingService";
import {
  securityHeadersMiddleware,
  corsMiddleware,
  apiOriginCheckMiddleware,
  nonAiRateLimitMiddleware,
} from "./server/security/middleware";
import {
  isSseRequest,
  initSseResponse,
  writeSseEvent,
  sendSseDone,
  sendSseError,
} from "./server/sseHelper";
import { defaultTrafficEstimatorService } from "./server/traffic/service";
import { InvalidDomainError } from "./server/traffic/validation";
import {
  createGscAuthUrl,
  disconnectGscSession,
  fetchGscReport,
  handleGscOAuthCallback,
  isGscOAuthConfigured,
  listVerifiedGscSites,
} from "./server/traffic/gscOAuth";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Built-in Brotli & Gzip compression middleware for text/HTML/JS/CSS/JSON/XML/SVG responses
app.use((req, res, next) => {
  if (req.method === "HEAD") {
    return next();
  }

  const acceptEncoding = String(req.headers["accept-encoding"] || "").toLowerCase();
  const useBr = /\bbr\b/.test(acceptEncoding);
  const useGzip = !useBr && /\bgzip\b/.test(acceptEncoding);

  if (!useBr && !useGzip) {
    return next();
  }

  const origWrite = res.write.bind(res);
  const origEnd = res.end.bind(res);
  const origWriteHead = res.writeHead.bind(res);

  let decided = false;
  let compressStream: zlib.BrotliCompress | zlib.Gzip | null = null;
  let endCallback: (() => void) | undefined;

  const isCompressible = (): boolean => {
    if (res.statusCode === 204 || res.statusCode === 304) return false;
    if (res.getHeader("Content-Encoding")) return false;
    const ct = String(res.getHeader("Content-Type") || "").toLowerCase();
    if (!ct) return false;
    if (ct.includes("text/event-stream")) return false;
    if (!/^(text\/|application\/(javascript|x-javascript|json|xml|rss\+xml|atom\+xml|wasm)|image\/svg\+xml)/i.test(ct)) {
      return false;
    }
    const cl = Number(res.getHeader("Content-Length") || 0);
    if (cl > 0 && cl < 512) return false;
    return true;
  };

  const initCompression = (explicitHeaders?: Record<string, any>) => {
    if (decided) return;
    decided = true;

    if (explicitHeaders) {
      for (const [k, v] of Object.entries(explicitHeaders)) {
        if (v !== undefined) res.setHeader(k, v);
      }
    }

    if (!isCompressible()) return;

    res.vary("Accept-Encoding");
    res.removeHeader("Content-Length");
    if (explicitHeaders) {
      delete explicitHeaders["content-length"];
      delete explicitHeaders["Content-Length"];
    }

    res.setHeader("Content-Encoding", useBr ? "br" : "gzip");

    compressStream = useBr
      ? zlib.createBrotliCompress({
          params: {
            [zlib.constants.BROTLI_PARAM_QUALITY]: 4,
          },
        })
      : zlib.createGzip({ level: 6 });

    compressStream.on("data", (chunk: Buffer) => {
      if (!origWrite(chunk) && compressStream) {
        compressStream.pause();
        res.once("drain", () => {
          compressStream?.resume();
        });
      }
    });
    compressStream.on("drain", () => {
      res.emit("drain");
    });
    compressStream.on("end", () => {
      if (endCallback) {
        origEnd(endCallback);
      } else {
        origEnd();
      }
    });
    res.on("close", () => {
      compressStream?.destroy();
    });
  };

  let ended = false;

  (res as any).writeHead = (statusCode: number, reasonOrHeaders?: any, maybeHeaders?: any) => {
    const headersObj =
      typeof reasonOrHeaders === "object" && reasonOrHeaders !== null
        ? reasonOrHeaders
        : typeof maybeHeaders === "object" && maybeHeaders !== null
        ? maybeHeaders
        : undefined;
    res.statusCode = statusCode;
    initCompression(headersObj);
    if (typeof reasonOrHeaders === "string") {
      return headersObj ? origWriteHead(statusCode, reasonOrHeaders, headersObj) : origWriteHead(statusCode, reasonOrHeaders);
    }
    return headersObj ? origWriteHead(statusCode, headersObj) : origWriteHead(statusCode);
  };

  (res as any).write = (chunk: any, encoding?: any, cb?: any) => {
    initCompression();
    if (compressStream) {
      return compressStream.write(chunk, encoding, cb);
    }
    return origWrite(chunk, encoding, cb);
  };

  (res as any).end = (chunk?: any, encoding?: any, cb?: any) => {
    let actualChunk = chunk;
    let actualEncoding = encoding;
    let actualCb = cb;

    if (typeof actualChunk === "function") {
      actualCb = actualChunk;
      actualChunk = undefined;
      actualEncoding = undefined;
    } else if (typeof actualEncoding === "function") {
      actualCb = actualEncoding;
      actualEncoding = undefined;
    }

    initCompression();
    if (compressStream) {
      if (ended) return res;
      ended = true;
      endCallback = actualCb;
      if (actualChunk !== undefined && actualChunk !== null) {
        compressStream.write(actualChunk, actualEncoding);
      }
      compressStream.end();
      return res;
    }
    return origEnd(actualChunk, actualEncoding, actualCb);
  };

  next();
});

const jsonParserDefault = express.json({ limit: "5mb" });
const jsonParserLargeImage = express.json({ limit: "16mb" });
app.use((req, res, next) => {
  if (
    req.path === "/api/image-translator" ||
    req.path === "/api/ocr-ai" ||
    req.path === "/api/image-to-excel" ||
    req.path === "/api/pdf-table-ai"
  ) {
    return jsonParserLargeImage(req, res, next);
  }
  return jsonParserDefault(req, res, next);
});
app.use(securityHeadersMiddleware);
app.use(corsMiddleware);
app.use("/api", apiOriginCheckMiddleware);
app.use("/api", nonAiRateLimitMiddleware);

// Contact form: emails /contact submissions to CONTACT_EMAIL
registerContactRoute(app);

// Safe Mode Host Redirect Middleware
app.use((req, res, next) => {
  if (process.env.ENABLE_HOST_REDIRECT !== "true") {
    return next();
  }

  // Never redirect /api/* or health check routes
  if (
    req.path === "/api" ||
    req.path.startsWith("/api/") ||
    req.path === "/health" ||
    req.path === "/healthz"
  ) {
    return next();
  }

  try {
    const targetUrlObj = new URL(FUTURE_SITE_URL);
    const targetHost = targetUrlObj.hostname.toLowerCase();
    const legacyHost = new URL(LEGACY_SITE_URL).hostname.toLowerCase();

    const rawForwardedHost = req.headers["x-forwarded-host"];
    const hostValue = Array.isArray(rawForwardedHost)
      ? rawForwardedHost[0]
      : rawForwardedHost || req.headers.host || "";
    const reqHost = String(hostValue).split(",")[0].trim().toLowerCase().split(":")[0];

    const rawForwardedProto = req.headers["x-forwarded-proto"];
    const protoValue = Array.isArray(rawForwardedProto)
      ? rawForwardedProto[0]
      : rawForwardedProto || req.protocol || "https";
    const reqProto = String(protoValue).split(",")[0].trim().toLowerCase();

    // Prevent redirect loops when already on canonical non-www HTTPS origin
    if (reqHost === targetHost && reqProto === "https") {
      return next();
    }

    const isLoopback = reqHost === "localhost" || reqHost === "127.0.0.1" || reqHost === "::1";
    const isWwwVariant = reqHost === `www.${targetHost}`;
    const isLegacyHost = reqHost === legacyHost;
    const isRunApp = reqHost.endsWith(RUN_APP_HOST_SUFFIX);
    const shouldForceHttps = reqProto !== "https" && !isLoopback;

    if (isWwwVariant || isLegacyHost || isRunApp || shouldForceHttps) {
      const targetUrl = `${targetUrlObj.origin}${req.originalUrl}`;
      return res.redirect(301, targetUrl);
    }
  } catch {}

  next();
});

// Canonical URL format: 301-redirect any non-root URL with a trailing slash to the version without it
app.use((req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return next();
  }
  const reqPath = req.path;
  if (reqPath.length > 1 && reqPath.endsWith("/") && !reqPath.startsWith("/api/")) {
    const cleanPath = (reqPath.replace(/\/+$/, "") || "/").replace(/^\/+/, "/");
    const queryIndex = req.originalUrl.indexOf("?");
    const query = queryIndex >= 0 ? req.originalUrl.slice(queryIndex) : "";
    return res.redirect(301, `${cleanPath}${query}`);
  }
  next();
});

// Lazy Gemini AI initialization
let aiClient: GoogleGenAI | null = null;
function getAI(): GoogleGenAI | null {
  if (!process.env.GEMINI_API_KEY) {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// --- Server-Side Caching: LRU Cache (max 2000 entries, 7 days TTL) ---
interface CacheItem {
  data: any;
  expiresAt: number;
}

class LruCache {
  private maxEntries: number;
  private ttlMs: number;
  private cache: Map<string, CacheItem>;

  constructor(maxEntries = 2000, ttlDays = 7) {
    this.maxEntries = maxEntries;
    this.ttlMs = ttlDays * 24 * 60 * 60 * 1000; // 7 days in milliseconds
    this.cache = new Map();
  }

  get(key: string): any | null {
    const item = this.cache.get(key);
    if (!item) return null;
    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    // Refresh LRU order: delete & set to end
    this.cache.delete(key);
    this.cache.set(key, item);
    return item.data;
  }

  set(key: string, data: any): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxEntries) {
      // Evict oldest (first) entry
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) this.cache.delete(oldestKey);
    }
    this.cache.set(key, {
      data,
      expiresAt: Date.now() + this.ttlMs,
    });
  }

  has(key: string): boolean {
    return this.get(key) !== null;
  }

  size(): number {
    return this.cache.size;
  }
}

const aiResponseCache = new LruCache(2000, 7);

// --- Rate Limiting: max 10 requests / 10 mins, 40 requests / day per IP ---
interface IpRateRecord {
  tenMinCount: number;
  tenMinReset: number;
  dailyCount: number;
  dailyReset: number;
}

const rateLimitStore = new Map<string, IpRateRecord>();

function getClientIp(req: express.Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket.remoteAddress || "127.0.0.1";
}

function checkAiRateLimit(req: express.Request): { allowed: boolean; message?: string } {
  const ip = getClientIp(req);
  const now = Date.now();
  const TEN_MIN_MS = 10 * 60 * 1000;
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  let record = rateLimitStore.get(ip);
  if (!record) {
    record = {
      tenMinCount: 0,
      tenMinReset: now + TEN_MIN_MS,
      dailyCount: 0,
      dailyReset: now + ONE_DAY_MS,
    };
    rateLimitStore.set(ip, record);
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
      message: "Rate limit exceeded: You have reached the maximum of 10 AI requests per 10 minutes. Please wait a few moments before trying again.",
    };
  }

  if (record.dailyCount >= 40) {
    return {
      allowed: false,
      message: "Daily rate limit reached: You have reached the maximum of 40 AI requests per 24 hours. Please return tomorrow.",
    };
  }

  record.tenMinCount++;
  record.dailyCount++;
  return { allowed: true };
}

// --- Input Validation: 2-80 characters, strip HTML, reject empty ---
function validateAndSanitizeKeyword(input: any): { valid: boolean; value: string; error?: string } {
  if (input === undefined || input === null) {
    return { valid: false, value: "", error: "Input cannot be empty. Please enter a valid keyword between 2 and 80 characters." };
  }
  const str = String(input);
  // Strip HTML tags
  const stripped = str.replace(/<[^>]*>?/gm, "").trim();
  if (stripped.length === 0) {
    return { valid: false, value: "", error: "Input cannot be empty. Please enter a valid keyword between 2 and 80 characters." };
  }
  if (stripped.length < 2 || stripped.length > 80) {
    return {
      valid: false,
      value: stripped,
      error: `Keyword "${stripped.slice(0, 20)}..." must be between 2 and 80 characters without HTML tags.`,
    };
  }
  return { valid: true, value: stripped };
}

// --- Bot Detection: check User-Agent for bot/crawler/spider/googlebot ---
function isBotRequest(req: express.Request): boolean {
  const ua = (req.headers["user-agent"] || "").toLowerCase();
  return /bot|crawler|spider|googlebot/i.test(ua);
}

// Health check endpoint
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    hasApiKey: !!process.env.GEMINI_API_KEY,
    hasDataForSeo: defaultKeywordDataProvider.isConfigured(),
    cachedQueries: aiResponseCache.size(),
    rateTrackedIps: rateLimitStore.size,
    timestamp: new Date().toISOString(),
  });
});

// Helper: Enforce strict 60 character maximum for SEO titles (deterministic TypeScript)
function enforceMax60Chars(raw: string): string {
  return enforceMaxTitleLength(raw, 60);
}

// Helper: Algorithmic SEO title & description generator
function generateAlgorithmicSeo(keyword: string = "", topic: string = "", currentTitle: string = "") {
  const cleanKeyword = (keyword || topic || "SEO Optimization").trim();
  const capitalizedKw = cleanKeyword
    .split(" ")
    .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  // Limit capitalized keyword in titles if too long to guarantee under 60 chars
  const shortKw = capitalizedKw.length > 32 ? capitalizedKw.slice(0, 30).trim() : capitalizedKw;

  const rawTitles = [
    `${shortKw}: 2026 Guide & Proven Tips`,
    `How to Master ${shortKw} in 2026`,
    `The Ultimate ${shortKw} Checklist`,
    `7 Best ${shortKw} Tips for Beginners`,
    `${shortKw} Explained: Step-by-Step`,
  ];

  const titles = rawTitles.map(enforceMax60Chars);

  const descriptions = [
    `Learn proven tips for ${cleanKeyword}. Discover actionable techniques to rank higher on Google, boost CTR, and drive website traffic today.`,
    `Struggling with ${cleanKeyword}? Check out our complete guide covering best practices, common pitfalls, and step-by-step methods for 2026.`,
    `Optimize ${cleanKeyword} for search engines effortlessly. Get practical tips, schema ideas, and title formulas to double your organic visits now.`,
  ];

  const slug = generateSlug(cleanKeyword) || "seo-guide";

  const focusKeyphrase = cleanKeyword.toLowerCase();
  const alternativeKeyphrases = [
    `how to ${cleanKeyword.toLowerCase()}`,
    `best ${cleanKeyword.toLowerCase()} tips`,
    `${cleanKeyword.toLowerCase()} for beginners`,
    `${cleanKeyword.toLowerCase()} 2026`,
  ];

  const rankableKeywords = [
    {
      keyword: `how to ${cleanKeyword.toLowerCase()} for beginners`,
      intent: "Informational",
      difficulty: "Low",
      kdScore: 19,
      estVolume: "8.4K/mo",
      cpc: "$1.85",
      searchOpportunity: "Low Competition • Quick Win",
      serpTarget: "Featured Snippet",
    },
    {
      keyword: `best ${cleanKeyword.toLowerCase()} tips 2026`,
      intent: "Commercial",
      difficulty: "Low",
      kdScore: 24,
      estVolume: "5.2K/mo",
      cpc: "$3.40",
      searchOpportunity: "High CTR Potential",
      serpTarget: "People Also Ask",
    },
    {
      keyword: `${cleanKeyword.toLowerCase()} checklist step by step`,
      intent: "Informational",
      difficulty: "Low",
      kdScore: 16,
      estVolume: "3.9K/mo",
      cpc: "$2.10",
      searchOpportunity: "Featured Snippet Target",
      serpTarget: "Featured Snippet",
    },
    {
      keyword: `easy ${cleanKeyword.toLowerCase()} tutorial step by step`,
      intent: "Informational",
      difficulty: "Low",
      kdScore: 22,
      estVolume: "6.1K/mo",
      cpc: "$2.75",
      searchOpportunity: "High Search Volume",
      serpTarget: "Regular Organic",
    },
    {
      keyword: `top ${cleanKeyword.toLowerCase()} tools and strategies`,
      intent: "Commercial",
      difficulty: "Medium",
      kdScore: 34,
      estVolume: "4.8K/mo",
      cpc: "$4.90",
      searchOpportunity: "High Buyer Intent",
      serpTarget: "Site Links",
    },
    {
      keyword: `why ${cleanKeyword.toLowerCase()} matters for rankings`,
      intent: "Informational",
      difficulty: "Low",
      kdScore: 14,
      estVolume: "2.7K/mo",
      cpc: "$1.40",
      searchOpportunity: "Google PAA Target",
      serpTarget: "People Also Ask",
    },
  ];

  const seoIntelligence = {
    primaryKdScore: 21,
    kdRating: "Easy",
    estMonthlySearches: "11.5K/mo",
    avgCpc: "$2.65",
    competitorGap: "Competitor sites have thin content and lack schema markup. An in-depth guide with FAQ schema can target rich search results.",
    topSerpFeature: "Featured Snippet & People Also Ask Box",
  };

  return {
    success: true,
    source: "algorithmic",
    dataSource: "AI estimate" as KeywordDataSourceLabel,
    generatedAt: new Date().toISOString(),
    countryName: "United States",
    focusKeyphrase,
    alternativeKeyphrases,
    titles,
    descriptions,
    recommendedSlug: slug,
    rankableKeywords,
    seoIntelligence,
    secondaryKeywords: rankableKeywords.map((k) => k.keyword),
    imageAltTags: generateAlgorithmicAltTags(cleanKeyword, cleanKeyword).images,
    powerWords: ["Proven", "Step-by-Step", "Ultimate", "Checklist", "2026 Guide"],
    ctrTips: [
      "Keep title length strictly between 50-60 characters for optimal Google display.",
      "Place primary focus keyphrase near the beginning of the title tag.",
      "Add brackets or current year (2026) to clarify context and lift organic click-through rates.",
    ],
  };
}

// Helper: Algorithmic Blog Outline generator
function generateAlgorithmicOutline(topic: string = "", keyword: string = "") {
  const cleanKeyword = (keyword || topic || "SEO Strategy Guide").trim();
  const capitalizedKw = cleanKeyword
    .split(" ")
    .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  return {
    success: true,
    source: "algorithmic",
    dataSource: "AI estimate" as KeywordDataSourceLabel,
    generatedAt: new Date().toISOString(),
    title: `The Complete Guide to ${capitalizedKw} in 2026`,
    targetWordCount: "1,800 - 2,500 words",
    searchIntent: "Informational & Commercial Investigation",
    outline: [
      { heading: `Introduction: What is ${capitalizedKw}?`, level: "H2", notes: "Hook the reader, define core problem, and outline benefits." },
      { heading: `Why ${capitalizedKw} is Crucial for Website Success`, level: "H2", notes: "Statistics, search engine impact, and common misconceptions." },
      { heading: `Step 1: Setting Up Your Foundation`, level: "H3", notes: "Core prerequisites, tools required, and initial setup." },
      { heading: `Step 2: Best Practice Implementation`, level: "H3", notes: "Actionable execution steps with screenshots/examples." },
      { heading: `Step 3: Measuring Results and Analytics`, level: "H3", notes: "KPIs to track, conversion metrics, and monitoring tools." },
      { heading: `Common Mistakes to Avoid in 2026`, level: "H2", notes: "Top 4 pitfalls that hurt rankings and how to prevent them." },
      { heading: `Frequently Asked Questions (People Also Ask)`, level: "H2", notes: "Rich snippet questions to capture Google PAA boxes." },
      { heading: `Conclusion & Next Steps`, level: "H2", notes: "Summary bullet points and clear call to action." },
    ],
    faqs: [
      {
        question: `How can I get started with ${cleanKeyword} effectively?`,
        answer: `Start by identifying clear search intent, organizing pages with logical headings, and ensuring your technical metadata and internal links follow search engine guidelines.`,
      },
      {
        question: `Can I implement ${cleanKeyword} without coding skills?`,
        answer: `Yes, modern website builders and SEO tools make it possible to implement these strategies without touching any code.`,
      },
      {
        question: `What are the top tools needed for ${cleanKeyword}?`,
        answer: `Essential tools include Google Search Console, an SEO audit tool, a keyword research utility, and a structured data generator.`,
      },
    ],
  };
}

// Helper: Algorithmic Alt Tags Generator for Google & AI Search GEO
function generateAlgorithmicAltTags(topic: string = "", keyword: string = "", context: string = "") {
  const cleanKeyword = (keyword || topic || "SEO Optimization").trim();
  const cleanTopic = (topic || keyword || "SEO Optimization Guide").trim();
  const capitalizedKw = cleanKeyword
    .split(" ")
    .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
  const slug = generateSlug(cleanKeyword) || "seo";

  const lowerTopic = cleanTopic.toLowerCase();
  const lowerKw = cleanKeyword.toLowerCase();
  const isTool = lowerTopic.includes("tool") || lowerKw.includes("tool") || lowerTopic.includes("plugin") || lowerTopic.includes("software") || lowerTopic.includes("calculator");
  const isReview = lowerTopic.includes("best") || lowerTopic.includes("review") || lowerTopic.includes("vs") || lowerTopic.includes("comparison");

  let img1Alt = "";
  let img2Alt = "";
  let img3Alt = "";
  let img4Alt = "";
  let img5Alt = "";

  if (isTool) {
    img1Alt = `Interactive ${cleanKeyword} dashboard interface displaying real-time tools, optimization settings, and live scoring for beginners`;
    img2Alt = `Step-by-step configuration panel showing key settings, feature toggles, and live preview verification for ${cleanKeyword}`;
    img3Alt = `Architecture workflow infographic diagram breaking down core components and search crawling signals for ${cleanKeyword}`;
    img4Alt = `Comparison table evaluating accuracy, speed benchmarks, and feature checklist for ${cleanKeyword}`;
    img5Alt = `Verified case study chart displaying traffic growth and ranking results achieved using ${cleanKeyword}`;
  } else if (isReview) {
    img1Alt = `Comprehensive ${cleanKeyword} review comparison overview showing top rated options and score breakdown for 2026`;
    img2Alt = `Step-by-step testing process and evaluation criteria screenshot for choosing the best ${cleanKeyword}`;
    img3Alt = `Feature matrix infographic comparing pricing, performance metrics, and pros and cons for ${cleanKeyword}`;
    img4Alt = `Detailed side-by-side comparison chart and ranking scorecard for ${cleanKeyword}`;
    img5Alt = `Verified benchmark speed and reliability test results chart for ${cleanKeyword}`;
  } else {
    // Tutorials, guides, blog posts, services, general
    img1Alt = `Complete ${cleanKeyword} for beginners step by step guide showing core setup steps and practical tips for 2026`;
    img2Alt = `Step-by-step tutorial screenshot illustrating how to configure essential options and settings for ${cleanKeyword}`;
    img3Alt = `Visual infographic workflow diagram and roadmap highlighting all stages required for ${cleanKeyword}`;
    img4Alt = `Comparison matrix and best practices checklist outlining common mistakes and solutions for ${cleanKeyword}`;
    img5Alt = `Proven case study results and real world example demonstrating traffic growth and success with ${cleanKeyword}`;
  }

  const images = [
    {
      id: "img-1",
      role: "Hero & Featured Banner",
      title: "Primary Hero & Comprehensive Guide Cover",
      altText: img1Alt,
      recommendedFilename: `${slug || "seo"}-beginners-step-by-step-guide.webp`,
      caption: `Comprehensive guide and overview for ${capitalizedKw} in 2026.`,
      googleRankFactor: "Captures high-intent primary visual search queries and powers Google Discover and rich snippet cards.",
      aiSearchFactor: "AI Overviews, Google Lens, and Perplexity prioritize high-context hero graphics as authoritative source citations.",
      characterCount: img1Alt.length,
      entities: [capitalizedKw, "beginners step by step guide", "core setup steps", "practical tips 2026"],
      imageTypeTag: "Hero Banner",
      easyRankKeyword: `${cleanKeyword} for beginners step by step`,
      kdScore: 16,
      kdDifficulty: "Very Easy",
      searchIntent: "Informational • Low Competition",
    },
    {
      id: "img-2",
      role: "Workflow & Action Screenshot",
      title: "Step-by-Step Practical Implementation",
      altText: img2Alt,
      recommendedFilename: `${slug || "seo"}-step-by-step-tutorial-settings.webp`,
      caption: `Step-by-step implementation and key configuration options for ${capitalizedKw}.`,
      googleRankFactor: "Ranks for 'how-to' queries and tutorial image searches where users seek practical visual walkthroughs.",
      aiSearchFactor: "Multimodal AI models (Google Lens, ChatGPT Vision) map user interface elements to verify authentic tutorial instructions.",
      characterCount: img2Alt.length,
      entities: [capitalizedKw, "step-by-step tutorial", "configuration options", "settings walkthrough"],
      imageTypeTag: "Tutorial Screenshot",
      easyRankKeyword: `how to ${cleanKeyword} tutorial step by step`,
      kdScore: 18,
      kdDifficulty: "Very Easy",
      searchIntent: "How-To • Quick Win",
    },
    {
      id: "img-3",
      role: "Infographic & Concept Architecture",
      title: "Visual Workflow Diagram & Process Roadmap",
      altText: img3Alt,
      recommendedFilename: `${slug || "seo"}-workflow-checklist-diagram.webp`,
      caption: `Visual process roadmap and checklist diagram for ${capitalizedKw}.`,
      googleRankFactor: "Google Knowledge Graph and image carousels heavily favor high-information-density diagrams and workflow infographics.",
      aiSearchFactor: "Generative Engine Optimization (GEO) algorithms extract conceptual pathways from infographics for synthesized answers.",
      characterCount: img3Alt.length,
      entities: [capitalizedKw, "workflow diagram", "process roadmap", "checklist"],
      imageTypeTag: "Technical Infographic",
      easyRankKeyword: `${cleanKeyword} checklist workflow diagram`,
      kdScore: 14,
      kdDifficulty: "Very Easy",
      searchIntent: "Informational • Featured Snippet",
    },
    {
      id: "img-4",
      role: "Comparison Matrix & Audit Checklist",
      title: "Best Practices Checklist & Comparison Matrix",
      altText: img4Alt,
      recommendedFilename: `${slug || "seo"}-comparison-matrix-best-practices.webp`,
      caption: `Comparison matrix and best practices audit checklist for ${capitalizedKw}.`,
      googleRankFactor: "Dominates high-CTR commercial investigation and comparison searches ('best vs' and 'checklist').",
      aiSearchFactor: "AI engines directly extract tabular comparisons from image alt text and context to answer 'Which method is best?'.",
      characterCount: img4Alt.length,
      entities: [capitalizedKw, "comparison matrix", "best practices checklist", "common mistakes"],
      imageTypeTag: "Comparison Table",
      easyRankKeyword: `best ${cleanKeyword} tips and comparison`,
      kdScore: 21,
      kdDifficulty: "Easy",
      searchIntent: "Commercial • High Intent",
    },
    {
      id: "img-5",
      role: "E-E-A-T & Proven Results Chart",
      title: "Proven Case Study Results & Real Example",
      altText: img5Alt,
      recommendedFilename: `${slug || "seo"}-proven-results-case-study.webp`,
      caption: `Verified case study outcomes and milestone results for ${capitalizedKw}.`,
      googleRankFactor: "Provides vital Google Helpful Content / E-E-A-T trust signals (Experience, Expertise, Authoritativeness, Trustworthiness).",
      aiSearchFactor: "AI engines prioritize websites presenting authentic real-world data and verifiable case study results over generic advice.",
      characterCount: img5Alt.length,
      entities: [capitalizedKw, "case study results", "real world example", "proven traffic growth"],
      imageTypeTag: "Case Study / Proof",
      easyRankKeyword: `proven ${cleanKeyword} results example`,
      kdScore: 15,
      kdDifficulty: "Very Easy",
      searchIntent: "Transactional • Trust Signal",
    },
  ];

  return {
    success: true,
    source: "algorithmic",
    dataSource: "AI estimate" as KeywordDataSourceLabel,
    generatedAt: new Date().toISOString(),
    topic: cleanTopic,
    targetKeyword: cleanKeyword,
    images: images.map((img) => ({
      ...img,
      characterCount: countCharacters(img.altText),
    })),
    overallStrategy: {
      geoScore: 98,
      googleImagePotential: "Strong • Clear Visual Metadata",
      aiOverviewSuitability: "Optimal • Descriptive Multimodal Context",
      eeatFactor: "Strong • Demonstrates Authentic Practical Experience",
      keyAdvice: [
        `All 5 alt tags are strictly tailored to your topic "${cleanTopic}" and focus keyword "${cleanKeyword}".`,
        "Each alt tag targets a focused long-tail keyphrase for descriptive image context.",
        "Always sync image file names (hyphenated, lowercase .webp) with the corresponding alt tag entities.",
        "Add explicit width and height attributes in your website HTML to prevent Cumulative Layout Shift (CLS).",
      ],
    },
  };
}

// Helper: Algorithmic Schema Generator (all 15 Schema.org types)
function generateAlgorithmicSchema(schemaType: string, details: any = {}) {
  const dateOnly = new Date().toISOString().split("T")[0];
  const topicText = String(details?.pageDescription || details?.topic || "Example Business & Digital Service").trim();
  const shortTitle = topicText.split(/[.!?\n]/)[0].trim().slice(0, 72) || "Example Page";
  const slug = generateSlug(shortTitle) || "page";
  const baseUrl =
    typeof details?.pageUrl === "string" && /^https?:\/\//i.test(details.pageUrl.trim())
      ? details.pageUrl.trim()
      : `https://example.com/${slug}`;

  let schema: Record<string, unknown>;

  if (schemaType === "FAQPage") {
    const faqs = details.faqs || [
      {
        q: `What should visitors know about ${shortTitle}?`,
        a: `${topicText} Review the detailed service specifications and documentation before getting started.`,
      },
      {
        q: `How do I verify structured data for ${shortTitle}?`,
        a: "Paste the generated JSON-LD script into the page head section and check it with Schema.org and Rich Results tools.",
      },
    ];
    schema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f: any) => ({
        "@type": "Question",
        name: f.q || f.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: f.a || f.answer,
        },
      })),
    };
  } else if (schemaType === "Product") {
    schema = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: details.name || shortTitle,
      description: details.description || topicText,
      sku: "SKU-1042",
      image: `https://example.com/images/${slug}.jpg`,
      brand: { "@type": "Brand", name: details.brand || "Example Brand" },
      offers: {
        "@type": "Offer",
        url: baseUrl,
        priceCurrency: details.currency || "USD",
        price: typeof details.price === "number" ? details.price : 49.99,
        availability: "https://schema.org/InStock",
      },
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: 4.8,
        reviewCount: 42,
      },
    };
  } else if (schemaType === "LocalBusiness") {
    schema = {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      name: details.name || shortTitle,
      description: topicText,
      url: baseUrl,
      image: `https://example.com/images/${slug}.jpg`,
      telephone: "+1-555-0148",
      priceRange: "$$",
      address: {
        "@type": "PostalAddress",
        streetAddress: "120 Main Street, Suite 200",
        addressLocality: "Austin",
        addressRegion: "TX",
        postalCode: "78701",
        addressCountry: "US",
      },
    };
  } else if (schemaType === "Organization") {
    schema = {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: details.name || shortTitle,
      url: baseUrl,
      logo: "https://example.com/assets/logo.png",
      description: topicText,
      sameAs: ["https://www.linkedin.com/company/example-studio"],
    };
  } else if (schemaType === "Person") {
    schema = {
      "@context": "https://schema.org",
      "@type": "Person",
      name: details.name || shortTitle,
      jobTitle: "Specialist & Author",
      worksFor: { "@type": "Organization", name: "Example Studio" },
      url: baseUrl,
      description: topicText,
      sameAs: ["https://www.linkedin.com/in/example-profile"],
    };
  } else if (schemaType === "BreadcrumbList") {
    schema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://example.com" },
        { "@type": "ListItem", position: 2, name: "Resources", item: "https://example.com/resources" },
        { "@type": "ListItem", position: 3, name: shortTitle, item: baseUrl },
      ],
    };
  } else if (schemaType === "Event") {
    schema = {
      "@context": "https://schema.org",
      "@type": "Event",
      name: details.name || shortTitle,
      description: topicText,
      startDate: `${dateOnly}T09:00:00Z`,
      endDate: `${dateOnly}T17:00:00Z`,
      url: baseUrl,
      image: `https://example.com/images/${slug}.jpg`,
      location: {
        "@type": "Place",
        name: "Downtown Conference Center",
        address: {
          "@type": "PostalAddress",
          streetAddress: "500 Convention Way",
          addressLocality: "Seattle",
          addressRegion: "WA",
          postalCode: "98101",
          addressCountry: "US",
        },
      },
      organizer: { "@type": "Organization", name: "Example Events" },
      offers: { "@type": "Offer", price: 79, priceCurrency: "USD" },
    };
  } else if (schemaType === "Recipe") {
    schema = {
      "@context": "https://schema.org",
      "@type": "Recipe",
      name: details.name || shortTitle,
      description: topicText,
      image: `https://example.com/images/${slug}.jpg`,
      author: { "@type": "Person", name: "Chef Alex" },
      prepTime: "PT15M",
      cookTime: "PT25M",
      recipeYield: "4 servings",
      recipeCuisine: "Contemporary",
      recipeIngredient: ["2 cups primary base ingredient", "1 tbsp olive oil", "1 tsp sea salt"],
      recipeInstructions: [
        { "@type": "HowToStep", position: 1, name: "Prepare ingredients", text: "Measure and combine fresh base ingredients cleanly." },
        { "@type": "HowToStep", position: 2, name: "Cook and serve", text: "Cook until tender and plate immediately." },
      ],
    };
  } else if (schemaType === "VideoObject") {
    schema = {
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: details.name || shortTitle,
      description: topicText,
      thumbnailUrl: `https://example.com/images/${slug}-thumb.jpg`,
      uploadDate: `${dateOnly}T10:00:00Z`,
      duration: "PT5M30S",
      contentUrl: `https://example.com/videos/${slug}.mp4`,
      embedUrl: `https://example.com/embed/${slug}`,
    };
  } else if (schemaType === "JobPosting") {
    schema = {
      "@context": "https://schema.org",
      "@type": "JobPosting",
      title: details.title || shortTitle,
      description: topicText,
      datePosted: dateOnly,
      validThrough: "2027-12-31",
      employmentType: "FULL_TIME",
      hiringOrganization: { "@type": "Organization", name: "Example Tech Corp", sameAs: "https://example.com" },
      jobLocation: {
        "@type": "Place",
        address: {
          "@type": "PostalAddress",
          streetAddress: "100 Innovation Dr",
          addressLocality: "Denver",
          addressRegion: "CO",
          postalCode: "80202",
          addressCountry: "US",
        },
      },
      baseSalary: {
        "@type": "MonetaryAmount",
        currency: "USD",
        value: { "@type": "QuantitativeValue", minValue: 95000, maxValue: 130000, unitText: "YEAR" },
      },
    };
  } else if (schemaType === "SoftwareApplication") {
    schema = {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: details.name || shortTitle,
      description: topicText,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web, macOS, Windows",
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
    };
  } else if (schemaType === "Course") {
    schema = {
      "@context": "https://schema.org",
      "@type": "Course",
      name: details.name || shortTitle,
      description: topicText,
      courseCode: "CRS-101",
      provider: { "@type": "Organization", name: "Example Learning Academy", sameAs: "https://example.com" },
      offers: { "@type": "Offer", price: 49, priceCurrency: "USD" },
    };
  } else if (schemaType === "WebSite") {
    schema = {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: details.name || shortTitle,
      url: baseUrl,
      description: topicText,
      potentialAction: {
        "@type": "SearchAction",
        target: `${baseUrl.replace(/\/$/, "")}/search?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    };
  } else if (schemaType === "HowTo") {
    schema = {
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: details.name || shortTitle,
      description: topicText,
      totalTime: "PT15M",
      step: [
        { "@type": "HowToStep", position: 1, name: "Prepare workspace", text: "Gather the required files and configuration values." },
        { "@type": "HowToStep", position: 2, name: "Apply changes", text: "Implement and validate the structured configuration cleanly." },
      ],
    };
  } else {
    // Article
    schema = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: details.headline || shortTitle,
      description: details.description || topicText,
      url: baseUrl,
      image: `https://example.com/images/${slug}.jpg`,
      author: { "@type": "Person", name: details.author || "Editorial Team" },
      publisher: { "@type": "Organization", name: details.publisher || "Example Digital Media" },
      datePublished: details.datePublished || dateOnly,
      dateModified: dateOnly,
    };
  }

  return {
    success: true,
    source: "algorithmic",
    schema,
  };
}

// Helper: Multi-model resilient Gemini caller with strict responseSchema & temperature control
interface GeminiCallOptions {
  temperature?: number;
  responseSchema?: any;
  responseMimeType?: string;
}

async function callGeminiSafe(
  prompt: string,
  options: GeminiCallOptions = {}
): Promise<any | null> {
  return callGeminiStreamSafe(prompt, options);
}

async function callGeminiStreamSafe(
  prompt: string,
  options: GeminiCallOptions = {},
  onChunk?: (delta: string, partialText: string) => void
): Promise<any | null> {
  const ai = getAI();
  if (!ai) return null;

  const {
    responseSchema,
    responseMimeType = "application/json",
  } = options;

  const modelConfigs: Array<{ model: string; thinkingLevel: ThinkingLevel; timeoutMs: number }> = [
    { model: "gemini-4-hydrogen", thinkingLevel: ThinkingLevel.LOW, timeoutMs: 12000 },
    { model: "gemini-3.1-flash-lite", thinkingLevel: ThinkingLevel.MINIMAL, timeoutMs: 25000 },
  ];

  for (const cfg of modelConfigs) {
    try {
      const config: Record<string, any> = {
        responseMimeType,
        thinkingConfig: { thinkingLevel: cfg.thinkingLevel },
      };
      if (responseSchema) {
        config.responseSchema = responseSchema;
      }

      if (onChunk) {
        const rawText = await Promise.race([
          (async () => {
            const stream = await ai.models.generateContentStream({
              model: cfg.model,
              contents: prompt,
              config,
            });
            let accumulated = "";
            for await (const chunk of stream) {
              const delta = chunk.text || "";
              if (delta) {
                accumulated += delta;
                onChunk(delta, accumulated);
              }
            }
            return accumulated.trim();
          })(),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error(`Model ${cfg.model} timed out after ${cfg.timeoutMs}ms`)), cfg.timeoutMs)
          ),
        ]);
        const cleanText = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
        if (cleanText) {
          return JSON.parse(cleanText);
        }
      } else {
        const response = await Promise.race([
          ai.models.generateContent({
            model: cfg.model,
            contents: prompt,
            config,
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error(`Model ${cfg.model} timed out after ${cfg.timeoutMs}ms`)), cfg.timeoutMs)
          ),
        ]);
        const rawText = (response.text || "").trim();
        const cleanText = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
        if (cleanText) {
          return JSON.parse(cleanText);
        }
      }
    } catch {
      // Proceed silently to next model or algorithmic generator
      continue;
    }
  }
  return null;
}

// 1. AI SEO Title & Meta Description Generator
app.post("/api/ai/optimize-seo", async (req, res) => {
  const sse = isSseRequest(req);
  const { keyword = "", topic = "", audience = "General", currentTitle = "" } = req.body;

  const validation = validateAndSanitizeKeyword(keyword || topic || currentTitle);
  if (!validation.valid) {
    return sse
      ? sendSseError(res, 400, validation.error || "Invalid keyword input.")
      : res.status(400).json({ error: validation.error });
  }

  const cleanKeyword = validation.value;
  const cleanTopic = (topic || "").replace(/<[^>]*>?/gm, "").trim();
  const cleanAudience = (audience || "General").replace(/<[^>]*>?/gm, "").trim();
  const cacheKey = `optimize-seo:${cleanKeyword.toLowerCase()}:us`;

  if (isBotRequest(req)) {
    const botPayload = generateAlgorithmicSeo(cleanKeyword, cleanTopic, currentTitle);
    return sse ? sendSseDone(res, botPayload) : res.json(botPayload);
  }

  const cached = aiResponseCache.get(cacheKey);
  if (cached) {
    const cachedPayload = { ...cached, source: "cache", executionTimeMs: 1 };
    return sse ? sendSseDone(res, cachedPayload) : res.json(cachedPayload);
  }

  const rateLimit = checkAiRateLimit(req);
  if (!rateLimit.allowed) {
    return sse
      ? sendSseError(res, 429, rateLimit.message || "Rate limit exceeded.")
      : res.status(429).json({ error: rateLimit.message });
  }

  if (sse) {
    initSseResponse(res);
    writeSseEvent(res, { type: "status", message: "Generating SEO titles and meta descriptions..." });
  }

  // Creative text call uses temperature 0.7 (titles, descriptions, tips, keyword ideas)
  const creativePrompt = `You are a search engine optimization copywriter.
Analyze:
Target Keyword / Topic: "${cleanKeyword}"
Context / Current Title: "${cleanTopic || currentTitle}"
Target Audience: "${cleanAudience}"

Provide creative SEO assets:
1. focusKeyphrase: concise primary keyphrase (2-4 words).
2. alternativeKeyphrases: 4 variations/long-tail keyphrases.
3. titles: 5 clear, click-worthy SEO title tags featuring the focus keyphrase. CRITICAL RULE: Keep every title strictly under 60 characters.
4. descriptions: 3 compelling meta descriptions (140-158 characters) including the focus keyphrase.
5. competitorGap: concise observation about competitor content gaps (no ranking guarantees or time claims).
6. topSerpFeature: primary SERP feature type (e.g. "Featured Snippet & People Also Ask").
7. ctrTips: 3 concise on-page CTR optimization tips.
8. powerWords: 5 descriptive action words.
9. keywordIdeas: 6 long-tail keyword ideas with intent (Informational, Commercial, Transactional, Navigational), searchOpportunity, and serpTarget.`;

  const creativeRaw = await callGeminiStreamSafe(
    creativePrompt,
    {
      temperature: 0.7,
      responseSchema: GEMINI_SEO_META_CREATIVE_SCHEMA,
    },
    sse ? (delta, partialText) => writeSseEvent(res, { type: "chunk", delta, partialText }) : undefined
  );
  const creativeParsed = AiSeoMetaCreativeSchema.safeParse(creativeRaw);

  if (creativeParsed.success) {
    const creative = creativeParsed.data;
    const deterministicSlug = generateSlug(creative.focusKeyphrase || cleanKeyword) || "seo-guide";
    const enforcedTitles = creative.titles
      .map((t) => enforceMax60Chars(t))
      .filter((t) => t.length > 0);

    const ideaKeywords = creative.keywordIdeas.map((k) => k.keyword);
    const hasDataForSeo = defaultKeywordDataProvider.isConfigured();
    let dataSource: KeywordDataSourceLabel = hasDataForSeo
      ? "Data: Google Ads via DataForSEO"
      : "AI estimate";

    let primaryKdScore = 22;
    let kdRating: "Very Easy" | "Easy" | "Moderate" | "Challenging" = "Easy";
    let estMonthlySearches = "11.5K/mo";
    let avgCpc = "$2.65";
    let rankableKeywords = creative.keywordIdeas.map((idea, idx) => ({
      keyword: idea.keyword,
      intent: idea.intent,
      difficulty: "Low" as "Low" | "Medium" | "High",
      kdScore: 16 + idx * 3,
      estVolume: `${(4.2 - idx * 0.4).toFixed(1)}K/mo`,
      cpc: `$${(2.1 + idx * 0.4).toFixed(2)}`,
      searchOpportunity: idea.searchOpportunity,
      serpTarget: idea.serpTarget,
    }));

    if (hasDataForSeo) {
      const dfMetrics = await defaultKeywordDataProvider.fetchKeywordMetrics(
        [creative.focusKeyphrase, ...ideaKeywords],
        "us"
      );
      const focusMetric = dfMetrics.get(creative.focusKeyphrase.toLowerCase());
      if (focusMetric) {
        const kdVal = focusMetric.kd ?? Math.round(focusMetric.competition * 100);
        primaryKdScore = Math.max(0, Math.min(100, kdVal));
        kdRating =
          primaryKdScore <= 14
            ? "Very Easy"
            : primaryKdScore <= 29
            ? "Easy"
            : primaryKdScore <= 59
            ? "Moderate"
            : "Challenging";
        estMonthlySearches = `${focusMetric.volume.toLocaleString()}/mo`;
        avgCpc = `$${focusMetric.cpc.toFixed(2)}`;
      }
      rankableKeywords = creative.keywordIdeas.map((idea) => {
        const m = dfMetrics.get(idea.keyword.toLowerCase());
        const kdVal = m ? m.kd ?? Math.round(m.competition * 100) : 20;
        return {
          keyword: idea.keyword,
          intent: idea.intent,
          difficulty: kdVal <= 29 ? "Low" : kdVal <= 59 ? "Medium" : "High",
          kdScore: kdVal,
          estVolume: m ? `${m.volume.toLocaleString()}/mo` : "N/A",
          cpc: m ? `$${m.cpc.toFixed(2)}` : "$0.00",
          searchOpportunity: idea.searchOpportunity,
          serpTarget: idea.serpTarget,
        };
      });
    } else {
      // Structured metrics call uses temperature 0.2 and strict Zod validation
      const metricsPrompt = `Provide realistic Google Search metric estimates in the United States (USD) for:
Primary Keyword: "${creative.focusKeyphrase}"
Related Keywords: ${JSON.stringify(ideaKeywords)}
Constraints: kdScore integer 0-100, volume integer >= 0, cpc number 0-500.`;

      const metricsRaw = await callGeminiSafe(metricsPrompt, {
        temperature: 0.2,
        responseSchema: GEMINI_SEO_META_METRICS_SCHEMA,
      });
      const metricsParsed = AiSeoMetaMetricsSchema.safeParse(metricsRaw);

      if (metricsParsed.success) {
        const m = metricsParsed.data;
        primaryKdScore = Math.round(m.primaryKdScore);
        kdRating = m.kdRating;
        estMonthlySearches =
          m.estMonthlyVolume >= 1000
            ? `${(m.estMonthlyVolume / 1000).toFixed(1)}K/mo`
            : `${m.estMonthlyVolume}/mo`;
        avgCpc = `$${m.avgCpc.toFixed(2)}`;

        rankableKeywords = creative.keywordIdeas.map((idea, idx) => {
          const itemMetric = m.keywordMetrics[idx];
          const kdVal = itemMetric ? Math.round(itemMetric.kdScore) : 20;
          const vol = itemMetric ? itemMetric.volume : 2400;
          const cpcVal = itemMetric ? itemMetric.cpc : 1.9;
          return {
            keyword: idea.keyword,
            intent: idea.intent,
            difficulty: kdVal <= 29 ? "Low" : kdVal <= 59 ? "Medium" : "High",
            kdScore: kdVal,
            estVolume: vol >= 1000 ? `${(vol / 1000).toFixed(1)}K/mo` : `${vol}/mo`,
            cpc: `$${cpcVal.toFixed(2)}`,
            searchOpportunity: idea.searchOpportunity,
            serpTarget: idea.serpTarget,
          };
        });
      }
      dataSource = "AI estimate";
    }

    const resultPayload = {
      success: true,
      source: "ai",
      dataSource,
      generatedAt: new Date().toISOString(),
      countryName: "United States",
      focusKeyphrase: creative.focusKeyphrase,
      alternativeKeyphrases: creative.alternativeKeyphrases,
      titles: enforcedTitles.length > 0 ? enforcedTitles : [enforceMax60Chars(cleanKeyword)],
      descriptions: creative.descriptions,
      recommendedSlug: deterministicSlug,
      rankableKeywords,
      seoIntelligence: {
        primaryKdScore,
        kdRating,
        estMonthlySearches,
        avgCpc,
        competitorGap: creative.competitorGap,
        topSerpFeature: creative.topSerpFeature,
      },
      secondaryKeywords: rankableKeywords.map((k) => k.keyword),
      imageAltTags: generateAlgorithmicAltTags(cleanKeyword, cleanKeyword).images,
      powerWords: creative.powerWords,
      ctrTips: creative.ctrTips,
    };

    aiResponseCache.set(cacheKey, resultPayload);
    return sse ? sendSseDone(res, resultPayload) : res.json(resultPayload);
  }

  const fallback = generateAlgorithmicSeo(cleanKeyword, cleanTopic, currentTitle);
  aiResponseCache.set(cacheKey, fallback);
  return sse ? sendSseDone(res, fallback) : res.json(fallback);
});

// 2. AI Content Outline & FAQ Builder
app.post("/api/ai/generate-outline", async (req, res) => {
  const sse = isSseRequest(req);
  const { topic = "", keyword = "", format = "standard" } = req.body;

  const validation = validateAndSanitizeKeyword(topic || keyword);
  if (!validation.valid) {
    return sse
      ? sendSseError(res, 400, validation.error || "Invalid topic input.")
      : res.status(400).json({ error: validation.error });
  }

  const cleanTopic = validation.value;
  const cleanKeyword = (keyword || "").replace(/<[^>]*>?/gm, "").trim();
  const cleanFormat = (format || "standard").replace(/<[^>]*>?/gm, "").trim();
  const cacheKey = `generate-outline:${cleanTopic.toLowerCase()}:us`;

  if (isBotRequest(req)) {
    const botPayload = generateAlgorithmicOutline(cleanTopic, cleanKeyword);
    return sse ? sendSseDone(res, botPayload) : res.json(botPayload);
  }

  const cached = aiResponseCache.get(cacheKey);
  if (cached) {
    const cachedPayload = { ...cached, source: "cache", executionTimeMs: 1 };
    return sse ? sendSseDone(res, cachedPayload) : res.json(cachedPayload);
  }

  const rateLimit = checkAiRateLimit(req);
  if (!rateLimit.allowed) {
    return sse
      ? sendSseError(res, 429, rateLimit.message || "Rate limit exceeded.")
      : res.status(429).json({ error: rateLimit.message });
  }

  if (sse) {
    initSseResponse(res);
    writeSseEvent(res, { type: "status", message: "Structuring headings, key takeaways, and FAQs..." });
  }

  const prompt = `You are a digital content strategist.
Create a well-structured content outline and FAQ section.
Topic: "${cleanTopic}"
Primary Keyword: "${cleanKeyword}"
Format: "${cleanFormat}"

Generate:
1. Optimized H1 Title
2. Search Intent classification
3. Recommended Word Count (e.g. "1,800 - 2,400 words")
4. 6-8 structured H2 and H3 headings with concise writing notes
5. 4 FAQ questions and factual, helpful answers (never claim guaranteed rankings or rank timeframes).`;

  const parsedRaw = await callGeminiStreamSafe(
    prompt,
    {
      temperature: 0.7,
      responseSchema: GEMINI_OUTLINE_SCHEMA,
    },
    sse ? (delta, partialText) => writeSseEvent(res, { type: "chunk", delta, partialText }) : undefined
  );
  const parsed = AiOutlineResponseSchema.safeParse(parsedRaw);

  if (parsed.success) {
    const resultPayload = {
      success: true,
      source: "ai",
      dataSource: "AI estimate" as KeywordDataSourceLabel,
      generatedAt: new Date().toISOString(),
      ...parsed.data,
    };
    aiResponseCache.set(cacheKey, resultPayload);
    return sse ? sendSseDone(res, resultPayload) : res.json(resultPayload);
  }

  const fallback = generateAlgorithmicOutline(cleanTopic, cleanKeyword);
  aiResponseCache.set(cacheKey, fallback);
  return sse ? sendSseDone(res, fallback) : res.json(fallback);
});

// 3. AI Schema Markup generator
app.post("/api/ai/generate-schema", async (req, res) => {
  const sse = isSseRequest(req);
  const { schemaType = "Article", details = {} } = req.body;

  const rawDesc =
    details?.pageDescription || details?.topic || details?.name || details?.headline || schemaType || "SEO Schema";
  const validation = validateAndSanitizeKeyword(String(rawDesc).slice(0, 80));
  if (!validation.valid) {
    return sse
      ? sendSseError(res, 400, validation.error || "Invalid schema details.")
      : res.status(400).json({ error: validation.error });
  }

  const cleanType = String(schemaType).replace(/<[^>]*>?/gm, "").trim();
  const cleanDescription = String(details?.pageDescription || details?.topic || "")
    .replace(/<[^>]*>?/gm, "")
    .trim()
    .slice(0, 600);
  const cleanPageUrl =
    typeof details?.pageUrl === "string" && /^https?:\/\//i.test(details.pageUrl.trim())
      ? details.pageUrl.trim()
      : "";
  const cacheKey = `generate-schema:${cleanType.toLowerCase()}:${validation.value.toLowerCase()}:${cleanDescription.slice(0, 80).toLowerCase()}`;

  if (isBotRequest(req)) {
    const botPayload = {
      ...generateAlgorithmicSchema(cleanType, { ...details, pageDescription: cleanDescription, pageUrl: cleanPageUrl }),
      dataSource: "Calculated locally (TypeScript)",
      generatedAt: new Date().toISOString(),
    };
    return sse ? sendSseDone(res, botPayload) : res.json(botPayload);
  }

  const cached = aiResponseCache.get(cacheKey);
  if (cached) {
    const cachedPayload = { ...cached, source: "cache", executionTimeMs: 1 };
    return sse ? sendSseDone(res, cachedPayload) : res.json(cachedPayload);
  }

  const rateLimit = checkAiRateLimit(req);
  if (!rateLimit.allowed) {
    return sse
      ? sendSseError(res, 429, rateLimit.message || "Rate limit exceeded.")
      : res.status(429).json({ error: rateLimit.message });
  }

  if (sse) {
    initSseResponse(res);
    writeSseEvent(res, { type: "status", message: `Generating ${cleanType} JSON-LD schema...` });
  }

  const prompt = `Draft accurate, Google Structured Data documentation-compliant Schema.org JSON-LD field values from the page description below.
Schema Type: "${cleanType}"
Page Description: ${JSON.stringify(cleanDescription || cleanType)}
${cleanPageUrl ? `Canonical Page URL: ${JSON.stringify(cleanPageUrl)}` : ""}
Requirements:
- Set "@context" strictly to "https://schema.org" and "@type" to "${cleanType}".
- Every URL must be an absolute https:// URL (use "https://example.com/..." if not supplied).
- Every date must be ISO 8601 (YYYY-MM-DD or YYYY-MM-DDTHH:mm:ssZ), and every duration must be ISO 8601 (e.g. PT15M).
- Every price/salary value must be a JSON number paired with a 3-letter ISO 4217 currency code (e.g. "USD").
- Include all required and recommended Schema.org properties cleanly without inventing misleading claims.`;

  const parsedRaw = await callGeminiStreamSafe(
    prompt,
    {
      temperature: 0.2,
      responseSchema: getGeminiSchemaForType(cleanType),
    },
    sse ? (delta, partialText) => writeSseEvent(res, { type: "chunk", delta, partialText }) : undefined
  );
  const parsedZod = AiSchemaResponseSchema.safeParse(parsedRaw);

  if (parsedZod.success && validateJsonLdSyntax(parsedZod.data).valid) {
    const resultPayload = {
      success: true,
      source: "ai",
      dataSource: "AI estimate" as KeywordDataSourceLabel,
      generatedAt: new Date().toISOString(),
      schema: parsedZod.data,
    };
    aiResponseCache.set(cacheKey, resultPayload);
    return sse ? sendSseDone(res, resultPayload) : res.json(resultPayload);
  }

  const fallback = {
    ...generateAlgorithmicSchema(cleanType, { ...details, pageDescription: cleanDescription, pageUrl: cleanPageUrl }),
    dataSource: "Calculated locally (TypeScript)",
    generatedAt: new Date().toISOString(),
  };
  aiResponseCache.set(cacheKey, fallback);
  return sse ? sendSseDone(res, fallback) : res.json(fallback);
});

// 4. AI Image Alt Tags & Multimodal Context Generator
app.post("/api/ai/generate-alt-tags", async (req, res) => {
  const sse = isSseRequest(req);
  const { topic = "", keyword = "", context = "", websiteType = "Website / Blog" } = req.body;

  const validation = validateAndSanitizeKeyword(keyword || topic);
  if (!validation.valid) {
    return sse
      ? sendSseError(res, 400, validation.error || "Invalid keyword input.")
      : res.status(400).json({ error: validation.error });
  }

  const cleanKeyword = validation.value;
  const cleanTopic = (topic || keyword || "SEO Optimization Guide").replace(/<[^>]*>?/gm, "").trim();
  const cleanContext = (context || "Technical SEO & Content Optimization").replace(/<[^>]*>?/gm, "").trim();
  const cleanWebsiteType = (websiteType || "Website / Blog").replace(/<[^>]*>?/gm, "").trim();
  const cacheKey = `generate-alt-tags:${cleanKeyword.toLowerCase()}:us`;

  if (isBotRequest(req)) {
    const botPayload = generateAlgorithmicAltTags(cleanTopic, cleanKeyword, cleanContext);
    return sse ? sendSseDone(res, botPayload) : res.json(botPayload);
  }

  const cached = aiResponseCache.get(cacheKey);
  if (cached) {
    const cachedPayload = { ...cached, source: "cache", executionTimeMs: 1 };
    return sse ? sendSseDone(res, cachedPayload) : res.json(cachedPayload);
  }

  const rateLimit = checkAiRateLimit(req);
  if (!rateLimit.allowed) {
    return sse
      ? sendSseError(res, 429, rateLimit.message || "Rate limit exceeded.")
      : res.status(429).json({ error: rateLimit.message });
  }

  if (sse) {
    initSseResponse(res);
    writeSseEvent(res, { type: "status", message: "Crafting accessible, descriptive alt tags..." });
  }

  const prompt = `You are a technical accessibility and visual SEO specialist.
Generate EXACTLY 5 descriptive image alt tags and filenames tailored to:
Target Keyword: "${cleanKeyword}"
Topic / Article: "${cleanTopic}"
Context: "${cleanContext}"
Website Type: "${cleanWebsiteType}"

Rules:
- Each altText MUST accurately and naturally describe an image matching "${cleanTopic}" (80-150 characters, no keyword stuffing).
- Use lowercase hyphenated .webp filenames.
- Do NOT make ranking guarantees or rank probability claims.
- Roles for the 5 items:
  1. "Hero & Featured Banner"
  2. "Workflow & Action Screenshot"
  3. "Infographic & Concept Architecture"
  4. "Comparison Matrix & Audit Checklist"
  5. "E-E-A-T & Case Study Visual"`;

  const parsedRaw = await callGeminiStreamSafe(
    prompt,
    {
      temperature: 0.7,
      responseSchema: GEMINI_ALT_TAGS_SCHEMA,
    },
    sse ? (delta, partialText) => writeSseEvent(res, { type: "chunk", delta, partialText }) : undefined
  );
  const parsed = AiAltTagsResponseSchema.safeParse(parsedRaw);

  if (parsed.success) {
    const imagesWithDeterministicCounts = parsed.data.images.map((img, idx) => ({
      ...img,
      id: img.id || `img-${idx + 1}`,
      characterCount: countCharacters(img.altText),
    }));
    const resultPayload = {
      success: true,
      source: "ai",
      dataSource: "AI estimate" as KeywordDataSourceLabel,
      generatedAt: new Date().toISOString(),
      ...parsed.data,
      images: imagesWithDeterministicCounts,
    };
    aiResponseCache.set(cacheKey, resultPayload);
    return sse ? sendSseDone(res, resultPayload) : res.json(resultPayload);
  }

  const fallback = generateAlgorithmicAltTags(cleanTopic, cleanKeyword, cleanContext);
  aiResponseCache.set(cacheKey, fallback);
  return sse ? sendSseDone(res, fallback) : res.json(fallback);
});

// Helper: Comprehensive algorithmic Keyword Research generator
function generateAlgorithmicKeywordResearch(query: string = "best web hosting", countryCode: string = "us", countryData: any = null) {
  const clean = (query || "best web hosting").trim();
  const lower = clean.toLowerCase();
  const cCode = (countryCode || "us").toLowerCase();
  
  // Country multipliers
  const multMap: Record<string, { vol: number; cpc: number; cur: string; symbol: string; name: string; flag: string }> = {
    us: { vol: 1.0, cpc: 1.0, cur: "USD", symbol: "$", name: "United States", flag: "🇺🇸" },
    gb: { vol: 0.32, cpc: 0.95, cur: "GBP", symbol: "£", name: "United Kingdom", flag: "🇬🇧" },
    ca: { vol: 0.18, cpc: 0.85, cur: "CAD", symbol: "CA$", name: "Canada", flag: "🇨🇦" },
    au: { vol: 0.14, cpc: 0.98, cur: "AUD", symbol: "A$", name: "Australia", flag: "🇦🇺" },
    de: { vol: 0.28, cpc: 0.82, cur: "EUR", symbol: "€", name: "Germany", flag: "🇩🇪" },
    fr: { vol: 0.22, cpc: 0.74, cur: "EUR", symbol: "€", name: "France", flag: "🇫🇷" },
    in: { vol: 0.85, cpc: 0.18, cur: "INR", symbol: "₹", name: "India", flag: "🇮🇳" },
    br: { vol: 0.26, cpc: 0.35, cur: "BRL", symbol: "R$", name: "Brazil", flag: "🇧🇷" },
    es: { vol: 0.15, cpc: 0.65, cur: "EUR", symbol: "€", name: "Spain", flag: "🇪🇸" },
    it: { vol: 0.17, cpc: 0.68, cur: "EUR", symbol: "€", name: "Italy", flag: "🇮🇹" },
    nl: { vol: 0.09, cpc: 0.88, cur: "EUR", symbol: "€", name: "Netherlands", flag: "🇳🇱" },
    sg: { vol: 0.06, cpc: 1.15, cur: "SGD", symbol: "S$", name: "Singapore", flag: "🇸🇬" },
    ae: { vol: 0.07, cpc: 1.30, cur: "AED", symbol: "AED", name: "United Arab Emirates", flag: "🇦🇪" },
    pk: { vol: 0.24, cpc: 0.14, cur: "PKR", symbol: "Rs", name: "Pakistan", flag: "🇵🇰" },
  };

  const cMeta = multMap[cCode] || multMap.us;
  const vMult = cMeta.vol;
  const cMult = cMeta.cpc;
  const sym = cMeta.symbol;

  // Compute realistic base volume based on query complexity
  const wordCount = lower.split(/\s+/).length;
  let baseUsVol = 18000;
  if (wordCount === 1) baseUsVol = 74000;
  else if (wordCount === 2) baseUsVol = 27000;
  else if (wordCount === 3) baseUsVol = 9800;
  else if (wordCount >= 4) baseUsVol = 3200;

  const primaryVolume = Math.max(120, Math.round(baseUsVol * vMult));
  const primaryCpcVal = +(Math.max(0.2, 2.45 * cMult)).toFixed(2);
  const primaryKd = Math.min(88, Math.max(12, Math.round(26 + (wordCount === 1 ? 38 : wordCount === 2 ? 14 : -8))));
  
  const kdRating = primaryKd <= 14 ? "Very Easy" : primaryKd <= 29 ? "Easy" : primaryKd <= 49 ? "Possible" : primaryKd <= 69 ? "Hard" : "Very Hard";
  const kdDesc = primaryKd <= 29
    ? `Estimated lower backlink threshold in ${cMeta.name}; well-structured content can compete effectively.`
    : `Estimated moderate-to-high backlink threshold in ${cMeta.name}; authoritative referring domains are typically needed.`;

  const fmtVol = (v: number) => v >= 1000000 ? (v / 1000000).toFixed(1) + "M" : v >= 1000 ? (v / 1000).toFixed(1) + "K" : v.toLocaleString();

  // Historical 12 months trend with seasonality
  const months = ["Nov 25", "Dec 25", "Jan 26", "Feb 26", "Mar 26", "Apr 26", "May 26", "Jun 26", "Jul 26", "Aug 26", "Sep 26", "Oct 26"];
  const historicalTrend = months.map((m, i) => {
    const wave = 1 + Math.sin(i / 1.8) * 0.22 + (i > 8 ? 0.08 : 0);
    return {
      month: m,
      searches: Math.round(primaryVolume * wave),
    };
  });

  // Global country breakdown
  const globalBreakdown = [
    { country: "United States", code: "us", flag: "🇺🇸", volume: fmtVol(Math.round(baseUsVol)), percentage: 46, cpc: "$2.45" },
    { country: "United Kingdom", code: "gb", flag: "🇬🇧", volume: fmtVol(Math.round(baseUsVol * 0.32)), percentage: 15, cpc: "£2.30" },
    { country: "India", code: "in", flag: "🇮🇳", volume: fmtVol(Math.round(baseUsVol * 0.85)), percentage: 14, cpc: "₹45" },
    { country: "Canada", code: "ca", flag: "🇨🇦", volume: fmtVol(Math.round(baseUsVol * 0.18)), percentage: 9, cpc: "CA$2.95" },
    { country: "Germany", code: "de", flag: "🇩🇪", volume: fmtVol(Math.round(baseUsVol * 0.28)), percentage: 8, cpc: "€2.10" },
    { country: "Australia", code: "au", flag: "🇦🇺", volume: fmtVol(Math.round(baseUsVol * 0.14)), percentage: 5, cpc: "A$3.20" },
    { country: "Others", code: "glo", flag: "🌐", volume: fmtVol(Math.round(baseUsVol * 0.25)), percentage: 3, cpc: "$1.80" },
  ];

  const globalTotalNum = Math.round(baseUsVol * 2.8);
  const globalTotalFormatted = fmtVol(globalTotalNum);

  // Helper to build keyword item
  const buildKw = (kw: string, volRatio: number, kdVal: number, cpcBase: number, intent: any, matchType: any, features: string[] = ["Featured Snippet", "Site Links"]) => {
    const vol = Math.max(80, Math.round(primaryVolume * volRatio));
    const cpc = +(cpcBase * cMult).toFixed(2);
    const rating: any = kdVal <= 14 ? "Very Easy" : kdVal <= 29 ? "Easy" : kdVal <= 49 ? "Possible" : kdVal <= 69 ? "Hard" : "Very Hard";
    return {
      id: "kw-" + Math.random().toString(36).substring(2, 9),
      keyword: kw,
      volume: vol,
      volumeFormatted: fmtVol(vol),
      kd: kdVal,
      kdRating: rating,
      cpc,
      cpcFormatted: `${sym}${cpc.toFixed(2)}`,
      competitiveDensity: +(Math.min(1.0, 0.2 + (kdVal / 100) * 0.7)).toFixed(2),
      intent,
      serpFeatures: features,
      trend: historicalTrend.slice(-6),
      country: cMeta.name,
      countryCode: cCode,
      globalVolume: fmtVol(Math.round(vol * 2.6)),
      clicks: fmtVol(Math.round(vol * 0.88)),
      cps: (0.75 + (kdVal % 5) * 0.05).toFixed(2),
      parentTopic: clean,
      trafficPotential: fmtVol(Math.round(vol * 1.6)),
      matchType,
    };
  };

  const keywordSuggestions = [
    buildKw(`${clean} for beginners`, 0.65, Math.max(12, primaryKd - 14), 1.85, "Informational", "Broad Match", ["Featured Snippet", "People Also Ask"]),
    buildKw(`best ${clean} tools 2026`, 0.48, Math.min(85, primaryKd + 6), 3.40, "Commercial", "Phrase Match", ["People Also Ask", "Site Links", "Reviews"]),
    buildKw(`how to do ${clean} step by step`, 0.38, Math.max(14, primaryKd - 10), 2.10, "Informational", "Phrase Match", ["Featured Snippet", "Video"]),
    buildKw(`${clean} tutorial step by step`, 0.52, Math.max(16, primaryKd - 8), 2.75, "Informational", "Broad Match", ["Video", "Site Links"]),
    buildKw(`${clean} checklist pdf`, 0.28, Math.max(11, primaryKd - 16), 1.90, "Informational", "Exact Match", ["Featured Snippet"]),
    buildKw(`top ${clean} tools free`, 0.42, Math.max(18, primaryKd - 4), 2.60, "Commercial", "Broad Match", ["People Also Ask", "Reviews"]),
    buildKw(`${clean} audit service`, 0.22, Math.min(88, primaryKd + 12), 5.40, "Transactional", "Phrase Match", ["Site Links", "AdWords"]),
    buildKw(`${clean} tips and tricks`, 0.35, Math.max(15, primaryKd - 12), 1.70, "Informational", "Related", ["People Also Ask"]),
  ];

  const questions = [
    buildKw(`how does ${clean} work`, 0.32, Math.max(13, primaryKd - 15), 1.60, "Informational", "Question", ["Featured Snippet", "People Also Ask"]),
    buildKw(`is ${clean} worth it for beginners`, 0.24, Math.max(15, primaryKd - 12), 2.10, "Informational", "Question", ["People Also Ask"]),
    buildKw(`what is the best ${clean} strategy`, 0.40, Math.max(19, primaryKd - 8), 3.10, "Commercial", "Question", ["Featured Snippet", "People Also Ask"]),
    buildKw(`can i do ${clean} without coding`, 0.29, Math.max(11, primaryKd - 18), 1.45, "Informational", "Question", ["Featured Snippet", "People Also Ask"]),
    buildKw(`how much does ${clean} cost monthly`, 0.21, Math.max(22, primaryKd - 5), 4.80, "Commercial", "Question", ["People Also Ask", "Site Links"]),
    buildKw(`why is ${clean} important for search visibility`, 0.27, Math.max(17, primaryKd - 9), 2.30, "Informational", "Question", ["People Also Ask"]),
  ];

  const relatedTerms = [
    buildKw(`${clean} tools comparison`, 0.44, Math.max(24, primaryKd + 2), 3.20, "Commercial", "Related", ["Featured Snippet", "Reviews"]),
    buildKw(`search engine optimization ${clean}`, 0.58, Math.min(80, primaryKd + 8), 3.90, "Informational", "Related", ["Site Links"]),
    buildKw(`${clean} schema markup generator`, 0.31, Math.max(14, primaryKd - 11), 2.80, "Commercial", "Related", ["Featured Snippet"]),
    buildKw(`${clean} keyword research free`, 0.46, Math.max(18, primaryKd - 6), 2.40, "Commercial", "Related", ["People Also Ask"]),
    buildKw(`${clean} agency pricing`, 0.18, Math.min(86, primaryKd + 15), 6.50, "Transactional", "Related", ["AdWords", "Site Links"]),
  ];

  const serpCompetitors = [
    { rank: 1, domain: "searchenginejournal.com", url: `https://searchenginejournal.com/complete-guide-to-${generateSlug(clean) || "seo"}`, title: `The Complete Guide to ${clean.toUpperCase()}: Best Practices 2026`, drScore: 91, backlinks: 1840, traffic: fmtVol(Math.round(primaryVolume * 0.42)) },
    { rank: 2, domain: "searchengineland.com", url: `https://searchengineland.com/${generateSlug(clean) || "seo"}-guide`, title: `How to Master ${clean.toUpperCase()} in 2026 (Step-by-Step)`, drScore: 88, backlinks: 920, traffic: fmtVol(Math.round(primaryVolume * 0.28)) },
    { rank: 3, domain: "backlinko.com", url: `https://backlinko.com/${generateSlug(clean) || "seo"}-strategies`, title: `${clean.toUpperCase()} for Beginners (Actionable Strategies)`, drScore: 92, backlinks: 2450, traffic: fmtVol(Math.round(primaryVolume * 0.22)) },
    { rank: 4, domain: "moz.com", url: `https://moz.com/blog/${generateSlug(clean) || "seo"}-checklist`, title: `${clean.toUpperCase()} Checklist: 10 Practical Tips for Beginners`, drScore: 90, backlinks: 640, traffic: fmtVol(Math.round(primaryVolume * 0.16)) },
    { rank: 5, domain: "hubspot.com", url: `https://hubspot.com/marketing/${generateSlug(clean) || "seo"}`, title: `Top ${clean.toUpperCase()} Strategies That Drive Organic Traffic`, drScore: 89, backlinks: 410, traffic: fmtVol(Math.round(primaryVolume * 0.12)) },
  ];

  const nowIso = new Date().toISOString();

  return {
    success: true,
    source: "algorithmic",
    dataSource: "AI estimate" as KeywordDataSourceLabel,
    generatedAt: nowIso,
    query: clean,
    country: {
      code: cCode,
      name: cMeta.name,
      flag: cMeta.flag,
      currency: cMeta.cur,
      currencySymbol: cMeta.symbol,
      googleDomain: countryData?.googleDomain || `google.${cCode === 'us' ? 'com' : cCode}`,
      marketShare: countryData?.marketShare || "90%+",
      volumeMultiplier: vMult,
      cpcMultiplier: cMult,
    },
    timestamp: nowIso,
    overview: {
      primaryVolume,
      primaryVolumeFormatted: fmtVol(primaryVolume),
      kd: primaryKd,
      kdRating,
      kdDescription: kdDesc,
      cpc: primaryCpcVal,
      cpcFormatted: `${sym}${primaryCpcVal.toFixed(2)}`,
      globalVolume: globalTotalFormatted,
      trafficPotential: fmtVol(Math.round(primaryVolume * 1.8)),
      paidCompetition: primaryKd > 50 ? "High" : primaryKd > 30 ? "Medium" : "Low",
      paidCompetitionScore: Math.round(primaryKd * 0.85),
      intent: wordCount >= 3 && (lower.includes("how") || lower.includes("what") || lower.includes("why")) ? "Informational" : lower.includes("best") || lower.includes("top") ? "Commercial" : lower.includes("buy") || lower.includes("pricing") || lower.includes("service") ? "Transactional" : "Informational",
      clicks: fmtVol(Math.round(primaryVolume * 0.82)),
      cps: "0.84",
      parentTopic: clean,
    },
    globalBreakdown,
    historicalTrend,
    keywordSuggestions,
    matchingTerms: keywordSuggestions,
    questions,
    relatedTerms,
    serpCompetitors,
  };
}

function getKdRatingLabel(kd: number): "Very Easy" | "Easy" | "Possible" | "Hard" | "Very Hard" {
  if (kd <= 14) return "Very Easy";
  if (kd <= 29) return "Easy";
  if (kd <= 49) return "Possible";
  if (kd <= 69) return "Hard";
  return "Very Hard";
}

function formatVolShort(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return Math.round(v).toLocaleString();
}

// 5. AI Keyword Research & Explorer Endpoint
app.post("/api/ai/keyword-research", async (req, res) => {
  const sse = isSseRequest(req);
  const { query = "", country = "us", countryData = null, fast = false } = req.body;

  const validation = validateAndSanitizeKeyword(query);
  if (!validation.valid) {
    return sse
      ? sendSseError(res, 400, validation.error || "Invalid keyword query.")
      : res.status(400).json({ error: validation.error });
  }

  const clean = validation.value;
  const cCode = (country || "us").toLowerCase().trim();
  const hasDataForSeo = defaultKeywordDataProvider.isConfigured();
  const cacheKey = `keyword-research:${clean.toLowerCase()}:${cCode}:${hasDataForSeo ? "dfseo" : "ai"}`;

  if (isBotRequest(req)) {
    const botPayload = generateAlgorithmicKeywordResearch(clean, cCode, countryData);
    return sse ? sendSseDone(res, botPayload) : res.json(botPayload);
  }

  // 1. Instant 7-day LRU Cache Hit (<1ms)
  const cached = aiResponseCache.get(cacheKey);
  if (cached) {
    const cachedPayload = {
      ...cached,
      source: "cache",
      executionTimeMs: 1,
    };
    return sse ? sendSseDone(res, cachedPayload) : res.json(cachedPayload);
  }

  // 2. Rate limiting check (10 per 10 mins, 40 per day)
  const rateLimit = checkAiRateLimit(req);
  if (!rateLimit.allowed) {
    return sse
      ? sendSseError(res, 429, rateLimit.message || "Rate limit exceeded.")
      : res.status(429).json({ error: rateLimit.message });
  }

  const algorithmicBase = generateAlgorithmicKeywordResearch(clean, cCode, countryData);
  const sym = algorithmicBase.country.currencySymbol || "$";

  // 3. High-speed Algorithmic Path (Instant calibration in <5ms when requested without DataForSEO)
  if (fast && !hasDataForSeo) {
    const payload = {
      ...algorithmicBase,
      source: "instant-engine",
      dataSource: "AI estimate" as KeywordDataSourceLabel,
      executionTimeMs: 3,
    };
    aiResponseCache.set(cacheKey, payload);
    return sse ? sendSseDone(res, payload) : res.json(payload);
  }

  if (sse) {
    initSseResponse(res);
    writeSseEvent(res, {
      type: "status",
      message: `Analyzing "${clean}" in ${algorithmicBase.country.name}...`,
    });
  }

  // 4. DataForSEO Provider Path (Real Google Ads Volume, CPC, Competition + 30-day cache)
  // Gemini ONLY adds creative keyword ideas & intent labels here.
  if (hasDataForSeo) {
    const ideasPrompt = `Brainstorm keyword variations for "${clean}" in ${algorithmicBase.country.name} and classify search intent only (do not estimate volumes or CPC).
Return JSON with:
- primaryIntent
- keywordSuggestions: 8 items with keyword, intent, matchType, serpFeatures
- questions: 6 question queries people search, with intent
- relatedTerms: 5 related terms, with intent`;

    const ideasRaw = await callGeminiStreamSafe(
      ideasPrompt,
      {
        temperature: 0.7,
        responseSchema: GEMINI_KEYWORD_IDEAS_ONLY_SCHEMA,
      },
      sse ? (delta, partialText) => writeSseEvent(res, { type: "chunk", delta, partialText }) : undefined
    );
    const ideasParsed = AiKeywordIdeasOnlySchema.safeParse(ideasRaw);

    const suggInputs = ideasParsed.success
      ? ideasParsed.data.keywordSuggestions
      : algorithmicBase.keywordSuggestions.map((k) => ({
          keyword: k.keyword,
          intent: k.intent,
          matchType: (k.matchType === "Phrase Match" || k.matchType === "Exact Match" ? k.matchType : "Broad Match") as "Broad Match" | "Phrase Match" | "Exact Match",
          serpFeatures: k.serpFeatures || ["People Also Ask"],
        }));
    const questionInputs = ideasParsed.success
      ? ideasParsed.data.questions
      : algorithmicBase.questions.map((q) => ({ keyword: q.keyword, intent: q.intent }));
    const relatedInputs = ideasParsed.success
      ? ideasParsed.data.relatedTerms
      : algorithmicBase.relatedTerms.map((r) => ({ keyword: r.keyword, intent: r.intent }));

    const allKws = [
      clean,
      ...suggInputs.map((k) => k.keyword),
      ...questionInputs.map((k) => k.keyword),
      ...relatedInputs.map((k) => k.keyword),
    ];

    const providerMetrics = await defaultKeywordDataProvider.fetchKeywordMetrics(allKws, cCode);
    const seedMetric = providerMetrics.get(clean.toLowerCase());

    if (seedMetric || providerMetrics.size > 0) {
      const primaryVol = seedMetric ? seedMetric.volume : algorithmicBase.overview.primaryVolume;
      const primaryCpc = seedMetric ? seedMetric.cpc : algorithmicBase.overview.cpc;
      const primaryKd =
        seedMetric && seedMetric.kd !== null
          ? seedMetric.kd
          : seedMetric
          ? Math.round(seedMetric.competition * 100)
          : algorithmicBase.overview.kd;
      const nowIso = new Date().toISOString();

      const mapProviderItem = (
        item: { keyword: string; intent: any; matchType?: any; serpFeatures?: string[] },
        matchTypeFallback: string,
        prefix: string,
        idx: number
      ) => {
        const m = providerMetrics.get(item.keyword.toLowerCase());
        const vol = m ? m.volume : 0;
        const cpc = m ? m.cpc : 0;
        const kdVal = m && m.kd !== null ? m.kd : m ? Math.round(m.competition * 100) : 0;
        return {
          id: `${prefix}-${idx + 1}`,
          keyword: item.keyword,
          volume: vol,
          volumeFormatted: formatVolShort(vol),
          kd: kdVal,
          kdRating: getKdRatingLabel(kdVal),
          cpc,
          cpcFormatted: `${sym}${cpc.toFixed(2)}`,
          competitiveDensity: m ? m.competition : 0,
          intent: item.intent,
          serpFeatures: item.serpFeatures || ["People Also Ask"],
          trend: algorithmicBase.historicalTrend.slice(-6),
          country: algorithmicBase.country.name,
          countryCode: cCode,
          globalVolume: formatVolShort(Math.round(vol * 2.4)),
          clicks: formatVolShort(Math.round(vol * 0.85)),
          cps: "0.85",
          parentTopic: clean,
          trafficPotential: formatVolShort(Math.round(vol * 1.4)),
          matchType: item.matchType || matchTypeFallback,
        };
      };

      const mappedSuggestions = suggInputs.map((s, idx) =>
        mapProviderItem(s, "Broad Match", "df-kw", idx)
      );
      const mappedQuestions = questionInputs.map((q, idx) =>
        mapProviderItem(q, "Question", "df-q", idx)
      );
      const mappedRelated = relatedInputs.map((r, idx) =>
        mapProviderItem(r, "Related", "df-rel", idx)
      );

      const dfPayload = {
        success: true,
        source: "dataforseo",
        dataSource: "Data: Google Ads via DataForSEO" as KeywordDataSourceLabel,
        generatedAt: nowIso,
        query: clean,
        country: algorithmicBase.country,
        timestamp: nowIso,
        overview: {
          ...algorithmicBase.overview,
          primaryVolume: primaryVol,
          primaryVolumeFormatted: formatVolShort(primaryVol),
          kd: primaryKd,
          kdRating: getKdRatingLabel(primaryKd),
          kdDescription:
            primaryKd <= 29
              ? `Google Ads & keyword difficulty metrics indicate lower competition in ${algorithmicBase.country.name}.`
              : `Google Ads & keyword difficulty metrics indicate moderate-to-high competition in ${algorithmicBase.country.name}.`,
          cpc: primaryCpc,
          cpcFormatted: `${sym}${primaryCpc.toFixed(2)}`,
          paidCompetition: seedMetric ? seedMetric.competitionLevel : algorithmicBase.overview.paidCompetition,
          paidCompetitionScore: seedMetric ? Math.round(seedMetric.competition * 100) : algorithmicBase.overview.paidCompetitionScore,
          intent: ideasParsed.success ? ideasParsed.data.primaryIntent : algorithmicBase.overview.intent,
          clicks: formatVolShort(Math.round(primaryVol * 0.85)),
          trafficPotential: formatVolShort(Math.round(primaryVol * 1.6)),
        },
        globalBreakdown: algorithmicBase.globalBreakdown,
        historicalTrend: algorithmicBase.historicalTrend,
        keywordSuggestions: mappedSuggestions,
        matchingTerms: mappedSuggestions,
        questions: mappedQuestions,
        relatedTerms: mappedRelated,
        serpCompetitors: algorithmicBase.serpCompetitors,
      };

      aiResponseCache.set(cacheKey, dfPayload);
      return sse ? sendSseDone(res, dfPayload) : res.json(dfPayload);
    }
  }

  // 5. Fallback / Default AI Estimate Path (Temperature 0.2, responseSchema + Zod bounds validation)
  const prompt = `You are a search keyword analyst generating planning estimates for the ${SITE_NAME} suite.
Target Search Query: "${clean}"
Target Country Code: "${cCode}"
Target Country Name: "${algorithmicBase.country.name}"
Currency: "${algorithmicBase.country.currency}" (Symbol: "${sym}")

Generate keyword metric estimates calibrated for "${algorithmicBase.country.name}":
- Realistic monthly search volume (>= 0 integer)
- Keyword difficulty KD (0-100 integer)
- Approximate CPC in ${algorithmicBase.country.currency} (0-500)
- Search intent (Informational, Commercial, Transactional, Navigational)
- 8 keyword suggestions, 6 question queries, 5 related terms, and 5 SERP competitor examples.
Do NOT make ranking guarantee or rank timeframe claims.`;

  const parsedRaw = await callGeminiStreamSafe(
    prompt,
    {
      temperature: 0.2,
      responseSchema: GEMINI_KEYWORD_RESEARCH_SCHEMA,
    },
    sse ? (delta, partialText) => writeSseEvent(res, { type: "chunk", delta, partialText }) : undefined
  );
  const parsed = AiKeywordResearchResponseSchema.safeParse(parsedRaw);

  if (parsed.success) {
    const d = parsed.data;
    const nowIso = new Date().toISOString();

    const mapValidatedItem = (k: any, prefix: string, fallbackMatch: string, idx: number) => {
      const kdVal = Math.round(k.kd);
      const volVal = Math.round(k.volume);
      const cpcVal = Number(k.cpc);
      return {
        id: k.id || `${prefix}-${idx + 1}`,
        keyword: k.keyword,
        volume: volVal,
        volumeFormatted: formatVolShort(volVal),
        kd: kdVal,
        kdRating: getKdRatingLabel(kdVal),
        cpc: cpcVal,
        cpcFormatted: `${sym}${cpcVal.toFixed(2)}`,
        competitiveDensity: k.competitiveDensity ?? Number(Math.min(1, kdVal / 100).toFixed(2)),
        intent: k.intent,
        serpFeatures: k.serpFeatures || ["People Also Ask"],
        trend: algorithmicBase.historicalTrend.slice(-6),
        country: algorithmicBase.country.name,
        countryCode: cCode,
        globalVolume: formatVolShort(Math.round(volVal * 2.4)),
        clicks: formatVolShort(Math.round(volVal * 0.85)),
        cps: "0.84",
        parentTopic: clean,
        trafficPotential: formatVolShort(Math.round(volVal * 1.4)),
        matchType: k.matchType || fallbackMatch,
      };
    };

    const mappedSuggestions = d.keywordSuggestions.map((k, i) =>
      mapValidatedItem(k, "ai-kw", "Broad Match", i)
    );
    const mappedQuestions =
      d.questions.length > 0
        ? d.questions.map((q, i) => mapValidatedItem(q, "ai-q", "Question", i))
        : algorithmicBase.questions;
    const mappedRelated =
      d.relatedTerms.length > 0
        ? d.relatedTerms.map((r, i) => mapValidatedItem(r, "ai-rel", "Related", i))
        : algorithmicBase.relatedTerms;

    const overviewKd = Math.round(d.overview.kd);
    const overviewVol = Math.round(d.overview.primaryVolume);
    const overviewCpc = Number(d.overview.cpc);

    const resultPayload = {
      success: true,
      source: "ai",
      dataSource: "AI estimate" as KeywordDataSourceLabel,
      generatedAt: nowIso,
      query: clean,
      country: algorithmicBase.country,
      timestamp: nowIso,
      overview: {
        ...algorithmicBase.overview,
        primaryVolume: overviewVol,
        primaryVolumeFormatted: formatVolShort(overviewVol),
        kd: overviewKd,
        kdRating: getKdRatingLabel(overviewKd),
        kdDescription:
          d.overview.kdDescription ||
          (overviewKd <= 29
            ? `Estimated lower competition threshold in ${algorithmicBase.country.name}.`
            : `Estimated moderate-to-high competition threshold in ${algorithmicBase.country.name}.`),
        cpc: overviewCpc,
        cpcFormatted: `${sym}${overviewCpc.toFixed(2)}`,
        paidCompetition: d.overview.paidCompetition || algorithmicBase.overview.paidCompetition,
        paidCompetitionScore:
          d.overview.paidCompetitionScore ?? algorithmicBase.overview.paidCompetitionScore,
        intent: d.overview.intent,
        clicks: formatVolShort(Math.round(overviewVol * 0.85)),
        trafficPotential: formatVolShort(Math.round(overviewVol * 1.6)),
      },
      globalBreakdown: algorithmicBase.globalBreakdown,
      historicalTrend: algorithmicBase.historicalTrend,
      keywordSuggestions: mappedSuggestions,
      matchingTerms: mappedSuggestions,
      questions: mappedQuestions,
      relatedTerms: mappedRelated,
      serpCompetitors:
        d.serpCompetitors.length > 0 ? d.serpCompetitors : algorithmicBase.serpCompetitors,
    };

    aiResponseCache.set(cacheKey, resultPayload);
    return sse ? sendSseDone(res, resultPayload) : res.json(resultPayload);
  }

  aiResponseCache.set(cacheKey, algorithmicBase);
  return sse ? sendSseDone(res, algorithmicBase) : res.json(algorithmicBase);
});

// Shared handler wrapper for SSRF-safe cached URL-checking endpoints
function handleUrlToolPost(
  runner: (req: express.Request) => Promise<unknown>
): express.RequestHandler {
  return async (req, res) => {
    const rateCheck = checkUrlToolRateLimit(req);
    if (!rateCheck.allowed) {
      return res.status(429).json({ error: rateCheck.message });
    }
    try {
      const payload = await runner(req);
      return res.json(payload);
    } catch (err: any) {
      if (err instanceof UnsafeUrlError) {
        return res.status(err.statusCode || 400).json({ error: err.message });
      }
      return res.status(502).json({
        error: err?.message || "Failed to fetch target URL cleanly.",
      });
    }
  };
}

app.post(
  "/api/url-tools/http-status",
  handleUrlToolPost((req) => runHttpStatusCheck(String(req.body?.urls ?? "")))
);

app.post(
  "/api/url-tools/redirect-check",
  handleUrlToolPost((req) => runRedirectCheck(String(req.body?.url ?? "")))
);

app.post(
  "/api/url-tools/robots-fetch",
  handleUrlToolPost((req) =>
    runRobotsTxtFetchAndTest(
      String(req.body?.url ?? ""),
      typeof req.body?.testPath === "string" ? req.body.testPath : "/",
      typeof req.body?.userAgent === "string" ? req.body.userAgent : "Googlebot"
    )
  )
);

app.post(
  "/api/url-tools/sitemap-validate",
  handleUrlToolPost((req) => runSitemapValidation(String(req.body?.url ?? "")))
);

app.post(
  "/api/url-tools/meta-analyze",
  handleUrlToolPost((req) => runMetaTagAnalysis(String(req.body?.url ?? "")))
);

app.post(
  "/api/url-tools/open-graph",
  handleUrlToolPost((req) => runOpenGraphCheck(String(req.body?.url ?? "")))
);

app.post(
  "/api/url-tools/broken-links",
  handleUrlToolPost((req) => runBrokenLinkCheck(String(req.body?.url ?? "")))
);

app.post(
  "/api/url-tools/google-index",
  handleUrlToolPost((req) => runGoogleIndexCheck(String(req.body?.url ?? "")))
);

// AI Content, Video & Clustering Tools (rate limit + Turnstile + Zod + 7-day cache)
app.post("/api/ai/youtube-tags", handleYouTubeTagsPost);
app.post("/api/ai/youtube-titles", handleYouTubeTitlesPost);
app.post("/api/ai/youtube-description", handleYouTubeDescriptionPost);
app.post("/api/ai/youtube-hashtags", handleYouTubeHashtagsPost);
app.post("/api/ai/blog-titles", handleBlogTitlesPost);
app.post("/api/ai/meta-descriptions", handleMetaDescriptionsPost);
app.post("/api/ai/faq-generate", handleFaqGeneratePost);
app.post("/api/ai/question-keywords", handleQuestionKeywordsPost);
app.post("/api/ai/keyword-cluster", handleKeywordClusterPost);
app.post("/api/image-translator", handleImageTranslatorPost);
app.post("/api/ocr-ai", handleOcrAiPost);
app.post("/api/image-to-excel", handleTableExtractAiPost);
app.post("/api/pdf-table-ai", handleTableExtractAiPost);
app.post("/api/text-to-image", handleTextToImagePost);
app.post("/api/ai/content-detect", handleContentDetectorPost);
app.post("/api/ai/humanize", handleAiHumanizerPost);
app.post("/api/ai/paraphrase", handleParaphrasePost);
app.post("/api/ai/grammar-check", handleGrammarCheckPost);
app.post("/api/ai/summarize", handleSummarizePost);
app.post("/api/ai/article-rewrite", handleArticleRewritePost);
app.post("/api/ai/essay-write", handleEssayWritePost);

// Website Traffic Checker & Google Search Console (read-only OAuth) routes
app.get("/api/traffic/status", (req, res) => {
  const clientIp = getClientIp(req);
  const rate = defaultTrafficEstimatorService.getRateLimitStatus(clientIp);
  return res.json({
    estimatorAvailable: defaultTrafficEstimatorService.hasConfiguredProvider(),
    gscOAuthConfigured: isGscOAuthConfigured(),
    rateRemaining: rate.remaining,
    rateResetAt: rate.resetAt,
  });
});

app.post("/api/traffic/estimate", async (req, res) => {
  const clientIp = getClientIp(req);
  try {
    const outcome = await defaultTrafficEstimatorService.estimateDomain({
      rawDomain: String(req.body?.domain ?? ""),
      countryCode: typeof req.body?.country === "string" ? req.body.country : "ww",
      clientIp,
    });
    return res.status(outcome.statusCode).json({
      ...outcome.payload,
      rateRemaining: outcome.rateRemaining,
    });
  } catch (err: any) {
    if (err instanceof InvalidDomainError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    return res.status(502).json({
      error: "Unable to retrieve traffic estimate right now. Please try again later.",
    });
  }
});

app.post("/api/traffic/compare", async (req, res) => {
  const clientIp = getClientIp(req);
  try {
    const rawDomains = Array.isArray(req.body?.domains)
      ? req.body.domains.map((d: unknown) => String(d ?? ""))
      : [];
    const outcome = await defaultTrafficEstimatorService.compareDomains({
      rawDomains,
      countryCode: typeof req.body?.country === "string" ? req.body.country : "ww",
      clientIp,
    });
    return res.status(outcome.statusCode).json({
      ...outcome.payload,
      rateRemaining: outcome.rateRemaining,
    });
  } catch (err: any) {
    if (err instanceof InvalidDomainError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    return res.status(502).json({
      error: "Unable to compare domain traffic right now. Please try again later.",
    });
  }
});

app.get("/api/traffic/gsc/auth-url", (req, res) => {
  return res.json(createGscAuthUrl(req));
});

app.get(["/api/auth/google/callback", "/api/auth/google/callback/"], handleGscOAuthCallback);

app.get("/api/traffic/gsc/sites", async (req, res) => {
  const result = await listVerifiedGscSites(req);
  return res.status(result.status).json(result.body);
});

app.post("/api/traffic/gsc/report", async (req, res) => {
  const result = await fetchGscReport(req, String(req.body?.siteUrl ?? ""));
  return res.status(result.status).json(result.body);
});

app.post("/api/traffic/gsc/disconnect", async (req, res) => {
  await disconnectGscSession(req);
  return res.json({ disconnected: true });
});

// Legacy /embed redirect to /embed-tools
app.get("/embed", (_req, res) => {
  res.redirect(301, "/embed-tools");
});

function sendWithEtag(
  req: express.Request,
  res: express.Response,
  contentType: string,
  body: string,
  maxAgeSeconds = 3600
) {
  const etag = `"${crypto.createHash("sha256").update(body).digest("base64url").slice(0, 27)}"`;
  res.type(contentType);
  res.set("Cache-Control", `public, max-age=${maxAgeSeconds}`);
  res.set("ETag", etag);

  const ifNoneMatch = req.headers["if-none-match"];
  if (
    ifNoneMatch &&
    ifNoneMatch
      .split(",")
      .map((s) => s.trim())
      .some((tag) => tag === etag || tag === `W/${etag}` || tag === "*")
  ) {
    return res.status(304).end();
  }

  return res.send(body);
}

// Dynamic /ads.txt route
app.get("/ads.txt", (req, res) => {
  const pubIdRaw = (
    process.env.ADSENSE_PUBLISHER_ID ||
    process.env.ADS_TXT_PUBLISHER_ID ||
    process.env.GOOGLE_ADSENSE_PUBLISHER_ID ||
    ""
  ).trim();
  return sendWithEtag(req, res, "text/plain; charset=utf-8", buildAdsTxtContent(pubIdRaw), 3600);
});

// Dynamic /robots.txt route (Part 1 - Req 5)
app.get("/robots.txt", (req, res) => {
  const robots = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /admin",
    "",
    `Sitemap: ${absoluteUrl("/sitemap.xml")}`,
  ].join("\n");
  return sendWithEtag(req, res, "text/plain", robots, 3600);
});

// Dynamic /guides/rss.xml RSS 2.0 feed
app.get("/guides/rss.xml", (req, res) => {
  const rssXml = getGuidesRssFeedServer();
  return sendWithEtag(req, res, "application/rss+xml; charset=utf-8", rssXml, 3600);
});

// Dynamic /sitemap.xml route (Part 1 - Req 5)
app.get("/sitemap.xml", (req, res) => {
  const pages = Object.values(SEO_PAGES).filter((p) => p.path !== "/admin");
  const guides = getAllGuidesServer();

  const pageEntries = pages.map((p) => {
    let priority = "0.8";
    let changefreq = "weekly";
    if (p.path === "/") {
      priority = "1.0";
      changefreq = "daily";
    } else if (p.path === "/embed-tools" || p.path === "/guides") {
      priority = p.path === "/guides" ? "0.8" : "0.7";
      changefreq = "weekly";
    } else if (p.category === "category") {
      priority = "0.9";
      changefreq = "weekly";
    } else if (p.category === "tool") {
      priority = p.path === "/keyword-research" ? "0.9" : "0.8";
      changefreq = "weekly";
    } else {
      priority = p.path === "/about" || p.path === "/contact" ? "0.6" : "0.5";
      changefreq = "monthly";
    }

    return `  <url>
    <loc>${absoluteUrl(p.path)}</loc>
    <lastmod>${LAST_UPDATED_ISO}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
  });

  const guideEntries = guides.map(
    (g) => `  <url>
    <loc>${absoluteUrl(`/guides/${g.slug}`)}</loc>
    <lastmod>${escapeHtml(g.updated || g.date)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`
  );

  const urlEntries = [...pageEntries, ...guideEntries].join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries}
</urlset>`;

  return sendWithEtag(req, res, "application/xml", xml, 3600);
});

// Dynamic /llms.txt route (Part 1 - Req 5)
app.get("/llms.txt", (req, res) => {
  const guides = getAllGuidesServer();
  const categoryBlocks = TOOL_CATEGORIES_ORDER.flatMap((catKey) => {
    const cat = CATEGORIES[catKey];
    const tools = CATEGORY_TOOL_MAP[catKey] || [];
    const catHeading = cat.name.endsWith("Tools") ? cat.name : `${cat.name} Tools`;
    return [
      `## ${catHeading}`,
      ...tools.map((tool) => `- ${tool.navLabel}: ${tool.metaDescription} URL: ${absoluteUrl(tool.path)}`),
      ``,
    ];
  });

  const hubLines = CATEGORY_HUBS.map(
    (h) => `- ${h.name}: ${h.description} URL: ${absoluteUrl(h.path)}`
  );

  const lines = [
    `# ${SITE_NAME}`,
    `> Suite of ${TOOL_ROUTES.length} 100% free browser-based and AI search optimization, video, writing, image, PDF, and text utilities.`,
    ``,
    `## Category Hubs`,
    ...hubLines,
    ``,
    ...categoryBlocks,
    `## Guides & Resources`,
    `- All Guides Hub: ${absoluteUrl('/guides')}`,
    `- Guides RSS Feed: ${absoluteUrl('/guides/rss.xml')}`,
    ...guides.map((g) => `- ${g.title}: ${g.description} URL: ${absoluteUrl(`/guides/${g.slug}`)}`),
    ``,
    `## Information Pages`,
    `- Home: ${absoluteUrl('/')}`,
    `- Search Tools: ${absoluteUrl('/search')}`,
    `- About: ${absoluteUrl('/about')}`,
    `- Contact: ${absoluteUrl('/contact')}`,
    `- Hire an Expert: ${absoluteUrl('/hire-an-expert')}`,
    `- Pro Waitlist: ${absoluteUrl('/pro')}`,
    `- Affiliate Disclosure: ${absoluteUrl('/affiliate-disclosure')}`,
    `- Embed Tools: ${absoluteUrl('/embed-tools')}`,
    `- Privacy Policy: ${absoluteUrl('/privacy-policy')}`,
    `- Terms of Service: ${absoluteUrl('/terms-of-service')}`,
  ];

  return sendWithEtag(req, res, "text/plain", lines.join("\n"), 3600);
});

// Dynamic IndexNow verification key file route (/<INDEXNOW_KEY>.txt)
app.get(/^\/([A-Za-z0-9_-]{4,128})\.txt$/, (req, res, next) => {
  const configuredKey = (process.env.INDEXNOW_KEY || "").trim();
  if (!configuredKey) return next();
  const requestedKey = req.params[0];
  if (requestedKey !== configuredKey) return next();
  return sendWithEtag(req, res, "text/plain; charset=utf-8", configuredKey, 3600);
});

// Admin Login API: POST /api/admin/login
app.post("/api/admin/login", (req, res) => {
  const { password } = req.body || {};
  const expectedPassword = process.env.ADMIN_PASSWORD || "admin123";

  if (!password || typeof password !== "string" || password !== expectedPassword) {
    return res.status(401).json({ ok: false, message: "Invalid password" });
  }

  return res.json({ ok: true, message: "Authentication successful" });
});

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Helper: Server-rendered header matching React Navbar layout from central src/seo/pages.ts
function renderSsrHeader(): string {
  const categoryHubLinksHtml = CATEGORY_HUBS.map(
    (hub) =>
      `<a href="${escapeHtml(hub.path)}" style="color: var(--text, #1e293b); text-decoration: none; font-weight: 700; white-space: nowrap;">${escapeHtml(hub.name)}</a>`
  ).join("\n          ");

  return `
    <header style="background: var(--surface, #ffffff); border-bottom: 1px solid var(--border, #e2e8f0); position: sticky; top: 0; z-index: 40;">
      <div style="max-width: 80rem; margin: 0 auto; padding: 0 1.5rem; height: 4rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem;">
        <a href="/" style="text-decoration: none; white-space: nowrap; display: inline-flex; align-items: center;"><img src="/logo-light.svg" alt="${escapeHtml(SITE_NAME)}" width="740" height="128" class="brand-logo-light" style="height: 2rem; width: auto; object-fit: contain;" /><img src="/logo-dark.svg" alt="${escapeHtml(SITE_NAME)}" width="740" height="128" class="brand-logo-dark" style="height: 2rem; width: auto; object-fit: contain;" /></a>
        <div style="display: flex; align-items: center; gap: 1rem; font-size: 0.8rem; font-weight: 700;">
          <a href="/guides" style="color: var(--text, #1e293b); text-decoration: none;">Guides</a>
          <a href="/embed-tools" style="background: #2563eb; color: #ffffff; padding: 0.45rem 0.85rem; border-radius: 0.65rem; text-decoration: none; white-space: nowrap;">Embed Tools</a>
        </div>
      </div>
      <nav aria-label="Primary Tool Navigation" style="border-top: 1px solid var(--border, #e2e8f0); background: var(--surface-2, #f8fafc);">
        <div style="max-width: 80rem; margin: 0 auto; padding: 0.55rem 1.5rem; font-size: 0.8rem; display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1.25rem;">
          ${categoryHubLinksHtml}
        </div>
      </nav>
    </header>
  `;
}

// Helper: Server-rendered 4-column footer matching React Footer layout from central src/seo/pages.ts
function renderSsrFooter(): string {
  const toolsByCatHtml = TOOL_CATEGORIES_ORDER.map((catKey) => {
    const cat = CATEGORIES[catKey];
    const tools = CATEGORY_TOOL_MAP[catKey] || [];
    const itemsHtml = tools
      .map(
        (t) =>
          `<li style="margin-bottom: 0.3rem;"><a href="${escapeHtml(t.path)}" style="color: var(--text-muted, #475569); text-decoration: none;">${escapeHtml(t.navLabel)}</a></li>`
      )
      .join("");
    return `
      <div>
        <div style="font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text, #0f172a); margin-bottom: 0.35rem;">${escapeHtml(cat.name)}</div>
        <ul style="list-style: none; padding: 0; margin: 0;">${itemsHtml}</ul>
      </div>`;
  }).join("");

  const companyHtml = COMPANY_LINKS.map(
    (item) =>
      `<li style="margin-bottom: 0.35rem;"><a href="${escapeHtml(item.path)}" style="color: var(--text-muted, #475569); text-decoration: none;">${escapeHtml(item.navLabel)}</a></li>`
  ).join("");

  const legalHtml = [
    ...LEGAL_LINKS.map(
      (item) =>
        `<li style="margin-bottom: 0.35rem;"><a href="${escapeHtml(item.path)}" style="color: var(--text-muted, #475569); text-decoration: none;">${escapeHtml(item.navLabel)}</a></li>`
    ),
    `<li style="margin-bottom: 0.35rem;"><a href="/privacy-policy#cookie-settings" style="color: var(--text-muted, #475569); text-decoration: none;">Cookie settings</a></li>`,
  ].join("");

  return `
    <footer style="content-visibility: auto; contain-intrinsic-size: auto 520px; background: var(--surface, #ffffff); color: var(--text-muted, #475569); border-top: 1px solid var(--border, #e2e8f0); margin-top: 4rem; padding: 3rem 1.5rem 2rem; font-size: 0.78rem;">
      <div style="max-width: 80rem; margin: 0 auto;">
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 2rem; align-items: start;">
          <div>
            <p style="color: var(--text, #0f172a); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 0.75rem 0; font-size: 0.75rem;">Tools by Category</p>
            <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem;">
              ${toolsByCatHtml}
            </div>
          </div>

          <div>
            <p style="color: var(--text, #0f172a); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 0.75rem 0; font-size: 0.75rem;">Company</p>
            <ul style="list-style: none; padding: 0; margin: 0;">
              ${companyHtml}
            </ul>
          </div>

          <div>
            <p style="color: var(--text, #0f172a); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 0.75rem 0; font-size: 0.75rem;">Legal</p>
            <ul style="list-style: none; padding: 0; margin: 0;">
              ${legalHtml}
            </ul>
          </div>

          <div>
            <a href="/" style="text-decoration: none; margin-bottom: 0.6rem; display: inline-flex; align-items: center;"><img src="/logo-light.svg" alt="${escapeHtml(SITE_NAME)}" width="740" height="128" class="brand-logo-light" style="height: 1.75rem; width: auto; object-fit: contain;" /><img src="/logo-dark.svg" alt="${escapeHtml(SITE_NAME)}" width="740" height="128" class="brand-logo-dark" style="height: 1.75rem; width: auto; object-fit: contain;" /></a>
            <p style="color: var(--text-muted, #475569); line-height: 1.6; margin: 0;">
              ${escapeHtml(SITE_NAME)} provides ${TOOL_ROUTES.length} free utilities for keyword research, SERP snippet previews, writing, image editing, PDF workflows, and text processing. Client-side tools are processed in your browser, never uploaded, while AI tools send requests securely to our server to generate the result, not stored.
            </p>
          </div>
        </div>

        <div style="margin-top: 2.5rem; padding-top: 1.5rem; border-top: 1px solid var(--border, #e2e8f0); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.75rem; color: var(--text-muted, #475569); font-size: 0.72rem;">
          <span>&copy; 2026 ${escapeHtml(SITE_NAME)}. All rights reserved.</span>
          <span>${TOOL_ROUTES.length} Free Browser &amp; AI Utilities</span>
        </div>
      </div>
    </footer>
  `;
}

// Helper: Render full SEO content section for search engine crawlers and users
function renderToolSeoHtml(content: ToolSeoContent): string {
  const paragraphsHtml = content.whatIs.paragraphs
    .map((p) => `<p style="font-size: 1.05rem; line-height: 1.75; color: var(--text-muted, #334155); margin-bottom: 1rem;">${escapeHtml(p)}</p>`)
    .join("\n      ");

  const stepsHtml = content.howToUse.steps
    .map(
      (s) =>
        `<li style="margin-bottom: 0.75rem;"><strong>Step ${escapeHtml(s.step)}: ${escapeHtml(s.title)}</strong> &mdash; ${escapeHtml(s.description)}</li>`
    )
    .join("\n        ");

  const inputListHtml = Object.entries(content.example.input)
    .map(([k, v]) => `<li><strong>${escapeHtml(k)}:</strong> ${escapeHtml(v)}</li>`)
    .join("\n            ");

  const outputListHtml = Object.entries(content.example.output)
    .map(([k, v]) => `<li><strong>${escapeHtml(k)}:</strong> ${escapeHtml(v)}</li>`)
    .join("\n            ");

  const tipsHtml = content.tipsAndMistakes.items
    .map(
      (item) =>
        `<li style="margin-bottom: 0.75rem;">${escapeHtml(item)}</li>`
    )
    .join("\n        ");

  const faqsHtml = content.faqs.items
    .map(
      (f) =>
        `<article style="margin-bottom: 1.5rem; background: var(--surface, #ffffff); border: 1px solid var(--border, #e2e8f0); border-radius: 8px; padding: 1.25rem;">
          <h3 style="font-size: 1.15rem; font-weight: 700; color: var(--text, #0f172a); margin-top: 0; margin-bottom: 0.5rem;">${escapeHtml(f.question)}</h3>
          <p style="color: var(--text-muted, #334155); line-height: 1.6; margin-bottom: 0;">${escapeHtml(f.answer)}</p>
        </article>`
    )
    .join("\n        ");

  const relatedToolsHtml = content.relatedTools.items
    .map(
      (t) =>
        `<li style="margin-bottom: 0.75rem;"><a href="${escapeHtml(t.path)}" style="color: var(--cat-research, #2563eb); text-decoration: underline; font-weight: 700;">${escapeHtml(t.name)}</a> &mdash; ${escapeHtml(t.description)}</li>`
    )
    .join("\n        ");

  const toolGuides = getGuidesForToolServer(content.path);
  const guidesForToolHtml =
    toolGuides.length > 0
      ? `
      <h2 style="font-size: 1.6rem; font-weight: 800; color: var(--text, #0f172a); margin-bottom: 0.75rem; letter-spacing: -0.02em;">Guides for this tool</h2>
      <ul style="padding-left: 1.5rem; line-height: 1.8; color: var(--text-muted, #334155); margin-bottom: 2.25rem;">
        ${toolGuides
          .map(
            (g) =>
              `<li style="margin-bottom: 0.75rem;"><a href="/guides/${escapeHtml(g.slug)}" style="color: var(--cat-research, #2563eb); text-decoration: underline; font-weight: 700;">${escapeHtml(g.title)}</a> &mdash; ${escapeHtml(g.description)}</li>`
          )
          .join("\n        ")}
      </ul>`
      : "";

  return `
    <section style="content-visibility: auto; contain-intrinsic-size: auto 900px; margin-top: 3rem; padding-top: 2rem; border-top: 2px solid var(--border, #e2e8f0);">
      <p style="font-size: 0.875rem; color: var(--text-muted, #475569); margin-bottom: 1.25rem;">
        By <a href="${escapeHtml(AUTHOR_TEAM_PATH)}" style="color: var(--cat-research, #2563eb); font-weight: 700; text-decoration: underline;">${escapeHtml(AUTHOR_TEAM_NAME)}</a>
        &bull; <time datetime="${escapeHtml(LAST_UPDATED_ISO)}">Last updated: ${escapeHtml(LAST_UPDATED_DATE)}</time>
      </p>

      <h2 style="font-size: 1.6rem; font-weight: 800; color: var(--text, #0f172a); margin-bottom: 0.75rem; letter-spacing: -0.02em;">${escapeHtml(content.whatIs.heading)}</h2>
      ${paragraphsHtml}

      <h2 style="font-size: 1.6rem; font-weight: 800; color: var(--text, #0f172a); margin-bottom: 0.75rem; letter-spacing: -0.02em;">${escapeHtml(content.howToUse.heading)}</h2>
      <ol style="padding-left: 1.5rem; line-height: 1.8; color: var(--text-muted, #334155); margin-bottom: 2.25rem;">
        ${stepsHtml}
      </ol>

      <h2 style="font-size: 1.6rem; font-weight: 800; color: var(--text, #0f172a); margin-bottom: 0.75rem; letter-spacing: -0.02em;">${escapeHtml(content.example.heading)}</h2>
      <div style="background: var(--surface-2, #f8fafc); border: 1px solid var(--border, #cbd5e1); border-radius: 12px; padding: 1.5rem; margin-bottom: 2.25rem;">
        <p style="font-style: italic; color: var(--text-muted, #475569); margin-top: 0; margin-bottom: 1.25rem;">${escapeHtml(content.example.scenario)}</p>
        
        <div style="margin-bottom: 1.25rem;">
          <h3 style="font-size: 0.85rem; font-weight: 700; color: var(--text, #1e293b); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.5rem;">Input Parameters</h3>
          <ul style="padding-left: 1.25rem; line-height: 1.7; color: var(--text-muted, #334155);">
            ${inputListHtml}
          </ul>
        </div>

        <div style="margin-bottom: 1.25rem;">
          <h3 style="font-size: 0.85rem; font-weight: 700; color: var(--text, #1e293b); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.5rem;">Generated Output Results</h3>
          <ul style="padding-left: 1.25rem; line-height: 1.7; color: var(--text-muted, #334155);">
            ${outputListHtml}
          </ul>
        </div>

        <p style="color: var(--text-muted, #334155); line-height: 1.6; border-top: 1px solid var(--border, #e2e8f0); padding-top: 1rem; margin-bottom: 0;">${escapeHtml(content.example.explanation)}</p>
      </div>

      <h2 style="font-size: 1.6rem; font-weight: 800; color: var(--text, #0f172a); margin-bottom: 0.75rem; letter-spacing: -0.02em;">${escapeHtml(content.tipsAndMistakes.heading)}</h2>
      <ul style="padding-left: 1.5rem; line-height: 1.8; color: var(--text-muted, #334155); margin-bottom: 2.25rem;">
        ${tipsHtml}
      </ul>

      <h2 style="font-size: 1.6rem; font-weight: 800; color: var(--text, #0f172a); margin-bottom: 1rem; letter-spacing: -0.02em;">${escapeHtml(content.faqs.heading)}</h2>
      <div style="margin-bottom: 2.25rem;">
        ${faqsHtml}
      </div>

      ${guidesForToolHtml}

      <h2 style="font-size: 1.6rem; font-weight: 800; color: var(--text, #0f172a); margin-bottom: 0.75rem; letter-spacing: -0.02em;">${escapeHtml(content.relatedTools.heading)}</h2>
      <ul style="padding-left: 1.5rem; line-height: 1.8; color: var(--text-muted, #334155); margin-bottom: 2rem;">
        ${relatedToolsHtml}
      </ul>
    </section>
  `;
}

// Helper: Build server-side pre-rendered HTML for search engine crawlers without JavaScript
function buildCrawlerPreRender(page: any): string {
  const ssrHeader = renderSsrHeader();
  const ssrFooter = renderSsrFooter();

  if (page.path === "/") {
    const categorySectionsHtml = TOOL_CATEGORIES_ORDER.map((catKey) => {
      const cat = CATEGORIES[catKey];
      const rawCatLabel = cat?.label || catKey;
      const catHeading = rawCatLabel.endsWith("Tools") ? rawCatLabel : `${rawCatLabel} Tools`;
      const hubPath = getHubPathForToolCategory(catKey);
      const tools = CATEGORY_TOOL_MAP[catKey] || [];
      const toolsHtml = tools
        .map(
          (t) => `
          <div style="background: var(--surface, #ffffff); border: 1px solid var(--border, #e2e8f0); border-radius: 12px; padding: 1.25rem;">
            <h4 style="margin-top: 0; margin-bottom: 0.45rem; font-size: 1.1rem; font-weight: 700;">
              <a href="${escapeHtml(t.path)}" style="color: var(--cat-research, #2563eb); text-decoration: none;">${escapeHtml(t.navLabel)}</a>
            </h4>
            <p style="color: var(--text-muted, #475569); font-size: 0.92rem; line-height: 1.5; margin-bottom: 0;">${escapeHtml(t.intro)}</p>
          </div>`
        )
        .join("\n");

      return `
        <div style="margin-bottom: 2rem;">
          <h3 style="font-size: 1.35rem; font-weight: 800; color: var(--text, #1e293b); margin-bottom: 1rem; border-bottom: 2px solid var(--border, #e2e8f0); padding-bottom: 0.5rem;">
            <a href="${escapeHtml(hubPath)}" style="color: inherit; text-decoration: none;">${escapeHtml(catHeading)}</a>
          </h3>
          <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1rem;">
            ${toolsHtml}
          </div>
        </div>`;
    }).join("\n");

    const whyPointsHtml = HOME_WHY_POINTS.map(
      (p) => `
      <div style="margin-bottom: 1.25rem; background: var(--surface-2, #f8fafc); border: 1px solid var(--border, #e2e8f0); border-radius: 12px; padding: 1.25rem;">
        <h3 style="font-size: 1.1rem; font-weight: 700; color: var(--text, #0f172a); margin-top: 0; margin-bottom: 0.5rem;">${escapeHtml(p.title)}</h3>
        <p style="color: var(--text-muted, #334155); line-height: 1.6; margin-bottom: 0;">${escapeHtml(p.description)}</p>
      </div>`
    ).join("\n");

    const faqsHtml = HOME_FAQS.map(
      (f) => `
      <article style="margin-bottom: 1.25rem; background: var(--surface, #ffffff); border: 1px solid var(--border, #e2e8f0); border-radius: 12px; padding: 1.25rem;">
        <h3 style="font-size: 1.15rem; font-weight: 700; color: var(--text, #0f172a); margin-top: 0; margin-bottom: 0.5rem;">${escapeHtml(f.question)}</h3>
        <p style="color: var(--text-muted, #334155); line-height: 1.6; margin-bottom: ${f.link ? "0.5rem" : "0"};">${escapeHtml(f.answer)}</p>
        ${f.link ? `<p style="margin: 0;"><a href="${escapeHtml(f.link.path)}" style="color: var(--cat-research, #2563eb); font-weight: 700; text-decoration: underline;">${escapeHtml(f.link.label)}</a></p>` : ""}
      </article>`
    ).join("\n");

    return `
    ${ssrHeader}
    <main style="max-width: 80rem; margin: 0 auto; padding: 1.5rem; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
      <section style="background: var(--surface, #ffffff); border: 1px solid var(--border, #e2e8f0); border-radius: 16px; padding: 2rem; margin-bottom: 2.5rem;">
        <h1 style="font-size: 2.25rem; font-weight: 800; color: var(--text, #0f172a); margin-top: 0; margin-bottom: 1rem; line-height: 1.2;">${escapeHtml(page.h1)}</h1>
        <p style="font-size: 1.05rem; color: var(--text-muted, #334155); line-height: 1.75; margin-bottom: 0;">${escapeHtml(HOME_INTRO)}</p>
      </section>

      <section style="content-visibility: auto; contain-intrinsic-size: auto 900px; margin-bottom: 3rem;">
        <h2 style="font-size: 1.75rem; font-weight: 800; color: var(--text, #0f172a); margin-bottom: 1.5rem;">Explore All ${TOOL_ROUTES.length} Free SEO &amp; Utility Tools</h2>
        ${categorySectionsHtml}
      </section>

      <section style="content-visibility: auto; contain-intrinsic-size: auto 600px; margin-bottom: 3rem; padding-top: 2rem; border-top: 2px solid var(--border, #e2e8f0);">
        <h2 style="font-size: 1.75rem; font-weight: 800; color: var(--text, #0f172a); margin-bottom: 1.5rem;">Why Use ${escapeHtml(SITE_NAME)}?</h2>
        ${whyPointsHtml}
      </section>

      <section style="content-visibility: auto; contain-intrinsic-size: auto 800px; margin-bottom: 3rem; padding-top: 2rem; border-top: 2px solid var(--border, #e2e8f0);">
        <h2 style="font-size: 1.75rem; font-weight: 800; color: var(--text, #0f172a); margin-bottom: 1.5rem;">Frequently Asked Questions</h2>
        ${faqsHtml}
      </section>
    </main>
    ${ssrFooter}
    `;
  }

  if (page.path === "/guides") {
    return `
    ${ssrHeader}
    ${renderGuidesIndexSsrMain(getAllGuidesServer())}
    ${ssrFooter}
    `;
  }

  if (page.path === "/search") {
    const toolsListHtml = TOOL_ROUTES.map(
      (t) =>
        `<li style="margin-bottom: 0.6rem;"><a href="${escapeHtml(t.path)}" style="color: var(--cat-research, #2563eb); font-weight: 700; text-decoration: none;">${escapeHtml(t.navLabel)}</a> &mdash; <span style="color: var(--text-muted, #475569);">${escapeHtml(t.metaDescription)}</span></li>`
    ).join("\n");
    return `
    ${ssrHeader}
    <main style="max-width: 80rem; margin: 0 auto; padding: 1.5rem; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
      <h1 style="font-size: 2rem; font-weight: 800; color: var(--text, #0f172a); margin-bottom: 0.75rem;">${escapeHtml(page.h1)}</h1>
      <p style="font-size: 1.05rem; color: var(--text-muted, #334155); line-height: 1.6; margin-bottom: 1.5rem;">${escapeHtml(page.intro)}</p>
      <ul style="padding-left: 1.25rem; line-height: 1.7; color: var(--text-muted, #334155);">
        ${toolsListHtml}
      </ul>
    </main>
    ${ssrFooter}
    `;
  }

  const categoryHub = getCategoryHubByPath(page.path);
  if (categoryHub) {
    const sectionsHtml = categoryHub.toolCategories
      .map((catKey) => {
        const cat = CATEGORIES[catKey];
        const tools = CATEGORY_TOOL_MAP[catKey] || [];
        const links = tools
          .map(
            (t) =>
              `<li style="margin-bottom: 0.75rem;"><a href="${escapeHtml(t.path)}" style="color: var(--cat-research, #2563eb); font-weight: 700; text-decoration: none;">${escapeHtml(t.navLabel)}</a> &mdash; <span style="color: var(--text-muted, #475569);">${escapeHtml(t.metaDescription)}</span></li>`
          )
          .join("\n");
        return `<section style="margin-bottom: 2rem;">
          <h2 style="font-size: 1.35rem; font-weight: 800; color: var(--text, #0f172a); margin-bottom: 0.75rem;">${escapeHtml(cat.name)}</h2>
          <ul style="padding-left: 1.25rem; line-height: 1.7; color: var(--text-muted, #334155);">${links}</ul>
        </section>`;
      })
      .join("\n");

    return `
    ${ssrHeader}
    <main style="max-width: 80rem; margin: 0 auto; padding: 1.5rem; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
      <h1 style="font-size: 2rem; font-weight: 800; color: var(--text, #0f172a); margin-bottom: 1rem;">${escapeHtml(page.h1)}</h1>
      <p style="font-size: 1.05rem; color: var(--text-muted, #334155); line-height: 1.6; margin-bottom: 2rem;">${escapeHtml(page.intro)}</p>
      ${sectionsHtml}
    </main>
    ${ssrFooter}
    `;
  }

  const toolContent = getToolContentByPath(page.path);
  const toolSeoHtml = toolContent ? renderToolSeoHtml(toolContent) : "";

  return `
    ${ssrHeader}
    <main style="max-width: 80rem; margin: 0 auto; padding: 1.5rem; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
      <h1 style="font-size: 2rem; font-weight: 800; color: var(--text, #0f172a); margin-bottom: 1rem; line-height: 1.2;">${escapeHtml(page.h1)}</h1>
      <p style="font-size: 1.05rem; color: var(--text-muted, #334155); line-height: 1.6; margin-bottom: 2rem;">${escapeHtml(page.intro)}</p>

      ${toolSeoHtml}
    </main>
    ${ssrFooter}
  `;
}

type ViteManifestChunk = {
  file: string;
  imports?: string[];
};

const ROUTE_CHUNK_ENTRY_MAP: Record<string, string> = {
  "/": "src/pages/HomePage.tsx",
  "/keyword-research": "src/components/KeywordResearch.tsx",
  "/keyword-generator": "src/components/KeywordGenerator.tsx",
  "/keyword-explorer": "src/components/KeywordExplorer.tsx",
  "/website-traffic-checker": "src/components/WebsiteTrafficCheckerTool.tsx",
  "/serp-snippet-preview": "src/components/SeoMetaOptimizer.tsx",
  "/image-alt-text-generator": "src/components/ImageAltGenerator.tsx",
  "/schema-markup-generator": "src/components/SchemaGenerator.tsx",
  "/content-audit": "src/components/ContentDensityAnalyzer.tsx",
  "/content-outline-generator": "src/components/BlogOutlineBuilder.tsx",
  "/robots-txt-sitemap-generator": "src/components/RobotsSitemapGenerator.tsx",
  "/meta-tag-generator": "src/components/MetaTagGenerator.tsx",
  "/title-meta-length-checker": "src/components/TitleMetaLengthChecker.tsx",
  "/keyword-density-checker": "src/components/KeywordDensityChecker.tsx",
  "/heading-structure-checker": "src/components/HeadingStructureChecker.tsx",
  "/word-counter": "src/components/WordCounterTool.tsx",
  "/open-graph-generator": "src/components/OpenGraphGenerator.tsx",
  "/hreflang-tag-generator": "src/components/HreflangTagGenerator.tsx",
  "/canonical-tag-generator": "src/components/CanonicalTagGenerator.tsx",
  "/redirect-generator": "src/components/RedirectGenerator.tsx",
  "/url-slug-generator": "src/components/UrlSlugGenerator.tsx",
  "/utm-builder": "src/components/UtmBuilderTool.tsx",
  "/llms-txt-generator": "src/components/LlmsTxtGenerator.tsx",
  "/http-status-checker": "src/components/HttpStatusCheckerTool.tsx",
  "/redirect-checker": "src/components/RedirectCheckerTool.tsx",
  "/robots-txt-tester": "src/components/RobotsTxtTesterTool.tsx",
  "/sitemap-validator": "src/components/SitemapValidatorTool.tsx",
  "/meta-tag-analyzer": "src/components/MetaTagAnalyzerTool.tsx",
  "/open-graph-checker": "src/components/OpenGraphCheckerTool.tsx",
  "/broken-link-checker": "src/components/BrokenLinkCheckerTool.tsx",
  "/google-index-checker": "src/components/GoogleIndexCheckerTool.tsx",
  "/youtube-tag-generator": "src/components/YouTubeTagGeneratorTool.tsx",
  "/youtube-tag-generator-for-shorts": "src/components/YouTubeTagGeneratorTool.tsx",
  "/youtube-title-generator": "src/components/YouTubeTitleGeneratorTool.tsx",
  "/youtube-description-generator": "src/components/YouTubeDescriptionGeneratorTool.tsx",
  "/youtube-hashtag-generator": "src/components/YouTubeHashtagGeneratorTool.tsx",
  "/blog-title-generator": "src/components/BlogTitleGeneratorTool.tsx",
  "/meta-description-generator": "src/components/MetaDescriptionGeneratorTool.tsx",
  "/faq-generator": "src/components/FaqGeneratorTool.tsx",
  "/question-keyword-finder": "src/components/QuestionKeywordFinderTool.tsx",
  "/keyword-cluster-tool": "src/components/KeywordClusterTool.tsx",
  "/image-to-text": "src/components/ImageToTextTool.tsx",
  "/image-translator": "src/components/ImageTranslatorTool.tsx",
  "/text-to-image": "src/components/TextToImageTool.tsx",
  "/image-compressor": "src/components/ImageCompressorTool.tsx",
  "/compress-image-to-20kb": "src/components/ImageCompressorTool.tsx",
  "/compress-image-to-50kb": "src/components/ImageCompressorTool.tsx",
  "/compress-image-to-100kb": "src/components/ImageCompressorTool.tsx",
  "/image-resizer": "src/components/ImageResizerTool.tsx",
  "/passport-size-photo-resizer": "src/components/ImageResizerTool.tsx",
  "/image-converter": "src/components/ImageConverterTool.tsx",
  "/jpg-to-png": "src/components/ImageConverterTool.tsx",
  "/png-to-jpg": "src/components/ImageConverterTool.tsx",
  "/png-to-webp": "src/components/ImageConverterTool.tsx",
  "/webp-to-jpg": "src/components/ImageConverterTool.tsx",
  "/image-to-word": "src/components/ImageToWordTool.tsx",
  "/image-to-pdf": "src/components/ImageToPdfTool.tsx",
  "/jpg-to-pdf": "src/components/ImageToPdfTool.tsx",
  "/png-to-pdf": "src/components/ImageToPdfTool.tsx",
  "/image-to-excel": "src/components/ImageToExcelTool.tsx",
  "/background-remover": "src/components/BackgroundRemoverTool.tsx",
  "/crop-image": "src/components/ImageCropperTool.tsx",
  "/rotate-image": "src/components/ImageRotatorTool.tsx",
  "/qr-code-generator": "src/components/QrCodeGeneratorTool.tsx",
  "/qr-code-scanner": "src/components/QrCodeScannerTool.tsx",
  "/pdf-to-word": "src/components/PdfToWordTool.tsx",
  "/word-to-pdf": "src/components/WordToPdfTool.tsx",
  "/merge-pdf": "src/components/MergePdfTool.tsx",
  "/split-pdf": "src/components/SplitPdfTool.tsx",
  "/rotate-pdf": "src/components/RotatePdfTool.tsx",
  "/delete-pdf-pages": "src/components/DeletePdfPagesTool.tsx",
  "/pdf-to-image": "src/components/PdfToImageTool.tsx",
  "/pdf-to-jpg": "src/components/PdfToImageTool.tsx",
  "/pdf-to-png": "src/components/PdfToImageTool.tsx",
  "/pdf-to-text": "src/components/PdfToTextTool.tsx",
  "/compress-pdf": "src/components/CompressPdfTool.tsx",
  "/text-to-pdf": "src/components/TextToPdfTool.tsx",
  "/excel-to-pdf": "src/components/ExcelToPdfTool.tsx",
  "/pdf-to-excel": "src/components/PdfToExcelTool.tsx",
  "/ai-content-detector": "src/components/AiContentDetectorTool.tsx",
  "/ai-humanizer": "src/components/AiHumanizerTool.tsx",
  "/paraphrasing-tool": "src/components/ParaphrasingTool.tsx",
  "/grammar-checker": "src/components/GrammarCheckerTool.tsx",
  "/text-summarizer": "src/components/TextSummarizerTool.tsx",
  "/article-rewriter": "src/components/ArticleRewriterTool.tsx",
  "/ai-essay-writer": "src/components/AiEssayWriterTool.tsx",
  "/invisible-character": "src/components/InvisibleCharacterTool.tsx",
  "/invisible-character-for-whatsapp": "src/components/InvisibleCharacterTool.tsx",
  "/invisible-character-for-free-fire": "src/components/InvisibleCharacterTool.tsx",
  "/case-converter": "src/components/CaseConverterTool.tsx",
  "/text-compare": "src/components/TextCompareTool.tsx",
  "/remove-line-breaks": "src/components/RemoveLineBreaksTool.tsx",
  "/lorem-ipsum-generator": "src/components/LoremIpsumGeneratorTool.tsx",
  "/text-to-speech": "src/components/TextToSpeechTool.tsx",
  "/small-text-generator": "src/components/SmallTextGeneratorTool.tsx",
  "/reverse-text": "src/components/ReverseTextTool.tsx",
  "/character-counter": "src/components/CharacterCounterTool.tsx",
  "/readability-checker": "src/components/ReadabilityCheckerTool.tsx",
  "/sentence-counter": "src/components/SentenceCounterTool.tsx",
  "/online-notepad": "src/components/OnlineNotepadTool.tsx",
  "/seo-tools": "src/pages/CategoryPage.tsx",
  "/video-tools": "src/pages/CategoryPage.tsx",
  "/ai-writing-tools": "src/pages/CategoryPage.tsx",
  "/image-tools": "src/pages/CategoryPage.tsx",
  "/pdf-tools": "src/pages/CategoryPage.tsx",
  "/text-tools": "src/pages/CategoryPage.tsx",
  "/guides": "src/pages/GuidesPage.tsx",
  "/about": "src/pages/AboutPage.tsx",
  "/contact": "src/pages/ContactPage.tsx",
  "/hire-an-expert": "src/pages/HireAnExpertPage.tsx",
  "/pro": "src/pages/ProPage.tsx",
  "/affiliate-disclosure": "src/pages/AffiliateDisclosurePage.tsx",
  "/privacy-policy": "src/pages/PrivacyPolicyPage.tsx",
  "/terms-of-service": "src/pages/TermsOfServicePage.tsx",
  "/embed-tools": "src/pages/EmbedPage.tsx",
  "/search": "src/pages/SearchPage.tsx",
  "/admin": "src/pages/AdminPage.tsx",
};

let cachedManifest: Record<string, ViteManifestChunk> | null = null;
let manifestLoaded = false;

const SHELL_CHUNK_PREFIXES = [
  "assets/index-",
  "assets/rolldown-runtime-",
  "assets/icons-",
  "assets/react-vendor-",
  "assets/router-",
];

function getRouteModulePreloadTags(reqPath: string, distPath?: string): string {
  if (!distPath) return "";
  if (!manifestLoaded) {
    manifestLoaded = true;
    const manifestPath = path.resolve(distPath, ".vite/manifest.json");
    if (fs.existsSync(manifestPath)) {
      try {
        cachedManifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
      } catch {
        cachedManifest = null;
      }
    }
  }
  if (!cachedManifest) return "";

  const normalized = reqPath === "/" ? "/" : reqPath.replace(/\/+$/, "");
  const entryKey = normalized.startsWith("/schema-markup-generator/")
    ? "src/components/SchemaGenerator.tsx"
    : normalized.startsWith("/guides/")
      ? "src/pages/GuideArticlePage.tsx"
      : ROUTE_CHUNK_ENTRY_MAP[normalized];

  if (!entryKey) return "";

  const seenKeys = new Set<string>();
  const preloadFiles = new Set<string>();
  const walk = (key: string) => {
    if (!key || seenKeys.has(key) || preloadFiles.size >= 10) return;
    seenKeys.add(key);
    const chunk = cachedManifest![key];
    if (!chunk) return;
    if (
      chunk.file &&
      chunk.file.endsWith(".js") &&
      !SHELL_CHUNK_PREFIXES.some((prefix) => chunk.file.startsWith(prefix))
    ) {
      preloadFiles.add(chunk.file);
    }
    if (Array.isArray(chunk.imports)) {
      for (const dep of chunk.imports) {
        if (preloadFiles.size >= 10) break;
        walk(dep);
      }
    }
  };

  walk(entryKey);

  return Array.from(preloadFiles)
    .map((file) => `<link rel="modulepreload" href="/${escapeHtml(file)}" crossorigin />`)
    .join("\n    ");
}

function extractVisitorCountry(req: express.Request): string | undefined {
  const headerNames = [
    "cf-ipcountry",
    "x-vercel-ip-country",
    "x-appengine-country",
    "cloudfront-viewer-country",
    "x-country-code",
  ];
  for (const h of headerNames) {
    const raw = req.headers[h];
    if (typeof raw === "string") {
      const code = raw.trim().toUpperCase();
      if (/^[A-Z]{2}$/.test(code) && code !== "XX" && code !== "T1") {
        return code;
      }
    }
  }
  return undefined;
}

function getEnvHeadMetaTags(visitorCountry?: string): string[] {
  const tags: string[] = [];
  const googleVerif = (process.env.GOOGLE_SITE_VERIFICATION || "").trim();
  const bingVerif = (process.env.BING_SITE_VERIFICATION || "").trim();
  const gaMeasurementId = (process.env.GA_MEASUREMENT_ID || "").trim();
  const adsenseClientId = (process.env.ADSENSE_CLIENT_ID || "").trim();
  const turnstileConfigured = Boolean(
    (process.env.TURNSTILE_SITE_KEY || "").trim() && (process.env.TURNSTILE_SECRET || "").trim()
  );

  if (gaMeasurementId) {
    tags.push(`<link rel="preconnect" href="https://www.googletagmanager.com" crossorigin />`);
  }
  if (adsenseClientId) {
    tags.push(`<link rel="preconnect" href="https://pagead2.googlesyndication.com" crossorigin />`);
  }
  if (turnstileConfigured) {
    tags.push(`<link rel="preconnect" href="https://challenges.cloudflare.com" crossorigin />`);
  }
  if (googleVerif) {
    tags.push(`<meta name="google-site-verification" content="${escapeHtml(googleVerif)}" />`);
  }
  if (bingVerif) {
    tags.push(`<meta name="msvalidate.01" content="${escapeHtml(bingVerif)}" />`);
  }
  if (gaMeasurementId) {
    tags.push(`<meta name="ga-measurement-id" content="${escapeHtml(gaMeasurementId)}" />`);
  }
  if (adsenseClientId) {
    tags.push(`<meta name="adsense-client-id" content="${escapeHtml(adsenseClientId)}" />`);
  }
  if (visitorCountry) {
    tags.push(`<meta name="visitor-country" content="${escapeHtml(visitorCountry)}" />`);
  }
  return tags;
}

// Helper: Serve HTML with dynamic server-side SEO tags & pre-rendered block
function renderSeoHtml(
  baseHtml: string,
  reqPath: string,
  distPath?: string,
  visitorCountry?: string
): { status: number; html: string } {
  const page = getPageConfig(reqPath);
  const envMetaTags = getEnvHeadMetaTags(visitorCountry);

  const normalizedReqPath = reqPath === "/" ? "/" : reqPath.replace(/\/+$/, "");
  if (!page && normalizedReqPath.startsWith("/guides/")) {
    const guide = getGuideBySlugServer(normalizedReqPath);
    if (guide) {
      const canonical = absoluteUrl(`/guides/${guide.slug}`);
      const ogImage = absoluteUrl("/og-image.png");
      const pageTitle = guide.title.length >= 45 ? guide.title : `${guide.title} | ${SITE_NAME}`;
      const preRenderContent = `
        ${renderSsrHeader()}
        ${renderGuideDetailSsrMain(guide, getAllGuidesServer())}
        ${renderSsrFooter()}
      `;

      const schemaScripts: string[] = [];
      const modulePreloads = getRouteModulePreloadTags(normalizedReqPath, distPath);
      schemaScripts.push(...envMetaTags);
      schemaScripts.push(`<script>window.__SITE_URL__ = ${JSON.stringify(SITE_URL)};</script>`);
      schemaScripts.push(`<script>window.__CONTACT_EMAIL__ = ${JSON.stringify(CONTACT_EMAIL)};</script>`);
      schemaScripts.push(`<link rel="alternate" type="application/rss+xml" title="${escapeHtml(SITE_NAME)} Guides RSS" href="${escapeHtml(absoluteUrl("/guides/rss.xml"))}" />`);

      const jsonLdBlocks = getGuidePageJsonLdBlocks(guide);
      for (const block of jsonLdBlocks) {
        schemaScripts.push(
          `<!-- ${block.label} -->\n<script type="application/ld+json">\n${serializeJsonLdSafe(block.data)}\n</script>`
        );
      }

      let html = baseHtml
        .replace(/<title>.*?<\/title>/i, () => `<title>${escapeHtml(pageTitle)}</title>`)
        .replace(
          /<meta\s+name="description"\s+content=".*?"\s*\/?>/i,
          () => `<meta name="description" content="${escapeHtml(guide.description)}" />`
        )
        .replace(
          /<link\s+rel="canonical"\s+href=".*?"\s*\/?>/i,
          () => `<link rel="canonical" href="${escapeHtml(canonical)}" />`
        )
        .replace(
          /<meta\s+property="og:type"\s+content=".*?"\s*\/?>/i,
          () => `<meta property="og:type" content="article" />`
        )
        .replace(
          /<meta\s+property="og:title"\s+content=".*?"\s*\/?>/i,
          () => `<meta property="og:title" content="${escapeHtml(pageTitle)}" />`
        )
        .replace(
          /<meta\s+property="og:description"\s+content=".*?"\s*\/?>/i,
          () => `<meta property="og:description" content="${escapeHtml(guide.description)}" />`
        )
        .replace(
          /<meta\s+property="og:url"\s+content=".*?"\s*\/?>/i,
          () => `<meta property="og:url" content="${escapeHtml(canonical)}" />`
        )
        .replace(
          /<meta\s+property="og:image"\s+content=".*?"\s*\/?>/i,
          () => `<meta property="og:image" content="${escapeHtml(ogImage)}" />`
        )
        .replace(
          /<meta\s+name="twitter:title"\s+content=".*?"\s*\/?>/i,
          () => `<meta name="twitter:title" content="${escapeHtml(pageTitle)}" />`
        )
        .replace(
          /<meta\s+name="twitter:description"\s+content=".*?"\s*\/?>/i,
          () => `<meta name="twitter:description" content="${escapeHtml(guide.description)}" />`
        )
        .replace(
          /<meta\s+name="twitter:image"\s+content=".*?"\s*\/?>/i,
          () => `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`
        );

      if (modulePreloads) {
        schemaScripts.unshift(modulePreloads);
      }

      html = html
        .replace(/<\/head>/i, () => `${schemaScripts.join("\n    ")}\n  </head>`)
        .replace(/<div id="root"><\/div>/i, () => `<div id="root">${preRenderContent}</div>`);

      return { status: 200, html };
    }
  }

  if (!page) {
    // Return HTTP 404 for unknown routes with full SSR header & footer
    const notFoundH1 = "Requested URL Could Not Be Found (404)";
    const notFoundDesc =
      `The page or SEO tool URL you are looking for has been moved or does not exist on ${SITE_NAME}.`;
    const notFoundTitle = `Page Not Found | ${SITE_NAME}`;
    const canonical = absoluteUrl(reqPath);

    const notFoundPreRender = `
      ${renderSsrHeader()}
      <main style="max-width: 80rem; margin: 0 auto; padding: 3rem 1.5rem; text-align: center; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;">
        <h1 style="color: var(--text, #0f172a);">${escapeHtml(notFoundH1)}</h1>
        <p style="color: var(--text-muted, #475569);">${escapeHtml(notFoundDesc)}</p>
        <p><a href="/" style="color: var(--cat-research, #2563eb); font-weight: 700; text-decoration: underline;">Return to Home</a></p>
      </main>
      ${renderSsrFooter()}
    `;

    const notFoundHeadTags = [
      ...envMetaTags,
      `<script>window.__SITE_URL__ = ${JSON.stringify(SITE_URL)};</script>`,
      `<script>window.__CONTACT_EMAIL__ = ${JSON.stringify(CONTACT_EMAIL)};</script>`,
    ].join("\n    ");

    let html = baseHtml
      .replace(/<title>.*?<\/title>/i, () => `<title>${escapeHtml(notFoundTitle)}</title>`)
      .replace(/<meta\s+name="description"\s+content=".*?"\s*\/?>/i, () => `<meta name="description" content="${escapeHtml(notFoundDesc)}" />`)
      .replace(/<link\s+rel="canonical"\s+href=".*?"\s*\/?>/i, () => `<link rel="canonical" href="${escapeHtml(canonical)}" />`)
      .replace(/<meta\s+property="og:title"\s+content=".*?"\s*\/?>/i, () => `<meta property="og:title" content="${escapeHtml(notFoundTitle)}" />`)
      .replace(/<meta\s+property="og:description"\s+content=".*?"\s*\/?>/i, () => `<meta property="og:description" content="${escapeHtml(notFoundDesc)}" />`)
      .replace(/<meta\s+property="og:url"\s+content=".*?"\s*\/?>/i, () => `<meta property="og:url" content="${escapeHtml(canonical)}" />`)
      .replace(/<div id="root"><\/div>/i, () => `<div id="root">${notFoundPreRender}</div>`)
      .replace(/<\/head>/i, () => `${notFoundHeadTags}\n</head>`);

    return { status: 404, html };
  }

  const canonical = absoluteUrl(page.path);
  const ogImage = absoluteUrl('/og-image.png');
  const preRenderContent = buildCrawlerPreRender(page);

  // Generate structured data scripts & route modulepreload hints
  const schemaScripts: string[] = [];
  const modulePreloads = getRouteModulePreloadTags(page.path, distPath);

  schemaScripts.push(...envMetaTags);

  // Inject window.__SITE_URL__ & window.__CONTACT_EMAIL__ for single source of truth across browser and server
  schemaScripts.push(`<script>window.__SITE_URL__ = ${JSON.stringify(SITE_URL)};</script>`);
  schemaScripts.push(`<script>window.__CONTACT_EMAIL__ = ${JSON.stringify(CONTACT_EMAIL)};</script>`);

  if (page.path === "/admin") {
    schemaScripts.push('<meta name="robots" content="noindex, nofollow" />');
  }

  const jsonLdBlocks = getJsonLdBlocksForPage(page);
  for (const block of jsonLdBlocks) {
    schemaScripts.push(
      `<!-- ${block.label} -->\n<script type="application/ld+json">\n${serializeJsonLdSafe(block.data)}\n</script>`
    );
  }

  const injectedHead = schemaScripts.join("\n    ") + "\n  </head>";

  let html = baseHtml
    // 1. Update <title>
    .replace(/<title>.*?<\/title>/i, () => `<title>${escapeHtml(page.title)}</title>`)
    // 2. Update <meta name="description">
    .replace(
      /<meta\s+name="description"\s+content=".*?"\s*\/?>/i,
      () => `<meta name="description" content="${escapeHtml(page.metaDescription)}" />`
    )
    // 3. Update canonical link
    .replace(
      /<link\s+rel="canonical"\s+href=".*?"\s*\/?>/i,
      () => `<link rel="canonical" href="${escapeHtml(canonical)}" />`
    )
    // 4. Update OpenGraph tags
    .replace(
      /<meta\s+property="og:title"\s+content=".*?"\s*\/?>/i,
      () => `<meta property="og:title" content="${escapeHtml(page.title)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content=".*?"\s*\/?>/i,
      () => `<meta property="og:description" content="${escapeHtml(page.metaDescription)}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content=".*?"\s*\/?>/i,
      () => `<meta property="og:url" content="${escapeHtml(canonical)}" />`
    )
    .replace(
      /<meta\s+property="og:image"\s+content=".*?"\s*\/?>/i,
      () => `<meta property="og:image" content="${escapeHtml(ogImage)}" />`
    )
    // 5. Update Twitter card tags
    .replace(
      /<meta\s+name="twitter:title"\s+content=".*?"\s*\/?>/i,
      () => `<meta name="twitter:title" content="${escapeHtml(page.title)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content=".*?"\s*\/?>/i,
      () => `<meta name="twitter:description" content="${escapeHtml(page.metaDescription)}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content=".*?"\s*\/?>/i,
      () => `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`
    );

  if (modulePreloads) {
    schemaScripts.unshift(modulePreloads);
  }

  const finalInjectedHead = schemaScripts.join("\n    ") + "\n  </head>";

  html = html
    // 6. Inject Schema & head elements before </head> (after render-blocking stylesheet)
    .replace(
      /<\/head>/i,
      () => finalInjectedHead
    )
    // 7. Inject crawler-friendly pre-rendered block inside <div id="root">
    .replace(
      /<div id="root"><\/div>/i,
      () => `<div id="root">${preRenderContent}</div>`
    );

  return { status: 200, html };
}

// Vite middleware & Static serving with Server-Side HTML Rendering
const SSR_HTML_CACHE_TTL_MS = 5 * 60 * 1000;
const SSR_HTML_CACHE_MAX = 500;
const ssrHtmlCache = new Map<string, { status: number; html: string; expiresAt: number }>();

async function startServer() {
  const publicDir = path.join(process.cwd(), "public");
  const setStaticCacheHeaders = (res: express.Response, filePath: string) => {
    const normalized = filePath.replace(/\\/g, "/");
    if (
      normalized.includes("/assets/") ||
      normalized.includes("/fonts/") ||
      normalized.includes("/tessdata/") ||
      normalized.includes("/tesseract/") ||
      normalized.includes("/workers/")
    ) {
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    } else if (!normalized.endsWith(".html")) {
      res.setHeader("Cache-Control", "public, max-age=86400");
    }
  };

  // Serve static files from /public explicitly before fallback
  app.use(
    express.static(publicDir, {
      index: false,
      setHeaders: setStaticCacheHeaders,
    })
  );

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "custom",
    });

    app.use(vite.middlewares);

    // Fallback SSR route handler for development
    app.use("*", async (req, res, next) => {
      const url = req.originalUrl.split("?")[0];

      // Ignore API routes
      if (url.startsWith("/api/")) {
        return next();
      }

      try {
        const templatePath = path.resolve(process.cwd(), "index.html");
        let template = fs.readFileSync(templatePath, "utf-8");

        // Let Vite transform index.html (HMR / script injection)
        template = await vite.transformIndexHtml(url, template);

        const { status, html } = renderSeoHtml(template, url, undefined, extractVisitorCountry(req));
        if (url === "/admin" || url.startsWith("/admin/")) {
          res.set("X-Robots-Tag", "noindex, nofollow");
          res.set("Cache-Control", "private, no-store");
        } else {
          res.set("Cache-Control", "public, max-age=300");
        }
        res.status(status).set({ "Content-Type": "text/html" }).end(html);
      } catch (e: any) {
        vite.ssrFixStacktrace(e);
        next(e);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), "dist");
    const templatePath = path.resolve(distPath, "index.html");
    const prodTemplate = fs.existsSync(templatePath) ? fs.readFileSync(templatePath, "utf-8") : null;

    app.use(
      express.static(distPath, {
        index: false,
        setHeaders: setStaticCacheHeaders,
      })
    );

    // Fallback SSR route handler for production with 5-minute HTML cache
    app.use("*", (req, res, next) => {
      const url = req.originalUrl.split("?")[0];

      if (url.startsWith("/api/")) {
        return next();
      }

      const template = prodTemplate ?? (fs.existsSync(templatePath) ? fs.readFileSync(templatePath, "utf-8") : null);
      if (!template) {
        return res.status(500).send("Index template missing in dist");
      }

      const isAdmin = url === "/admin" || url.startsWith("/admin/");
      const visitorCountry = extractVisitorCountry(req);
      const cacheKey = `${url}|${visitorCountry || ""}`;
      const now = Date.now();

      let rendered: { status: number; html: string } | undefined;
      if (!isAdmin) {
        const hit = ssrHtmlCache.get(cacheKey);
        if (hit && hit.expiresAt > now) {
          rendered = { status: hit.status, html: hit.html };
        } else if (hit) {
          ssrHtmlCache.delete(cacheKey);
        }
      }

      if (!rendered) {
        rendered = renderSeoHtml(template, url, distPath, visitorCountry);
        if (!isAdmin && rendered.status === 200) {
          if (ssrHtmlCache.size >= SSR_HTML_CACHE_MAX) {
            const oldest = ssrHtmlCache.keys().next().value;
            if (oldest) ssrHtmlCache.delete(oldest);
          }
          ssrHtmlCache.set(cacheKey, {
            status: rendered.status,
            html: rendered.html,
            expiresAt: now + SSR_HTML_CACHE_TTL_MS,
          });
        }
      }

      if (isAdmin) {
        res.set("X-Robots-Tag", "noindex, nofollow");
        res.set("Cache-Control", "private, no-store");
      } else {
        res.set("Cache-Control", "public, max-age=300");
      }
      res.status(rendered.status).set({ "Content-Type": "text/html" }).end(rendered.html);
    });
  }

  const httpServer = app.listen(PORT, "0.0.0.0", () => {
    console.log(`${SITE_NAME} Server running on port ${PORT}`);
  });
  httpServer.keepAliveTimeout = 65000;
  httpServer.headersTimeout = 66000;
}

startServer();
