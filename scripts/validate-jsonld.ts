import { SITE_URL } from '../src/config';
import { SEO_PAGES, TOOL_ROUTES } from '../src/seo/pages';
import { getJsonLdBlocksForPage, serializeJsonLdSafe } from '../src/seo/structuredData';
import { getAllGuidesServer, getGuidePageJsonLdBlocks } from '../server/guidesServer';

const errors: string[] = [];

function validateUrlFields(node: unknown, routePath: string, label: string, keyPath = ''): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    node.forEach((item, idx) => validateUrlFields(item, routePath, label, `${keyPath}[${idx}]`));
    return;
  }

  const record = node as Record<string, unknown>;
  for (const [key, value] of Object.entries(record)) {
    const currentPath = keyPath ? `${keyPath}.${key}` : key;
    if (
      typeof value === 'string' &&
      (key === 'url' || key === 'item' || key === 'logo' || key === 'image' || key === '@id' || key === 'target')
    ) {
      if (!value.startsWith(SITE_URL)) {
        errors.push(`[${routePath}] ${label} field "${currentPath}" does not use absoluteUrl(): ${value}`);
      }
    } else if (value && typeof value === 'object') {
      validateUrlFields(value, routePath, label, currentPath);
    }
  }
}

console.log('Validating JSON-LD blocks for all routes...');

const publicPages = Object.values(SEO_PAGES).filter((p) => p.path !== '/admin');
let totalBlocks = 0;

for (const page of publicPages) {
  const blocks = getJsonLdBlocksForPage(page);

  if (blocks.length === 0) {
    errors.push(`[${page.path}] Expected at least 1 JSON-LD block, got 0.`);
    continue;
  }

  const types = new Set<string>();

  for (const block of blocks) {
    totalBlocks++;
    let serialized = '';
    try {
      serialized = serializeJsonLdSafe(block.data);
      const parsed = JSON.parse(serialized) as Record<string, unknown>;
      if (parsed['@context'] !== 'https://schema.org') {
        errors.push(`[${page.path}] ${block.label} missing @context "https://schema.org"`);
      }
      const schemaType = String(parsed['@type'] || '');
      if (!schemaType) {
        errors.push(`[${page.path}] ${block.label} missing @type`);
      }
      types.add(schemaType);

      if (schemaType === 'SoftwareApplication') {
        if (parsed.applicationCategory !== 'BusinessApplication') {
          errors.push(
            `[${page.path}] SoftwareApplication applicationCategory must be "BusinessApplication", got "${parsed.applicationCategory}"`
          );
        }
        const offers = parsed.offers as Record<string, unknown> | undefined;
        if (!offers || String(offers.price) !== '0') {
          errors.push(`[${page.path}] SoftwareApplication offers.price must be "0"`);
        }
      }

      validateUrlFields(parsed, page.path, block.label);
    } catch (err: any) {
      errors.push(`[${page.path}] ${block.label} invalid JSON: ${err?.message || err}`);
    }
  }

  if (page.path === '/') {
    if (!types.has('Organization')) errors.push(`[/] Missing Organization JSON-LD`);
    if (!types.has('WebSite')) errors.push(`[/] Missing WebSite JSON-LD`);
  } else if (TOOL_ROUTES.some((t) => t.path === page.path)) {
    if (!types.has('SoftwareApplication')) errors.push(`[${page.path}] Missing SoftwareApplication JSON-LD`);
    if (!types.has('BreadcrumbList')) errors.push(`[${page.path}] Missing BreadcrumbList JSON-LD`);
    if (!types.has('FAQPage')) errors.push(`[${page.path}] Missing FAQPage JSON-LD`);
  } else {
    if (!types.has('BreadcrumbList')) errors.push(`[${page.path}] Missing BreadcrumbList JSON-LD`);
  }
}

const guides = getAllGuidesServer();
for (const guide of guides) {
  const guidePath = `/guides/${guide.slug}`;
  const blocks = getGuidePageJsonLdBlocks(guide);
  const types = new Set<string>();

  for (const block of blocks) {
    totalBlocks++;
    try {
      const serialized = serializeJsonLdSafe(block.data);
      const parsed = JSON.parse(serialized) as Record<string, unknown>;
      if (parsed['@context'] !== 'https://schema.org') {
        errors.push(`[${guidePath}] ${block.label} missing @context "https://schema.org"`);
      }
      const schemaType = String(parsed['@type'] || '');
      if (!schemaType) {
        errors.push(`[${guidePath}] ${block.label} missing @type`);
      }
      types.add(schemaType);
      validateUrlFields(parsed, guidePath, block.label);
    } catch (err: any) {
      errors.push(`[${guidePath}] ${block.label} invalid JSON: ${err?.message || err}`);
    }
  }

  if (!types.has('Article')) errors.push(`[${guidePath}] Missing Article JSON-LD`);
  if (!types.has('BreadcrumbList')) errors.push(`[${guidePath}] Missing BreadcrumbList JSON-LD`);
}

if (errors.length > 0) {
  console.error(`JSON-LD validation FAILED with ${errors.length} error(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `JSON-LD validation passed: ${totalBlocks} blocks across ${publicPages.length + guides.length} routes.`
);
