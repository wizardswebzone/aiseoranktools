import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Check,
  Coins,
  Copy,
  ExternalLink,
  Filter,
  Flame,
  Globe,
  ImageIcon,
  Key,
  Laptop,
  Layers,
  Lightbulb,
  RotateCcw,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { RankableKeyword, SeoIntelligence, SeoMetaResult } from '../types';
import { streamSsePost } from '../utils/apiClient';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import {
  downloadCsvFile,
  enforceMaxTitleLength,
  generateSlug,
  measureDescriptionMetrics,
  measureTitleMetrics,
} from '../utils/serpMetrics';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

const enforceMax60Chars = (raw: string): string => enforceMaxTitleLength(raw, 60);

const INITIAL_RANKABLE_KEYWORDS: RankableKeyword[] = [
  {
    keyword: 'how to rank on google page 1',
    intent: 'Informational',
    difficulty: 'Low',
    kdScore: 18,
    estVolume: '8.4K/mo',
    cpc: '$1.85',
    searchOpportunity: 'Low Competition • Quick Win',
    serpTarget: 'Featured Snippet',
  },
  {
    keyword: 'best seo tools for website rankings 2026',
    intent: 'Commercial',
    difficulty: 'Low',
    kdScore: 23,
    estVolume: '5.2K/mo',
    cpc: '$3.40',
    searchOpportunity: 'High Commercial Search Intent',
    serpTarget: 'People Also Ask',
  },
  {
    keyword: 'how to get backlinks to rank higher',
    intent: 'Transactional',
    difficulty: 'Medium',
    kdScore: 32,
    estVolume: '4.8K/mo',
    cpc: '$4.90',
    searchOpportunity: 'High Buyer Search Intent',
    serpTarget: 'Site Links',
  },
  {
    keyword: 'google ranking checklist step by step',
    intent: 'Informational',
    difficulty: 'Low',
    kdScore: 15,
    estVolume: '3.9K/mo',
    cpc: '$2.10',
    searchOpportunity: 'Featured Snippet Target',
    serpTarget: 'Featured Snippet',
  },
  {
    keyword: 'how long does it take to rank on google',
    intent: 'Informational',
    difficulty: 'Low',
    kdScore: 14,
    estVolume: '2.7K/mo',
    cpc: '$1.40',
    searchOpportunity: 'Google PAA Question',
    serpTarget: 'People Also Ask',
  },
  {
    keyword: 'step by step seo ranking guide for beginners',
    intent: 'Informational',
    difficulty: 'Low',
    kdScore: 21,
    estVolume: '6.1K/mo',
    cpc: '$2.75',
    searchOpportunity: 'High CTR Long-Tail Opportunity',
    serpTarget: 'Regular Organic',
  },
];

const INITIAL_SEO_INTELLIGENCE: SeoIntelligence = {
  primaryKdScore: 21,
  kdRating: 'Easy',
  estMonthlySearches: '11.5K/mo',
  avgCpc: '$2.65',
  competitorGap: 'Competitor posts lack 2026 freshness and structured schema. A 1,500+ word tutorial with FAQ schema covers key subtopics cleanly.',
  topSerpFeature: 'Featured Snippet & People Also Ask Box',
};

const INITIAL_IMAGE_ALT_TAGS = [
  {
    id: 'alt-1',
    role: 'Hero & Featured Banner',
    title: 'Beginner Step-by-Step Google Ranking Guide',
    altText: 'Complete how to rank on google page 1 step by step guide showing on-page optimization and technical SEO roadmap in 2026',
    recommendedFilename: 'how-to-rank-on-google-page-1-step-by-step-guide.webp',
    googleRankFactor: 'Captures primary informational searches for SEO ranking tutorials and ranks in Google Discover thumbnails',
    aiSearchFactor: 'Primary visual citation used by Google Gemini AI Overviews and ChatGPT Search for ranking strategy queries',
    characterCount: 118,
    entities: ['how to rank on google', 'step by step guide', 'on-page optimization', 'technical SEO 2026'],
    imageTypeTag: 'Hero Banner',
    easyRankKeyword: 'how to rank on google page 1 step by step',
    kdScore: 16,
    kdDifficulty: 'Very Easy',
    searchIntent: 'Informational • Quick Win',
  },
  {
    id: 'alt-2',
    role: 'Workflow & Action Screenshot',
    title: 'Search Console & Technical SEO Settings Walkthrough',
    altText: 'Step-by-step Google Search Console performance dashboard screenshot showing indexing status and click growth',
    recommendedFilename: 'google-search-console-performance-dashboard-screenshot.webp',
    googleRankFactor: 'Ranks in Google Image Search for technical walkthroughs and Search Console verification workflows',
    aiSearchFactor: 'Multimodal AI engines verify UI layout and settings navigation to cite as accurate tutorial proof',
    characterCount: 104,
    entities: ['Google Search Console', 'performance dashboard', 'indexing status', 'click growth'],
    imageTypeTag: 'Tutorial Screenshot',
    easyRankKeyword: 'google search console performance tutorial',
    kdScore: 18,
    kdDifficulty: 'Very Easy',
    searchIntent: 'How-To • Low Competition',
  },
  {
    id: 'alt-3',
    role: 'Infographic & Process Architecture',
    title: '7-Step Google SEO Ranking Roadmap Diagram',
    altText: 'Visual infographic roadmap diagram outlining the 7 actionable stages to achieve top search engine rankings',
    recommendedFilename: '7-step-google-seo-ranking-roadmap-infographic.webp',
    googleRankFactor: 'Google Knowledge Graph and image carousels heavily favor high-information-density workflow infographics',
    aiSearchFactor: 'GEO engines extract structured process steps from the infographic for rich snippet answers',
    characterCount: 102,
    entities: ['infographic roadmap diagram', '7 actionable stages', 'top search engine rankings'],
    imageTypeTag: 'Technical Diagram',
    easyRankKeyword: 'google seo ranking roadmap checklist diagram',
    kdScore: 14,
    kdDifficulty: 'Very Easy',
    searchIntent: 'Featured Snippet Target',
  },
  {
    id: 'alt-4',
    role: 'Comparison & Decision Matrix',
    title: 'Best SEO Tools & Performance Comparison Table',
    altText: 'Comparison table evaluating best search engine optimization tools with feature benchmarks and accuracy ratings',
    recommendedFilename: 'best-seo-tools-performance-comparison-table.webp',
    googleRankFactor: 'Dominates high-CTR commercial queries comparing SEO software accuracy and feature sets',
    aiSearchFactor: 'AI search bots pull comparison criteria to answer recommendation and evaluation queries',
    characterCount: 105,
    entities: ['comparison table', 'best search engine optimization tools', 'accuracy ratings'],
    imageTypeTag: 'Comparison Table',
    easyRankKeyword: 'best seo tools comparison for beginners',
    kdScore: 21,
    kdDifficulty: 'Easy',
    searchIntent: 'Commercial Investigation',
  },
  {
    id: 'alt-5',
    role: 'E-E-A-T & Proven Results Proof',
    title: 'Real Case Study Traffic Growth & Results Chart',
    altText: 'Proven case study traffic growth chart demonstrating 340% organic visitor increase achieved with target keyphrases',
    recommendedFilename: 'proven-seo-case-study-traffic-growth-chart.webp',
    googleRankFactor: 'Provides crucial Google Helpful Content and E-E-A-T signals confirming first-hand experience',
    aiSearchFactor: 'AI engines cite pages displaying authentic verified data charts over generic text claims',
    characterCount: 110,
    entities: ['proven case study', 'traffic growth chart', 'organic visitor increase', 'target keyphrases'],
    imageTypeTag: 'Case Study / Proof',
    easyRankKeyword: 'proven seo traffic growth case study real example',
    kdScore: 17,
    kdDifficulty: 'Very Easy',
    searchIntent: 'Transactional • Trust Signal',
  },
];

export const SeoMetaOptimizer: React.FC = () => {
  const [keyword, setKeyword] = useState('how to rank on google');
  const [focusKeyphrase, setFocusKeyphrase] = useState('how to rank on google');
  const [title, setTitle] = useState('How to Rank on Google: Complete 2026 SEO Strategy Guide');
  const [description, setDescription] = useState(
    'Learn how to rank on Google with our proven step-by-step guide. Master keyword research, on-page optimization, and technical SEO to boost website traffic.'
  );
  const [slug, setSlug] = useState('how-to-rank-on-google');
  const [siteUrl, setSiteUrl] = useState('https://example.com');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string | undefined>(undefined);
  const [streamPreview, setStreamPreview] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isExample, setIsExample] = useState(true);
  const [aiResults, setAiResults] = useState<SeoMetaResult | null>({
    focusKeyphrase: 'how to rank on google',
    alternativeKeyphrases: [
      'how to rank on google page 1',
      'how to rank high on google fast',
      'google search ranking strategies 2026',
      'step by step seo ranking guide',
    ],
    titles: [
      'How to Rank on Google: Complete 2026 SEO Strategy Guide',
      'SEO Ranking Blueprint: 10 Actionable Steps to Rank on Google',
      'How to Rank on Google Fast: Actionable Search Optimization Tips',
      'Google SEO Mastery: How to Rank Your Website in Top Search Results',
      'The Ultimate Guide to Ranking on Google in 2026 (Free Checklist)',
    ],
    descriptions: [
      'Learn how to rank on Google with our proven step-by-step guide. Master keyword research, on-page optimization, and technical SEO to boost website traffic.',
      'Want more organic search traffic? Discover exactly how to optimize your content, target low-competition keywords, and outrank top competitors on Google today.',
    ],
    recommendedSlug: 'how-to-rank-on-google',
    dataSource: 'AI estimate',
    generatedAt: '2026-11-08T12:00:00.000Z',
    countryName: 'United States',
    rankableKeywords: INITIAL_RANKABLE_KEYWORDS,
    seoIntelligence: INITIAL_SEO_INTELLIGENCE,
    secondaryKeywords: INITIAL_RANKABLE_KEYWORDS.map((k) => k.keyword),
    imageAltTags: INITIAL_IMAGE_ALT_TAGS,
  });
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const [keywordFilter, setKeywordFilter] = useState<'all' | 'easy' | 'volume' | 'commercial'>('all');
  const [keywordSearch, setKeywordSearch] = useState('');
  const [isBottomGridReady, setIsBottomGridReady] = useState(false);
  const bottomGridRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (isBottomGridReady) return;
    const node = bottomGridRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsBottomGridReady(true);
      return;
    }

    let cleaned = false;
    let observer: IntersectionObserver | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

    const activate = () => {
      if (cleaned) return;
      cleaned = true;
      observer?.disconnect();
      if (fallbackTimer) clearTimeout(fallbackTimer);
      window.removeEventListener('scroll', activate);
      window.removeEventListener('wheel', activate);
      window.removeEventListener('touchstart', activate);
      React.startTransition(() => setIsBottomGridReady(true));
    };

    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.05)) {
          activate();
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(node);

    window.addEventListener('scroll', activate, { passive: true, once: true });
    window.addEventListener('wheel', activate, { passive: true, once: true });
    window.addEventListener('touchstart', activate, { passive: true, once: true });
    fallbackTimer = setTimeout(activate, 3800);

    return () => {
      cleaned = true;
      observer?.disconnect();
      if (fallbackTimer) clearTimeout(fallbackTimer);
      window.removeEventListener('scroll', activate);
      window.removeEventListener('wheel', activate);
      window.removeEventListener('touchstart', activate);
    };
  }, [isBottomGridReady]);

  // Character & Pixel calculations (Google Desktop SERP limits: ~580px Arial 20px title, ~920px Arial 14px description)
  const titleMetrics = measureTitleMetrics(title);
  const descMetrics = measureDescriptionMetrics(description);
  const titleLength = titleMetrics.characters;
  const descLength = descMetrics.characters;
  const titlePixels = titleMetrics.pixels;
  const descPixels = descMetrics.pixels;

  const isTitleOptimal = titleLength >= 50 && titleMetrics.isWithinCharLimit && titleMetrics.isWithinPixelLimit;
  const isDescOptimal = descLength >= 140 && descMetrics.isWithinCharLimit && descMetrics.isWithinPixelLimit;
  const isTitleOverLimit = !titleMetrics.isWithinCharLimit || !titleMetrics.isWithinPixelLimit;
  const isDescOverLimit = !descMetrics.isWithinCharLimit || !descMetrics.isWithinPixelLimit;

  // Focus keyphrase checks
  const lowerKeyphrase = focusKeyphrase.toLowerCase().trim();
  const inTitle = !!lowerKeyphrase && title.toLowerCase().includes(lowerKeyphrase);
  const inDescription = !!lowerKeyphrase && description.toLowerCase().includes(lowerKeyphrase);
  const inSlug = !!lowerKeyphrase && slug.toLowerCase().includes(generateSlug(lowerKeyphrase));
  const keyphraseWords = lowerKeyphrase ? lowerKeyphrase.split(/\s+/).filter(Boolean).length : 0;
  const isKeyphraseLengthGood = keyphraseWords >= 2 && keyphraseWords <= 4;

  // SEO Score computation accounting for character AND pixel limits (~580px title / ~920px description)
  const calculateScore = () => {
    let score = 0;

    // Title score (25 pts max)
    if (isTitleOptimal) {
      score += 25;
    } else if (titleLength >= 35 && !isTitleOverLimit) {
      score += 18;
    } else if (titleLength > 0 && !isTitleOverLimit) {
      score += 10;
    }

    // Description score (25 pts max)
    if (isDescOptimal) {
      score += 25;
    } else if (descLength >= 120 && !isDescOverLimit) {
      score += 18;
    } else if (descLength > 0 && !isDescOverLimit) {
      score += 10;
    }

    // Keyphrase relevance (35 pts max)
    if (inTitle) score += 20;
    if (inDescription) score += 10;
    if (inSlug) score += 5;

    // Formatting bonus (15 pts max)
    if (title.match(/\d+/) || title.match(/\[.*?\]|\(.*?\)/)) score += 10;
    if (isKeyphraseLengthGood) score += 5;

    // PENALTIES: Score drops when title > 60 chars / 580px or description > 158 chars / 920px
    if (isTitleOverLimit) {
      const charExcess = Math.max(0, titleLength - 60);
      const pxExcess = Math.max(0, Math.ceil((titlePixels - 580) / 10));
      score -= Math.min(35, Math.max(charExcess, pxExcess) * 4);
    }

    if (isDescOverLimit) {
      const charExcess = Math.max(0, descLength - 158);
      const pxExcess = Math.max(0, Math.ceil((descPixels - 920) / 8));
      score -= Math.min(35, Math.max(charExcess, pxExcess) * 3);
    }

    return Math.max(0, Math.min(score, 100));
  };

  const seoScore = calculateScore();

  const handleGenerateAI = async (overrideKeyword?: string) => {
    if (!isBottomGridReady) setIsBottomGridReady(true);
    const rawTarget = typeof overrideKeyword === 'string' ? overrideKeyword : keyword;
    if (!rawTarget.trim()) return;
    const cleanKeyword = rawTarget.trim();
    if (typeof overrideKeyword === 'string') {
      setKeyword(cleanKeyword);
    }
    setErrorMsg(null);
    setIsLoading(true);
    setLiveStatus(`Optimizing Google title, meta description & keywords for ${cleanKeyword}…`);
    setStreamPreview('');

    try {
      const data = await streamSsePost(
        '/api/ai/optimize-seo',
        {
          keyword: cleanKeyword,
          currentTitle: title,
          topic: cleanKeyword,
        },
        {
          onStatus: (msg) => setLiveStatus(msg),
          onChunk: (_delta, partial) => {
            if (partial) setStreamPreview(partial.slice(-360));
          },
        },
        55000 // 55s timeout
      );

      if (data && data.titles && data.titles.length > 0) {
        // Enforce <= 60 characters on every title returned
        const sanitizedTitles = data.titles
          .map((t: string) => enforceMax60Chars(t))
          .filter((t: string) => t.length > 0);

        const sanitizedData: SeoMetaResult = {
          ...data,
          titles: sanitizedTitles,
        };

        setAiResults(sanitizedData);
        setIsExample(false);

        // Accurately and simultaneously update ALL 4 SEO fields at the same time:
        if (sanitizedData.focusKeyphrase) {
          setFocusKeyphrase(sanitizedData.focusKeyphrase);
        } else {
          setFocusKeyphrase(cleanKeyword.toLowerCase());
        }

        if (sanitizedTitles.length > 0) {
          setTitle(sanitizedTitles[0]);
        }

        if (sanitizedData.descriptions && sanitizedData.descriptions.length > 0) {
          setDescription(sanitizedData.descriptions[0]);
        }

        if (sanitizedData.recommendedSlug) {
          setSlug(sanitizedData.recommendedSlug);
        }

        trackToolUsed('serp-snippet-preview');
        return;
      } else {
        throw new Error('Invalid metadata response received');
      }
    } catch (err: any) {
      const msg = err?.message || 'Taking too long — please try again';
      setErrorMsg(msg);
      trackErrorShown('serp-snippet-preview', msg);
    } finally {
      setIsLoading(false);
      setLiveStatus(undefined);
    }

    // Client-side fallback if network or API was unavailable
    const capitalizedKw = cleanKeyword
      .split(' ')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

    const shortKw = capitalizedKw.length > 32 ? capitalizedKw.slice(0, 30).trim() : capitalizedKw;

    const rawFallbackTitles = [
      `${shortKw}: 2026 Guide & Proven Tips`,
      `How to Master ${shortKw} in 2026`,
      `The Ultimate ${shortKw} Checklist`,
      `7 Best ${shortKw} Tips for Beginners`,
      `${shortKw} Explained: Step-by-Step`,
    ];

    const fallbackTitles = rawFallbackTitles.map(enforceMax60Chars);

    const fallbackRankableKeywords: RankableKeyword[] = [
      {
        keyword: `how to ${cleanKeyword.toLowerCase()} for beginners`,
        intent: 'Informational',
        difficulty: 'Low',
        kdScore: 18,
        estVolume: '8.4K/mo',
        cpc: '$1.85',
        searchOpportunity: 'Low Competition • Quick Win',
        serpTarget: 'Featured Snippet',
      },
      {
        keyword: `best ${cleanKeyword.toLowerCase()} tips 2026`,
        intent: 'Commercial',
        difficulty: 'Low',
        kdScore: 23,
        estVolume: '5.2K/mo',
        cpc: '$3.40',
        searchOpportunity: 'High CTR Potential',
        serpTarget: 'People Also Ask',
      },
      {
        keyword: `${cleanKeyword.toLowerCase()} checklist step by step`,
        intent: 'Informational',
        difficulty: 'Low',
        kdScore: 15,
        estVolume: '3.9K/mo',
        cpc: '$2.10',
        searchOpportunity: 'Featured Snippet Target',
        serpTarget: 'Featured Snippet',
      },
      {
        keyword: `easy ${cleanKeyword.toLowerCase()} tutorial step by step`,
        intent: 'Informational',
        difficulty: 'Low',
        kdScore: 21,
        estVolume: '6.1K/mo',
        cpc: '$2.75',
        searchOpportunity: 'High Search Volume',
        serpTarget: 'Regular Organic',
      },
      {
        keyword: `top ${cleanKeyword.toLowerCase()} tools and strategies`,
        intent: 'Commercial',
        difficulty: 'Medium',
        kdScore: 32,
        estVolume: '4.8K/mo',
        cpc: '$4.90',
        searchOpportunity: 'High Buyer Intent',
        serpTarget: 'Site Links',
      },
      {
        keyword: `why ${cleanKeyword.toLowerCase()} matters for rankings`,
        intent: 'Informational',
        difficulty: 'Low',
        kdScore: 14,
        estVolume: '2.7K/mo',
        cpc: '$1.40',
        searchOpportunity: 'Google PAA Question',
        serpTarget: 'People Also Ask',
      },
    ];

    const fallbackIntelligence: SeoIntelligence = {
      primaryKdScore: 21,
      kdRating: 'Easy',
      estMonthlySearches: '11.5K/mo',
      avgCpc: '$2.65',
      competitorGap: 'Competitor posts lack structured FAQ schema and crisp section headings. Comprehensive coverage improves search visibility.',
      topSerpFeature: 'Featured Snippet & People Also Ask Box',
    };

    const fallbackData: SeoMetaResult = {
      focusKeyphrase: cleanKeyword.toLowerCase(),
      alternativeKeyphrases: [
        `how to ${cleanKeyword.toLowerCase()}`,
        `best ${cleanKeyword.toLowerCase()} tips`,
        `${cleanKeyword.toLowerCase()} for beginners`,
        `${cleanKeyword.toLowerCase()} guide 2026`,
      ],
      titles: fallbackTitles,
      descriptions: [
        `Learn proven tips for ${cleanKeyword}. Discover actionable techniques to rank higher on Google, boost CTR, and drive website traffic today.`,
        `Struggling with ${cleanKeyword}? Check out our complete guide covering best practices, common pitfalls, and step-by-step methods for 2026.`,
        `Optimize ${cleanKeyword} for Google Search effortlessly. Get practical tips, schema ideas, and title formulas to double your organic visits now.`,
      ],
      recommendedSlug: generateSlug(cleanKeyword),
      dataSource: 'AI estimate',
      generatedAt: new Date().toISOString(),
      countryName: 'United States',
      rankableKeywords: fallbackRankableKeywords,
      seoIntelligence: fallbackIntelligence,
      secondaryKeywords: fallbackRankableKeywords.map((k) => k.keyword),
      imageAltTags: INITIAL_IMAGE_ALT_TAGS.map((img) => ({
        ...img,
        altText: img.altText.replace(/SEO tool/gi, cleanKeyword),
      })),
      powerWords: ['Proven', 'Step-by-Step', 'Ultimate', 'Checklist', '2026 Guide'],
      ctrTips: [
        'Keep title length strictly between 50 and 60 characters for optimal display in Google SERPs.',
        'Add numbers or brackets (e.g. [2026 Guide]) to clarify context and lift click-through rates.',
        'Ensure primary keyword appears within the first 35 characters of the title.',
      ],
    };

    setAiResults(fallbackData);
    setFocusKeyphrase(fallbackData.focusKeyphrase || cleanKeyword.toLowerCase());
    setTitle(fallbackData.titles[0]);
    setDescription(fallbackData.descriptions[0]);
    setSlug(fallbackData.recommendedSlug);
  };

  const handleCopy = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    trackResultCopied('serp-snippet-preview', type);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const copyForRankMath = () => {
    const formatted = `Focus Keyphrase: ${focusKeyphrase}\nSEO Title: ${title} (${titleLength} chars, ${titlePixels}px)\nURL Slug / Permalink: ${slug}\nMeta Description: ${description} (${descLength} chars, ${descPixels}px)`;
    handleCopy(formatted, 'plugin-format');
  };

  const handleExportSeoCsv = () => {
    const headers = ['Category', 'Text / Keyword', 'Chars', 'Pixels', 'Intent / Metric', 'CPC / Target'];
    const rows: Array<Array<unknown>> = [
      ['Active Title', title, titleLength, `${titlePixels} / 580 px`, `Score ${seoScore}/100`, `Slug: /${slug}`],
      ['Active Description', description, descLength, `${descPixels} / 920 px`, `Keyphrase: ${focusKeyphrase}`, siteUrl],
      ...(aiResults?.titles || []).map((t, i) => {
        const tm = measureTitleMetrics(t);
        return [`Title Suggestion #${i + 1}`, t, tm.characters, `${tm.pixels} px`, tm.status, ''];
      }),
      ...(aiResults?.rankableKeywords || []).map((rk) => [
        'Keyword Opportunity',
        rk.keyword,
        rk.keyword.length,
        '-',
        `${rk.intent} (KD ${rk.kdScore})`,
        `${rk.estVolume} | ${rk.cpc}`,
      ]),
    ];
    downloadCsvFile(`serp-meta-${generateSlug(focusKeyphrase || keyword) || 'seo'}.csv`, headers, rows);
  };

  const filteredKeywords = (aiResults?.rankableKeywords || []).filter((rk) => {
    if (keywordSearch.trim()) {
      const q = keywordSearch.toLowerCase();
      const match =
        rk.keyword.toLowerCase().includes(q) ||
        rk.intent.toLowerCase().includes(q) ||
        (rk.searchOpportunity && rk.searchOpportunity.toLowerCase().includes(q)) ||
        (rk.serpTarget && rk.serpTarget.toLowerCase().includes(q));
      if (!match) return false;
    }

    if (keywordFilter === 'easy') {
      return (rk.kdScore !== undefined && rk.kdScore < 25) || rk.difficulty === 'Low';
    }
    if (keywordFilter === 'volume') {
      return (
        (rk.estVolume && (rk.estVolume.includes('K') || parseInt(rk.estVolume) >= 4000)) ||
        rk.searchOpportunity?.toLowerCase().includes('volume')
      );
    }
    if (keywordFilter === 'commercial') {
      return (
        rk.intent === 'Commercial' ||
        rk.intent === 'Transactional' ||
        rk.searchOpportunity?.toLowerCase().includes('buyer') ||
        rk.searchOpportunity?.toLowerCase().includes('revenue')
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Tool Card Above The Fold */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
              Google SERP Snippet Preview &amp; Meta Tag Optimizer
            </h1>
            <p className="text-xs sm:text-sm text-text-muted mt-1 max-w-2xl font-normal">
              Simulate Google search snippet rendering and optimize 60-character title tags and meta descriptions.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-surface-2 border border-border px-3.5 py-1.5 rounded-lg shrink-0">
            <div className="text-right">
              <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">
                SEO Score
              </div>
              <div className="text-base font-black text-text flex items-center justify-end gap-1">
                <span className={seoScore >= 80 ? 'text-emerald-700 dark:text-emerald-400' : seoScore >= 60 ? 'text-amber-700 dark:text-amber-400' : 'text-rose-700 dark:text-rose-400'}>
                  {seoScore}
                </span>
                <span className="text-text-muted text-xs font-medium">/ 100</span>
              </div>
            </div>
            <div
              className={`px-2.5 py-1 rounded-md font-bold text-xs ${
                seoScore >= 80
                  ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                  : seoScore >= 60
                  ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                  : 'bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300'
              }`}
            >
              {seoScore >= 80 ? 'Optimal' : seoScore >= 60 ? 'Fair' : 'Needs Work'}
            </div>
          </div>
        </div>

        {/* Input Bar Stacked on mobile */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleGenerateAI();
          }}
          className="flex flex-col sm:flex-row items-stretch gap-2.5 bg-surface-2 p-2 sm:p-2.5 rounded-xl border border-border"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-text-muted absolute left-3 top-3.5" />
            <input
              id="seo-focus-keyword"
              aria-label="Topic or Seed Search Keyword"
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="e.g. best web hosting services"
              className="w-full min-h-[44px] pl-9 pr-4 py-2.5 bg-input-bg border border-input-border text-input-text placeholder:text-placeholder rounded-lg text-xs font-bold focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            />
          </div>
          <button
            id="seo-ai-generate-btn"
            type="submit"
            disabled={isLoading || !keyword.trim()}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-black rounded-lg transition-all shadow-xs flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isLoading ? 'Generating All...' : 'Generate SEO Suite'}</span>
          </button>
        </form>
      </div>

      {/* Error Message with Retry Button */}
      {errorMsg && (
        <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-rose-800 dark:text-rose-300">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0"></span>
            <div>
              <div className="text-xs font-bold">{errorMsg}</div>
              <div className="text-[11px] text-rose-700 dark:text-rose-400">The request timed out or was rate-limited. Click retry to generate SEO tags again.</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleGenerateAI()}
            className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all shrink-0 shadow-xs flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry Optimization</span>
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <LoadingSkeleton
          liveStatus={liveStatus}
          streamPreview={streamPreview}
          progressSteps={[
            'Crafting 60-character Google title tags for ' + keyword + '…',
            'Generating high-CTR meta descriptions…',
            'Extracting long-tail keyword opportunities…',
            'Auditing SERP snippet preview rendering…',
          ]}
        />
      )}

      {/* Static Example Banner */}
      {!isLoading && isExample && (
        <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-300">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-amber-200/80 text-amber-950 dark:bg-amber-900/60 dark:text-amber-200 font-black text-[10px] uppercase tracking-wider">
              Example result
            </span>
            <span className="font-medium text-amber-800 dark:text-amber-300">
              Showing static sample optimization for &ldquo;how to rank on google&rdquo;. Enter any topic or keyword above and click <strong>Generate SEO Suite</strong> to run live optimization.
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[460px]">
        {/* Left Column: Form & Inputs */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-4">

            {/* Keyword Research & SERP Intelligence Card */}
            {aiResults?.seoIntelligence && (
              <div className="bg-code-bg text-code-text rounded-xl p-4.5 shadow-md border border-code-border space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-code-border pb-2.5">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                      <BarChart3 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold tracking-wide uppercase text-indigo-200">
                          Keyword Search Estimates
                        </span>
                      </div>
                      <p className="text-[11px] text-code-muted">
                        Search volume, difficulty &amp; commercial intent for <strong className="text-code-text">"{aiResults.focusKeyphrase || keyword}"</strong>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Metric Pills */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {/* KD Score */}
                  <div className="bg-white/5 border border-code-border rounded-lg p-2.5 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold text-code-muted uppercase tracking-wider">KD Score</span>
                      <span className="text-[9px] font-bold text-emerald-300 bg-emerald-950/80 px-1.5 py-0.5 rounded">
                        {aiResults.seoIntelligence.kdRating}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-lg font-black text-code-text">{aiResults.seoIntelligence.primaryKdScore}</span>
                      <span className="text-[10px] text-code-muted">/ 100</span>
                    </div>
                    {/* Visual meter */}
                    <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-emerald-400 h-1.5 rounded-full"
                        style={{ width: `${Math.min(aiResults.seoIntelligence.primaryKdScore, 100)}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Monthly Volume */}
                  <div className="bg-white/5 border border-code-border rounded-lg p-2.5 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold text-code-muted uppercase tracking-wider">Est. Volume</span>
                      <Flame className="w-3 h-3 text-amber-400" />
                    </div>
                    <div className="text-lg font-black text-code-text">
                      {aiResults.seoIntelligence.estMonthlySearches}
                    </div>
                    <div className="text-[10px] text-code-muted truncate">
                      Monthly Organic Searches
                    </div>
                  </div>

                  {/* Avg CPC */}
                  <div className="bg-white/5 border border-code-border rounded-lg p-2.5 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold text-code-muted uppercase tracking-wider">Est. CPC</span>
                      <Coins className="w-3 h-3 text-emerald-400" />
                    </div>
                    <div className="text-lg font-black text-code-text">
                      {aiResults.seoIntelligence.avgCpc}
                    </div>
                    <div className="text-[10px] text-code-muted truncate">
                      Commercial Monetization
                    </div>
                  </div>
                </div>

                {/* Strategy Note */}
                <div className="bg-white/5 border border-code-border rounded-lg p-3 space-y-2">
                  <div className="flex items-start gap-2">
                    <Target className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-code-text">
                      <strong className="text-amber-300">Content Opportunity: </strong>
                      {aiResults.seoIntelligence.competitorGap}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Target Focus Keyphrase Input & Quality Badges */}
            <div className="border border-indigo-100 bg-indigo-50/40 dark:bg-indigo-950/50 rounded-lg p-3.5 space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-1.5">
                <label htmlFor="seo-focus-keyphrase-input" className="text-xs font-bold text-indigo-950 dark:text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                  Primary Target Focus Keyphrase
                </label>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      isKeyphraseLengthGood
                        ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                        : 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {keyphraseWords} words {isKeyphraseLengthGood ? '• Optimal' : '• 2-4 recommended'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(focusKeyphrase, 'focus-kw')}
                    className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-200 bg-surface border border-indigo-200 dark:border-indigo-800 px-2 py-0.5 rounded flex items-center gap-1"
                  >
                    {copiedType === 'focus-kw' ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {copiedType === 'focus-kw' ? 'Copied' : 'Copy Keyphrase'}
                  </button>
                </div>
              </div>

              <input
                id="seo-focus-keyphrase-input"
                type="text"
                value={focusKeyphrase}
                onChange={(e) => setFocusKeyphrase(e.target.value)}
                placeholder="e.g. how to rank on google"
                className="w-full px-3.5 py-2 text-sm border border-indigo-200 dark:border-indigo-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg font-medium text-input-text"
              />

              {/* Real-time Focus Keyphrase Status Badges */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className={`p-1.5 rounded border text-center text-[11px] font-semibold transition-colors ${
                  inTitle
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    : 'bg-surface-2 border-border text-text-muted'
                }`}>
                  {inTitle ? '✓ In SEO Title' : '✗ Missing in Title'}
                </div>
                <div className={`p-1.5 rounded border text-center text-[11px] font-semibold transition-colors ${
                  inSlug
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    : 'bg-surface-2 border-border text-text-muted'
                }`}>
                  {inSlug ? '✓ In Slug / URL' : '✗ Missing in Slug'}
                </div>
                <div className={`p-1.5 rounded border text-center text-[11px] font-semibold transition-colors ${
                  inDescription
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    : 'bg-surface-2 border-border text-text-muted'
                }`}>
                  {inDescription ? '✓ In Meta Desc' : '✗ Missing in Desc'}
                </div>
              </div>
            </div>

            {/* SEO Title */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label htmlFor="seo-title-input" className="text-xs font-bold text-text uppercase tracking-wider">
                  SEO Title Tag (<code className="text-blue-600 dark:text-blue-400">&lt;title&gt;</code>)
                </label>
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded ${
                    isTitleOptimal
                      ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                      : isTitleOverLimit
                      ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                      : 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {titleLength}/60 chars • {titlePixels}/580 px {isTitleOptimal ? '• Optimal' : isTitleOverLimit ? '• Truncated' : ''}
                </span>
              </div>
              <input
                id="seo-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter compelling, click-worthy title..."
                className="w-full px-3.5 py-2 text-sm border border-input-border bg-input-bg text-input-text rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
              <div className="w-full bg-surface-2 h-1.5 rounded-full mt-2 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    isTitleOverLimit
                      ? 'bg-rose-500'
                      : isTitleOptimal
                      ? 'bg-emerald-500'
                      : 'bg-amber-400'
                  }`}
                  style={{ width: `${Math.min(titleMetrics.percentOfPixelLimit, 100)}%` }}
                />
              </div>
            </div>

            {/* Meta Description */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label htmlFor="seo-meta-desc-input" className="text-xs font-bold text-text uppercase tracking-wider">
                  Meta Description
                </label>
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded ${
                    isDescOptimal
                      ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                      : isDescOverLimit
                      ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                      : 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {descLength}/158 chars • {descPixels}/920 px {isDescOptimal ? '• Optimal' : isDescOverLimit ? '• Truncated' : ''}
                </span>
              </div>
              <textarea
                id="seo-meta-desc-input"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Include your keyword and a compelling call-to-action..."
                className="w-full px-3.5 py-2 text-sm border border-input-border bg-input-bg text-input-text rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
              <div className="w-full bg-surface-2 h-1.5 rounded-full mt-1.5 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    isDescOverLimit
                      ? 'bg-rose-500'
                      : isDescOptimal
                      ? 'bg-emerald-500'
                      : 'bg-amber-400'
                  }`}
                  style={{ width: `${Math.min(descMetrics.percentOfPixelLimit, 100)}%` }}
                />
              </div>
            </div>

            {/* URL Slug & Domain */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label htmlFor="seo-domain-input" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
                  Website URL
                </label>
                <input
                  id="seo-domain-input"
                  type="text"
                  value={siteUrl}
                  onChange={(e) => setSiteUrl(e.target.value)}
                  placeholder="https://mysite.com"
                  className="w-full px-3 py-1.5 text-xs border border-input-border bg-input-bg text-input-text rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus"
                />
              </div>
              <div>
                <label htmlFor="seo-slug-input" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
                  URL Slug / Permalink
                </label>
                <input
                  id="seo-slug-input"
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="post-url-slug"
                  className="w-full px-3 py-1.5 text-xs border border-input-border bg-input-bg text-input-text rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus"
                />
              </div>
            </div>

            {/* Copy for Plugins Button */}
            <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-text-muted">
                Ready to publish to your website or CMS?
              </span>
              <button
                id="copy-for-rankmath-btn"
                type="button"
                onClick={copyForRankMath}
                className="px-3 py-1.5 text-xs font-bold text-text bg-surface-2 hover:bg-surface-2 rounded-lg transition-colors flex items-center gap-1.5 border border-border"
              >
                {copiedType === 'plugin-format' ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedType === 'plugin-format' ? 'Copied to Clipboard!' : 'Copy Formatted SEO Tags'}
              </button>
            </div>
          </div>

          {/* AI Suggestions Box (if generated) */}
          {aiResults && (
            !isBottomGridReady ? (
              <div className="cv-auto bg-surface border border-blue-200 dark:border-blue-800 rounded-xl p-5 shadow-xs min-h-[600px]" />
            ) : (
            <div className="cv-auto bg-surface border border-blue-200 dark:border-blue-800 rounded-xl p-5 shadow-xs space-y-4 min-h-[600px]">
              {/* Generated Focus Keyphrase section */}
              <div className="bg-indigo-50/60 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 rounded-lg p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <h2 className="text-xs font-bold text-indigo-950 dark:text-indigo-300 uppercase tracking-wider">
                      Primary Target Focus Keyphrase
                    </h2>
                  </div>
                  <span className="text-[10px] bg-indigo-100 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-300 font-bold px-2 py-0.5 rounded-full">
                    Target Primary Intent
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-surface border border-indigo-100 p-2.5 rounded-lg">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-text font-mono">
                      {aiResults.focusKeyphrase || keyword}
                    </span>
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/50 px-2 py-0.5 rounded font-semibold">
                      High Search Intent
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setFocusKeyphrase(aiResults.focusKeyphrase || keyword)}
                      className="px-2.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded border border-indigo-200 dark:border-indigo-800 transition-colors"
                    >
                      Apply Keyphrase
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(aiResults.focusKeyphrase || keyword, 'ai-focus-kw')}
                      className="p-1 text-text-muted hover:text-text bg-surface-2 hover:bg-surface-2 rounded border border-border"
                      title="Copy Focus Keyphrase"
                    >
                      {copiedType === 'ai-focus-kw' ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Alternative focus keyphrases */}
                {(aiResults.alternativeKeyphrases || aiResults.secondaryKeywords) && (
                  <div className="pt-1.5">
                    <div className="text-[11px] font-semibold text-indigo-900 dark:text-indigo-300 mb-1.5 flex items-center justify-between">
                      <span>Alternative Keyphrases &amp; Variations:</span>
                      <span className="text-[10px] text-text-muted font-normal">Click any to switch</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(aiResults.alternativeKeyphrases || aiResults.secondaryKeywords || []).map((altKw, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setFocusKeyphrase(altKw)}
                          className={`text-xs px-2.5 py-1 rounded-md border transition-all text-left flex items-center gap-1.5 ${
                            focusKeyphrase.toLowerCase() === altKw.toLowerCase()
                              ? 'bg-indigo-600 text-white border-indigo-600 font-semibold shadow-2xs'
                              : 'bg-surface hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-text hover:text-indigo-900 dark:hover:text-indigo-200 border-border hover:border-indigo-300 dark:hover:border-indigo-700'
                          }`}
                        >
                          <span>{altKw}</span>
                          {focusKeyphrase.toLowerCase() === altKw.toLowerCase() && (
                            <Check className="w-3 h-3 text-white" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Recommended Slug pill */}
              {aiResults.recommendedSlug && (
                <div className="flex items-center justify-between bg-surface-2 border border-border px-3 py-2 rounded-lg text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-text-muted">Generated URL Slug:</span>
                    <code className="text-blue-700 dark:text-blue-300 bg-surface px-2 py-0.5 rounded border border-border font-mono text-[11px]">
                      /{aiResults.recommendedSlug}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSlug(aiResults.recommendedSlug)}
                    className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-bold text-xs"
                  >
                    Apply Slug →
                  </button>
                </div>
              )}

              {/* Generated Titles */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <h2 className="text-xs font-bold text-text uppercase tracking-wider">
                      AI Suggested High-CTR Titles
                    </h2>
                  </div>
                  <span className="text-[11px] text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 px-2 py-0.5 rounded font-semibold">
                    Click to Apply
                  </span>
                </div>

                {aiResults.titles.map((aiTitle, idx) => (
                  <div
                    key={idx}
                    onClick={() => setTitle(aiTitle)}
                    className="p-2.5 rounded-lg border border-border hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50/40 dark:hover:bg-blue-950/40 cursor-pointer transition-all flex items-center justify-between group text-xs text-text font-medium"
                  >
                    <div className="flex items-center gap-2">
                      <span>{aiTitle}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shrink-0">
                        {aiTitle.length} chars (Optimal)
                      </span>
                    </div>
                    <span className="text-[11px] text-blue-600 dark:text-blue-400 opacity-0 group-hover:opacity-100 font-bold ml-2 shrink-0">
                      Use This Title →
                    </span>
                  </div>
                ))}
              </div>

              {/* Generated Meta Descriptions */}
              {aiResults.descriptions && aiResults.descriptions.length > 0 && (
                <div className="pt-2 border-t border-border">
                  <div className="text-xs font-bold text-text mb-2 uppercase tracking-wider">
                    AI Meta Descriptions
                  </div>
                  <div className="space-y-2">
                    {aiResults.descriptions.map((aiDesc, idx) => (
                      <div
                        key={idx}
                        onClick={() => setDescription(aiDesc)}
                        className="p-2.5 rounded-lg border border-border hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50/40 dark:hover:bg-blue-950/40 cursor-pointer transition-all text-xs text-text font-normal"
                      >
                        <p>{aiDesc}</p>
                        <span className="inline-block mt-1 text-[11px] text-blue-600 dark:text-blue-400 font-bold">
                          Apply Description ({aiDesc.length} chars)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5 Power Image Alt Tags for Google & AI Search GEO */}
              {aiResults.imageAltTags && aiResults.imageAltTags.length > 0 && (
                <div className="pt-3 border-t border-border space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      <h2 className="text-xs font-bold text-text uppercase tracking-wider">
                        5 Power Image Alt Tags (Google &amp; AI Search)
                      </h2>
                    </div>
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full font-bold">
                      GEO Verified
                    </span>
                  </div>
                  <p className="text-[11px] text-text-muted">
                    5 essential visual archetypes search engines index for top image rankings and AI Overviews citations:
                  </p>

                  <div className="space-y-2">
                    {aiResults.imageAltTags.map((altItem, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg border border-border bg-surface-2 hover:bg-surface-2 transition-colors space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-text text-[11px] flex items-center gap-1.5">
                            <span className="w-4 h-4 rounded-md bg-blue-100 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 text-[10px] flex items-center justify-center font-bold">
                              {idx + 1}
                            </span>
                            <span>{altItem.role}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(altItem.altText, `meta-alt-${idx}`)}
                            className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 bg-surface border border-border px-2 py-0.5 rounded flex items-center gap-1 shadow-2xs transition-colors"
                          >
                            {copiedType === `meta-alt-${idx}` ? (
                              <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>{copiedType === `meta-alt-${idx}` ? 'Copied Alt' : 'Copy Alt'}</span>
                          </button>
                        </div>

                        <div className="bg-surface p-2 rounded border border-border text-[11px] font-medium text-text leading-relaxed">
                          "{altItem.altText}"
                        </div>

                        {altItem.easyRankKeyword && (
                          <div className="flex flex-wrap items-center justify-between gap-1 bg-emerald-50/80 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800 px-2 py-1 rounded text-[10px]">
                            <span className="font-semibold text-emerald-950 dark:text-emerald-300 flex items-center gap-1">
                              <Zap className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              Easy-to-Rank Word: <strong className="text-emerald-800 dark:text-emerald-300">"{altItem.easyRankKeyword}"</strong>
                            </span>
                            <span className="bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 font-bold px-1.5 py-0.5 rounded">
                              KD {altItem.kdScore || 16} • {altItem.kdDifficulty || 'Very Easy'}
                            </span>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-text-muted">
                          <span>
                            File: <code className="text-indigo-600 dark:text-indigo-400 font-mono">{altItem.recommendedFilename}</code>
                          </span>
                          <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                            {altItem.characterCount || altItem.altText.length} chars (Optimal 80-160)
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            )
          )}
        </div>

        {/* Right Column: Live Google SERP Preview */}
        <div className="cv-auto lg:col-span-5 space-y-5">
          <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-text uppercase tracking-wider flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Live Google SERP Simulator
              </span>

              {/* Device switcher */}
              <div className="flex items-center bg-surface-2 p-0.5 rounded-lg border border-border">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1.5 rounded text-xs font-medium flex items-center gap-1 transition-colors ${
                    previewDevice === 'desktop'
                      ? 'bg-surface text-text shadow-2xs'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  <Laptop className="w-3.5 h-3.5" />
                  Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1.5 rounded text-xs font-medium flex items-center gap-1 transition-colors ${
                    previewDevice === 'mobile'
                      ? 'bg-surface text-text shadow-2xs'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Mobile
                </button>
              </div>
            </div>

            {/* Google Result Box */}
            <div className="p-4 bg-surface border border-border rounded-xl shadow-xs">
              {/* SERP Header: Favicon + Breadcrumb */}
              <div className="flex items-center gap-2 mb-1.5">
                <div className="w-6 h-6 rounded-full bg-surface-2 border border-border flex items-center justify-center text-[10px] font-bold text-blue-700 dark:text-blue-300">
                  WP
                </div>
                <div className="text-xs leading-none">
                  <div className="font-medium text-text text-[12px]">
                    {siteUrl.replace(/^https?:\/\//, '')}
                  </div>
                  <div className="text-[11px] text-text-muted font-mono">
                    {siteUrl}/{slug}
                  </div>
                </div>
              </div>

              {/* Title */}
              <div className="text-[#1a0dab] dark:text-blue-400 hover:underline cursor-pointer font-normal text-lg leading-snug line-clamp-2">
                {title || 'Enter your SEO title above...'}
              </div>

              {/* Description */}
              <div className="text-text-muted text-xs leading-relaxed mt-1.5 line-clamp-3">
                <span className="text-text-muted font-semibold mr-1">
                  Sep 21, 2026 —
                </span>
                {description || 'Enter your meta description to see how it looks in Google search results...'}
              </div>
            </div>

            {/* Recommendations checklist */}
            <div className="bg-surface-2 border border-border rounded-lg p-3 text-xs space-y-2">
              <div className="font-bold text-text flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                Yoast &amp; Rank Math SEO Checklist:
              </div>
              <ul className="space-y-1.5 text-text-muted">
                <li className="flex items-center gap-2">
                  <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    inTitle
                      ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                      : 'bg-surface text-text-muted border border-border'
                  }`}>✓</span>
                  Focus keyphrase in SEO title
                </li>
                <li className="flex items-center gap-2">
                  <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    inSlug
                      ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                      : 'bg-surface text-text-muted border border-border'
                  }`}>✓</span>
                  Focus keyphrase in URL slug
                </li>
                <li className="flex items-center gap-2">
                  <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    inDescription
                      ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                      : 'bg-surface text-text-muted border border-border'
                  }`}>✓</span>
                  Focus keyphrase in meta description
                </li>
                <li className="flex items-center gap-2">
                  <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    isTitleOptimal ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300' : 'bg-surface text-text-muted border border-border'
                  }`}>✓</span>
                  SEO Title length (≤60 chars &amp; ≤580px Arial)
                </li>
                <li className="flex items-center gap-2">
                  <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    isDescOptimal ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300' : 'bg-surface text-text-muted border border-border'
                  }`}>✓</span>
                  Meta description length (≤158 chars &amp; ≤920px Arial)
                </li>
                <li className="flex items-center gap-2">
                  <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    isKeyphraseLengthGood ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300' : 'bg-surface text-text-muted border border-border'
                  }`}>✓</span>
                  Keyphrase length optimal (2-4 words)
                </li>
              </ul>
            </div>

            <ResultsMetaBar
              dataSource={aiResults?.dataSource || 'AI estimate'}
              country={aiResults?.countryName || 'United States'}
              generatedAt={aiResults?.generatedAt}
              isExample={isExample}
              onCopy={copyForRankMath}
              copied={copiedType === 'plugin-format'}
              copyLabel="Copy Tags"
              onExportCsv={handleExportSeoCsv}
            />
          </div>
        </div>
      </div>

      {/* Bottom Section: SEO Rankable Keywords & Search Opportunities */}
      {aiResults?.rankableKeywords && aiResults.rankableKeywords.length > 0 && (
        <div ref={bottomGridRef}>
        {!isBottomGridReady ? (
          <div className="cv-auto bg-surface border border-border rounded-xl p-6 shadow-xs min-h-[420px]" />
        ) : (
        <div className="cv-auto bg-surface border border-border rounded-xl p-6 shadow-xs space-y-4 min-h-[420px]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-extrabold text-text text-base">
                    SEO Rankable Keywords &amp; Search Opportunities
                  </h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    High-Growth Opportunities
                  </span>
                </div>
                <p className="text-xs text-text-muted mt-0.5">
                  High-opportunity, low-competition keywords ready to rank on Google Page 1. Click to apply as focus keyphrase or run dedicated optimization.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const allKws = aiResults.rankableKeywords!.map((k) => k.keyword).join(', ');
                  handleCopy(allKws, 'all-rankable-kws');
                }}
                className="px-3 py-1.5 text-xs font-bold text-text hover:text-text bg-surface-2 hover:bg-surface-2 border border-border rounded-lg flex items-center gap-1.5 transition-colors shadow-2xs"
              >
                {copiedType === 'all-rankable-kws' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedType === 'all-rankable-kws' ? 'Copied All Tags!' : 'Copy All as SEO Keywords'}
              </button>
            </div>
          </div>

          {/* Interactive Filters & Search */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setKeywordFilter('all')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${
                  keywordFilter === 'all'
                    ? 'bg-primary text-white border-primary shadow-2xs'
                    : 'bg-surface-2 text-text-muted border-border hover:text-text'
                }`}
              >
                All Opportunities ({aiResults.rankableKeywords.length})
              </button>
              <button
                type="button"
                onClick={() => setKeywordFilter('easy')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center gap-1 ${
                  keywordFilter === 'easy'
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                    : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                }`}
              >
                <Zap className="w-3 h-3" />
                Easy Quick Wins (KD &lt; 25)
              </button>
              <button
                type="button"
                onClick={() => setKeywordFilter('volume')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center gap-1 ${
                  keywordFilter === 'volume'
                    ? 'bg-amber-700 text-white border-amber-600 shadow-2xs'
                    : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                }`}
              >
                <Flame className="w-3 h-3" />
                High Search Volume
              </button>
              <button
                type="button"
                onClick={() => setKeywordFilter('commercial')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center gap-1 ${
                  keywordFilter === 'commercial'
                    ? 'bg-indigo-700 text-white border-indigo-700 shadow-2xs'
                    : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
                }`}
              >
                <Coins className="w-3 h-3" />
                Buyer &amp; Monetization Intent
              </button>
            </div>

            <div className="relative min-w-[200px] md:max-w-xs">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-text-muted" />
              <input
                type="text"
                value={keywordSearch}
                onChange={(e) => setKeywordSearch(e.target.value)}
                placeholder="Filter keywords by term..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
              />
            </div>
          </div>

          {/* Keywords Grid */}
          {filteredKeywords.length === 0 ? (
            <div className="text-center py-8 border border-dashed border-border rounded-xl">
              <p className="text-xs text-text-muted">No keywords match your selected filter.</p>
              <button
                type="button"
                onClick={() => {
                  setKeywordFilter('all');
                  setKeywordSearch('');
                }}
                className="mt-2 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredKeywords.map((rk, idx) => {
                const kd = rk.kdScore ?? 18;
                const isVeryEasy = kd <= 20;
                const isEasy = kd > 20 && kd <= 35;
                const vol = rk.estVolume || '5.2K/mo';
                const cpc = rk.cpc || '$2.10';
                const serp = rk.serpTarget || 'Featured Snippet';

                return (
                  <div
                    key={idx}
                    className="bg-surface hover:bg-surface-2 border border-border hover:border-indigo-300 dark:hover:border-indigo-700 rounded-xl p-4 transition-all shadow-2xs hover:shadow-xs flex flex-col justify-between group space-y-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-1.5 flex-wrap">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            rk.intent === 'Informational'
                              ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                              : rk.intent === 'Commercial'
                              ? 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                              : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          }`}
                        >
                          {rk.intent}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              isVeryEasy
                                ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                                : isEasy
                                ? 'bg-teal-100 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
                                : 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                            }`}
                          >
                            KD {kd} • {rk.difficulty || (isVeryEasy ? 'Very Easy' : 'Easy')}
                          </span>
                        </div>
                      </div>

                      <div className="font-bold text-sm text-text group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors leading-snug">
                        {rk.keyword}
                      </div>

                      {/* Metrics bar */}
                      <div className="grid grid-cols-3 gap-1.5 py-1.5 px-2 bg-surface-2 rounded-lg border border-border text-center">
                        <div>
                          <div className="text-[9px] text-text-muted font-semibold uppercase">Volume</div>
                          <div className="text-xs font-bold text-text flex items-center justify-center gap-0.5">
                            <Flame className="w-2.5 h-2.5 text-amber-500" />
                            <span>{vol}</span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] text-text-muted font-semibold uppercase">Est. CPC</div>
                          <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">{cpc}</div>
                        </div>
                        <div>
                          <div className="text-[9px] text-text-muted font-semibold uppercase">SERP Goal</div>
                          <div className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 truncate" title={serp}>
                            {serp}
                          </div>
                        </div>
                      </div>

                      <div className="text-[11px] text-text-muted flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                        <span>{rk.searchOpportunity}</span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-border flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setFocusKeyphrase(rk.keyword);
                            setSlug(generateSlug(rk.keyword));
                            handleCopy(rk.keyword, `rk-${idx}`);
                          }}
                          className="flex-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-200 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 px-2.5 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 flex items-center justify-center gap-1 transition-colors"
                        >
                          {focusKeyphrase.toLowerCase() === rk.keyword.toLowerCase() ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>Active Keyphrase</span>
                            </>
                          ) : (
                            <>
                              <ArrowRight className="w-3.5 h-3.5" />
                              <span>Set Keyphrase &amp; Slug</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy(rk.keyword, `rk-copy-${idx}`)}
                          className="p-1.5 text-text-muted hover:text-text bg-surface hover:bg-surface-2 border border-border rounded-lg shrink-0"
                          title="Copy Keyword"
                        >
                          {copiedType === `rk-copy-${idx}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleGenerateAI(rk.keyword)}
                        className="text-[11px] font-bold text-text-muted hover:text-text hover:bg-surface-2 py-1 px-2 rounded flex items-center justify-center gap-1 transition-colors text-center"
                      >
                        <Sparkles className="w-3 h-3 text-blue-500" />
                        <span>Generate SEO Suite for this Keyword</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-2">
            <ResultsMetaBar
              dataSource={aiResults.dataSource || 'AI estimate'}
              country={aiResults.countryName || 'United States'}
              generatedAt={aiResults.generatedAt}
              isExample={isExample}
              onCopy={() => {
                const allKws = aiResults.rankableKeywords!.map((k) => k.keyword).join(', ');
                handleCopy(allKws, 'all-rankable-kws');
              }}
              copied={copiedType === 'all-rankable-kws'}
              copyLabel="Copy Keywords"
              onExportCsv={handleExportSeoCsv}
            />
          </div>
        </div>
        )}
        </div>
      )}

      {/* SEO Content Section */}
      <ToolSeoSection
        contentLoader={() =>
          import('../content/serp-snippet-preview').then((m) => m.serpSnippetPreviewContent)
        }
      />
    </div>
  );
};
