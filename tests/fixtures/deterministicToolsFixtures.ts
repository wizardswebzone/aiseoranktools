import type { CaseMode, LineBreakMode, ReverseMode } from '../../src/utils/textToolsDeterministic';
import type {
  HreflangRow,
  MetaTagInput,
  RedirectPlatform,
  RedirectRuleInput,
  SlugOptions,
  UtmParamsInput,
} from '../../src/utils/seoToolsDeterministic';

// ---------------------------------------------------------------------------
// 1. Case Converter (15 cases)
// ---------------------------------------------------------------------------
export const CASE_CONVERTER_FIXTURES: Array<{
  id: string;
  input: string;
  mode: CaseMode;
  expected: string;
}> = [
  { id: 'cc-01', input: 'hello world', mode: 'upper', expected: 'HELLO WORLD' },
  { id: 'cc-02', input: 'SEO Tools 2026', mode: 'lower', expected: 'seo tools 2026' },
  { id: 'cc-03', input: 'the guide to seo in 2026', mode: 'title', expected: 'The Guide to Seo in 2026' },
  { id: 'cc-04', input: 'what is indexing at scale', mode: 'title', expected: 'What Is Indexing at Scale' },
  { id: 'cc-05', input: 'ALL CAPS SENTENCE. second one! third?', mode: 'sentence', expected: 'All caps sentence. Second one! Third?' },
  { id: 'cc-06', input: 'first line\nSECOND LINE', mode: 'sentence', expected: 'First line\nSecond line' },
  { id: 'cc-07', input: 'user profile settings', mode: 'camel', expected: 'userProfileSettings' },
  { id: 'cc-08', input: 'hello-world_test case', mode: 'camel', expected: 'helloWorldTestCase' },
  { id: 'cc-09', input: 'userProfileSettings', mode: 'snake', expected: 'user_profile_settings' },
  { id: 'cc-10', input: 'Technical SEO Audit 2026', mode: 'snake', expected: 'technical_seo_audit_2026' },
  { id: 'cc-11', input: 'userProfileSettings', mode: 'kebab', expected: 'user-profile-settings' },
  { id: 'cc-12', input: 'Technical_SEO  Audit!', mode: 'kebab', expected: 'technical-seo-audit' },
  { id: 'cc-13', input: 'abcdef', mode: 'alternating', expected: 'aBcDeF' },
  { id: 'cc-14', input: 'a1b2 c!', mode: 'alternating', expected: 'a1B2 c!' },
  { id: 'cc-15', input: '', mode: 'upper', expected: '' },
];

// ---------------------------------------------------------------------------
// 2. Reverse Text (15 cases)
// ---------------------------------------------------------------------------
export const REVERSE_TEXT_FIXTURES: Array<{
  id: string;
  input: string;
  mode: ReverseMode;
  expected: string;
}> = [
  { id: 'rev-01', input: 'abcdef', mode: 'characters', expected: 'fedcba' },
  { id: 'rev-02', input: 'SEO 2026!', mode: 'characters', expected: '!6202 OES' },
  { id: 'rev-03', input: 'one two three', mode: 'words-order', expected: 'three two one' },
  { id: 'rev-04', input: 'alpha beta\ngamma delta', mode: 'words-order', expected: 'beta alpha\ndelta gamma' },
  { id: 'rev-05', input: 'hello world', mode: 'each-word', expected: 'olleh dlrow' },
  { id: 'rev-06', input: 'fast  seo', mode: 'each-word', expected: 'tsaf  oes' },
  { id: 'rev-07', input: 'line 1\nline 2\nline 3', mode: 'lines-order', expected: 'line 3\nline 2\nline 1' },
  { id: 'rev-08', input: 'single', mode: 'lines-order', expected: 'single' },
  { id: 'rev-09', input: 'abc', mode: 'mirror-flip', expected: 'ɔqɐ' },
  { id: 'rev-10', input: 'hello!', mode: 'mirror-flip', expected: '¡ollǝɥ' },
  { id: 'rev-11', input: 'racecar', mode: 'characters', expected: 'racecar' },
  { id: 'rev-12', input: '12345', mode: 'characters', expected: '54321' },
  { id: 'rev-13', input: '  keep   spaces  ', mode: 'words-order', expected: 'spaces keep' },
  { id: 'rev-14', input: 'a\nb', mode: 'each-word', expected: 'a\nb' },
  { id: 'rev-15', input: '', mode: 'characters', expected: '' },
];

// ---------------------------------------------------------------------------
// 3. Remove Line Breaks (15 cases)
// ---------------------------------------------------------------------------
export const REMOVE_LINE_BREAKS_FIXTURES: Array<{
  id: string;
  input: string;
  mode: LineBreakMode;
  separator?: string;
  trimEachLine?: boolean;
  expected: string;
}> = [
  { id: 'rlb-01', input: 'line one\nline two\nline three', mode: 'remove-all', expected: 'line one line two line three' },
  { id: 'rlb-02', input: 'line one\r\nline two\r\n', mode: 'remove-all', expected: 'line one line two' },
  { id: 'rlb-03', input: '  apple  \n  banana  \n  cherry  ', mode: 'remove-all', separator: ', ', expected: 'apple, banana, cherry' },
  { id: 'rlb-04', input: 'a\nb\nc', mode: 'remove-all', separator: '', expected: 'abc' },
  { id: 'rlb-05', input: 'para 1 line a\npara 1 line b\n\npara 2 line a\npara 2 line b', mode: 'keep-paragraphs', expected: 'para 1 line a para 1 line b\n\npara 2 line a para 2 line b' },
  { id: 'rlb-06', input: 'first\n\n\n\nsecond', mode: 'keep-paragraphs', expected: 'first\n\nsecond' },
  { id: 'rlb-07', input: 'first\n\n\nsecond\n\nthird', mode: 'collapse-blank-lines', expected: 'first\nsecond\nthird' },
  { id: 'rlb-08', input: '  one  \n  \n  two  ', mode: 'collapse-blank-lines', trimEachLine: true, expected: 'one\ntwo' },
  { id: 'rlb-09', input: '  one  \n  two  ', mode: 'remove-all', separator: '|', trimEachLine: false, expected: '  one  |  two  ' },
  { id: 'rlb-10', input: 'single line', mode: 'remove-all', expected: 'single line' },
  { id: 'rlb-11', input: '   \n   \n   ', mode: 'remove-all', expected: '' },
  { id: 'rlb-12', input: 'item 1\nitem 2\n\nitem 3', mode: 'keep-paragraphs', separator: ' | ', expected: 'item 1 | item 2\n\nitem 3' },
  { id: 'rlb-13', input: 'col1\rcol2\rcol3', mode: 'remove-all', separator: ';', expected: 'col1;col2;col3' },
  { id: 'rlb-14', input: '\n\nlead\n\ntail\n\n', mode: 'keep-paragraphs', expected: 'lead\n\ntail' },
  { id: 'rlb-15', input: '', mode: 'collapse-blank-lines', expected: '' },
];

// ---------------------------------------------------------------------------
// 4. Text Compare / Diff (15 cases)
// ---------------------------------------------------------------------------
export const TEXT_COMPARE_FIXTURES: Array<{
  id: string;
  left: string;
  right: string;
  options?: { ignoreCase?: boolean; trimWhitespace?: boolean; ignoreBlankLines?: boolean };
  expected: { addedCount: number; removedCount: number; unchangedCount: number; similarityPercent: number };
}> = [
  { id: 'tc-01', left: 'a\nb\nc', right: 'a\nb\nc', expected: { addedCount: 0, removedCount: 0, unchangedCount: 3, similarityPercent: 100 } },
  { id: 'tc-02', left: 'a\nb', right: 'a\nx\nb', expected: { addedCount: 1, removedCount: 0, unchangedCount: 2, similarityPercent: 67 } },
  { id: 'tc-03', left: 'a\nb\nc', right: 'a\nc', expected: { addedCount: 0, removedCount: 1, unchangedCount: 2, similarityPercent: 67 } },
  { id: 'tc-04', left: 'old title', right: 'new title', expected: { addedCount: 1, removedCount: 1, unchangedCount: 0, similarityPercent: 0 } },
  { id: 'tc-05', left: 'Hello World', right: 'hello world', options: { ignoreCase: false }, expected: { addedCount: 1, removedCount: 1, unchangedCount: 0, similarityPercent: 0 } },
  { id: 'tc-06', left: 'Hello World', right: 'hello world', options: { ignoreCase: true }, expected: { addedCount: 0, removedCount: 0, unchangedCount: 1, similarityPercent: 100 } },
  { id: 'tc-07', left: '  foo   bar  ', right: 'foo bar', options: { trimWhitespace: true }, expected: { addedCount: 0, removedCount: 0, unchangedCount: 1, similarityPercent: 100 } },
  { id: 'tc-08', left: '  foo   bar  ', right: 'foo bar', options: { trimWhitespace: false }, expected: { addedCount: 1, removedCount: 1, unchangedCount: 0, similarityPercent: 0 } },
  { id: 'tc-09', left: 'one\n\ntwo', right: 'one\ntwo', options: { ignoreBlankLines: true }, expected: { addedCount: 0, removedCount: 0, unchangedCount: 2, similarityPercent: 100 } },
  { id: 'tc-10', left: 'one\n\ntwo', right: 'one\ntwo', options: { ignoreBlankLines: false }, expected: { addedCount: 0, removedCount: 1, unchangedCount: 2, similarityPercent: 67 } },
  { id: 'tc-11', left: '', right: '', options: { ignoreBlankLines: true }, expected: { addedCount: 0, removedCount: 0, unchangedCount: 0, similarityPercent: 100 } },
  { id: 'tc-12', left: 'line 1\nline 2', right: 'line 1\nline 2\nline 3\nline 4', expected: { addedCount: 2, removedCount: 0, unchangedCount: 2, similarityPercent: 50 } },
  { id: 'tc-13', left: '1\n2\n3\n4', right: '1\n4', expected: { addedCount: 0, removedCount: 2, unchangedCount: 2, similarityPercent: 50 } },
  { id: 'tc-14', left: 'Alpha\nBeta\nGamma', right: 'alpha\nDelta\ngamma', options: { ignoreCase: true }, expected: { addedCount: 1, removedCount: 1, unchangedCount: 2, similarityPercent: 50 } },
  { id: 'tc-15', left: 'keep\ndrop\nkeep2', right: 'keep\ninsert\nkeep2', expected: { addedCount: 1, removedCount: 1, unchangedCount: 2, similarityPercent: 50 } },
];

// ---------------------------------------------------------------------------
// 5. URL Slug Generator (15 cases)
// ---------------------------------------------------------------------------
export const SLUG_FIXTURES: Array<{
  id: string;
  input: string;
  options?: SlugOptions;
  expected: string;
}> = [
  { id: 'slug-01', input: 'Hello World', expected: 'hello-world' },
  { id: 'slug-02', input: 'The Best Guide to SEO in 2026!', options: { removeStopWords: true }, expected: 'best-guide-seo-2026' },
  { id: 'slug-03', input: 'The Best Guide to SEO in 2026!', options: { removeStopWords: false }, expected: 'the-best-guide-to-seo-in-2026' },
  { id: 'slug-04', input: 'Café Crème Brûlée', expected: 'cafe-creme-brulee' },
  { id: 'slug-05', input: 'Große Straße München', expected: 'grosse-strasse-munchen' },
  { id: 'slug-06', input: 'Æsop & Œuvre øresund', expected: 'aesop-oeuvre-oresund' },
  { id: 'slug-07', input: 'İstanbul Şehir Łódź', expected: 'istanbul-sehir-lodz' },
  { id: 'slug-08', input: 'Привет мир SEO', expected: 'privet-mir-seo' },
  { id: 'slug-09', input: 'Launch 🚀 Checklist ✨ 2026 🎉', expected: 'launch-checklist-2026' },
  { id: 'slug-10', input: 'Python Snake Case Mode', options: { separator: '_' }, expected: 'python_snake_case_mode' },
  { id: 'slug-11', input: 'Keep UpperCase Brand', options: { lowercase: false }, expected: 'Keep-UpperCase-Brand' },
  { id: 'slug-12', input: 'Complete Technical SEO Audit Checklist For Large Websites', options: { maxLength: 30 }, expected: 'complete-technical-seo-audit' },
  { id: 'slug-13', input: 'Supercalifragilisticexpialidocious', options: { maxLength: 10 }, expected: 'supercalif' },
  { id: 'slug-14', input: 'the and of', options: { removeStopWords: true }, expected: 'the-and-of' },
  { id: 'slug-15', input: '   --- !!!   ', expected: '' },
];

// ---------------------------------------------------------------------------
// 6. UTM Builder (15 cases)
// ---------------------------------------------------------------------------
export const UTM_BUILDER_FIXTURES: Array<{
  id: string;
  input: UtmParamsInput;
  expectedFinalUrl: string;
  expectedIsValid: boolean;
  expectedWarningSubstring?: string;
}> = [
  {
    id: 'utm-01',
    input: { baseUrl: 'https://example.com/pricing', utmSource: 'google', utmMedium: 'cpc', utmCampaign: 'spring sale' },
    expectedFinalUrl: 'https://example.com/pricing?utm_source=google&utm_medium=cpc&utm_campaign=spring_sale',
    expectedIsValid: true,
  },
  {
    id: 'utm-02',
    input: { baseUrl: 'example.com/blog', utmSource: 'newsletter', utmMedium: 'email', utmCampaign: 'weekly' },
    expectedFinalUrl: 'https://example.com/blog?utm_source=newsletter&utm_medium=email&utm_campaign=weekly',
    expectedIsValid: true,
    expectedWarningSubstring: 'Added missing https://',
  },
  {
    id: 'utm-03',
    input: { baseUrl: 'https://example.com/page', utmSource: 'Facebook Ads', utmMedium: 'Paid Social', utmCampaign: 'Q2 Launch', spaceReplacement: '-', lowercase: true },
    expectedFinalUrl: 'https://example.com/page?utm_source=facebook-ads&utm_medium=paid-social&utm_campaign=q2-launch',
    expectedIsValid: true,
  },
  {
    id: 'utm-04',
    input: { baseUrl: 'https://example.com/page', utmSource: 'LinkedIn', utmMedium: 'social', utmCampaign: 'B2B_Brand', lowercase: false },
    expectedFinalUrl: 'https://example.com/page?utm_source=LinkedIn&utm_medium=social&utm_campaign=B2B_Brand',
    expectedIsValid: true,
  },
  {
    id: 'utm-05',
    input: { baseUrl: 'https://example.com/page', utmSource: 'my source', utmMedium: 'email', utmCampaign: 'digest', spaceReplacement: 'encode' },
    expectedFinalUrl: 'https://example.com/page?utm_source=my+source&utm_medium=email&utm_campaign=digest',
    expectedIsValid: true,
  },
  {
    id: 'utm-06',
    input: { baseUrl: 'https://example.com/page?ref=home&utm_source=old', utmSource: 'bing', utmMedium: 'cpc', utmCampaign: 'search' },
    expectedFinalUrl: 'https://example.com/page?ref=home&utm_source=bing&utm_medium=cpc&utm_campaign=search',
    expectedIsValid: true,
  },
  {
    id: 'utm-07',
    input: { baseUrl: 'https://example.com/page#pricing', utmSource: 'youtube', utmMedium: 'video', utmCampaign: 'demo', utmTerm: 'seo tools', utmContent: 'description link' },
    expectedFinalUrl: 'https://example.com/page?utm_source=youtube&utm_medium=video&utm_campaign=demo&utm_term=seo_tools&utm_content=description_link#pricing',
    expectedIsValid: true,
  },
  {
    id: 'utm-08',
    input: { baseUrl: '', utmSource: 'google', utmMedium: 'cpc', utmCampaign: 'test' },
    expectedFinalUrl: '',
    expectedIsValid: false,
    expectedWarningSubstring: 'Enter a destination website URL',
  },
  {
    id: 'utm-09',
    input: { baseUrl: 'http://example.com:8080/app', utmSource: 'partner', utmMedium: 'referral', utmCampaign: 'affiliate' },
    expectedFinalUrl: 'http://example.com:8080/app?utm_source=partner&utm_medium=referral&utm_campaign=affiliate',
    expectedIsValid: true,
  },
  {
    id: 'utm-10',
    input: { baseUrl: 'https://example.com', utmSource: 'twitter', utmMedium: '', utmCampaign: '' },
    expectedFinalUrl: 'https://example.com/?utm_source=twitter',
    expectedIsValid: true,
    expectedWarningSubstring: 'utm_medium is recommended',
  },
  {
    id: 'utm-11',
    input: { baseUrl: 'https://example.com', utmSource: '', utmMedium: '', utmCampaign: '' },
    expectedFinalUrl: 'https://example.com/',
    expectedIsValid: false,
    expectedWarningSubstring: 'utm_source is recommended',
  },
  {
    id: 'utm-12',
    input: { baseUrl: '  https://shop.example.com/item  ', utmSource: '  ig ', utmMedium: ' story ', utmCampaign: ' promo ' },
    expectedFinalUrl: 'https://shop.example.com/item?utm_source=ig&utm_medium=story&utm_campaign=promo',
    expectedIsValid: true,
  },
  {
    id: 'utm-13',
    input: { baseUrl: 'ftp://files.example.com', utmSource: 'ftp', utmMedium: 'link', utmCampaign: 'dl' },
    expectedFinalUrl: '',
    expectedIsValid: false,
    expectedWarningSubstring: 'Destination URL is invalid',
  },
  {
    id: 'utm-14',
    input: { baseUrl: 'https://example.com/p', utmSource: 'reddit', utmMedium: 'social', utmCampaign: 'ama', utmContent: 'pinned post' },
    expectedFinalUrl: 'https://example.com/p?utm_source=reddit&utm_medium=social&utm_campaign=ama&utm_content=pinned_post',
    expectedIsValid: true,
  },
  {
    id: 'utm-15',
    input: { baseUrl: 'https://example.com/p', utmSource: 'quora', utmMedium: 'referral', utmCampaign: 'q1', utmTerm: 'backlinks' },
    expectedFinalUrl: 'https://example.com/p?utm_source=quora&utm_medium=referral&utm_campaign=q1&utm_term=backlinks',
    expectedIsValid: true,
  },
];

// ---------------------------------------------------------------------------
// 7. Redirect Generator (15 cases)
// ---------------------------------------------------------------------------
export const REDIRECT_FIXTURES: Array<{
  id: string;
  rules: RedirectRuleInput[];
  platform: RedirectPlatform;
  expectedValidCount: number;
  expectedCodeContains: string[];
  expectedWarningCount: number;
}> = [
  {
    id: 'red-01',
    rules: [{ source: '/old-page', destination: '/new-page', status: 301 }],
    platform: 'apache',
    expectedValidCount: 1,
    expectedCodeContains: ['RewriteEngine On', 'RewriteRule ^old-page$ /new-page [R=301,L]'],
    expectedWarningCount: 0,
  },
  {
    id: 'red-02',
    rules: [{ source: '/promo', destination: 'https://example.com/sale', status: 302 }],
    platform: 'apache',
    expectedValidCount: 1,
    expectedCodeContains: ['RewriteRule ^promo$ https://example.com/sale [R=302,L]'],
    expectedWarningCount: 0,
  },
  {
    id: 'red-03',
    rules: [{ source: '/old.html', destination: '/new', status: 301 }],
    platform: 'apache',
    expectedValidCount: 1,
    expectedCodeContains: ['RewriteRule ^old\\.html$ /new [R=301,L]'],
    expectedWarningCount: 0,
  },
  {
    id: 'red-04',
    rules: [{ source: '/legacy', destination: '/modern', status: 301 }],
    platform: 'nginx',
    expectedValidCount: 1,
    expectedCodeContains: ['rewrite ^/legacy$ /modern permanent;'],
    expectedWarningCount: 0,
  },
  {
    id: 'red-05',
    rules: [{ source: '/temp', destination: '/offer', status: 302 }],
    platform: 'nginx',
    expectedValidCount: 1,
    expectedCodeContains: ['rewrite ^/temp$ /offer redirect;'],
    expectedWarningCount: 0,
  },
  {
    id: 'red-06',
    rules: [{ source: '/blog', destination: '/articles', status: 301 }],
    platform: 'netlify',
    expectedValidCount: 1,
    expectedCodeContains: ['/blog  /articles  301'],
    expectedWarningCount: 0,
  },
  {
    id: 'red-07',
    rules: [{ source: '/temp', destination: '/beta', status: 302 }],
    platform: 'netlify',
    expectedValidCount: 1,
    expectedCodeContains: ['/temp  /beta  302'],
    expectedWarningCount: 0,
  },
  {
    id: 'red-08',
    rules: [
      { source: '/a', destination: '/b', status: 301 },
      { source: '/c', destination: '/d', status: 302 },
    ],
    platform: 'vercel',
    expectedValidCount: 2,
    expectedCodeContains: ['"permanent": true', '"permanent": false', '"source": "/a"', '"destination": "/d"'],
    expectedWarningCount: 0,
  },
  {
    id: 'red-09',
    rules: [{ source: '/cf-old', destination: '/cf-new', status: 301 }],
    platform: 'cloudflare',
    expectedValidCount: 1,
    expectedCodeContains: ['# Cloudflare Pages _redirects', '/cf-old /cf-new 301'],
    expectedWarningCount: 0,
  },
  {
    id: 'red-10',
    rules: [{ source: 'https://mysite.com/old-path', destination: 'new-path', status: 301 }],
    platform: 'cloudflare',
    expectedValidCount: 1,
    expectedCodeContains: ['/old-path /new-path 301'],
    expectedWarningCount: 0,
  },
  {
    id: 'red-11',
    rules: [{ source: '/same', destination: '/same', status: 301 }],
    platform: 'nginx',
    expectedValidCount: 0,
    expectedCodeContains: ['# Add at least one valid redirect rule'],
    expectedWarningCount: 1,
  },
  {
    id: 'red-12',
    rules: [{ source: '/only-src', destination: '', status: 301 }],
    platform: 'apache',
    expectedValidCount: 0,
    expectedCodeContains: ['# Add at least one valid redirect rule'],
    expectedWarningCount: 1,
  },
  {
    id: 'red-13',
    rules: [],
    platform: 'vercel',
    expectedValidCount: 0,
    expectedCodeContains: ['"redirects": []'],
    expectedWarningCount: 0,
  },
  {
    id: 'red-14',
    rules: [{ source: 'no-leading-slash', destination: 'target-slug', status: 301 }],
    platform: 'netlify',
    expectedValidCount: 1,
    expectedCodeContains: ['/no-leading-slash  /target-slug  301'],
    expectedWarningCount: 0,
  },
  {
    id: 'red-15',
    rules: [
      { source: '/loop', destination: '/loop', status: 301 },
      { source: '/good', destination: '/better', status: 301 },
    ],
    platform: 'cloudflare',
    expectedValidCount: 1,
    expectedCodeContains: ['/good /better 301'],
    expectedWarningCount: 1,
  },
];

// ---------------------------------------------------------------------------
// 8. Hreflang Generator (15 cases)
// ---------------------------------------------------------------------------
export const HREFLANG_FIXTURES: Array<{
  id: string;
  rows: HreflangRow[];
  xDefaultUrl?: string;
  currentPageUrl?: string;
  expectedValid: boolean;
  expectedEntryCount: number;
  expectedHtmlContains?: string;
  expectedErrorSubstring?: string;
}> = [
  {
    id: 'hr-01',
    rows: [
      { language: 'en', region: 'US', url: 'https://example.com/en-us' },
      { language: 'es', region: 'ES', url: 'https://example.com/es-es' },
    ],
    xDefaultUrl: 'https://example.com/',
    currentPageUrl: 'https://example.com/en-us',
    expectedValid: true,
    expectedEntryCount: 3,
    expectedHtmlContains: '<link rel="alternate" hreflang="en-US" href="https://example.com/en-us" />',
  },
  {
    id: 'hr-02',
    rows: [{ language: 'fr', url: 'https://example.com/fr' }],
    xDefaultUrl: 'https://example.com/',
    expectedValid: true,
    expectedEntryCount: 2,
    expectedHtmlContains: 'hreflang="fr"',
  },
  {
    id: 'hr-03',
    rows: [{ language: 'en', region: 'UK', url: 'https://example.com/en-uk' }],
    xDefaultUrl: 'https://example.com/',
    expectedValid: false,
    expectedEntryCount: 2,
    expectedErrorSubstring: 'use "GB"',
  },
  {
    id: 'hr-04',
    rows: [{ language: 'en', region: 'GB', url: 'https://example.com/en-gb' }],
    xDefaultUrl: 'https://example.com/',
    expectedValid: true,
    expectedEntryCount: 2,
    expectedHtmlContains: 'hreflang="en-GB"',
  },
  {
    id: 'hr-05',
    rows: [{ language: 'xx', url: 'https://example.com/xx' }],
    xDefaultUrl: 'https://example.com/',
    expectedValid: false,
    expectedEntryCount: 2,
    expectedErrorSubstring: 'ISO 639-1',
  },
  {
    id: 'hr-06',
    rows: [{ language: 'en', region: 'ZZ', url: 'https://example.com/zz' }],
    xDefaultUrl: 'https://example.com/',
    expectedValid: false,
    expectedEntryCount: 2,
    expectedErrorSubstring: 'ISO 3166-1',
  },
  {
    id: 'hr-07',
    rows: [
      { language: 'de', url: 'https://example.com/de' },
      { language: 'de', url: 'https://example.com/de-2' },
    ],
    xDefaultUrl: 'https://example.com/',
    expectedValid: false,
    expectedEntryCount: 3,
    expectedErrorSubstring: 'Duplicate hreflang',
  },
  {
    id: 'hr-08',
    rows: [{ language: 'ur', region: 'PK', url: 'https://example.com/ur-pk' }],
    xDefaultUrl: 'https://example.com/',
    expectedValid: true,
    expectedEntryCount: 2,
    expectedHtmlContains: 'hreflang="ur-PK"',
  },
  {
    id: 'hr-09',
    rows: [{ language: 'ar', region: 'AE', url: 'https://example.com/ar-ae' }],
    xDefaultUrl: 'https://example.com/',
    expectedValid: true,
    expectedEntryCount: 2,
    expectedHtmlContains: 'hreflang="ar-AE"',
  },
  {
    id: 'hr-10',
    rows: [{ language: 'en', url: '/relative-path' }],
    xDefaultUrl: 'https://example.com/',
    expectedValid: false,
    expectedEntryCount: 2,
    expectedErrorSubstring: 'absolute URL',
  },
  {
    id: 'hr-11',
    rows: [{ language: 'ja', url: 'https://example.com/ja' }],
    xDefaultUrl: 'invalid-xdefault',
    expectedValid: false,
    expectedEntryCount: 2,
    expectedErrorSubstring: 'x-default URL must be an absolute URL',
  },
  {
    id: 'hr-12',
    rows: [{ language: 'es', url: 'https://example.com/es' }],
    currentPageUrl: 'https://example.com/fr',
    expectedValid: false,
    expectedEntryCount: 1,
    expectedErrorSubstring: 'Missing reciprocal self-reference',
  },
  {
    id: 'hr-13',
    rows: [{ language: 'pt', region: 'br', url: 'https://example.com/pt-br/' }],
    currentPageUrl: 'https://example.com/pt-br',
    xDefaultUrl: 'https://example.com/',
    expectedValid: true,
    expectedEntryCount: 2,
    expectedHtmlContains: 'hreflang="pt-BR"',
  },
  {
    id: 'hr-14',
    rows: [{ language: '', url: 'https://example.com/only-url' }],
    xDefaultUrl: 'https://example.com/',
    expectedValid: false,
    expectedEntryCount: 1,
    expectedErrorSubstring: 'Missing ISO 639-1',
  },
  {
    id: 'hr-15',
    rows: [],
    expectedValid: false,
    expectedEntryCount: 0,
  },
];

// ---------------------------------------------------------------------------
// 9. Canonical Tag Generator (15 cases)
// ---------------------------------------------------------------------------
export const CANONICAL_FIXTURES: Array<{
  id: string;
  canonicalUrl: string;
  inspectedUrl?: string;
  expectedValid: boolean;
  expectedCleanedUrl: string;
  expectedHtmlTag: string;
  expectedIssueSubstring?: string;
}> = [
  {
    id: 'can-01',
    canonicalUrl: 'https://example.com/blog/seo',
    expectedValid: true,
    expectedCleanedUrl: 'https://example.com/blog/seo',
    expectedHtmlTag: '<link rel="canonical" href="https://example.com/blog/seo" />',
  },
  {
    id: 'can-02',
    canonicalUrl: '',
    expectedValid: false,
    expectedCleanedUrl: '',
    expectedHtmlTag: '',
    expectedIssueSubstring: 'Enter a target canonical URL',
  },
  {
    id: 'can-03',
    canonicalUrl: '/relative/path',
    expectedValid: false,
    expectedCleanedUrl: '/relative/path',
    expectedHtmlTag: '<link rel="canonical" href="/relative/path" />',
    expectedIssueSubstring: 'Relative canonical URL',
  },
  {
    id: 'can-04',
    canonicalUrl: 'http://example.com/page',
    expectedValid: true,
    expectedCleanedUrl: 'http://example.com/page',
    expectedHtmlTag: '<link rel="canonical" href="http://example.com/page" />',
    expectedIssueSubstring: 'insecure http://',
  },
  {
    id: 'can-05',
    canonicalUrl: 'https://example.com/page#section-2',
    expectedValid: true,
    expectedCleanedUrl: 'https://example.com/page',
    expectedHtmlTag: '<link rel="canonical" href="https://example.com/page#section-2" />',
    expectedIssueSubstring: 'Fragment identifier',
  },
  {
    id: 'can-06',
    canonicalUrl: 'https://example.com/page?utm_source=google&utm_medium=cpc',
    expectedValid: false,
    expectedCleanedUrl: 'https://example.com/page',
    expectedHtmlTag: '<link rel="canonical" href="https://example.com/page?utm_source=google&amp;utm_medium=cpc" />',
    expectedIssueSubstring: 'Tracking parameter(s) detected',
  },
  {
    id: 'can-07',
    canonicalUrl: 'https://example.com/page?fbclid=xyz123&gclid=abc',
    expectedValid: false,
    expectedCleanedUrl: 'https://example.com/page',
    expectedHtmlTag: '<link rel="canonical" href="https://example.com/page?fbclid=xyz123&amp;gclid=abc" />',
    expectedIssueSubstring: 'fbclid, gclid',
  },
  {
    id: 'can-08',
    canonicalUrl: 'https://example.com/products?page=2',
    expectedValid: true,
    expectedCleanedUrl: 'https://example.com/products?page=2',
    expectedHtmlTag: '<link rel="canonical" href="https://example.com/products?page=2" />',
    expectedIssueSubstring: 'Query parameters detected (page)',
  },
  {
    id: 'can-09',
    canonicalUrl: 'https://example.com/MixedCasePath',
    expectedValid: true,
    expectedCleanedUrl: 'https://example.com/MixedCasePath',
    expectedHtmlTag: '<link rel="canonical" href="https://example.com/MixedCasePath" />',
    expectedIssueSubstring: 'Uppercase characters detected',
  },
  {
    id: 'can-10',
    canonicalUrl: 'https://example.com/guide/',
    inspectedUrl: 'https://example.com/guide',
    expectedValid: true,
    expectedCleanedUrl: 'https://example.com/guide/',
    expectedHtmlTag: '<link rel="canonical" href="https://example.com/guide/" />',
    expectedIssueSubstring: 'Trailing slash mismatch',
  },
  {
    id: 'can-11',
    canonicalUrl: 'https://example.com/canonical-target',
    inspectedUrl: 'https://otherdomain.com/syndicated-post',
    expectedValid: true,
    expectedCleanedUrl: 'https://example.com/canonical-target',
    expectedHtmlTag: '<link rel="canonical" href="https://example.com/canonical-target" />',
    expectedIssueSubstring: 'Cross-domain canonical detected',
  },
  {
    id: 'can-12',
    canonicalUrl: 'https://[invalid-host',
    expectedValid: false,
    expectedCleanedUrl: 'https://[invalid-host',
    expectedHtmlTag: '<link rel="canonical" href="https://[invalid-host" />',
    expectedIssueSubstring: 'malformed',
  },
  {
    id: 'can-13',
    canonicalUrl: 'https://example.com/shop?category=shoes&ref=email#top',
    expectedValid: false,
    expectedCleanedUrl: 'https://example.com/shop?category=shoes',
    expectedHtmlTag: '<link rel="canonical" href="https://example.com/shop?category=shoes&amp;ref=email#top" />',
    expectedIssueSubstring: 'ref',
  },
  {
    id: 'can-14',
    canonicalUrl: 'https://example.com',
    expectedValid: true,
    expectedCleanedUrl: 'https://example.com/',
    expectedHtmlTag: '<link rel="canonical" href="https://example.com" />',
  },
  {
    id: 'can-15',
    canonicalUrl: '  https://example.com/clean  ',
    expectedValid: true,
    expectedCleanedUrl: 'https://example.com/clean',
    expectedHtmlTag: '<link rel="canonical" href="https://example.com/clean" />',
  },
];

// ---------------------------------------------------------------------------
// 10. Meta Tag Generator (15 cases)
// ---------------------------------------------------------------------------
export const META_TAG_FIXTURES: Array<{
  id: string;
  input: MetaTagInput;
  expectedContains: string[];
  expectedWarningSubstring?: string;
}> = [
  {
    id: 'meta-01',
    input: { title: 'Best SEO Guide', description: 'Learn SEO step by step.', robotsIndex: 'index', robotsFollow: 'follow' },
    expectedContains: ['<title>Best SEO Guide</title>', '<meta name="description" content="Learn SEO step by step." />', '<meta name="robots" content="index, follow" />'],
  },
  {
    id: 'meta-02',
    input: { title: 'Private Page', description: 'Hidden page.', robotsIndex: 'noindex', robotsFollow: 'nofollow' },
    expectedContains: ['<meta name="robots" content="noindex, nofollow" />'],
  },
  {
    id: 'meta-03',
    input: {
      title: 'Archive Check',
      description: 'Desc',
      robotsIndex: 'index',
      robotsFollow: 'follow',
      robotsExtras: { noarchive: true, nosnippet: true, maxSnippet: '120', maxImagePreview: 'large' },
    },
    expectedContains: ['content="index, follow, noarchive, nosnippet, max-snippet:120, max-image-preview:large"'],
  },
  {
    id: 'meta-04',
    input: { title: 'Quote "Test" & <Check>', description: 'Safe & Sound', robotsIndex: 'index', robotsFollow: 'follow' },
    expectedContains: ['<title>Quote &quot;Test&quot; &amp; &lt;Check&gt;</title>', 'content="Safe &amp; Sound"'],
  },
  {
    id: 'meta-05',
    input: {
      title: 'T',
      description: 'D',
      canonicalUrl: 'https://example.com/p',
      robotsIndex: 'index',
      robotsFollow: 'follow',
    },
    expectedContains: ['<link rel="canonical" href="https://example.com/p" />'],
  },
  {
    id: 'meta-06',
    input: {
      title: 'Title',
      description: 'Desc',
      robotsIndex: 'index',
      robotsFollow: 'follow',
      author: 'Jane Doe',
      language: 'en-US',
      themeColor: '#2563EB',
    },
    expectedContains: ['<meta name="author" content="Jane Doe" />', '<meta http-equiv="content-language" content="en-US" />', '<meta name="theme-color" content="#2563EB" />'],
  },
  {
    id: 'meta-07',
    input: {
      title: 'OG Article',
      description: 'OG Description',
      canonicalUrl: 'https://example.com/article',
      robotsIndex: 'index',
      robotsFollow: 'follow',
      includeOpenGraph: true,
      ogType: 'article',
      ogImage: 'https://example.com/img.png',
      ogSiteName: 'AI SEO Rank Tools',
    },
    expectedContains: ['property="og:type" content="article"', 'property="og:url" content="https://example.com/article"', 'property="og:image" content="https://example.com/img.png"', 'property="og:site_name" content="AI SEO Rank Tools"'],
  },
  {
    id: 'meta-08',
    input: {
      title: 'TW Card',
      description: 'TW Desc',
      robotsIndex: 'index',
      robotsFollow: 'follow',
      includeTwitter: true,
      twitterCard: 'summary_large_image',
      twitterSite: 'aiseotools',
    },
    expectedContains: ['name="twitter:card" content="summary_large_image"', 'name="twitter:site" content="@aiseotools"'],
  },
  {
    id: 'meta-09',
    input: {
      title: 'TW Already Prefixed',
      description: 'TW Desc',
      robotsIndex: 'index',
      robotsFollow: 'follow',
      includeTwitter: true,
      twitterSite: '@brandhandle',
    },
    expectedContains: ['name="twitter:site" content="@brandhandle"'],
  },
  {
    id: 'meta-10',
    input: { title: 'A'.repeat(65), description: 'Okay desc', robotsIndex: 'index', robotsFollow: 'follow' },
    expectedContains: ['<title>' + 'A'.repeat(65) + '</title>'],
    expectedWarningSubstring: 'truncate past ~60 characters',
  },
  {
    id: 'meta-11',
    input: { title: 'Okay Title', description: 'B'.repeat(170), robotsIndex: 'index', robotsFollow: 'follow' },
    expectedContains: ['name="description"'],
    expectedWarningSubstring: 'truncate past ~155–160 characters',
  },
  {
    id: 'meta-12',
    input: { title: '', description: '', robotsIndex: 'index', robotsFollow: 'follow' },
    expectedContains: ['<meta charset="UTF-8" />'],
    expectedWarningSubstring: 'Title tag is empty',
  },
  {
    id: 'meta-13',
    input: { title: 'Rel Can', description: 'Desc', canonicalUrl: '/relative', robotsIndex: 'index', robotsFollow: 'follow' },
    expectedContains: ['href="/relative"'],
    expectedWarningSubstring: 'Canonical URL should be an absolute URL',
  },
  {
    id: 'meta-14',
    input: {
      title: 'Bad OG Image',
      description: 'Desc',
      robotsIndex: 'index',
      robotsFollow: 'follow',
      includeOpenGraph: true,
      ogImage: '/img.png',
    },
    expectedContains: ['property="og:image" content="/img.png"'],
    expectedWarningSubstring: 'og:image should be an absolute HTTPS URL',
  },
  {
    id: 'meta-15',
    input: { title: 'Custom Charset', description: 'Desc', charset: 'ISO-8859-1', viewport: 'width=1024', robotsIndex: 'index', robotsFollow: 'follow' },
    expectedContains: ['<meta charset="ISO-8859-1" />', '<meta name="viewport" content="width=1024" />'],
  },
];

// ---------------------------------------------------------------------------
// 11. Robots.txt Tester (16 cases — Google longest-match incl. * and $)
// ---------------------------------------------------------------------------
export const ROBOTS_TESTER_FIXTURES: Array<{
  id: string;
  robotsTxt: string;
  url: string;
  userAgent: string;
  expectedAllowed: boolean;
  expectedMatchedRule: string | null;
}> = [
  { id: 'rob-01', robotsTxt: 'User-agent: *\nDisallow: /admin/', url: '/admin/users', userAgent: 'Googlebot', expectedAllowed: false, expectedMatchedRule: 'Disallow: /admin/' },
  { id: 'rob-02', robotsTxt: 'User-agent: *\nDisallow: /admin/', url: '/blog/post', userAgent: 'Googlebot', expectedAllowed: true, expectedMatchedRule: null },
  { id: 'rob-03', robotsTxt: 'User-agent: *\nDisallow: /', url: '/robots.txt', userAgent: 'Googlebot', expectedAllowed: true, expectedMatchedRule: null },
  { id: 'rob-04', robotsTxt: 'User-agent: *\nDisallow:', url: '/anything', userAgent: 'Googlebot', expectedAllowed: true, expectedMatchedRule: null },
  { id: 'rob-05', robotsTxt: 'User-agent: *\nDisallow: /admin/\nAllow: /admin/public', url: '/admin/public/doc', userAgent: 'Googlebot', expectedAllowed: true, expectedMatchedRule: 'Allow: /admin/public' },
  { id: 'rob-06', robotsTxt: 'User-agent: *\nAllow: /p\nDisallow: /page', url: '/page/test', userAgent: 'Googlebot', expectedAllowed: false, expectedMatchedRule: 'Disallow: /page' },
  { id: 'rob-07', robotsTxt: 'User-agent: *\nDisallow: /same\nAllow: /same', url: '/same', userAgent: 'Googlebot', expectedAllowed: true, expectedMatchedRule: 'Allow: /same' },
  { id: 'rob-08', robotsTxt: 'User-agent: *\nDisallow: /*.pdf$', url: '/docs/report.pdf', userAgent: 'Googlebot', expectedAllowed: false, expectedMatchedRule: 'Disallow: /*.pdf$' },
  { id: 'rob-09', robotsTxt: 'User-agent: *\nDisallow: /*.pdf$', url: '/docs/report.pdf?download=1', userAgent: 'Googlebot', expectedAllowed: true, expectedMatchedRule: null },
  { id: 'rob-10', robotsTxt: 'User-agent: *\nDisallow: /fish*\nAllow: /fish/salmon', url: '/fish/salmon', userAgent: 'Googlebot', expectedAllowed: true, expectedMatchedRule: 'Allow: /fish/salmon' },
  { id: 'rob-11', robotsTxt: 'User-agent: *\nAllow: /*?s=\nDisallow: /*?*', url: '/catalog?sort=price', userAgent: 'Googlebot', expectedAllowed: false, expectedMatchedRule: 'Disallow: /*?*' },
  { id: 'rob-12', robotsTxt: 'User-agent: *\nDisallow: /private\n\nUser-agent: Googlebot\nAllow: /private', url: '/private/data', userAgent: 'Googlebot', expectedAllowed: true, expectedMatchedRule: 'Allow: /private' },
  { id: 'rob-13', robotsTxt: 'User-agent: Bingbot\nDisallow: /\n\nUser-agent: *\nAllow: /', url: '/home', userAgent: 'Googlebot', expectedAllowed: true, expectedMatchedRule: 'Allow: /' },
  { id: 'rob-14', robotsTxt: 'User-agent: *\nDisallow: /exact$\n', url: '/exact', userAgent: 'Googlebot', expectedAllowed: false, expectedMatchedRule: 'Disallow: /exact$' },
  { id: 'rob-15', robotsTxt: 'User-agent: *\nDisallow: /exact$\n', url: '/exact/sub', userAgent: 'Googlebot', expectedAllowed: true, expectedMatchedRule: null },
  { id: 'rob-16', robotsTxt: 'User-agent: *\nDisallow: /checkout/ # block cart', url: 'https://example.com/checkout/step-1', userAgent: 'Googlebot', expectedAllowed: false, expectedMatchedRule: 'Disallow: /checkout/' },
];

// ---------------------------------------------------------------------------
// 12. Keyword Density Checker (15 cases)
// ---------------------------------------------------------------------------
export const KEYWORD_DENSITY_FIXTURES: Array<{
  id: string;
  text: string;
  target: string;
  expectedTotalWords: number;
  expectedTargetCount: number;
  expectedPercentage: number;
  expectedStatus: 'optimal' | 'over_optimized' | 'low' | 'absent';
}> = [
  { id: 'kd-01', text: '', target: 'seo', expectedTotalWords: 0, expectedTargetCount: 0, expectedPercentage: 0, expectedStatus: 'absent' },
  { id: 'kd-02', text: 'Technical SEO improves rankings cleanly.', target: 'missing', expectedTotalWords: 5, expectedTargetCount: 0, expectedPercentage: 0, expectedStatus: 'absent' },
  { id: 'kd-03', text: `${Array(49).fill('alpha').join(' ')} seo`, target: 'seo', expectedTotalWords: 50, expectedTargetCount: 1, expectedPercentage: 2, expectedStatus: 'optimal' },
  { id: 'kd-04', text: 'seo '.repeat(10).trim(), target: 'seo', expectedTotalWords: 10, expectedTargetCount: 10, expectedPercentage: 100, expectedStatus: 'over_optimized' },
  { id: 'kd-05', text: `${Array(199).fill('alpha').join(' ')} beta`, target: 'beta', expectedTotalWords: 200, expectedTargetCount: 1, expectedPercentage: 0.5, expectedStatus: 'low' },
  { id: 'kd-06', text: 'SEO audits help SEO teams grow.', target: 'seo', expectedTotalWords: 6, expectedTargetCount: 2, expectedPercentage: 33.33, expectedStatus: 'over_optimized' },
  { id: 'kd-07', text: 'Best keyword research tools and keyword research workflow guide.', target: 'keyword research', expectedTotalWords: 9, expectedTargetCount: 2, expectedPercentage: 44.44, expectedStatus: 'over_optimized' },
  { id: 'kd-08', text: 'seo-tools are useful, not seo alone.', target: 'seo', expectedTotalWords: 6, expectedTargetCount: 1, expectedPercentage: 16.67, expectedStatus: 'over_optimized' },
  { id: 'kd-09', text: 'C++ speed and C++ safety matter.', target: 'c++', expectedTotalWords: 6, expectedTargetCount: 2, expectedPercentage: 33.33, expectedStatus: 'over_optimized' },
  { id: 'kd-10', text: 'Use long-tail keywords with long-tail strategy.', target: 'long-tail', expectedTotalWords: 6, expectedTargetCount: 2, expectedPercentage: 33.33, expectedStatus: 'over_optimized' },
  { id: 'kd-11', text: `${Array(98).fill('page').join(' ')} technical seo`, target: 'technical seo', expectedTotalWords: 100, expectedTargetCount: 1, expectedPercentage: 2, expectedStatus: 'optimal' },
  { id: 'kd-12', text: 'Optimización en español mejora la optimización técnica.', target: 'optimización', expectedTotalWords: 7, expectedTargetCount: 2, expectedPercentage: 28.57, expectedStatus: 'over_optimized' },
  { id: 'kd-13', text: 'تحسين محركات البحث يساعد في البحث العضوي.', target: 'البحث', expectedTotalWords: 7, expectedTargetCount: 2, expectedPercentage: 28.57, expectedStatus: 'over_optimized' },
  { id: 'kd-14', text: 'No overlapping: seo seo seo counts cleanly.', target: 'seo seo', expectedTotalWords: 7, expectedTargetCount: 1, expectedPercentage: 28.57, expectedStatus: 'over_optimized' },
  { id: 'kd-15', text: `${Array(97).fill('note').join(' ')} focus query target`, target: 'focus query target', expectedTotalWords: 100, expectedTargetCount: 1, expectedPercentage: 3, expectedStatus: 'low' },
];

// ---------------------------------------------------------------------------
// 13. Heading Checker (15 cases — inspectHtmlHeadingStructure)
// ---------------------------------------------------------------------------
export const HEADING_CHECKER_FIXTURES: Array<{
  id: string;
  html: string;
  expectedValid: boolean;
  expectedTotalHeadings: number;
  expectedCounts?: Partial<Record<1 | 2 | 3 | 4 | 5 | 6, number>>;
  expectedIssueCodes: string[];
}> = [
  { id: 'hc-01', html: '<h1>Title</h1><h2>Sub</h2><h3>Detail</h3>', expectedValid: true, expectedTotalHeadings: 3, expectedCounts: { 1: 1, 2: 1, 3: 1 }, expectedIssueCodes: [] },
  { id: 'hc-02', html: '', expectedValid: false, expectedTotalHeadings: 0, expectedIssueCodes: ['no_headings'] },
  { id: 'hc-03', html: '<p>Just a paragraph</p>', expectedValid: false, expectedTotalHeadings: 0, expectedIssueCodes: ['no_headings'] },
  { id: 'hc-04', html: '<h2>No H1 Here</h2><h3>Sub</h3>', expectedValid: false, expectedTotalHeadings: 2, expectedIssueCodes: ['missing_h1'] },
  { id: 'hc-05', html: '<h1>First H1</h1><h1>Second H1</h1>', expectedValid: false, expectedTotalHeadings: 2, expectedIssueCodes: ['multiple_h1'] },
  { id: 'hc-06', html: '<h1>Main</h1><h3>Jumped Level</h3>', expectedValid: false, expectedTotalHeadings: 2, expectedIssueCodes: ['skipped_level'] },
  { id: 'hc-07', html: '<h2>Intro</h2><h1>Main Title</h1>', expectedValid: false, expectedTotalHeadings: 2, expectedIssueCodes: ['h1_not_first'] },
  { id: 'hc-08', html: '<h1>Valid</h1><h2>   </h2>', expectedValid: false, expectedTotalHeadings: 2, expectedIssueCodes: ['empty_heading'] },
  { id: 'hc-09', html: '<!-- <h1>Commented</h1> --><h1>Real</h1><h2>Sub</h2>', expectedValid: true, expectedTotalHeadings: 2, expectedCounts: { 1: 1, 2: 1 }, expectedIssueCodes: [] },
  { id: 'hc-10', html: '<script>const x="<h1>Fake</h1>";</script><h1>Actual</h1>', expectedValid: true, expectedTotalHeadings: 1, expectedCounts: { 1: 1 }, expectedIssueCodes: [] },
  { id: 'hc-11', html: '<h1>A</h1><h2>B</h2><h3>C</h3><h4>D</h4><h5>E</h5><h6>F</h6>', expectedValid: true, expectedTotalHeadings: 6, expectedIssueCodes: [] },
  { id: 'hc-12', html: '<h1 class="hero" id="top"><span>Nested</span> Title &amp; Copy</h1>', expectedValid: true, expectedTotalHeadings: 1, expectedCounts: { 1: 1 }, expectedIssueCodes: [] },
  { id: 'hc-13', html: '<h1>One</h1><h2>Two</h2><h4>Skipped Three</h4>', expectedValid: false, expectedTotalHeadings: 3, expectedIssueCodes: ['skipped_level'] },
  { id: 'hc-14', html: '<h1>One</h1><h2>Two</h2><h3>Three</h3><h2>Back to Two</h2><h3>Sub</h3>', expectedValid: true, expectedTotalHeadings: 5, expectedIssueCodes: [] },
  { id: 'hc-15', html: '<style>/* <h2>Hidden</h2> */</style><h3>Only H3</h3>', expectedValid: false, expectedTotalHeadings: 1, expectedIssueCodes: ['missing_h1'] },
];

// ---------------------------------------------------------------------------
// 14. Title & Meta Pixel Width Checker (15 cases)
// ---------------------------------------------------------------------------
export const TITLE_META_PIXEL_FIXTURES: Array<{
  id: string;
  title: string;
  description: string;
  expectedTitleStatus: 'empty' | 'short' | 'optimal' | 'truncated';
  expectedDescStatus: 'empty' | 'short' | 'optimal' | 'truncated';
  expectedTitleDesktopTruncated: boolean;
  expectedDescDesktopTruncated: boolean;
}> = [
  { id: 'tm-01', title: '', description: '', expectedTitleStatus: 'empty', expectedDescStatus: 'empty', expectedTitleDesktopTruncated: false, expectedDescDesktopTruncated: false },
  { id: 'tm-02', title: 'Hi', description: 'Short desc.', expectedTitleStatus: 'short', expectedDescStatus: 'short', expectedTitleDesktopTruncated: false, expectedDescDesktopTruncated: false },
  { id: 'tm-03', title: 'Technical SEO Audit Checklist for Fast Growing Websites', description: 'Run a complete technical SEO audit to fix crawl errors, duplicate canonicals, broken redirects, and slow pages in under ten minutes with clear steps.', expectedTitleStatus: 'optimal', expectedDescStatus: 'optimal', expectedTitleDesktopTruncated: false, expectedDescDesktopTruncated: false },
  { id: 'tm-04', title: 'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW', description: 'Short.', expectedTitleStatus: 'truncated', expectedDescStatus: 'short', expectedTitleDesktopTruncated: true, expectedDescDesktopTruncated: false },
  { id: 'tm-05', title: 'iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii', description: 'iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii', expectedTitleStatus: 'optimal', expectedDescStatus: 'optimal', expectedTitleDesktopTruncated: false, expectedDescDesktopTruncated: false },
  { id: 'tm-06', title: 'Title With More Than Sixty Characters Exceeds The Exact Limit Here', description: 'Valid optimal meta description built carefully with enough concise words and useful details so search readers click with high confidence today.', expectedTitleStatus: 'truncated', expectedDescStatus: 'optimal', expectedTitleDesktopTruncated: true, expectedDescDesktopTruncated: false },
  { id: 'tm-07', title: 'Clean 45-Character SEO Title Example Today', description: 'This meta description is deliberately written to be way too long so that the desktop Google SERP snippet pixel width calculator triggers overflow past 920px cleanly and reliably in tests.', expectedTitleStatus: 'optimal', expectedDescStatus: 'truncated', expectedTitleDesktopTruncated: false, expectedDescDesktopTruncated: true },
  { id: 'tm-08', title: 'Free Keyword Research & Volume Checker Tool', description: 'Compare search volume, CPC, and keyword difficulty across 14 global Google markets using fast interactive SERP reports and CSV downloads right now.', expectedTitleStatus: 'optimal', expectedDescStatus: 'optimal', expectedTitleDesktopTruncated: false, expectedDescDesktopTruncated: false },
  { id: 'tm-09', title: 'Robots.txt Tester & Googlebot Rule Debugger Tool', description: 'Test Allow and Disallow directives against Googlebot wildcard and end-of-URL rules instantly in your browser.', expectedTitleStatus: 'optimal', expectedDescStatus: 'optimal', expectedTitleDesktopTruncated: false, expectedDescDesktopTruncated: false },
  { id: 'tm-10', title: 'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM', description: 'A'.repeat(165), expectedTitleStatus: 'truncated', expectedDescStatus: 'truncated', expectedTitleDesktopTruncated: true, expectedDescDesktopTruncated: true },
  { id: 'tm-11', title: 'SEO 🚀 Emoji Wide Width Check Title Example Here!', description: 'Clean concise description around one hundred and thirty characters for SERP snippet evaluation tests and previewing.', expectedTitleStatus: 'optimal', expectedDescStatus: 'optimal', expectedTitleDesktopTruncated: false, expectedDescDesktopTruncated: false },
  { id: 'tm-12', title: '12345678901234567890123456789012345', description: 'Check how 140+ character numeric and symbolic descriptions render cleanly without exceeding desktop or mobile limits across SERPs.', expectedTitleStatus: 'optimal', expectedDescStatus: 'optimal', expectedTitleDesktopTruncated: false, expectedDescDesktopTruncated: false },
  { id: 'tm-13', title: 'A'.repeat(61), description: 'B'.repeat(159), expectedTitleStatus: 'truncated', expectedDescStatus: 'truncated', expectedTitleDesktopTruncated: true, expectedDescDesktopTruncated: true },
  { id: 'tm-14', title: 'Medium Title Fits Cleanly In SERP', description: 'Tiny.', expectedTitleStatus: 'optimal', expectedDescStatus: 'short', expectedTitleDesktopTruncated: false, expectedDescDesktopTruncated: false },
  { id: 'tm-15', title: 'X', description: 'Optimal length summary copy written clearly to hit over one hundred ten characters cleanly while remaining safely under 158 characters.', expectedTitleStatus: 'short', expectedDescStatus: 'optimal', expectedTitleDesktopTruncated: false, expectedDescDesktopTruncated: false },
];
