import React, { startTransition, useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { HeadManager } from './components/HeadManager';
import { SiteConfig } from './types';
import { getStoredSiteConfig, saveStoredSiteConfig } from './utils/siteConfig';
import { initAnalytics, trackPageView } from './utils/analytics';

const Footer = lazy(() => import('./components/Footer').then((m) => ({ default: m.Footer })));
const CookieConsentBanner = lazy(() =>
  import('./components/CookieConsentBanner').then((m) => ({ default: m.CookieConsentBanner }))
);
const CommandSearchModal = lazy(() =>
  import('./components/CommandSearchModal').then((m) => ({ default: m.CommandSearchModal }))
);

// Lazy-loaded routes for optimal initial page load performance
const loadHomePage = () => import('./pages/HomePage').then((m) => ({ default: m.HomePage }));
const loadCategoryPage = () => import('./pages/CategoryPage').then((m) => ({ default: m.CategoryPage }));
const loadAboutPage = () => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }));
const loadGuidesPage = () => import('./pages/GuidesPage').then((m) => ({ default: m.GuidesPage }));
const loadGuideArticlePage = () => import('./pages/GuideArticlePage').then((m) => ({ default: m.GuideArticlePage }));
const loadContactPage = () => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }));
const loadPrivacyPolicyPage = () => import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage }));
const loadTermsOfServicePage = () => import('./pages/TermsOfServicePage').then((m) => ({ default: m.TermsOfServicePage }));
const loadAffiliateDisclosurePage = () => import('./pages/AffiliateDisclosurePage').then((m) => ({ default: m.AffiliateDisclosurePage }));
const loadHireAnExpertPage = () => import('./pages/HireAnExpertPage').then((m) => ({ default: m.HireAnExpertPage }));
const loadProPage = () => import('./pages/ProPage').then((m) => ({ default: m.ProPage }));
const loadEmbedPage = () => import('./pages/EmbedPage').then((m) => ({ default: m.EmbedPage }));
const loadSearchPage = () => import('./pages/SearchPage').then((m) => ({ default: m.SearchPage }));
const loadAdminPage = () => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }));
const loadNotFoundPage = () => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }));

// Lazy-loaded SEO tools
const loadKeywordResearch = () => import('./components/KeywordResearch').then((m) => ({ default: m.KeywordResearch }));
const loadKeywordGenerator = () => import('./components/KeywordGenerator').then((m) => ({ default: m.KeywordGenerator }));
const loadKeywordExplorer = () => import('./components/KeywordExplorer').then((m) => ({ default: m.KeywordExplorer }));
const loadWebsiteTrafficCheckerTool = () =>
  import('./components/WebsiteTrafficCheckerTool').then((m) => ({
    default: m.WebsiteTrafficCheckerTool,
  }));
const loadSeoMetaOptimizer = () => import('./components/SeoMetaOptimizer').then((m) => ({ default: m.SeoMetaOptimizer }));
const loadImageAltGenerator = () => import('./components/ImageAltGenerator').then((m) => ({ default: m.ImageAltGenerator }));
const loadSchemaGenerator = () => import('./components/SchemaGenerator').then((m) => ({ default: m.SchemaGenerator }));
const loadContentDensityAnalyzer = () => import('./components/ContentDensityAnalyzer').then((m) => ({ default: m.ContentDensityAnalyzer }));
const loadBlogOutlineBuilder = () => import('./components/BlogOutlineBuilder').then((m) => ({ default: m.BlogOutlineBuilder }));
const loadRobotsSitemapGenerator = () => import('./components/RobotsSitemapGenerator').then((m) => ({ default: m.RobotsSitemapGenerator }));
const loadMetaTagGenerator = () => import('./components/MetaTagGenerator').then((m) => ({ default: m.MetaTagGenerator }));
const loadTitleMetaLengthChecker = () => import('./components/TitleMetaLengthChecker').then((m) => ({ default: m.TitleMetaLengthChecker }));
const loadKeywordDensityChecker = () => import('./components/KeywordDensityChecker').then((m) => ({ default: m.KeywordDensityChecker }));
const loadHeadingStructureChecker = () => import('./components/HeadingStructureChecker').then((m) => ({ default: m.HeadingStructureChecker }));
const loadWordCounterTool = () => import('./components/WordCounterTool').then((m) => ({ default: m.WordCounterTool }));
const loadOpenGraphGenerator = () => import('./components/OpenGraphGenerator').then((m) => ({ default: m.OpenGraphGenerator }));
const loadHreflangTagGenerator = () => import('./components/HreflangTagGenerator').then((m) => ({ default: m.HreflangTagGenerator }));
const loadCanonicalTagGenerator = () => import('./components/CanonicalTagGenerator').then((m) => ({ default: m.CanonicalTagGenerator }));
const loadRedirectGenerator = () => import('./components/RedirectGenerator').then((m) => ({ default: m.RedirectGenerator }));
const loadUrlSlugGenerator = () => import('./components/UrlSlugGenerator').then((m) => ({ default: m.UrlSlugGenerator }));
const loadUtmBuilderTool = () => import('./components/UtmBuilderTool').then((m) => ({ default: m.UtmBuilderTool }));
const loadLlmsTxtGenerator = () => import('./components/LlmsTxtGenerator').then((m) => ({ default: m.LlmsTxtGenerator }));
const loadHttpStatusCheckerTool = () => import('./components/HttpStatusCheckerTool').then((m) => ({ default: m.HttpStatusCheckerTool }));
const loadRedirectCheckerTool = () => import('./components/RedirectCheckerTool').then((m) => ({ default: m.RedirectCheckerTool }));
const loadRobotsTxtTesterTool = () => import('./components/RobotsTxtTesterTool').then((m) => ({ default: m.RobotsTxtTesterTool }));
const loadSitemapValidatorTool = () => import('./components/SitemapValidatorTool').then((m) => ({ default: m.SitemapValidatorTool }));
const loadMetaTagAnalyzerTool = () => import('./components/MetaTagAnalyzerTool').then((m) => ({ default: m.MetaTagAnalyzerTool }));
const loadOpenGraphCheckerTool = () => import('./components/OpenGraphCheckerTool').then((m) => ({ default: m.OpenGraphCheckerTool }));
const loadBrokenLinkCheckerTool = () => import('./components/BrokenLinkCheckerTool').then((m) => ({ default: m.BrokenLinkCheckerTool }));
const loadGoogleIndexCheckerTool = () => import('./components/GoogleIndexCheckerTool').then((m) => ({ default: m.GoogleIndexCheckerTool }));
const loadYouTubeTagGeneratorTool = () => import('./components/YouTubeTagGeneratorTool').then((m) => ({ default: m.YouTubeTagGeneratorTool }));
const loadYouTubeTitleGeneratorTool = () => import('./components/YouTubeTitleGeneratorTool').then((m) => ({ default: m.YouTubeTitleGeneratorTool }));
const loadYouTubeDescriptionGeneratorTool = () => import('./components/YouTubeDescriptionGeneratorTool').then((m) => ({ default: m.YouTubeDescriptionGeneratorTool }));
const loadYouTubeHashtagGeneratorTool = () => import('./components/YouTubeHashtagGeneratorTool').then((m) => ({ default: m.YouTubeHashtagGeneratorTool }));
const loadBlogTitleGeneratorTool = () => import('./components/BlogTitleGeneratorTool').then((m) => ({ default: m.BlogTitleGeneratorTool }));
const loadMetaDescriptionGeneratorTool = () => import('./components/MetaDescriptionGeneratorTool').then((m) => ({ default: m.MetaDescriptionGeneratorTool }));
const loadFaqGeneratorTool = () => import('./components/FaqGeneratorTool').then((m) => ({ default: m.FaqGeneratorTool }));
const loadQuestionKeywordFinderTool = () => import('./components/QuestionKeywordFinderTool').then((m) => ({ default: m.QuestionKeywordFinderTool }));
const loadKeywordClusterTool = () => import('./components/KeywordClusterTool').then((m) => ({ default: m.KeywordClusterTool }));
const loadImageToTextTool = () => import('./components/ImageToTextTool').then((m) => ({ default: m.ImageToTextTool }));
const loadImageTranslatorTool = () => import('./components/ImageTranslatorTool').then((m) => ({ default: m.ImageTranslatorTool }));
const loadTextToImageTool = () => import('./components/TextToImageTool').then((m) => ({ default: m.TextToImageTool }));
const loadImageCompressorTool = () => import('./components/ImageCompressorTool').then((m) => ({ default: m.ImageCompressorTool }));
const loadImageResizerTool = () => import('./components/ImageResizerTool').then((m) => ({ default: m.ImageResizerTool }));
const loadImageConverterTool = () => import('./components/ImageConverterTool').then((m) => ({ default: m.ImageConverterTool }));
const loadImageToWordTool = () => import('./components/ImageToWordTool').then((m) => ({ default: m.ImageToWordTool }));
const loadImageToPdfTool = () => import('./components/ImageToPdfTool').then((m) => ({ default: m.ImageToPdfTool }));
const loadPdfToWordTool = () => import('./components/PdfToWordTool').then((m) => ({ default: m.PdfToWordTool }));
const loadWordToPdfTool = () => import('./components/WordToPdfTool').then((m) => ({ default: m.WordToPdfTool }));
const loadMergePdfTool = () => import('./components/MergePdfTool').then((m) => ({ default: m.MergePdfTool }));
const loadSplitPdfTool = () => import('./components/SplitPdfTool').then((m) => ({ default: m.SplitPdfTool }));
const loadRotatePdfTool = () => import('./components/RotatePdfTool').then((m) => ({ default: m.RotatePdfTool }));
const loadDeletePdfPagesTool = () => import('./components/DeletePdfPagesTool').then((m) => ({ default: m.DeletePdfPagesTool }));
const loadPdfToImageTool = () => import('./components/PdfToImageTool').then((m) => ({ default: m.PdfToImageTool }));
const loadPdfToTextTool = () => import('./components/PdfToTextTool').then((m) => ({ default: m.PdfToTextTool }));
const loadAiContentDetectorTool = () => import('./components/AiContentDetectorTool').then((m) => ({ default: m.AiContentDetectorTool }));
const loadAiHumanizerTool = () => import('./components/AiHumanizerTool').then((m) => ({ default: m.AiHumanizerTool }));
const loadParaphrasingTool = () => import('./components/ParaphrasingTool').then((m) => ({ default: m.ParaphrasingTool }));
const loadGrammarCheckerTool = () => import('./components/GrammarCheckerTool').then((m) => ({ default: m.GrammarCheckerTool }));
const loadTextSummarizerTool = () => import('./components/TextSummarizerTool').then((m) => ({ default: m.TextSummarizerTool }));
const loadArticleRewriterTool = () => import('./components/ArticleRewriterTool').then((m) => ({ default: m.ArticleRewriterTool }));
const loadAiEssayWriterTool = () => import('./components/AiEssayWriterTool').then((m) => ({ default: m.AiEssayWriterTool }));
const loadInvisibleCharacterTool = () => import('./components/InvisibleCharacterTool').then((m) => ({ default: m.InvisibleCharacterTool }));
const loadCaseConverterTool = () => import('./components/CaseConverterTool').then((m) => ({ default: m.CaseConverterTool }));
const loadTextCompareTool = () => import('./components/TextCompareTool').then((m) => ({ default: m.TextCompareTool }));
const loadRemoveLineBreaksTool = () => import('./components/RemoveLineBreaksTool').then((m) => ({ default: m.RemoveLineBreaksTool }));
const loadLoremIpsumGeneratorTool = () => import('./components/LoremIpsumGeneratorTool').then((m) => ({ default: m.LoremIpsumGeneratorTool }));
const loadTextToSpeechTool = () => import('./components/TextToSpeechTool').then((m) => ({ default: m.TextToSpeechTool }));
const loadSmallTextGeneratorTool = () => import('./components/SmallTextGeneratorTool').then((m) => ({ default: m.SmallTextGeneratorTool }));
const loadReverseTextTool = () => import('./components/ReverseTextTool').then((m) => ({ default: m.ReverseTextTool }));
const loadCharacterCounterTool = () => import('./components/CharacterCounterTool').then((m) => ({ default: m.CharacterCounterTool }));
const loadCompressPdfTool = () => import('./components/CompressPdfTool').then((m) => ({ default: m.CompressPdfTool }));
const loadTextToPdfTool = () => import('./components/TextToPdfTool').then((m) => ({ default: m.TextToPdfTool }));
const loadExcelToPdfTool = () => import('./components/ExcelToPdfTool').then((m) => ({ default: m.ExcelToPdfTool }));
const loadPdfToExcelTool = () => import('./components/PdfToExcelTool').then((m) => ({ default: m.PdfToExcelTool }));
const loadImageToExcelTool = () => import('./components/ImageToExcelTool').then((m) => ({ default: m.ImageToExcelTool }));
const loadBackgroundRemoverTool = () => import('./components/BackgroundRemoverTool').then((m) => ({ default: m.BackgroundRemoverTool }));
const loadImageCropperTool = () => import('./components/ImageCropperTool').then((m) => ({ default: m.ImageCropperTool }));
const loadImageRotatorTool = () => import('./components/ImageRotatorTool').then((m) => ({ default: m.ImageRotatorTool }));
const loadQrCodeGeneratorTool = () => import('./components/QrCodeGeneratorTool').then((m) => ({ default: m.QrCodeGeneratorTool }));
const loadQrCodeScannerTool = () => import('./components/QrCodeScannerTool').then((m) => ({ default: m.QrCodeScannerTool }));
const loadReadabilityCheckerTool = () => import('./components/ReadabilityCheckerTool').then((m) => ({ default: m.ReadabilityCheckerTool }));
const loadSentenceCounterTool = () => import('./components/SentenceCounterTool').then((m) => ({ default: m.SentenceCounterTool }));
const loadOnlineNotepadTool = () => import('./components/OnlineNotepadTool').then((m) => ({ default: m.OnlineNotepadTool }));

const ROUTE_PRELOADERS: Record<string, () => Promise<unknown>> = {
  '/': loadHomePage,
  '/keyword-research': loadKeywordResearch,
  '/keyword-generator': loadKeywordGenerator,
  '/keyword-explorer': loadKeywordExplorer,
  '/website-traffic-checker': loadWebsiteTrafficCheckerTool,
  '/serp-snippet-preview': loadSeoMetaOptimizer,
  '/image-alt-text-generator': loadImageAltGenerator,
  '/schema-markup-generator': loadSchemaGenerator,
  '/content-audit': loadContentDensityAnalyzer,
  '/content-outline-generator': loadBlogOutlineBuilder,
  '/robots-txt-sitemap-generator': loadRobotsSitemapGenerator,
  '/meta-tag-generator': loadMetaTagGenerator,
  '/title-meta-length-checker': loadTitleMetaLengthChecker,
  '/keyword-density-checker': loadKeywordDensityChecker,
  '/heading-structure-checker': loadHeadingStructureChecker,
  '/word-counter': loadWordCounterTool,
  '/open-graph-generator': loadOpenGraphGenerator,
  '/hreflang-tag-generator': loadHreflangTagGenerator,
  '/canonical-tag-generator': loadCanonicalTagGenerator,
  '/redirect-generator': loadRedirectGenerator,
  '/url-slug-generator': loadUrlSlugGenerator,
  '/utm-builder': loadUtmBuilderTool,
  '/llms-txt-generator': loadLlmsTxtGenerator,
  '/http-status-checker': loadHttpStatusCheckerTool,
  '/redirect-checker': loadRedirectCheckerTool,
  '/robots-txt-tester': loadRobotsTxtTesterTool,
  '/sitemap-validator': loadSitemapValidatorTool,
  '/meta-tag-analyzer': loadMetaTagAnalyzerTool,
  '/open-graph-checker': loadOpenGraphCheckerTool,
  '/broken-link-checker': loadBrokenLinkCheckerTool,
  '/google-index-checker': loadGoogleIndexCheckerTool,
  '/youtube-tag-generator': loadYouTubeTagGeneratorTool,
  '/youtube-tag-generator-for-shorts': loadYouTubeTagGeneratorTool,
  '/youtube-title-generator': loadYouTubeTitleGeneratorTool,
  '/youtube-description-generator': loadYouTubeDescriptionGeneratorTool,
  '/youtube-hashtag-generator': loadYouTubeHashtagGeneratorTool,
  '/blog-title-generator': loadBlogTitleGeneratorTool,
  '/meta-description-generator': loadMetaDescriptionGeneratorTool,
  '/faq-generator': loadFaqGeneratorTool,
  '/question-keyword-finder': loadQuestionKeywordFinderTool,
  '/keyword-cluster-tool': loadKeywordClusterTool,
  '/image-to-text': loadImageToTextTool,
  '/image-translator': loadImageTranslatorTool,
  '/text-to-image': loadTextToImageTool,
  '/image-compressor': loadImageCompressorTool,
  '/compress-image-to-20kb': loadImageCompressorTool,
  '/compress-image-to-50kb': loadImageCompressorTool,
  '/compress-image-to-100kb': loadImageCompressorTool,
  '/image-resizer': loadImageResizerTool,
  '/passport-size-photo-resizer': loadImageResizerTool,
  '/image-converter': loadImageConverterTool,
  '/jpg-to-png': loadImageConverterTool,
  '/png-to-jpg': loadImageConverterTool,
  '/png-to-webp': loadImageConverterTool,
  '/webp-to-jpg': loadImageConverterTool,
  '/image-to-word': loadImageToWordTool,
  '/image-to-pdf': loadImageToPdfTool,
  '/jpg-to-pdf': loadImageToPdfTool,
  '/png-to-pdf': loadImageToPdfTool,
  '/image-to-excel': loadImageToExcelTool,
  '/background-remover': loadBackgroundRemoverTool,
  '/crop-image': loadImageCropperTool,
  '/rotate-image': loadImageRotatorTool,
  '/qr-code-generator': loadQrCodeGeneratorTool,
  '/qr-code-scanner': loadQrCodeScannerTool,
  '/pdf-to-word': loadPdfToWordTool,
  '/word-to-pdf': loadWordToPdfTool,
  '/merge-pdf': loadMergePdfTool,
  '/split-pdf': loadSplitPdfTool,
  '/rotate-pdf': loadRotatePdfTool,
  '/delete-pdf-pages': loadDeletePdfPagesTool,
  '/pdf-to-image': loadPdfToImageTool,
  '/pdf-to-jpg': loadPdfToImageTool,
  '/pdf-to-png': loadPdfToImageTool,
  '/pdf-to-text': loadPdfToTextTool,
  '/compress-pdf': loadCompressPdfTool,
  '/text-to-pdf': loadTextToPdfTool,
  '/excel-to-pdf': loadExcelToPdfTool,
  '/pdf-to-excel': loadPdfToExcelTool,
  '/ai-content-detector': loadAiContentDetectorTool,
  '/ai-humanizer': loadAiHumanizerTool,
  '/paraphrasing-tool': loadParaphrasingTool,
  '/grammar-checker': loadGrammarCheckerTool,
  '/text-summarizer': loadTextSummarizerTool,
  '/article-rewriter': loadArticleRewriterTool,
  '/ai-essay-writer': loadAiEssayWriterTool,
  '/invisible-character': loadInvisibleCharacterTool,
  '/invisible-character-for-whatsapp': loadInvisibleCharacterTool,
  '/invisible-character-for-free-fire': loadInvisibleCharacterTool,
  '/case-converter': loadCaseConverterTool,
  '/text-compare': loadTextCompareTool,
  '/remove-line-breaks': loadRemoveLineBreaksTool,
  '/lorem-ipsum-generator': loadLoremIpsumGeneratorTool,
  '/text-to-speech': loadTextToSpeechTool,
  '/small-text-generator': loadSmallTextGeneratorTool,
  '/reverse-text': loadReverseTextTool,
  '/character-counter': loadCharacterCounterTool,
  '/readability-checker': loadReadabilityCheckerTool,
  '/sentence-counter': loadSentenceCounterTool,
  '/online-notepad': loadOnlineNotepadTool,
  '/seo-tools': loadCategoryPage,
  '/video-tools': loadCategoryPage,
  '/ai-writing-tools': loadCategoryPage,
  '/image-tools': loadCategoryPage,
  '/pdf-tools': loadCategoryPage,
  '/text-tools': loadCategoryPage,
  '/guides': loadGuidesPage,
  '/about': loadAboutPage,
  '/contact': loadContactPage,
  '/privacy-policy': loadPrivacyPolicyPage,
  '/terms-of-service': loadTermsOfServicePage,
  '/affiliate-disclosure': loadAffiliateDisclosurePage,
  '/hire-an-expert': loadHireAnExpertPage,
  '/pro': loadProPage,
  '/embed-tools': loadEmbedPage,
  '/embed': loadEmbedPage,
  '/search': loadSearchPage,
  '/admin': loadAdminPage,
};

export function preloadRoute(pathname: string): Promise<unknown> {
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const loader = normalized.startsWith('/schema-markup-generator/')
    ? loadSchemaGenerator
    : normalized.startsWith('/guides/')
      ? loadGuideArticlePage
      : ROUTE_PRELOADERS[normalized] || loadNotFoundPage;
  return loader().catch(() => undefined);
}

const HomePage = lazy(loadHomePage);
const CategoryPage = lazy(loadCategoryPage);
const GuidesPage = lazy(loadGuidesPage);
const GuideArticlePage = lazy(loadGuideArticlePage);
const AboutPage = lazy(loadAboutPage);
const ContactPage = lazy(loadContactPage);
const PrivacyPolicyPage = lazy(loadPrivacyPolicyPage);
const TermsOfServicePage = lazy(loadTermsOfServicePage);
const AffiliateDisclosurePage = lazy(loadAffiliateDisclosurePage);
const HireAnExpertPage = lazy(loadHireAnExpertPage);
const ProPage = lazy(loadProPage);
const EmbedPage = lazy(loadEmbedPage);
const SearchPage = lazy(loadSearchPage);
const AdminPage = lazy(loadAdminPage);
const NotFoundPage = lazy(loadNotFoundPage);

const KeywordResearch = lazy(loadKeywordResearch);
const KeywordGenerator = lazy(loadKeywordGenerator);
const KeywordExplorer = lazy(loadKeywordExplorer);
const WebsiteTrafficCheckerTool = lazy(loadWebsiteTrafficCheckerTool);
const SeoMetaOptimizer = lazy(loadSeoMetaOptimizer);
const ImageAltGenerator = lazy(loadImageAltGenerator);
const SchemaGenerator = lazy(loadSchemaGenerator);
const ContentDensityAnalyzer = lazy(loadContentDensityAnalyzer);
const BlogOutlineBuilder = lazy(loadBlogOutlineBuilder);
const RobotsSitemapGenerator = lazy(loadRobotsSitemapGenerator);
const MetaTagGenerator = lazy(loadMetaTagGenerator);
const TitleMetaLengthChecker = lazy(loadTitleMetaLengthChecker);
const KeywordDensityChecker = lazy(loadKeywordDensityChecker);
const HeadingStructureChecker = lazy(loadHeadingStructureChecker);
const WordCounterTool = lazy(loadWordCounterTool);
const OpenGraphGenerator = lazy(loadOpenGraphGenerator);
const HreflangTagGenerator = lazy(loadHreflangTagGenerator);
const CanonicalTagGenerator = lazy(loadCanonicalTagGenerator);
const RedirectGenerator = lazy(loadRedirectGenerator);
const UrlSlugGenerator = lazy(loadUrlSlugGenerator);
const UtmBuilderTool = lazy(loadUtmBuilderTool);
const LlmsTxtGenerator = lazy(loadLlmsTxtGenerator);
const HttpStatusCheckerTool = lazy(loadHttpStatusCheckerTool);
const RedirectCheckerTool = lazy(loadRedirectCheckerTool);
const RobotsTxtTesterTool = lazy(loadRobotsTxtTesterTool);
const SitemapValidatorTool = lazy(loadSitemapValidatorTool);
const MetaTagAnalyzerTool = lazy(loadMetaTagAnalyzerTool);
const OpenGraphCheckerTool = lazy(loadOpenGraphCheckerTool);
const BrokenLinkCheckerTool = lazy(loadBrokenLinkCheckerTool);
const GoogleIndexCheckerTool = lazy(loadGoogleIndexCheckerTool);
const YouTubeTagGeneratorTool = lazy(loadYouTubeTagGeneratorTool);
const YouTubeTitleGeneratorTool = lazy(loadYouTubeTitleGeneratorTool);
const YouTubeDescriptionGeneratorTool = lazy(loadYouTubeDescriptionGeneratorTool);
const YouTubeHashtagGeneratorTool = lazy(loadYouTubeHashtagGeneratorTool);
const BlogTitleGeneratorTool = lazy(loadBlogTitleGeneratorTool);
const MetaDescriptionGeneratorTool = lazy(loadMetaDescriptionGeneratorTool);
const FaqGeneratorTool = lazy(loadFaqGeneratorTool);
const QuestionKeywordFinderTool = lazy(loadQuestionKeywordFinderTool);
const KeywordClusterTool = lazy(loadKeywordClusterTool);
const ImageToTextTool = lazy(loadImageToTextTool);
const ImageTranslatorTool = lazy(loadImageTranslatorTool);
const TextToImageTool = lazy(loadTextToImageTool);
const ImageCompressorTool = lazy(loadImageCompressorTool);
const ImageResizerTool = lazy(loadImageResizerTool);
const ImageConverterTool = lazy(loadImageConverterTool);
const ImageToWordTool = lazy(loadImageToWordTool);
const ImageToPdfTool = lazy(loadImageToPdfTool);
const PdfToWordTool = lazy(loadPdfToWordTool);
const WordToPdfTool = lazy(loadWordToPdfTool);
const MergePdfTool = lazy(loadMergePdfTool);
const SplitPdfTool = lazy(loadSplitPdfTool);
const RotatePdfTool = lazy(loadRotatePdfTool);
const DeletePdfPagesTool = lazy(loadDeletePdfPagesTool);
const PdfToImageTool = lazy(loadPdfToImageTool);
const PdfToTextTool = lazy(loadPdfToTextTool);
const AiContentDetectorTool = lazy(loadAiContentDetectorTool);
const AiHumanizerTool = lazy(loadAiHumanizerTool);
const ParaphrasingTool = lazy(loadParaphrasingTool);
const GrammarCheckerTool = lazy(loadGrammarCheckerTool);
const TextSummarizerTool = lazy(loadTextSummarizerTool);
const ArticleRewriterTool = lazy(loadArticleRewriterTool);
const AiEssayWriterTool = lazy(loadAiEssayWriterTool);
const InvisibleCharacterTool = lazy(loadInvisibleCharacterTool);
const CaseConverterTool = lazy(loadCaseConverterTool);
const TextCompareTool = lazy(loadTextCompareTool);
const RemoveLineBreaksTool = lazy(loadRemoveLineBreaksTool);
const LoremIpsumGeneratorTool = lazy(loadLoremIpsumGeneratorTool);
const TextToSpeechTool = lazy(loadTextToSpeechTool);
const SmallTextGeneratorTool = lazy(loadSmallTextGeneratorTool);
const ReverseTextTool = lazy(loadReverseTextTool);
const CharacterCounterTool = lazy(loadCharacterCounterTool);
const CompressPdfTool = lazy(loadCompressPdfTool);
const TextToPdfTool = lazy(loadTextToPdfTool);
const ExcelToPdfTool = lazy(loadExcelToPdfTool);
const PdfToExcelTool = lazy(loadPdfToExcelTool);
const ImageToExcelTool = lazy(loadImageToExcelTool);
const BackgroundRemoverTool = lazy(loadBackgroundRemoverTool);
const ImageCropperTool = lazy(loadImageCropperTool);
const ImageRotatorTool = lazy(loadImageRotatorTool);
const QrCodeGeneratorTool = lazy(loadQrCodeGeneratorTool);
const QrCodeScannerTool = lazy(loadQrCodeScannerTool);
const ReadabilityCheckerTool = lazy(loadReadabilityCheckerTool);
const SentenceCounterTool = lazy(loadSentenceCounterTool);
const OnlineNotepadTool = lazy(loadOnlineNotepadTool);

function RouteLoadingFallback() {
  return (
    <div className="w-full min-h-[120vh] py-20 flex flex-col items-center justify-start space-y-3">
      <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
      <span className="text-xs font-semibold text-text-muted">Loading SEO Tool…</span>
    </div>
  );
}

const FOOTER_PLACEHOLDER = (
  <div className="cv-footer bg-surface border-t border-border mt-16 min-h-[520px]" aria-hidden="true" />
);

function BelowFoldFooter({ footerConfig }: { footerConfig: SiteConfig['footer'] }) {
  const [visible, setVisible] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (visible) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    let cleaned = false;
    let obs: IntersectionObserver | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const show = () => {
      if (cleaned) return;
      cleaned = true;
      obs?.disconnect();
      if (timer) clearTimeout(timer);
      window.removeEventListener('scroll', show);
      window.removeEventListener('wheel', show);
      window.removeEventListener('touchstart', show);
      startTransition(() => setVisible(true));
    };

    obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.05)) {
          show();
        }
      },
      { threshold: 0.05 }
    );
    obs.observe(node);

    window.addEventListener('scroll', show, { passive: true, once: true });
    window.addEventListener('wheel', show, { passive: true, once: true });
    window.addEventListener('touchstart', show, { passive: true, once: true });
    timer = setTimeout(show, 3800);

    return () => {
      cleaned = true;
      obs?.disconnect();
      if (timer) clearTimeout(timer);
      window.removeEventListener('scroll', show);
      window.removeEventListener('wheel', show);
      window.removeEventListener('touchstart', show);
    };
  }, [visible]);

  if (!visible) {
    return (
      <div
        ref={sentinelRef}
        className="cv-footer bg-surface border-t border-border mt-16 min-h-[520px]"
        aria-hidden="true"
      />
    );
  }

  return (
    <Suspense fallback={FOOTER_PLACEHOLDER}>
      <Footer footerConfig={footerConfig} />
    </Suspense>
  );
}

function DeferredCookieBanner() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (mounted) return;
    let cleaned = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const show = () => {
      if (cleaned) return;
      cleaned = true;
      if (timer) clearTimeout(timer);
      window.removeEventListener('pointerdown', show);
      window.removeEventListener('keydown', show);
      window.removeEventListener('scroll', show);
      window.removeEventListener('aiseo:open-cookie-settings', show);
      startTransition(() => setMounted(true));
    };

    window.addEventListener('pointerdown', show, { passive: true, once: true });
    window.addEventListener('keydown', show, { passive: true, once: true });
    window.addEventListener('scroll', show, { passive: true, once: true });
    window.addEventListener('aiseo:open-cookie-settings', show, { once: true });
    timer = setTimeout(show, 3800);

    return () => {
      cleaned = true;
      if (timer) clearTimeout(timer);
      window.removeEventListener('pointerdown', show);
      window.removeEventListener('keydown', show);
      window.removeEventListener('scroll', show);
      window.removeEventListener('aiseo:open-cookie-settings', show);
    };
  }, [mounted]);

  if (!mounted) return null;

  return (
    <Suspense fallback={null}>
      <CookieConsentBanner />
    </Suspense>
  );
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isEmbedMode, setIsEmbedMode] = useState(false);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(getStoredSiteConfig());
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, []);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const embedActive = urlParams.get('embed') === 'true' || location.pathname.startsWith('/embed/');
    setIsEmbedMode(embedActive);

    const paramTheme = urlParams.get('theme');
    if (embedActive && (paramTheme === 'dark' || paramTheme === 'light')) {
      document.documentElement.setAttribute('data-theme', paramTheme);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', paramTheme === 'dark' ? '#0B1120' : '#2563EB');
      }
    }
  }, [location.pathname, location.search]);

  useEffect(() => {
    initAnalytics();

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const embedActive = urlParams.get('embed') === 'true' || window.location.pathname.startsWith('/embed/');
        const paramTheme = urlParams.get('theme');
        if (embedActive && (paramTheme === 'dark' || paramTheme === 'light')) return;
        const saved = localStorage.getItem('theme');
        if (saved === 'dark' || saved === 'light') return;
        const next = mq.matches ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', next);
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) {
          meta.setAttribute('content', next === 'dark' ? '#0B1120' : '#2563EB');
        }
      } catch {}
    };
    mq.addEventListener?.('change', handleSystemChange);
    return () => mq.removeEventListener?.('change', handleSystemChange);
  }, []);

  useEffect(() => {
    trackPageView(location.pathname);
  }, [location.pathname]);

  const handleSaveSiteConfig = (newConfig: SiteConfig) => {
    setSiteConfig(newConfig);
    saveStoredSiteConfig(newConfig);
  };

  return (
    <div className="min-h-screen bg-bg flex flex-col font-sans text-text antialiased">
      {/* Head & SEO Meta Manager */}
      <HeadManager />

      {/* Navigation Header */}
      {!isEmbedMode && (
        <Navbar
          headerConfig={siteConfig.header}
          onOpenSearch={() => setSearchOpen(true)}
        />
      )}

      {/* Global Ctrl+K Search Modal */}
      {searchOpen && (
        <Suspense fallback={null}>
          <CommandSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
        </Suspense>
      )}

      {/* Main Container */}
      <main data-app-main="true" className="flex-1 min-h-[100vh] max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            {/* Home Route (Overview of all tools + embedded Keyword Research) */}
            <Route path="/" element={<HomePage onOpenSearch={() => setSearchOpen(true)} />} />

            {/* Dedicated Tool Routes */}
            <Route
              path="/keyword-research"
              element={
                <KeywordResearch
                  onExploreKeyword={(_kw) => {
                    navigate('/keyword-explorer');
                  }}
                />
              }
            />
            <Route
              path="/keyword-generator"
              element={
                <KeywordGenerator
                  onExploreKeyword={(_kw) => {
                    navigate('/keyword-explorer');
                  }}
                />
              }
            />
            <Route
              path="/keyword-explorer"
              element={
                <KeywordExplorer
                  onExploreKeyword={(_kw) => {
                    navigate('/keyword-research');
                  }}
                />
              }
            />
            <Route path="/website-traffic-checker" element={<WebsiteTrafficCheckerTool />} />
            <Route path="/serp-snippet-preview" element={<SeoMetaOptimizer />} />
            <Route path="/image-alt-text-generator" element={<ImageAltGenerator />} />
            <Route
              path="/schema-markup-generator"
              element={
                <SchemaGenerator
                  key="/schema-markup-generator"
                  initialSchemaType="Article"
                  pagePath="/schema-markup-generator"
                />
              }
            />
            <Route
              path="/schema-markup-generator/local-business"
              element={
                <SchemaGenerator
                  key="/schema-markup-generator/local-business"
                  initialSchemaType="LocalBusiness"
                  pagePath="/schema-markup-generator/local-business"
                />
              }
            />
            <Route
              path="/schema-markup-generator/product"
              element={
                <SchemaGenerator
                  key="/schema-markup-generator/product"
                  initialSchemaType="Product"
                  pagePath="/schema-markup-generator/product"
                />
              }
            />
            <Route
              path="/schema-markup-generator/article"
              element={
                <SchemaGenerator
                  key="/schema-markup-generator/article"
                  initialSchemaType="Article"
                  pagePath="/schema-markup-generator/article"
                />
              }
            />
            <Route
              path="/schema-markup-generator/event"
              element={
                <SchemaGenerator
                  key="/schema-markup-generator/event"
                  initialSchemaType="Event"
                  pagePath="/schema-markup-generator/event"
                />
              }
            />
            <Route
              path="/schema-markup-generator/recipe"
              element={
                <SchemaGenerator
                  key="/schema-markup-generator/recipe"
                  initialSchemaType="Recipe"
                  pagePath="/schema-markup-generator/recipe"
                />
              }
            />
            <Route
              path="/schema-markup-generator/organization"
              element={
                <SchemaGenerator
                  key="/schema-markup-generator/organization"
                  initialSchemaType="Organization"
                  pagePath="/schema-markup-generator/organization"
                />
              }
            />
            <Route
              path="/schema-markup-generator/breadcrumb"
              element={
                <SchemaGenerator
                  key="/schema-markup-generator/breadcrumb"
                  initialSchemaType="BreadcrumbList"
                  pagePath="/schema-markup-generator/breadcrumb"
                />
              }
            />
            <Route
              path="/schema-markup-generator/video"
              element={
                <SchemaGenerator
                  key="/schema-markup-generator/video"
                  initialSchemaType="VideoObject"
                  pagePath="/schema-markup-generator/video"
                />
              }
            />
            <Route
              path="/schema-markup-generator/job-posting"
              element={
                <SchemaGenerator
                  key="/schema-markup-generator/job-posting"
                  initialSchemaType="JobPosting"
                  pagePath="/schema-markup-generator/job-posting"
                />
              }
            />
            <Route path="/content-audit" element={<ContentDensityAnalyzer />} />
            <Route path="/content-outline-generator" element={<BlogOutlineBuilder />} />
            <Route path="/robots-txt-sitemap-generator" element={<RobotsSitemapGenerator />} />
            <Route path="/meta-tag-generator" element={<MetaTagGenerator />} />
            <Route path="/title-meta-length-checker" element={<TitleMetaLengthChecker />} />
            <Route path="/keyword-density-checker" element={<KeywordDensityChecker />} />
            <Route path="/heading-structure-checker" element={<HeadingStructureChecker />} />
            <Route path="/word-counter" element={<WordCounterTool />} />
            <Route path="/open-graph-generator" element={<OpenGraphGenerator />} />
            <Route path="/hreflang-tag-generator" element={<HreflangTagGenerator />} />
            <Route path="/canonical-tag-generator" element={<CanonicalTagGenerator />} />
            <Route path="/redirect-generator" element={<RedirectGenerator />} />
            <Route path="/url-slug-generator" element={<UrlSlugGenerator />} />
            <Route path="/utm-builder" element={<UtmBuilderTool />} />
            <Route path="/llms-txt-generator" element={<LlmsTxtGenerator />} />
            <Route path="/http-status-checker" element={<HttpStatusCheckerTool />} />
            <Route path="/redirect-checker" element={<RedirectCheckerTool />} />
            <Route path="/robots-txt-tester" element={<RobotsTxtTesterTool />} />
            <Route path="/sitemap-validator" element={<SitemapValidatorTool />} />
            <Route path="/meta-tag-analyzer" element={<MetaTagAnalyzerTool />} />
            <Route path="/open-graph-checker" element={<OpenGraphCheckerTool />} />
            <Route path="/broken-link-checker" element={<BrokenLinkCheckerTool />} />
            <Route path="/google-index-checker" element={<GoogleIndexCheckerTool />} />
            <Route
              path="/youtube-tag-generator"
              element={
                <YouTubeTagGeneratorTool
                  key="/youtube-tag-generator"
                  pagePath="/youtube-tag-generator"
                  presetMode="default"
                />
              }
            />
            <Route
              path="/youtube-tag-generator-for-shorts"
              element={
                <YouTubeTagGeneratorTool
                  key="/youtube-tag-generator-for-shorts"
                  pagePath="/youtube-tag-generator-for-shorts"
                  presetMode="shorts"
                />
              }
            />
            <Route path="/youtube-title-generator" element={<YouTubeTitleGeneratorTool />} />
            <Route path="/youtube-description-generator" element={<YouTubeDescriptionGeneratorTool />} />
            <Route path="/youtube-hashtag-generator" element={<YouTubeHashtagGeneratorTool />} />
            <Route path="/blog-title-generator" element={<BlogTitleGeneratorTool />} />
            <Route path="/meta-description-generator" element={<MetaDescriptionGeneratorTool />} />
            <Route path="/faq-generator" element={<FaqGeneratorTool />} />
            <Route path="/question-keyword-finder" element={<QuestionKeywordFinderTool />} />
            <Route path="/keyword-cluster-tool" element={<KeywordClusterTool />} />
            <Route path="/image-to-text" element={<ImageToTextTool />} />
            <Route path="/image-translator" element={<ImageTranslatorTool />} />
            <Route path="/text-to-image" element={<TextToImageTool />} />
            <Route
              path="/image-compressor"
              element={<ImageCompressorTool key="/image-compressor" pagePath="/image-compressor" />}
            />
            <Route
              path="/compress-image-to-20kb"
              element={
                <ImageCompressorTool
                  key="/compress-image-to-20kb"
                  pagePath="/compress-image-to-20kb"
                  targetSizeKb={20}
                />
              }
            />
            <Route
              path="/compress-image-to-50kb"
              element={
                <ImageCompressorTool
                  key="/compress-image-to-50kb"
                  pagePath="/compress-image-to-50kb"
                  targetSizeKb={50}
                />
              }
            />
            <Route
              path="/compress-image-to-100kb"
              element={
                <ImageCompressorTool
                  key="/compress-image-to-100kb"
                  pagePath="/compress-image-to-100kb"
                  targetSizeKb={100}
                />
              }
            />
            <Route
              path="/image-resizer"
              element={
                <ImageResizerTool
                  key="/image-resizer"
                  pagePath="/image-resizer"
                  presetMode="default"
                />
              }
            />
            <Route
              path="/passport-size-photo-resizer"
              element={
                <ImageResizerTool
                  key="/passport-size-photo-resizer"
                  pagePath="/passport-size-photo-resizer"
                  presetMode="passport"
                />
              }
            />
            <Route
              path="/image-converter"
              element={
                <ImageConverterTool
                  key="/image-converter"
                  pagePath="/image-converter"
                  defaultTargetFormat="webp"
                  allowedSourceTypes={['png', 'jpeg', 'webp']}
                />
              }
            />
            <Route
              path="/jpg-to-png"
              element={
                <ImageConverterTool
                  key="/jpg-to-png"
                  pagePath="/jpg-to-png"
                  defaultTargetFormat="png"
                  allowedSourceTypes={['jpeg']}
                />
              }
            />
            <Route
              path="/png-to-jpg"
              element={
                <ImageConverterTool
                  key="/png-to-jpg"
                  pagePath="/png-to-jpg"
                  defaultTargetFormat="jpeg"
                  allowedSourceTypes={['png']}
                />
              }
            />
            <Route
              path="/png-to-webp"
              element={
                <ImageConverterTool
                  key="/png-to-webp"
                  pagePath="/png-to-webp"
                  defaultTargetFormat="webp"
                  allowedSourceTypes={['png']}
                />
              }
            />
            <Route
              path="/webp-to-jpg"
              element={
                <ImageConverterTool
                  key="/webp-to-jpg"
                  pagePath="/webp-to-jpg"
                  defaultTargetFormat="jpeg"
                  allowedSourceTypes={['webp']}
                />
              }
            />
            <Route path="/image-to-word" element={<ImageToWordTool />} />
            <Route
              path="/image-to-pdf"
              element={
                <ImageToPdfTool
                  key="/image-to-pdf"
                  pagePath="/image-to-pdf"
                  allowedSourceTypes={['png', 'jpeg', 'webp']}
                />
              }
            />
            <Route
              path="/jpg-to-pdf"
              element={
                <ImageToPdfTool
                  key="/jpg-to-pdf"
                  pagePath="/jpg-to-pdf"
                  allowedSourceTypes={['jpeg']}
                />
              }
            />
            <Route
              path="/png-to-pdf"
              element={
                <ImageToPdfTool
                  key="/png-to-pdf"
                  pagePath="/png-to-pdf"
                  allowedSourceTypes={['png']}
                />
              }
            />
            <Route path="/image-to-excel" element={<ImageToExcelTool />} />
            <Route path="/background-remover" element={<BackgroundRemoverTool />} />
            <Route path="/crop-image" element={<ImageCropperTool />} />
            <Route path="/rotate-image" element={<ImageRotatorTool />} />
            <Route path="/qr-code-generator" element={<QrCodeGeneratorTool />} />
            <Route path="/qr-code-scanner" element={<QrCodeScannerTool />} />
            <Route path="/pdf-to-word" element={<PdfToWordTool />} />
            <Route path="/word-to-pdf" element={<WordToPdfTool />} />
            <Route path="/merge-pdf" element={<MergePdfTool />} />
            <Route path="/split-pdf" element={<SplitPdfTool />} />
            <Route path="/rotate-pdf" element={<RotatePdfTool />} />
            <Route path="/delete-pdf-pages" element={<DeletePdfPagesTool />} />
            <Route
              path="/pdf-to-image"
              element={
                <PdfToImageTool
                  key="/pdf-to-image"
                  pagePath="/pdf-to-image"
                  presetFormat="png"
                />
              }
            />
            <Route
              path="/pdf-to-jpg"
              element={
                <PdfToImageTool
                  key="/pdf-to-jpg"
                  pagePath="/pdf-to-jpg"
                  presetFormat="jpeg"
                />
              }
            />
            <Route
              path="/pdf-to-png"
              element={
                <PdfToImageTool
                  key="/pdf-to-png"
                  pagePath="/pdf-to-png"
                  presetFormat="png"
                />
              }
            />
            <Route path="/pdf-to-text" element={<PdfToTextTool />} />
            <Route path="/compress-pdf" element={<CompressPdfTool />} />
            <Route path="/text-to-pdf" element={<TextToPdfTool />} />
            <Route path="/excel-to-pdf" element={<ExcelToPdfTool />} />
            <Route path="/pdf-to-excel" element={<PdfToExcelTool />} />
            <Route path="/ai-content-detector" element={<AiContentDetectorTool />} />
            <Route path="/ai-humanizer" element={<AiHumanizerTool />} />
            <Route path="/paraphrasing-tool" element={<ParaphrasingTool />} />
            <Route path="/grammar-checker" element={<GrammarCheckerTool />} />
            <Route path="/text-summarizer" element={<TextSummarizerTool />} />
            <Route path="/article-rewriter" element={<ArticleRewriterTool />} />
            <Route path="/ai-essay-writer" element={<AiEssayWriterTool />} />
            <Route
              path="/invisible-character"
              element={
                <InvisibleCharacterTool
                  key="/invisible-character"
                  pagePath="/invisible-character"
                  presetPlatform="default"
                />
              }
            />
            <Route
              path="/invisible-character-for-whatsapp"
              element={
                <InvisibleCharacterTool
                  key="/invisible-character-for-whatsapp"
                  pagePath="/invisible-character-for-whatsapp"
                  presetPlatform="whatsapp"
                />
              }
            />
            <Route
              path="/invisible-character-for-free-fire"
              element={
                <InvisibleCharacterTool
                  key="/invisible-character-for-free-fire"
                  pagePath="/invisible-character-for-free-fire"
                  presetPlatform="free-fire"
                />
              }
            />
            <Route path="/case-converter" element={<CaseConverterTool />} />
            <Route path="/text-compare" element={<TextCompareTool />} />
            <Route path="/remove-line-breaks" element={<RemoveLineBreaksTool />} />
            <Route path="/lorem-ipsum-generator" element={<LoremIpsumGeneratorTool />} />
            <Route path="/text-to-speech" element={<TextToSpeechTool />} />
            <Route path="/small-text-generator" element={<SmallTextGeneratorTool />} />
            <Route path="/reverse-text" element={<ReverseTextTool />} />
            <Route path="/character-counter" element={<CharacterCounterTool />} />
            <Route path="/readability-checker" element={<ReadabilityCheckerTool />} />
            <Route path="/sentence-counter" element={<SentenceCounterTool />} />
            <Route path="/online-notepad" element={<OnlineNotepadTool />} />

            {/* 6 Consolidated Category Hub Pages */}
            <Route path="/seo-tools" element={<CategoryPage />} />
            <Route path="/video-tools" element={<CategoryPage />} />
            <Route path="/ai-writing-tools" element={<CategoryPage />} />
            <Route path="/image-tools" element={<CategoryPage />} />
            <Route path="/pdf-tools" element={<CategoryPage />} />
            <Route path="/text-tools" element={<CategoryPage />} />

            {/* Guides & Content Marketing Hub */}
            <Route path="/guides" element={<GuidesPage />} />
            <Route path="/guides/:slug" element={<GuideArticlePage />} />

            {/* Company & Legal Pages */}
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="/terms-of-service" element={<TermsOfServicePage />} />
            <Route path="/affiliate-disclosure" element={<AffiliateDisclosurePage />} />
            <Route path="/hire-an-expert" element={<HireAnExpertPage />} />
            <Route path="/pro" element={<ProPage />} />
            <Route path="/embed-tools" element={<EmbedPage />} />
            <Route path="/embed" element={<Navigate to="/embed-tools" replace />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/admin" element={<AdminPage onConfigUpdated={handleSaveSiteConfig} />} />

            {/* Catch-all Real 404 Route */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>

      {/* Clean Footer & Cookie Consent */}
      {!isEmbedMode && (
        <>
          <BelowFoldFooter footerConfig={siteConfig.footer} />
          <DeferredCookieBanner />
        </>
      )}
    </div>
  );
}
