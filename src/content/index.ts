import { ToolSeoContent } from './types';
import { HOME_FAQS } from './home';
import { keywordResearchContent } from './keyword-research';
import { keywordGeneratorContent } from './keyword-generator';
import { keywordExplorerContent } from './keyword-explorer';
import { websiteTrafficCheckerContent } from './website-traffic-checker';
import { serpSnippetPreviewContent } from './serp-snippet-preview';
import { imageAltTextGeneratorContent } from './image-alt-text-generator';
import { schemaMarkupGeneratorContent } from './schema-markup-generator';
import { contentAuditContent } from './content-audit';
import { contentOutlineGeneratorContent } from './content-outline-generator';
import { robotsTxtSitemapGeneratorContent } from './robots-txt-sitemap-generator';
import { metaTagGeneratorContent } from './meta-tag-generator';
import { titleMetaLengthCheckerContent } from './title-meta-length-checker';
import { keywordDensityCheckerContent } from './keyword-density-checker';
import { headingStructureCheckerContent } from './heading-structure-checker';
import { wordCounterContent } from './word-counter';
import { openGraphGeneratorContent } from './open-graph-generator';
import { hreflangTagGeneratorContent } from './hreflang-tag-generator';
import { canonicalTagGeneratorContent } from './canonical-tag-generator';
import { redirectGeneratorContent } from './redirect-generator';
import { urlSlugGeneratorContent } from './url-slug-generator';
import { utmBuilderContent } from './utm-builder';
import { llmsTxtGeneratorContent } from './llms-txt-generator';
import { httpStatusCheckerContent } from './http-status-checker';
import { redirectCheckerContent } from './redirect-checker';
import { robotsTxtTesterContent } from './robots-txt-tester';
import { sitemapValidatorContent } from './sitemap-validator';
import { metaTagAnalyzerContent } from './meta-tag-analyzer';
import { openGraphCheckerContent } from './open-graph-checker';
import { brokenLinkCheckerContent } from './broken-link-checker';
import { googleIndexCheckerContent } from './google-index-checker';
import { youtubeTagGeneratorContent } from './youtube-tag-generator';
import { youtubeTitleGeneratorContent } from './youtube-title-generator';
import { youtubeDescriptionGeneratorContent } from './youtube-description-generator';
import { youtubeHashtagGeneratorContent } from './youtube-hashtag-generator';
import { blogTitleGeneratorContent } from './blog-title-generator';
import { metaDescriptionGeneratorContent } from './meta-description-generator';
import { faqGeneratorContent } from './faq-generator';
import { questionKeywordFinderContent } from './question-keyword-finder';
import { keywordClusterToolContent } from './keyword-cluster-tool';
import {
  imageToTextContent,
  imageTranslatorContent,
  textToImageContent,
  imageToWordContent,
  imageToPdfContent,
} from './image-tools-ocr-gen';
import {
  imageCompressorContent,
  imageResizerContent,
  imageConverterContent,
  jpgToPngContent,
  pngToJpgContent,
  pngToWebpContent,
  webpToJpgContent,
} from './image-tools-edit';
import {
  pdfToWordContent,
  wordToPdfContent,
  pdfToImageContent,
  pdfToTextContent,
} from './pdf-tools-convert';
import {
  mergePdfContent,
  splitPdfContent,
  rotatePdfContent,
  deletePdfPagesContent,
} from './pdf-tools-organize';
import {
  aiContentDetectorContent,
  aiHumanizerContent,
  paraphrasingToolContent,
  grammarCheckerContent,
} from './ai-writing-tools-1';
import {
  textSummarizerContent,
  articleRewriterContent,
  aiEssayWriterContent,
} from './ai-writing-tools-2';
import {
  invisibleCharacterContent,
  caseConverterContent,
  textCompareContent,
  removeLineBreaksContent,
  loremIpsumGeneratorContent,
} from './text-tools-1';
import {
  textToSpeechContent,
  smallTextGeneratorContent,
  reverseTextContent,
  characterCounterContent,
} from './text-tools-2';
import { SCHEMA_SUBPAGE_CONTENT_MAP } from './schema-subpages';
import {
  compressImage20kbContent,
  compressImage50kbContent,
  compressImage100kbContent,
  passportPhotoResizerContent,
  invisibleCharacterWhatsappContent,
  invisibleCharacterFreeFireContent,
  youtubeTagGeneratorShortsContent,
} from './preset-pages';
import {
  jpgToPdfContent,
  pngToPdfContent,
  pdfToJpgContent,
  pdfToPngContent,
  compressPdfContent,
  textToPdfContent,
  excelToPdfContent,
  pdfToExcelContent,
} from './pdf-tools-extra';
import {
  imageToExcelContent,
  backgroundRemoverContent,
  cropImageContent,
  rotateImageContent,
  qrCodeGeneratorContent,
  qrCodeScannerContent,
} from './image-tools-extra';
import {
  readabilityCheckerContent,
  sentenceCounterContent,
  onlineNotepadContent,
} from './text-tools-extra';

export * from './types';
export * from './home';
export {
  keywordResearchContent,
  keywordGeneratorContent,
  keywordExplorerContent,
  websiteTrafficCheckerContent,
  serpSnippetPreviewContent,
  imageAltTextGeneratorContent,
  schemaMarkupGeneratorContent,
  contentAuditContent,
  contentOutlineGeneratorContent,
  robotsTxtSitemapGeneratorContent,
  metaTagGeneratorContent,
  titleMetaLengthCheckerContent,
  keywordDensityCheckerContent,
  headingStructureCheckerContent,
  wordCounterContent,
  openGraphGeneratorContent,
  hreflangTagGeneratorContent,
  canonicalTagGeneratorContent,
  redirectGeneratorContent,
  urlSlugGeneratorContent,
  utmBuilderContent,
  llmsTxtGeneratorContent,
  httpStatusCheckerContent,
  redirectCheckerContent,
  robotsTxtTesterContent,
  sitemapValidatorContent,
  metaTagAnalyzerContent,
  openGraphCheckerContent,
  brokenLinkCheckerContent,
  googleIndexCheckerContent,
  youtubeTagGeneratorContent,
  youtubeTitleGeneratorContent,
  youtubeDescriptionGeneratorContent,
  youtubeHashtagGeneratorContent,
  blogTitleGeneratorContent,
  metaDescriptionGeneratorContent,
  faqGeneratorContent,
  questionKeywordFinderContent,
  keywordClusterToolContent,
  imageToTextContent,
  imageTranslatorContent,
  textToImageContent,
  imageCompressorContent,
  imageResizerContent,
  imageConverterContent,
  jpgToPngContent,
  pngToJpgContent,
  pngToWebpContent,
  webpToJpgContent,
  imageToWordContent,
  imageToPdfContent,
  pdfToWordContent,
  wordToPdfContent,
  mergePdfContent,
  splitPdfContent,
  rotatePdfContent,
  deletePdfPagesContent,
  pdfToImageContent,
  pdfToTextContent,
  aiContentDetectorContent,
  aiHumanizerContent,
  paraphrasingToolContent,
  grammarCheckerContent,
  textSummarizerContent,
  articleRewriterContent,
  aiEssayWriterContent,
  invisibleCharacterContent,
  caseConverterContent,
  textCompareContent,
  removeLineBreaksContent,
  loremIpsumGeneratorContent,
  textToSpeechContent,
  smallTextGeneratorContent,
  reverseTextContent,
  characterCounterContent,
  compressImage20kbContent,
  compressImage50kbContent,
  compressImage100kbContent,
  passportPhotoResizerContent,
  invisibleCharacterWhatsappContent,
  invisibleCharacterFreeFireContent,
  youtubeTagGeneratorShortsContent,
  jpgToPdfContent,
  pngToPdfContent,
  pdfToJpgContent,
  pdfToPngContent,
  compressPdfContent,
  textToPdfContent,
  excelToPdfContent,
  pdfToExcelContent,
  imageToExcelContent,
  backgroundRemoverContent,
  cropImageContent,
  rotateImageContent,
  qrCodeGeneratorContent,
  qrCodeScannerContent,
  readabilityCheckerContent,
  sentenceCounterContent,
  onlineNotepadContent,
};
export * from './schema-subpages';

export const TOOL_CONTENT_MAP: Record<string, ToolSeoContent> = {
  '/keyword-research': keywordResearchContent,
  '/keyword-generator': keywordGeneratorContent,
  '/keyword-explorer': keywordExplorerContent,
  '/website-traffic-checker': websiteTrafficCheckerContent,
  '/serp-snippet-preview': serpSnippetPreviewContent,
  '/image-alt-text-generator': imageAltTextGeneratorContent,
  '/schema-markup-generator': schemaMarkupGeneratorContent,
  '/content-audit': contentAuditContent,
  '/content-outline-generator': contentOutlineGeneratorContent,
  '/robots-txt-sitemap-generator': robotsTxtSitemapGeneratorContent,
  '/meta-tag-generator': metaTagGeneratorContent,
  '/title-meta-length-checker': titleMetaLengthCheckerContent,
  '/keyword-density-checker': keywordDensityCheckerContent,
  '/heading-structure-checker': headingStructureCheckerContent,
  '/word-counter': wordCounterContent,
  '/open-graph-generator': openGraphGeneratorContent,
  '/hreflang-tag-generator': hreflangTagGeneratorContent,
  '/canonical-tag-generator': canonicalTagGeneratorContent,
  '/redirect-generator': redirectGeneratorContent,
  '/url-slug-generator': urlSlugGeneratorContent,
  '/utm-builder': utmBuilderContent,
  '/llms-txt-generator': llmsTxtGeneratorContent,
  '/http-status-checker': httpStatusCheckerContent,
  '/redirect-checker': redirectCheckerContent,
  '/robots-txt-tester': robotsTxtTesterContent,
  '/sitemap-validator': sitemapValidatorContent,
  '/meta-tag-analyzer': metaTagAnalyzerContent,
  '/open-graph-checker': openGraphCheckerContent,
  '/broken-link-checker': brokenLinkCheckerContent,
  '/google-index-checker': googleIndexCheckerContent,
  '/youtube-tag-generator': youtubeTagGeneratorContent,
  '/youtube-title-generator': youtubeTitleGeneratorContent,
  '/youtube-description-generator': youtubeDescriptionGeneratorContent,
  '/youtube-hashtag-generator': youtubeHashtagGeneratorContent,
  '/blog-title-generator': blogTitleGeneratorContent,
  '/meta-description-generator': metaDescriptionGeneratorContent,
  '/faq-generator': faqGeneratorContent,
  '/question-keyword-finder': questionKeywordFinderContent,
  '/keyword-cluster-tool': keywordClusterToolContent,
  '/image-to-text': imageToTextContent,
  '/image-translator': imageTranslatorContent,
  '/text-to-image': textToImageContent,
  '/image-compressor': imageCompressorContent,
  '/image-resizer': imageResizerContent,
  '/image-converter': imageConverterContent,
  '/jpg-to-png': jpgToPngContent,
  '/png-to-jpg': pngToJpgContent,
  '/png-to-webp': pngToWebpContent,
  '/webp-to-jpg': webpToJpgContent,
  '/image-to-word': imageToWordContent,
  '/image-to-pdf': imageToPdfContent,
  '/pdf-to-word': pdfToWordContent,
  '/word-to-pdf': wordToPdfContent,
  '/merge-pdf': mergePdfContent,
  '/split-pdf': splitPdfContent,
  '/rotate-pdf': rotatePdfContent,
  '/delete-pdf-pages': deletePdfPagesContent,
  '/pdf-to-image': pdfToImageContent,
  '/pdf-to-text': pdfToTextContent,
  '/ai-content-detector': aiContentDetectorContent,
  '/ai-humanizer': aiHumanizerContent,
  '/paraphrasing-tool': paraphrasingToolContent,
  '/grammar-checker': grammarCheckerContent,
  '/text-summarizer': textSummarizerContent,
  '/article-rewriter': articleRewriterContent,
  '/ai-essay-writer': aiEssayWriterContent,
  '/invisible-character': invisibleCharacterContent,
  '/case-converter': caseConverterContent,
  '/text-compare': textCompareContent,
  '/remove-line-breaks': removeLineBreaksContent,
  '/lorem-ipsum-generator': loremIpsumGeneratorContent,
  '/text-to-speech': textToSpeechContent,
  '/small-text-generator': smallTextGeneratorContent,
  '/reverse-text': reverseTextContent,
  '/character-counter': characterCounterContent,
  '/compress-image-to-20kb': compressImage20kbContent,
  '/compress-image-to-50kb': compressImage50kbContent,
  '/compress-image-to-100kb': compressImage100kbContent,
  '/passport-size-photo-resizer': passportPhotoResizerContent,
  '/invisible-character-for-whatsapp': invisibleCharacterWhatsappContent,
  '/invisible-character-for-free-fire': invisibleCharacterFreeFireContent,
  '/youtube-tag-generator-for-shorts': youtubeTagGeneratorShortsContent,
  '/jpg-to-pdf': jpgToPdfContent,
  '/png-to-pdf': pngToPdfContent,
  '/pdf-to-jpg': pdfToJpgContent,
  '/pdf-to-png': pdfToPngContent,
  '/compress-pdf': compressPdfContent,
  '/text-to-pdf': textToPdfContent,
  '/excel-to-pdf': excelToPdfContent,
  '/pdf-to-excel': pdfToExcelContent,
  '/image-to-excel': imageToExcelContent,
  '/background-remover': backgroundRemoverContent,
  '/crop-image': cropImageContent,
  '/rotate-image': rotateImageContent,
  '/qr-code-generator': qrCodeGeneratorContent,
  '/qr-code-scanner': qrCodeScannerContent,
  '/readability-checker': readabilityCheckerContent,
  '/sentence-counter': sentenceCounterContent,
  '/online-notepad': onlineNotepadContent,
  ...SCHEMA_SUBPAGE_CONTENT_MAP,
};

export function getToolContentByPath(path: string): ToolSeoContent | undefined {
  const normalized = path === '' ? '/' : path.replace(/\/+$/, '') || '/';
  return TOOL_CONTENT_MAP[normalized];
}

export { generateFaqSchemaJsonLd, generateHomeFaqSchemaJsonLd } from './faqSchema';
export function generateHomeFaqSchemaJsonLdDefault() {
  return HOME_FAQS;
}
