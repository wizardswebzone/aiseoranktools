export type ToolTab =
  | 'keyword-research'
  | 'keyword-generator'
  | 'keyword-explorer'
  | 'meta-optimizer'
  | 'image-alt'
  | 'schema-generator'
  | 'content-audit'
  | 'outline-builder'
  | 'robots-sitemap'
  | 'embed-widget'
  | 'monetize-hub';

export interface CountryOption {
  code: string;
  name: string;
  flag: string;
  currency: string;
  currencySymbol: string;
  googleDomain: string;
  marketShare: string;
  volumeMultiplier: number;
  cpcMultiplier: number;
}

export interface ImageAltItem {
  id: string;
  role: string;
  title: string;
  altText: string;
  recommendedFilename: string;
  caption?: string;
  googleRankFactor: string;
  aiSearchFactor: string;
  characterCount: number;
  entities: string[];
  imageTypeTag: string;
  easyRankKeyword?: string;
  kdScore?: number;
  kdDifficulty?: string;
  searchIntent?: string;
}

export type DataSourceLabel =
  | 'Data: Google Ads via DataForSEO'
  | 'AI estimate'
  | 'Calculated locally (TypeScript)'
  | 'Live HTTP check (SSRF-safe)';

export interface ImageAltResult {
  topic: string;
  targetKeyword: string;
  dataSource?: DataSourceLabel;
  generatedAt?: string;
  images: ImageAltItem[];
  overallStrategy: {
    geoScore: number;
    googleImagePotential: string;
    aiOverviewSuitability: string;
    eeatFactor: string;
    keyAdvice: string[];
  };
}

export interface SerpCompetitor {
  rank: number;
  url: string;
  domain: string;
  title: string;
  drScore: number;
  backlinks: number;
  traffic: string;
}

export interface MonthlyTrend {
  month: string;
  searches: number;
}

export interface CountryVolumeBreakdown {
  country: string;
  code: string;
  flag: string;
  volume: string;
  percentage: number;
  cpc: string;
}

export interface KeywordDetailItem {
  id: string;
  keyword: string;
  volume: number;
  volumeFormatted: string;
  kd: number;
  kdRating: 'Very Easy' | 'Easy' | 'Possible' | 'Hard' | 'Very Hard';
  cpc: number;
  cpcFormatted: string;
  competitiveDensity: number; // 0.0 - 1.0
  intent: 'Informational' | 'Commercial' | 'Transactional' | 'Navigational';
  serpFeatures: string[];
  trend: MonthlyTrend[];
  country: string;
  countryCode: string;
  globalVolume?: string;
  globalVolumeNum?: number;
  clicks?: string;
  cps?: string; // clicks per search
  parentTopic?: string;
  trafficPotential?: string;
  category?: string;
  matchType?: 'Broad Match' | 'Phrase Match' | 'Exact Match' | 'Question' | 'Related';
}

export interface KeywordResearchResult {
  query: string;
  country: CountryOption;
  timestamp: string;
  generatedAt?: string;
  dataSource?: DataSourceLabel;
  overview: {
    primaryVolume: number;
    primaryVolumeFormatted: string;
    kd: number;
    kdRating: 'Very Easy' | 'Easy' | 'Possible' | 'Hard' | 'Very Hard';
    kdDescription: string;
    cpc: number;
    cpcFormatted: string;
    globalVolume: string;
    trafficPotential: string;
    paidCompetition: string; // Low, Medium, High
    paidCompetitionScore: number; // 0-100
    intent: 'Informational' | 'Commercial' | 'Transactional' | 'Navigational';
    clicks: string;
    cps: string;
    parentTopic: string;
  };
  globalBreakdown: CountryVolumeBreakdown[];
  historicalTrend: MonthlyTrend[];
  keywordSuggestions: KeywordDetailItem[];
  matchingTerms: KeywordDetailItem[];
  questions: KeywordDetailItem[];
  relatedTerms: KeywordDetailItem[];
  serpCompetitors: SerpCompetitor[];
}

export interface RankableKeyword {
  keyword: string;
  intent: 'Informational' | 'Commercial' | 'Transactional' | 'Navigational';
  difficulty: 'Low' | 'Medium' | 'High';
  kdScore: number;
  estVolume: string;
  cpc: string;
  searchOpportunity: string;
  serpTarget?: 'Featured Snippet' | 'People Also Ask' | 'Site Links' | 'Regular Organic';
}

export interface SeoIntelligence {
  primaryKdScore: number;
  kdRating: 'Very Easy' | 'Easy' | 'Moderate' | 'Challenging';
  estMonthlySearches: string;
  avgCpc: string;
  competitorGap: string;
  topSerpFeature: string;
}

export interface SeoMetaResult {
  focusKeyphrase?: string;
  alternativeKeyphrases?: string[];
  titles: string[];
  descriptions: string[];
  recommendedSlug: string;
  dataSource?: DataSourceLabel;
  generatedAt?: string;
  countryName?: string;
  powerWords?: string[];
  ctrTips?: string[];
  secondaryKeywords?: string[];
  rankableKeywords?: RankableKeyword[];
  seoIntelligence?: SeoIntelligence;
  imageAltTags?: ImageAltItem[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export type SchemaType =
  | 'Article'
  | 'Product'
  | 'LocalBusiness'
  | 'Organization'
  | 'Person'
  | 'BreadcrumbList'
  | 'Event'
  | 'Recipe'
  | 'VideoObject'
  | 'JobPosting'
  | 'SoftwareApplication'
  | 'Course'
  | 'WebSite'
  | 'FAQPage'
  | 'HowTo';

export interface ContentStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  paragraphs: number;
  sentences: number;
  readingTimeMinutes: number;
  fleschScore: number;
  fleschGrade: string;
  keywordDensity: { word: string; count: number; percentage: number }[];
  h1Count: number;
  h2Count: number;
  h3Count: number;
}

export interface OutlineSection {
  heading: string;
  level: 'H2' | 'H3';
  notes: string;
}

export interface BlogOutlineResult {
  title: string;
  searchIntent: string;
  targetWordCount: string;
  dataSource?: DataSourceLabel;
  generatedAt?: string;
  outline: OutlineSection[];
  faqs: { question: string; answer: string }[];
}

export interface AdSettings {
  showAds: boolean;
  adMode: 'preview' | 'custom';
  publisherId: string;
  topBannerActive: boolean;
  sidebarActive: boolean;
  inContentActive: boolean;
}

export interface HeaderConfig {
  brandName: string;
  badgeText: string;
  tagline: string;
  announcementText: string;
  showAnnouncement: boolean;
  ctaText: string;
  ctaLink: string;
}

export interface FooterLink {
  id: string;
  label: string;
  href: string;
}

export interface FooterConfig {
  brandName: string;
  tagline: string;
  copyrightText: string;
  links: FooterLink[];
  badges: string[];
}

export interface SiteConfig {
  header: HeaderConfig;
  footer: FooterConfig;
}
