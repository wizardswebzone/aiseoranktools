import { describe, it, expect } from 'vitest';
import {
  buildSchemaJsonLd,
  createDefaultSchemaStates,
  SCHEMA_TYPE_CATALOG,
} from '../schemaBuilders';
import { SCHEMA_TYPE_COUNT } from '../schemaCatalogCount';
import {
  isValidAbsoluteHttpUrl,
  isValidIso8601Date,
  isValidIso8601Duration,
  validateJsonLdSyntax,
} from '../seoDeterministic';
import { SchemaType } from '../../types';

describe('Schema Builders & Built-In Google Structured Data Validator (All 15 Types)', () => {
  it('supports all 15 required Schema.org types in SCHEMA_TYPE_CATALOG', () => {
    const types = SCHEMA_TYPE_CATALOG.map((c) => c.type);
    const expected: SchemaType[] = [
      'Article',
      'Product',
      'LocalBusiness',
      'Organization',
      'Person',
      'BreadcrumbList',
      'Event',
      'Recipe',
      'VideoObject',
      'JobPosting',
      'SoftwareApplication',
      'Course',
      'WebSite',
      'FAQPage',
      'HowTo',
    ];
    expect(types.length).toBe(15);
    expect(SCHEMA_TYPE_COUNT).toBe(SCHEMA_TYPE_CATALOG.length);
    for (const t of expected) {
      expect(types).toContain(t);
    }
  });

  it('builds valid JSON-LD with zero errors and zero warnings for default state across all 15 types', () => {
    const defaults = createDefaultSchemaStates();
    for (const entry of SCHEMA_TYPE_CATALOG) {
      const jsonLd = buildSchemaJsonLd(entry.type, defaults);
      const script = `<script type="application/ld+json">\n${JSON.stringify(jsonLd, null, 2)}\n</script>`;
      const result = validateJsonLdSyntax(script);
      expect(result.valid, `Expected ${entry.type} to be valid, errors: ${result.errors.join(', ')}`).toBe(true);
      expect(result.errors).toEqual([]);
      expect(result.warnings, `Unexpected warnings for ${entry.type}: ${result.warnings.join(', ')}`).toEqual([]);
      expect(jsonLd['@context']).toBe('https://schema.org');
    }
  });

  it('validates strict @context === "https://schema.org"', () => {
    const res = validateJsonLdSyntax({
      '@context': 'http://schema.org',
      '@type': 'Organization',
      name: 'Acme',
      url: 'https://example.com',
    });
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.severity === 'error' && i.field === '@context')).toBe(true);
  });

  it('enforces absolute HTTP/HTTPS URLs on url, image, logo, thumbnailUrl, and item fields', () => {
    expect(isValidAbsoluteHttpUrl('https://example.com/a')).toBe(true);
    expect(isValidAbsoluteHttpUrl('http://example.com/a')).toBe(true);
    expect(isValidAbsoluteHttpUrl('/relative/path')).toBe(false);
    expect(isValidAbsoluteHttpUrl('ftp://example.com/file')).toBe(false);

    const bcRes = validateJsonLdSyntax({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Guides', item: '/guides' },
      ],
    });
    expect(bcRes.valid).toBe(false);
    expect(bcRes.issues.some((i) => i.severity === 'error' && i.field.includes('item'))).toBe(true);
  });

  it('validates ISO 8601 dates and calendar bounds accurately', () => {
    expect(isValidIso8601Date('2026-11-14')).toBe(true);
    expect(isValidIso8601Date('2027-04-15T09:00:00-07:00')).toBe(true);
    expect(isValidIso8601Date('2026-10-08T10:00:00Z')).toBe(true);
    expect(isValidIso8601Date('2026-02-30')).toBe(false);
    expect(isValidIso8601Date('11/14/2026')).toBe(false);

    const eventRes = validateJsonLdSyntax({
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: 'Conference',
      startDate: 'April 15, 2027',
      location: { '@type': 'Place', name: 'Hall' },
    });
    expect(eventRes.valid).toBe(false);
    expect(eventRes.issues.some((i) => i.severity === 'error' && i.field === 'startDate')).toBe(true);
  });

  it('validates ISO 8601 durations for Recipe and VideoObject', () => {
    expect(isValidIso8601Duration('PT15M')).toBe(true);
    expect(isValidIso8601Duration('PT1H30M45S')).toBe(true);
    expect(isValidIso8601Duration('P2D')).toBe(true);
    expect(isValidIso8601Duration('15 mins')).toBe(false);
    expect(isValidIso8601Duration('PT')).toBe(false);

    const vidRes = validateJsonLdSyntax({
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: 'Demo',
      description: 'Video walkthrough',
      thumbnailUrl: ['https://example.com/thumb.jpg'],
      uploadDate: '2026-11-14',
      duration: '6 minutes',
    });
    expect(vidRes.valid).toBe(false);
    expect(vidRes.issues.some((i) => i.severity === 'error' && i.field === 'duration')).toBe(true);
  });

  it('flags non-numeric offer prices and invalid 3-letter currency codes as errors', () => {
    const res = validateJsonLdSyntax({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: 'Headphones',
      offers: {
        '@type': 'Offer',
        price: '$99.99',
        priceCurrency: 'US',
      },
    });
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.severity === 'error' && i.field === 'offers.price')).toBe(true);
    expect(res.issues.some((i) => i.severity === 'error' && i.field === 'offers.priceCurrency')).toBe(true);
  });

  it('supports LocalBusiness subtypes like Restaurant, Dentist, and Plumber', () => {
    const state = createDefaultSchemaStates();
    for (const sub of ['Restaurant', 'Dentist', 'Plumber']) {
      state.localBusiness.businessType = sub;
      const schema = buildSchemaJsonLd('LocalBusiness', state);
      expect(schema['@type']).toBe(sub);
      const res = validateJsonLdSyntax(schema);
      expect(res.valid).toBe(true);
      expect(res.parsedType).toBe(sub);
    }
  });

  it('checks Google required fields on JobPosting (remote vs physical) and flags missing hiringOrganization', () => {
    const res = validateJsonLdSyntax({
      '@context': 'https://schema.org',
      '@type': 'JobPosting',
      title: 'Backend Engineer',
      description: 'Build reliable APIs.',
      datePosted: '2026-11-14',
    });
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.field === 'hiringOrganization.name')).toBe(true);
    expect(res.issues.some((i) => i.field === 'jobLocation')).toBe(true);
  });

  it('checks WebSite SearchAction urlTemplate and query-input', () => {
    const res = validateJsonLdSyntax({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Example',
      url: 'https://example.com',
      potentialAction: {
        '@type': 'SearchAction',
        target: '/search?q={search_term_string}',
      },
    });
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.severity === 'error' && i.field === 'potentialAction.target')).toBe(true);
    expect(res.issues.some((i) => i.severity === 'warning' && i.field === 'potentialAction.query-input')).toBe(true);
  });

  it('checks SoftwareApplication, Course, and Person validation rules', () => {
    const swRes = validateJsonLdSyntax({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'SchemaApp',
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
    });
    expect(swRes.valid).toBe(true);
    expect(swRes.issues.some((i) => i.severity === 'warning' && i.field === 'applicationCategory')).toBe(true);
    expect(swRes.issues.some((i) => i.severity === 'warning' && i.field === 'operatingSystem')).toBe(true);

    const courseRes = validateJsonLdSyntax({
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: 'SEO 101',
    });
    expect(courseRes.valid).toBe(false);
    expect(courseRes.issues.some((i) => i.field === 'description')).toBe(true);
    expect(courseRes.issues.some((i) => i.field === 'provider.name')).toBe(true);

    const personRes = validateJsonLdSyntax({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Alex Morgan',
      url: 'example.com/alex',
    });
    expect(personRes.valid).toBe(false);
    expect(personRes.issues.some((i) => i.field === 'url')).toBe(true);
  });
});
