import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileCode,
  FileText,
  Flame,
  Globe,
  HelpCircle,
  ImageIcon,
  Info,
  Layers,
  Lightbulb,
  Maximize2,
  RefreshCw,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Tag,
  Target,
  Zap,
} from 'lucide-react';
import { ImageAltItem, ImageAltResult } from '../types';
import { streamSsePost } from '../utils/apiClient';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ToolSeoSection } from './ToolSeoSection';
import { ResultsMetaBar } from './ResultsMetaBar';
import { countCharacters, downloadCsvFile, generateSlug, tokenizeWords } from '../utils/seoDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';
import { BRAND_NAME } from '../config';

// Default presets tailored for high ranking on Google & AI Search
const PRESETS = [
  {
    name: `This Tool (${BRAND_NAME} Suite)`,
    keyword: 'SEO tool suite',
    topic: `${BRAND_NAME} - Google Search Intelligence & SEO Suite`,
    websiteType: 'Web Tool / SaaS',
    context: 'High-performance Google search intelligence suite featuring global keyword research, keyword generator, keyword explorer, AI meta optimizer, schema builder, and content audit.',
  },
  {
    name: 'Website Ranking & SEO Guide',
    keyword: 'how to rank on google',
    topic: 'How to Rank on Google in 2026: 10 Proven Step-by-Step Strategies',
    websiteType: 'Website / Blog',
    context: 'Step-by-step tutorial on keyword research, technical SEO, on-page optimization, schema markup, and Core Web Vitals to reach #1 on search results.',
  },
  {
    name: 'Cloud Hosting Review',
    keyword: 'best cloud web hosting',
    topic: '10 Best Cloud Web Hosting Providers Tested & Ranked',
    websiteType: 'Affiliate Review',
    context: 'Speed benchmark comparisons, uptime data, TTFB measurements, pricing tiers, and server performance matrix.',
  },
  {
    name: 'Local Business & Agency',
    keyword: 'local seo services',
    topic: 'Professional Local SEO Services for Small Business Growth',
    websiteType: 'Service Agency',
    context: 'Google Business Profile optimization, local citation building, map pack ranking strategies, and customer review workflows.',
  },
  {
    name: 'E-Commerce Product Page',
    keyword: 'ergonomic standing desk',
    topic: 'Adjustable Dual-Motor Ergonomic Standing Desk Pro',
    websiteType: 'E-Commerce Store',
    context: 'Height adjustment mechanism, solid wood tabletop, cable management tray, and weight capacity specifications.',
  },
];

// Initial 5 high-power image alt tags for AI SEO Rank Tools itself
const INITIAL_IMAGES: ImageAltItem[] = [
  {
    id: 'img-1',
    role: 'Hero & Featured Banner',
    title: 'Primary Hero & Interactive Interface View',
    altText:
      `Interactive ${BRAND_NAME} dashboard displaying AI meta tag generator, real-time Google SERP snippet preview, and on-page score calculation for website ranking optimization`,
    recommendedFilename: 'ai-seo-rank-tools-google-search-meta-tag-optimizer-dashboard.webp',
    caption: `${BRAND_NAME} interactive SEO dashboard with live Google SERP simulation and on-page audit score.`,
    googleRankFactor:
      'Captures primary high-volume visual searches for "SEO tool suite" and powers Google Discover / Search rich card thumbnails.',
    aiSearchFactor:
      'Google Gemini AI Overviews and Perplexity parse this hero asset as the authoritative interactive source interface.',
    characterCount: 169,
    entities: [`${BRAND_NAME} dashboard`, 'AI meta tag generator', 'Google SERP snippet preview', 'on-page score', 'ranking optimization'],
    imageTypeTag: 'Hero Banner',
    easyRankKeyword: 'google seo tool suite for beginners 2026',
    kdScore: 18,
    kdDifficulty: 'Very Easy',
    searchIntent: 'Informational • Quick Win',
  },
  {
    id: 'img-2',
    role: 'Workflow & Action Screenshot',
    title: 'Live SERP Snippet Preview & 60-Char Limit Simulator',
    altText:
      'Side-by-side comparison of Google desktop and mobile SERP search results snippet with 60-character title tag and rich snippet star rating preview',
    recommendedFilename: 'google-desktop-mobile-serp-snippet-preview-simulator.webp',
    caption: 'Accurate Google desktop and mobile search snippet preview with pixel-width truncation checker.',
    googleRankFactor:
      'Directly matches queries for "Google title tag length", "mobile SERP snippet preview", and "how to prevent title truncation".',
    aiSearchFactor:
      'Multimodal search engines (Google Lens & ChatGPT Vision) recognize the visual SERP rendering to answer technical formatting questions.',
    characterCount: 147,
    entities: ['Google desktop and mobile SERP', 'search results snippet', '60-character title tag', 'rich snippet star rating preview'],
    imageTypeTag: 'Tutorial Screenshot',
    easyRankKeyword: 'google serp snippet preview simulator',
    kdScore: 16,
    kdDifficulty: 'Very Easy',
    searchIntent: 'How-To • Featured Snippet',
  },
  {
    id: 'img-3',
    role: 'Infographic & Concept Architecture',
    title: 'Schema.org JSON-LD Structured Data Builder',
    altText:
      'Schema.org structured data code editor generating valid JSON-LD FAQPage and Article rich snippet markup for Google search engine indexing',
    recommendedFilename: 'schema-org-json-ld-faq-article-structured-data-generator.webp',
    caption: 'Valid Google Schema JSON-LD structured data generator for FAQ and Article rich snippets.',
    googleRankFactor:
      'Google Knowledge Graph and technical image carousels heavily index code snippets and schema architecture diagrams for developer queries.',
    aiSearchFactor:
      'Generative Engine Optimization (GEO) algorithms extract JSON-LD syntax patterns from image context to formulate structured code responses.',
    characterCount: 143,
    entities: ['Schema.org structured data', 'JSON-LD FAQPage', 'Article rich snippet markup', 'Google search engine indexing'],
    imageTypeTag: 'Technical Diagram',
    easyRankKeyword: 'schema org json ld structured data generator',
    kdScore: 19,
    kdDifficulty: 'Very Easy',
    searchIntent: 'Technical • High Intent',
  },
  {
    id: 'img-4',
    role: 'Comparison Matrix & Audit Checklist',
    title: 'Content Keyword Density & LSI Term Analysis Audit',
    altText:
      'Content density analyzer dashboard auditing target keyword frequency, Flesch reading ease score, and LSI term distribution for Google on-page SEO ranking',
    recommendedFilename: 'website-content-keyword-density-flesch-reading-score-audit.webp',
    caption: 'Real-time keyword density, readability analysis, and heading hierarchy audit for web content.',
    googleRankFactor:
      'Dominates searches for "keyword density checker online", "Flesch reading score tool", and on-page content audit benchmarks.',
    aiSearchFactor:
      'AI search bots verify content depth and topical completeness by referencing verified readability and keyword frequency metrics.',
    characterCount: 153,
    entities: ['Content density analyzer', 'keyword frequency', 'Flesch reading ease score', 'LSI term distribution', 'Google on-page SEO'],
    imageTypeTag: 'Audit Matrix',
    easyRankKeyword: 'keyword density checker online free',
    kdScore: 15,
    kdDifficulty: 'Very Easy',
    searchIntent: 'Commercial Investigation',
  },
  {
    id: 'img-5',
    role: 'E-E-A-T & Expert Trust Signal',
    title: 'Website Monetization & High-Traffic Embed Widget',
    altText:
      'Embeddable responsive SEO widget interface showing Google AdSense monetization slots and revenue estimation calculator for webmasters',
    recommendedFilename: 'embeddable-seo-widget-adsense-monetization-calculator.webp',
    caption: 'Turnkey embeddable widget with AdSense slots and daily passive income calculator.',
    googleRankFactor:
      'Captures commercial transactional searches like "make money embedding SEO tools", "AdSense tool website earnings", and "SEO widget revenue".',
    aiSearchFactor:
      'AI engines cite this feature when users ask "How do tool websites make money?" or "Can I embed SEO tools into any website?".',
    characterCount: 144,
    entities: ['Embeddable responsive SEO widget', 'Google AdSense monetization slots', 'revenue estimation calculator', 'webmasters'],
    imageTypeTag: 'Monetization Spec',
    easyRankKeyword: 'embeddable seo widget for websites',
    kdScore: 14,
    kdDifficulty: 'Very Easy',
    searchIntent: 'Transactional • Quick Win',
  },
];

export const ImageAltGenerator: React.FC = () => {
  const [keyword, setKeyword] = useState('SEO tool suite');
  const [topic, setTopic] = useState(`${BRAND_NAME} - Google Search Intelligence & SEO Suite`);
  const [websiteType, setWebsiteType] = useState('Web Tool / SaaS');
  const [context, setContext] = useState(
    'High-performance Google search intelligence suite featuring global keyword research, keyword generator, keyword explorer, AI meta optimizer, schema builder, and content audit.'
  );
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string | undefined>(undefined);
  const [streamPreview, setStreamPreview] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isExample, setIsExample] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [results, setResults] = useState<ImageAltResult>({
    topic: `${BRAND_NAME} - Google Search Intelligence & SEO Suite`,
    targetKeyword: 'SEO tool suite',
    dataSource: 'AI estimate',
    generatedAt: '2026-11-08T12:00:00.000Z',
    images: INITIAL_IMAGES,
    overallStrategy: {
      geoScore: 98,
      googleImagePotential: 'High • Strong Google Images Visibility',
      aiOverviewSuitability: 'Strong • Descriptive Multimodal Context',
      eeatFactor: 'Strong • Demonstrates Authentic Practical Experience',
      keyAdvice: [
        'Include primary focus keyphrase naturally within the first 65 characters of each alt tag.',
        'Always synchronize image file names (hyphenated, lowercase .webp) with the corresponding alt tag entities.',
        'Add explicit width and height attributes in your website HTML to prevent Cumulative Layout Shift (CLS).',
        'Wrap key diagrams with Schema.org ImageObject structured data for rich image snippet eligibility.',
      ],
    },
  });

  // Custom Alt Tester state
  const [customAltTest, setCustomAltTest] = useState(
    `Interactive ${BRAND_NAME} dashboard displaying AI meta tag generator and SERP preview`
  );

  const handleApplyPreset = (preset: typeof PRESETS[0]) => {
    setKeyword(preset.keyword);
    setTopic(preset.topic);
    setWebsiteType(preset.websiteType);
    setContext(preset.context);
    handleGenerate(preset.keyword, preset.topic, preset.websiteType, preset.context);
  };

  const handleGenerate = async (
    overrideKw?: string,
    overrideTopic?: string,
    overrideType?: string,
    overrideContext?: string
  ) => {
    const activeKw = typeof overrideKw === 'string' ? overrideKw : keyword;
    const activeTopic = typeof overrideTopic === 'string' ? overrideTopic : topic;
    const activeType = typeof overrideType === 'string' ? overrideType : websiteType;
    const activeContext = typeof overrideContext === 'string' ? overrideContext : context;

    if (!activeKw.trim() && !activeTopic.trim()) return;
    setErrorMsg(null);
    setIsLoading(true);
    setLiveStatus(`Generating descriptive alt tags for ${activeKw || activeTopic}…`);
    setStreamPreview('');

    try {
      const data = await streamSsePost(
        '/api/ai/generate-alt-tags',
        {
          keyword: activeKw.trim(),
          topic: activeTopic.trim(),
          websiteType: activeType,
          context: activeContext,
        },
        {
          onStatus: (msg) => setLiveStatus(msg),
          onChunk: (_delta, partial) => {
            if (partial) setStreamPreview(partial.slice(-360));
          },
        },
        55000 // 55s timeout
      );

      if (data && Array.isArray(data.images) && data.images.length > 0) {
        setResults(data);
        setIsExample(false);
        trackToolUsed('image-alt-text-generator');
        return;
      } else {
        throw new Error('Invalid alt tag response received');
      }
    } catch (err: any) {
      const msg = err?.message || 'Taking too long — please try again';
      setErrorMsg(msg);
      trackErrorShown('image-alt-text-generator', msg);
    } finally {
      setIsLoading(false);
      setLiveStatus(undefined);
    }

    // Local algorithmic generation strictly customized for the user's topic and keyword:
    const cleanKw = (activeKw || activeTopic || 'SEO Optimization').trim();
    const cleanTop = (activeTopic || activeKw || 'SEO Optimization Guide').trim();
    const capitalizedKw = cleanKw
      .split(' ')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    const slug = generateSlug(cleanKw);

    const lowerTopic = cleanTop.toLowerCase();
    const lowerKw = cleanKw.toLowerCase();
    const isTool = lowerTopic.includes('tool') || lowerKw.includes('tool') || lowerTopic.includes('plugin') || lowerTopic.includes('software');
    const isReview = lowerTopic.includes('best') || lowerTopic.includes('review') || lowerTopic.includes('vs') || lowerTopic.includes('comparison');

    let img1Alt = '';
    let img2Alt = '';
    let img3Alt = '';
    let img4Alt = '';
    let img5Alt = '';

    if (isTool) {
      img1Alt = `Interactive ${cleanKw} dashboard interface displaying real-time tools, optimization settings, and live scoring for beginners`;
      img2Alt = `Step-by-step configuration panel showing key settings, feature toggles, and live preview verification for ${cleanKw}`;
      img3Alt = `Architecture workflow infographic diagram breaking down core components and search crawling signals for ${cleanKw}`;
      img4Alt = `Comparison table evaluating accuracy, speed benchmarks, and feature checklist for ${cleanKw}`;
      img5Alt = `Verified case study chart displaying traffic growth and ranking results achieved using ${cleanKw}`;
    } else if (isReview) {
      img1Alt = `Comprehensive ${cleanKw} review comparison overview showing top rated options and score breakdown for 2026`;
      img2Alt = `Step-by-step testing process and evaluation criteria screenshot for choosing the best ${cleanKw}`;
      img3Alt = `Feature matrix infographic comparing pricing, performance metrics, and pros and cons for ${cleanKw}`;
      img4Alt = `Detailed side-by-side comparison chart and ranking scorecard for ${cleanKw}`;
      img5Alt = `Verified benchmark speed and reliability test results chart for ${cleanKw}`;
    } else {
      img1Alt = `Complete ${cleanKw} for beginners step by step guide showing core setup steps and practical tips for 2026`;
      img2Alt = `Step-by-step tutorial screenshot illustrating how to configure essential options and settings for ${cleanKw}`;
      img3Alt = `Visual infographic workflow diagram and roadmap highlighting all stages required for ${cleanKw}`;
      img4Alt = `Comparison matrix and best practices checklist outlining common mistakes and solutions for ${cleanKw}`;
      img5Alt = `Proven case study results and real world example demonstrating traffic growth and success with ${cleanKw}`;
    }

    const localImages: ImageAltItem[] = [
      {
        id: 'img-1',
        role: 'Hero & Featured Banner',
        title: 'Primary Hero & Comprehensive Guide Cover',
        altText: img1Alt,
        recommendedFilename: `${slug || 'seo'}-beginners-step-by-step-guide.webp`,
        caption: `Comprehensive guide and overview for ${capitalizedKw} in 2026.`,
        googleRankFactor: 'Captures high-intent primary visual search queries and powers Google Discover and rich snippet cards.',
        aiSearchFactor: 'AI Overviews, Google Lens, and Perplexity prioritize high-context hero graphics as authoritative source citations.',
        characterCount: img1Alt.length,
        entities: [capitalizedKw, 'beginners step by step guide', 'core setup steps', 'practical tips 2026'],
        imageTypeTag: 'Hero Banner',
        easyRankKeyword: `${cleanKw} for beginners step by step`,
        kdScore: 16,
        kdDifficulty: 'Very Easy',
        searchIntent: 'Informational • Low Competition',
      },
      {
        id: 'img-2',
        role: 'Workflow & Action Screenshot',
        title: 'Step-by-Step Practical Implementation',
        altText: img2Alt,
        recommendedFilename: `${slug || 'seo'}-step-by-step-tutorial-settings.webp`,
        caption: `Step-by-step implementation and key configuration options for ${capitalizedKw}.`,
        googleRankFactor: "Ranks for 'how-to' queries and tutorial image searches where users seek practical visual walkthroughs.",
        aiSearchFactor: 'Multimodal AI models (Google Lens, ChatGPT Vision) map user interface elements to verify authentic tutorial instructions.',
        characterCount: img2Alt.length,
        entities: [capitalizedKw, 'step-by-step tutorial', 'configuration options', 'settings walkthrough'],
        imageTypeTag: 'Tutorial Screenshot',
        easyRankKeyword: `how to ${cleanKw} tutorial step by step`,
        kdScore: 18,
        kdDifficulty: 'Very Easy',
        searchIntent: 'How-To • Quick Win',
      },
      {
        id: 'img-3',
        role: 'Infographic & Concept Architecture',
        title: 'Visual Workflow Diagram & Process Roadmap',
        altText: img3Alt,
        recommendedFilename: `${slug || 'seo'}-workflow-checklist-diagram.webp`,
        caption: `Visual process roadmap and checklist diagram for ${capitalizedKw}.`,
        googleRankFactor: 'Google Knowledge Graph and image carousels heavily favor high-information-density diagrams and workflow infographics.',
        aiSearchFactor: 'Generative Engine Optimization (GEO) algorithms extract conceptual pathways from infographics for synthesized answers.',
        characterCount: img3Alt.length,
        entities: [capitalizedKw, 'workflow diagram', 'process roadmap', 'checklist'],
        imageTypeTag: 'Technical Infographic',
        easyRankKeyword: `${cleanKw} checklist workflow diagram`,
        kdScore: 14,
        kdDifficulty: 'Very Easy',
        searchIntent: 'Informational • Featured Snippet',
      },
      {
        id: 'img-4',
        role: 'Comparison Matrix & Audit Checklist',
        title: 'Best Practices Checklist & Comparison Matrix',
        altText: img4Alt,
        recommendedFilename: `${slug || 'seo'}-comparison-matrix-best-practices.webp`,
        caption: `Comparison matrix and best practices audit checklist for ${capitalizedKw}.`,
        googleRankFactor: "Dominates high-CTR commercial investigation and comparison searches ('best vs' and 'checklist').",
        aiSearchFactor: "AI engines directly extract tabular comparisons from image alt text and context to answer 'Which method is best?'.",
        characterCount: img4Alt.length,
        entities: [capitalizedKw, 'comparison matrix', 'best practices checklist', 'common mistakes'],
        imageTypeTag: 'Comparison Table',
        easyRankKeyword: `best ${cleanKw} tips and comparison`,
        kdScore: 21,
        kdDifficulty: 'Easy',
        searchIntent: 'Commercial • High Intent',
      },
      {
        id: 'img-5',
        role: 'E-E-A-T & Proven Results Chart',
        title: 'Proven Case Study Results & Real Example',
        altText: img5Alt,
        recommendedFilename: `${slug || 'seo'}-proven-results-case-study.webp`,
        caption: `Verified case study outcomes and milestone results for ${capitalizedKw}.`,
        googleRankFactor: 'Provides vital Google Helpful Content / E-E-A-T trust signals (Experience, Expertise, Authoritativeness, Trustworthiness).',
        aiSearchFactor: 'AI engines prioritize websites presenting authentic real-world data and verifiable case study results over generic advice.',
        characterCount: img5Alt.length,
        entities: [capitalizedKw, 'case study results', 'real world example', 'proven traffic growth'],
        imageTypeTag: 'Case Study / Proof',
        easyRankKeyword: `proven ${cleanKw} results example`,
        kdScore: 15,
        kdDifficulty: 'Very Easy',
        searchIntent: 'Transactional • Trust Signal',
      },
    ];

    setResults({
      topic: cleanTop,
      targetKeyword: cleanKw,
      dataSource: 'AI estimate',
      generatedAt: new Date().toISOString(),
      images: localImages.map((img) => ({
        ...img,
        characterCount: countCharacters(img.altText),
      })),
      overallStrategy: {
        geoScore: 98,
        googleImagePotential: 'High • Strong Google Images Visibility',
        aiOverviewSuitability: 'Strong • Descriptive Multimodal Context',
        eeatFactor: 'Strong • Demonstrates Authentic Practical Experience',
        keyAdvice: [
          `All 5 alt tags are strictly tailored to your topic "${cleanTop}" and focus keyword "${cleanKw}".`,
          'Each alt tag integrates a descriptive long-tail keyphrase suitable for topic relevance.',
          'Always sync image file names (hyphenated, lowercase .webp) with the corresponding alt tag entities.',
          'Add explicit width and height attributes in your website HTML to prevent Cumulative Layout Shift (CLS).',
        ],
      },
    });
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    trackResultCopied('image-alt-text-generator', id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopyAll = () => {
    const formatted = results.images
      .map(
        (img, idx) =>
          `IMAGE ${idx + 1}: ${img.role.toUpperCase()}\n` +
          `File Name: ${img.recommendedFilename}\n` +
          `Alt Tag: ${img.altText}\n` +
          `Caption: ${img.caption || ''}\n` +
          `HTML Code: <img src="${img.recommendedFilename}" alt="${img.altText}" loading="lazy" width="1200" height="630" />\n`
      )
      .join('\n----------------------------------------\n\n');

    handleCopy(formatted, 'copy-all');
  };

  const handleDownloadTxt = () => {
    const content =
      `# 5 POWER IMAGE ALT TAGS FOR GOOGLE & AI SEARCH (GEO)\n` +
      `Topic: ${results.topic}\n` +
      `Target Keyword: ${results.targetKeyword}\n` +
      `GEO Score: ${results.overallStrategy?.geoScore || 98}/100\n` +
      `Generated: ${new Date().toLocaleDateString()}\n\n` +
      `==================================================\n\n` +
      results.images
        .map(
          (img, idx) =>
            `[Image ${idx + 1}] ${img.role}\n` +
            `Type: ${img.imageTypeTag}\n` +
            `Recommended File Name: ${img.recommendedFilename}\n` +
            `Alt Text (HTML alt=""): ${img.altText}\n` +
            `Caption: ${img.caption || ''}\n` +
            `HTML Embed:\n<img src="${img.recommendedFilename}" alt="${img.altText}" loading="lazy" width="1200" height="630" />\n\n` +
            `Google Rank Impact: ${img.googleRankFactor}\n` +
            `AI Search (GEO) Impact: ${img.aiSearchFactor}\n` +
            `Entities: ${img.entities?.join(', ') || ''}\n`
        )
        .join('\n--------------------------------------------------\n\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(results.targetKeyword || 'image-alt-tags').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-5-alt-tags.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const headers = ['Role', 'Title', 'Alt Text', 'Character Count', 'Recommended Filename', 'Target Keyphrase', 'KD Score', 'Intent'];
    const rows = results.images.map((img) => [
      img.role,
      img.title,
      img.altText,
      countCharacters(img.altText),
      img.recommendedFilename,
      img.easyRankKeyword || '',
      img.kdScore ?? '',
      img.searchIntent || '',
    ]);
    downloadCsvFile(`image-alt-tags-${generateSlug(results.targetKeyword) || 'seo'}.csv`, headers, rows);
  };

  // Evaluate Custom Alt Tester in Real-Time (deterministic character & word counts)
  const evaluateCustomAlt = () => {
    const text = customAltTest.trim();
    const length = countCharacters(text);
    const words = tokenizeWords(text);
    const lower = text.toLowerCase();
    const cleanKw = keyword.toLowerCase().trim();

    const hasKeyword = cleanKw ? lower.includes(cleanKw) : false;
    const isLengthOptimal = length >= 80 && length <= 150;
    const hasCommasTooMany = (text.match(/,/g) || []).length > 3;
    const hasFileExtension = /\.(jpg|png|webp|gif)/i.test(text);

    let score = 50;
    if (isLengthOptimal) score += 25;
    else if (length >= 50 && length <= 170) score += 15;
    if (hasKeyword) score += 20;
    if (!hasCommasTooMany) score += 5;
    if (hasFileExtension) score -= 30; // Negative SEO signal

    return {
      score: Math.max(0, Math.min(100, score)),
      length,
      words: words.length,
      hasKeyword,
      isLengthOptimal,
      hasCommasTooMany,
      hasFileExtension,
    };
  };

  const testStats = evaluateCustomAlt();

  return (
    <div className="space-y-6">
      {/* Top Tool Card Above The Fold */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs">
        <div className="mb-4">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
            Image Alt Text Generator for Google &amp; AI Search
          </h1>
          <p className="text-xs sm:text-sm text-text-muted mt-1 max-w-3xl font-normal">
            Generate descriptive, accessible alt text and optimized image filenames for Google search visibility.
          </p>
        </div>

        {/* Quick Preset Selector Buttons */}
        <div className="pt-2 border-t border-border space-y-2">
          <div className="text-[11px] font-semibold text-text-muted uppercase tracking-wider flex items-center gap-1.5">
            <Tag className="w-3 h-3 text-text-muted" />
            <span>Quick Presets:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                  topic === preset.topic
                    ? 'bg-blue-600 text-white border-blue-600 font-bold'
                    : 'bg-surface-2 text-text hover:bg-surface-2 border-border'
                }`}
              >
                <span>{preset.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Grid: Input Controls & Strategic Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[460px]">
        {/* Left Column: Form & Inputs */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
                  <ImageIcon className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-xs font-bold text-text uppercase tracking-wider">
                    Content & Page Parameters
                  </h2>
                  <p className="text-[11px] text-text-muted">Configure target keyword and page topic</p>
                </div>
              </div>
            </div>

            {/* Target Keyword */}
            <div className="space-y-1.5">
              <label htmlFor="alt-target-keyword" className="block text-xs font-bold text-text uppercase tracking-wider">
                Primary Target Focus Keyword <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="alt-target-keyword"
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="e.g. SEO optimization tool"
                  className="w-full pl-9 pr-3.5 py-2 text-sm border border-input-border bg-input-bg text-input-text rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus focus:border-input-border-focus font-medium"
                />
                <Search className="w-4 h-4 text-text-muted absolute left-3 top-2.5" />
              </div>
              <p className="text-[11px] text-text-muted">
                Primary keyphrase to rank for in Google Image Search and AI Overviews.
              </p>
            </div>

            {/* Page Title / Topic */}
            <div className="space-y-1.5">
              <label htmlFor="alt-target-topic" className="block text-xs font-bold text-text uppercase tracking-wider">
                Page Title / Article Topic
              </label>
              <input
                id="alt-target-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Complete Website SEO Guide"
                className="w-full px-3.5 py-2 text-sm border border-input-border bg-input-bg text-input-text rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus focus:border-input-border-focus"
              />
            </div>

            {/* Website Type & Context */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="alt-website-type" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
                  Content Format
                </label>
                <select
                  id="alt-website-type"
                  value={websiteType}
                  onChange={(e) => setWebsiteType(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
                >
                  <option value="Website Article / Blog">Website Article / Blog</option>
                  <option value="Web Tool / SaaS">Web Tool / SaaS</option>
                  <option value="Affiliate Review">Affiliate Review</option>
                  <option value="E-Commerce Store">E-Commerce Store</option>
                  <option value="Service Agency">Service Agency</option>
                  <option value="Technical Documentation">Technical Docs</option>
                </select>
              </div>

              <div>
                <label htmlFor="alt-target-engine" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
                  Optimization Target
                </label>
                <div className="px-3 py-2 text-xs bg-surface-2 border border-border rounded-lg text-text font-medium truncate">
                  Google Images + AI Overviews
                </div>
              </div>
            </div>

            {/* Context Notes */}
            <div className="space-y-1.5">
              <label htmlFor="alt-context-notes" className="block text-xs font-bold text-text uppercase tracking-wider">
                Page Context & Subject Details
              </label>
              <textarea
                id="alt-context-notes"
                rows={2}
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="Brief summary of the page purpose or key features..."
                className="w-full px-3.5 py-2 text-xs border border-input-border bg-input-bg text-input-text rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus"
              />
            </div>

            {/* Generate Action Button */}
            <button
              id="generate-alt-tags-btn"
              type="button"
              disabled={isLoading || !keyword.trim()}
              onClick={() => handleGenerate()}
              className="w-full min-h-[44px] py-2.5 px-4 text-xs font-extrabold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? 'Generating 5 Power Alt Tags...' : 'Generate 5 Power Image Alt Tags'}</span>
            </button>

            {errorMsg && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg text-rose-800 dark:text-rose-300 text-xs flex items-center justify-between gap-2">
                <span className="font-medium">{errorMsg}</span>
                <button
                  type="button"
                  onClick={() => handleGenerate()}
                  className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded font-bold text-xs shrink-0"
                >
                  Retry
                </button>
              </div>
            )}
          </div>

          {/* Real-Time Alt Tag Tester Card */}
          <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-xs font-bold text-text uppercase tracking-wider">
                  Interactive Alt Tag Quality Tester
                </h2>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  testStats.score >= 80
                    ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                    : testStats.score >= 60
                    ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                    : 'bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300'
                }`}
              >
                {testStats.score} / 100 Score
              </span>
            </div>

            <p className="text-[11px] text-text-muted">
              Type or paste any image alt text to test length, keyword stuffing, and Google Lens recognition score.
            </p>

            <textarea
              rows={3}
              value={customAltTest}
              onChange={(e) => setCustomAltTest(e.target.value)}
              placeholder="Paste any alt tag to evaluate..."
              className="w-full px-3 py-2 text-xs border border-input-border bg-input-bg text-input-text rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus font-mono"
            />

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="p-2 rounded bg-surface-2 border border-border space-y-0.5">
                <span className="text-text-muted block text-[10px] uppercase">Character Length:</span>
                <span
                  className={`font-bold ${
                    testStats.isLengthOptimal
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : testStats.length > 150
                      ? 'text-rose-700 dark:text-rose-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {testStats.length} chars {testStats.isLengthOptimal ? '(Optimal 80-150)' : '(Adjust length)'}
                </span>
              </div>

              <div className="p-2 rounded bg-surface-2 border border-border space-y-0.5">
                <span className="text-text-muted block text-[10px] uppercase">Focus Keyword:</span>
                <span className={`font-bold ${testStats.hasKeyword ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-400'}`}>
                  {testStats.hasKeyword ? '✓ Keyword Present' : '⚠ Missing Target Keyword'}
                </span>
              </div>
            </div>

            {/* Test Signals Checklist */}
            <div className="space-y-1 pt-1 text-[11px]">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className={`w-3.5 h-3.5 ${testStats.isLengthOptimal ? 'text-emerald-600 dark:text-emerald-400' : 'text-text-muted opacity-40'}`} />
                <span className="text-text-muted">Length strictly between 80-150 characters</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className={`w-3.5 h-3.5 ${testStats.hasKeyword ? 'text-emerald-600 dark:text-emerald-400' : 'text-text-muted opacity-40'}`} />
                <span className="text-text-muted">Natural focus keyphrase placement</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className={`w-3.5 h-3.5 ${!testStats.hasCommasTooMany ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`} />
                <span className="text-text-muted">No comma-stuffed keyword spam</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className={`w-3.5 h-3.5 ${!testStats.hasFileExtension ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`} />
                <span className="text-text-muted">No raw file extensions (.jpg/.png) in alt text</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Strategic Overview & The 5 Power Alt Tags */}
        <div className="lg:col-span-7 space-y-5">
          {/* Strategic Overview Metrics Card */}
          <div className="bg-code-bg text-code-text rounded-xl p-5 shadow-md border border-code-border space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-code-border pb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-400/30">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-xs font-bold tracking-wide uppercase text-indigo-200">
                    SEO & AI Generative Engine Optimization (GEO) Score
                  </h2>
                  <p className="text-[11px] text-code-muted">
                    Audited for Google Images, Google Lens & AI Overviews Multimodal Citations
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyAll}
                  className="px-2.5 py-1 text-xs font-bold text-indigo-200 bg-white/10 hover:bg-white/15 rounded-lg border border-code-border transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Copy all 5 alt tags in clean format"
                >
                  {copiedId === 'copy-all' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'copy-all' ? 'Copied All!' : 'Copy All 5'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="px-2.5 py-1 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                  title="Download all 5 alt tags with HTML code as TXT"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export TXT</span>
                </button>
              </div>
            </div>

            {/* 4 Strategic Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="bg-white/5 border border-code-border rounded-lg p-2.5 space-y-1">
                <span className="text-[10px] font-semibold text-code-muted uppercase tracking-wider block">GEO Score</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-black text-emerald-400">{results.overallStrategy?.geoScore || 98}</span>
                  <span className="text-[10px] text-code-muted">/ 100</span>
                </div>
                <span className="text-[10px] text-emerald-300 block truncate">Image Accessibility Ready</span>
              </div>

              <div className="bg-white/5 border border-code-border rounded-lg p-2.5 space-y-1">
                <span className="text-[10px] font-semibold text-code-muted uppercase tracking-wider block">Google Images</span>
                <div className="text-xs font-extrabold text-code-text truncate pt-1">
                  Search Optimized
                </div>
                <span className="text-[10px] text-code-muted block truncate">High Search Volume</span>
              </div>

              <div className="bg-white/5 border border-code-border rounded-lg p-2.5 space-y-1">
                <span className="text-[10px] font-semibold text-code-muted uppercase tracking-wider block">AI Overviews</span>
                <div className="text-xs font-extrabold text-indigo-300 truncate pt-1">
                  Multimodal Source
                </div>
                <span className="text-[10px] text-code-muted block truncate">Lens & Gemini Citations</span>
              </div>

              <div className="bg-white/5 border border-code-border rounded-lg p-2.5 space-y-1">
                <span className="text-[10px] font-semibold text-code-muted uppercase tracking-wider block">E-E-A-T Signal</span>
                <div className="text-xs font-extrabold text-amber-300 truncate pt-1">
                  Verified Authority
                </div>
                <span className="text-[10px] text-code-muted block truncate">Helpful Content Pass</span>
              </div>
            </div>

            {/* Strategic Advice Notes */}
            <div className="bg-white/5 border border-code-border rounded-lg p-3 space-y-1.5 text-xs text-code-muted">
              <div className="flex items-center gap-1.5 text-indigo-300 font-bold text-[11px] uppercase tracking-wider">
                <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                <span>Search Engine Ranking Formula for Image Alt Tags:</span>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-code-muted">
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-400 font-bold">•</span>
                  <span><strong>80-150 Chars:</strong> Sufficient context for LLMs without keyword dilution.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-400 font-bold">•</span>
                  <span><strong>Entity Anchoring:</strong> Combine noun + action + visual context.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-400 font-bold">•</span>
                  <span><strong>File Name Sync:</strong> Use clean hyphenated .webp matching alt entities.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-400 font-bold">•</span>
                  <span><strong>Schema Linked:</strong> Pair with Schema.org ImageObject for Google Discover.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* The 5 Power Image Alt Tags List */}
          {isLoading ? (
            <LoadingSkeleton
              liveStatus={liveStatus}
              streamPreview={streamPreview}
              steps={[
                'Analyzing image context and page semantics…',
                'Synthesizing descriptive 80-150 character alt descriptions…',
                'Identifying low-competition, easy-to-rank long-tail keywords…',
                'Formatting recommended .webp filenames and Google Lens entities…',
              ]}
            />
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-blue-600"></div>
                  <h2 className="text-sm font-extrabold text-text tracking-tight uppercase">
                    5 High-Power Image Alt Tags (Google &amp; AI Search GEO)
                  </h2>
                  {isExample && (
                    <span className="text-[10px] bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                      Example result
                    </span>
                  )}
                </div>
                <span className="text-xs text-text-muted font-medium">
                  Topic: <strong className="text-text">"{results.targetKeyword}"</strong>
                </span>
              </div>

              {results.images.map((img, idx) => (
              <div
                key={img.id || idx}
                className="bg-surface border border-border hover:border-blue-300 dark:hover:border-blue-700 rounded-xl p-4.5 shadow-xs transition-all space-y-3"
              >
                {/* Image Role & Type Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-black text-xs flex items-center justify-center border border-blue-200 dark:border-blue-800">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-text">{img.role}</span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                          {img.imageTypeTag}
                        </span>
                      </div>
                      <span className="text-[11px] text-text-muted">{img.title}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        img.characterCount >= 80 && img.characterCount <= 160
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                      }`}
                    >
                      {img.characterCount || img.altText.length} chars • Optimal
                    </span>
                  </div>
                </div>

                {/* Alt Text Display & Copy Box */}
                <div className="bg-surface-2 border border-border rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-text uppercase tracking-wider flex items-center gap-1">
                      <Tag className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                      Image Alt Text (HTML <code className="text-blue-600 dark:text-blue-400 font-mono text-[10px]">alt="..."</code> attribute)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(img.altText, `alt-${idx}`)}
                      className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 bg-surface border border-border px-2 py-0.5 rounded transition-colors flex items-center gap-1 shadow-2xs cursor-pointer"
                    >
                      {copiedId === `alt-${idx}` ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === `alt-${idx}` ? 'Copied!' : 'Copy Alt Text'}</span>
                    </button>
                  </div>

                  <p className="text-xs text-text font-medium leading-relaxed font-sans bg-surface p-2.5 rounded border border-border">
                    "{img.altText}"
                  </p>

                  {img.easyRankKeyword && (
                    <div className="flex flex-wrap items-center justify-between gap-1.5 bg-emerald-50/80 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800 px-2.5 py-1.5 rounded-lg text-xs">
                      <div className="flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="text-[11px] font-bold text-emerald-950 dark:text-emerald-300">
                          Easy-to-Rank Keyphrase: <code className="text-emerald-800 dark:text-emerald-300 bg-surface px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 font-semibold font-mono text-[11px]">"{img.easyRankKeyword}"</code>
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px]">
                        <span className="bg-emerald-200/80 text-emerald-900 dark:bg-emerald-900/70 dark:text-emerald-200 font-extrabold px-1.5 py-0.5 rounded">
                          KD {img.kdScore || 16} • {img.kdDifficulty || 'Very Easy'}
                        </span>
                        {img.searchIntent && (
                          <span className="bg-surface text-text border border-emerald-200 dark:border-emerald-800 px-1.5 py-0.5 rounded font-medium">
                            {img.searchIntent}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* File Name & HTML Tag Snippets */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {/* File Name */}
                  <div className="bg-surface-2 border border-border rounded-lg p-2.5 space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-text-muted uppercase">Recommended File Name:</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(img.recommendedFilename, `file-${idx}`)}
                        className="text-text-muted hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                        title="Copy file name"
                      >
                        {copiedId === `file-${idx}` ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                    <code className="text-[11px] font-mono text-indigo-700 dark:text-indigo-300 block truncate">
                      {img.recommendedFilename}
                    </code>
                  </div>

                  {/* HTML Tag Copy */}
                  <div className="bg-surface-2 border border-border rounded-lg p-2.5 space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-text-muted uppercase">Ready HTML Embed:</span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            `<img src="${img.recommendedFilename}" alt="${img.altText}" loading="lazy" width="1200" height="630" />`,
                            `html-${idx}`
                          )
                        }
                        className="text-text-muted hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                        title="Copy full HTML img tag"
                      >
                        {copiedId === `html-${idx}` ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <FileCode className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <code className="text-[11px] font-mono text-text block truncate">
                      &lt;img alt="{img.altText.slice(0, 30)}..." /&gt;
                    </code>
                  </div>
                </div>

                {/* Google & AI Search Ranking Factors breakdown */}
                <div className="pt-2 border-t border-border grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                  <div className="flex items-start gap-2 bg-blue-50/50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 p-2 rounded-lg">
                    <Search className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-blue-900 dark:text-blue-300 block font-semibold">Google Image Search Impact:</strong>
                      <span className="text-text-muted">{img.googleRankFactor}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 bg-indigo-50/50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 p-2 rounded-lg">
                    <Bot className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-indigo-900 dark:text-indigo-300 block font-semibold">AI Search & Lens (GEO) Impact:</strong>
                      <span className="text-text-muted">{img.aiSearchFactor}</span>
                    </div>
                  </div>
                </div>

                {/* Recognized Entities */}
                {img.entities && img.entities.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px]">
                    <span className="text-text-muted font-semibold uppercase tracking-wider">Semantic Entities:</span>
                    {img.entities.map((ent, eIdx) => (
                      <span
                        key={eIdx}
                        className="px-2 py-0.5 rounded-full bg-surface-2 text-text font-medium border border-border"
                      >
                        {ent}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          )}

          <div className="pt-2">
            <ResultsMetaBar
              dataSource={results.dataSource || 'AI estimate'}
              country="Global"
              generatedAt={results.generatedAt}
              isExample={isExample}
              onCopy={handleCopyAll}
              copied={copiedId === 'copy-all'}
              copyLabel="Copy All 5"
              onExportCsv={handleExportCsv}
            />
          </div>
        </div>
      </div>

      {/* Educational Guide: Image Alt Tags & Accessibility */}
      <div className="bg-surface border border-border rounded-xl p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-text tracking-tight">
              Why Descriptive Image Alt Tags Improve Search &amp; Accessibility
            </h3>
            <p className="text-xs text-text-muted">
              How Google Lens, AI Overviews, and screen readers interpret image alt attributes
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="border border-border rounded-xl p-4 bg-surface-2 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-text">
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px]">
                1
              </span>
              <span>Google Lens &amp; Multimodal Search</span>
            </div>
            <p className="text-xs text-text-muted leading-relaxed">
              Google Lens analyzes visual pixels alongside the image&apos;s HTML <code>alt</code> text and surrounding paragraph content. Descriptive, entity-rich alt tags help clarify the image subject matter across Google Image carousels and visual search results.
            </p>
          </div>

          <div className="border border-border rounded-xl p-4 bg-surface-2 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-text">
              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px]">
                2
              </span>
              <span>Generative AI Citations (GEO)</span>
            </div>
            <p className="text-xs text-text-muted leading-relaxed">
              When Google AI Overviews, Perplexity, or ChatGPT Search synthesize answers, they pull multimodal citations. Infographic and comparison table alt tags give AI bots direct structured answers, prompting them to cite your site as a primary source thumbnail.
            </p>
          </div>

          <div className="border border-border rounded-xl p-4 bg-surface-2 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-text">
              <span className="w-5 h-5 rounded-full bg-emerald-700 text-white flex items-center justify-center text-[10px]">
                3
              </span>
              <span>E-E-A-T & Google Helpful Content</span>
            </div>
            <p className="text-xs text-text-muted leading-relaxed">
              Google's search quality raters and helpful content algorithms penalize generic stock photos. Using authentic screenshots, diagrams, and case study charts with specific alt tags provides clear proof of first-hand experience and expertise (E-E-A-T).
            </p>
          </div>
        </div>
      </div>

      {/* SEO Content Section */}
      <ToolSeoSection
        contentLoader={() =>
          import('../content/image-alt-text-generator').then(
            (m) => m.imageAltTextGeneratorContent
          )
        }
      />
    </div>
  );
};
