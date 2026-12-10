import { FaqItem, SchemaType } from '../types';

export interface SchemaTypeMeta {
  type: SchemaType;
  label: string;
  shortLabel: string;
  category: 'Content & Entities' | 'Commerce & Local' | 'Media, Jobs & Nav';
  description: string;
  subpagePath?: string;
  hasGoogleDeprecationNotice?: boolean;
}

export const SCHEMA_TYPE_CATALOG: SchemaTypeMeta[] = [
  {
    type: 'Article',
    label: 'Article / BlogPosting',
    shortLabel: 'Article',
    category: 'Content & Entities',
    description: 'Editorial blog posts, guides, and news articles with author and publisher metadata.',
    subpagePath: '/schema-markup-generator/article',
  },
  {
    type: 'Product',
    label: 'Product (Offer, Rating, Review)',
    shortLabel: 'Product',
    category: 'Commerce & Local',
    description: 'E-commerce product listings with Offer pricing, AggregateRating, and customer Review.',
    subpagePath: '/schema-markup-generator/product',
  },
  {
    type: 'LocalBusiness',
    label: 'LocalBusiness (Restaurant, Dentist, Plumber…)',
    shortLabel: 'LocalBusiness',
    category: 'Commerce & Local',
    description: 'Brick-and-mortar and service-area businesses with address, phone, geo, and hours.',
    subpagePath: '/schema-markup-generator/local-business',
  },
  {
    type: 'Organization',
    label: 'Organization',
    shortLabel: 'Organization',
    category: 'Content & Entities',
    description: 'Company brand entity, official logo, contact details, and social profile sameAs links.',
    subpagePath: '/schema-markup-generator/organization',
  },
  {
    type: 'Person',
    label: 'Person',
    shortLabel: 'Person',
    category: 'Content & Entities',
    description: 'Author, founder, or creator entity profile with job title, employer, and social links.',
  },
  {
    type: 'BreadcrumbList',
    label: 'BreadcrumbList',
    shortLabel: 'BreadcrumbList',
    category: 'Media, Jobs & Nav',
    description: 'Site hierarchy breadcrumb trail for clean URL path display in search results.',
    subpagePath: '/schema-markup-generator/breadcrumb',
  },
  {
    type: 'Event',
    label: 'Event',
    shortLabel: 'Event',
    category: 'Commerce & Local',
    description: 'In-person, online, or hybrid events with ISO 8601 start/end dates, venue, and tickets.',
    subpagePath: '/schema-markup-generator/event',
  },
  {
    type: 'Recipe',
    label: 'Recipe',
    shortLabel: 'Recipe',
    category: 'Content & Entities',
    description: 'Cooking recipes with prep/cook times, ingredients list, instructions, and nutrition.',
    subpagePath: '/schema-markup-generator/recipe',
  },
  {
    type: 'VideoObject',
    label: 'VideoObject',
    shortLabel: 'VideoObject',
    category: 'Media, Jobs & Nav',
    description: 'Embedded or hosted video metadata with thumbnail, uploadDate, and ISO duration.',
    subpagePath: '/schema-markup-generator/video',
  },
  {
    type: 'JobPosting',
    label: 'JobPosting',
    shortLabel: 'JobPosting',
    category: 'Media, Jobs & Nav',
    description: 'Career and hiring listings with employer, remote status, location, and salary range.',
    subpagePath: '/schema-markup-generator/job-posting',
  },
  {
    type: 'SoftwareApplication',
    label: 'SoftwareApplication',
    shortLabel: 'SoftwareApp',
    category: 'Commerce & Local',
    description: 'Web, desktop, and mobile apps with OS, category, pricing offer, and star ratings.',
  },
  {
    type: 'Course',
    label: 'Course',
    shortLabel: 'Course',
    category: 'Content & Entities',
    description: 'Online or in-person courses with educational provider, mode, and pricing offer.',
  },
  {
    type: 'WebSite',
    label: 'WebSite (SearchAction)',
    shortLabel: 'WebSite',
    category: 'Media, Jobs & Nav',
    description: 'Root website identity paired with SearchAction for site search box markup.',
  },
  {
    type: 'FAQPage',
    label: 'FAQPage',
    shortLabel: 'FAQPage',
    category: 'Content & Entities',
    description: 'Structured question-and-answer pairs for help centers and AI search visibility.',
    hasGoogleDeprecationNotice: true,
  },
  {
    type: 'HowTo',
    label: 'HowTo',
    shortLabel: 'HowTo',
    category: 'Content & Entities',
    description: 'Step-by-step instructional tutorials with duration and supply/cost details.',
    hasGoogleDeprecationNotice: true,
  },
];

export const LOCAL_BUSINESS_SUBTYPES = [
  'LocalBusiness',
  'Restaurant',
  'Dentist',
  'Plumber',
  'Attorney',
  'AutoRepair',
  'Bakery',
  'BeautySalon',
  'Electrician',
  'FitnessCenter',
  'HVACBusiness',
  'MedicalClinic',
  'RealEstateAgent',
  'RoofingContractor',
  'Store',
] as const;

export const ARTICLE_SUBTYPES = ['Article', 'BlogPosting', 'NewsArticle'] as const;

export const ORG_SUBTYPES = [
  'Organization',
  'Corporation',
  'OnlineStore',
  'EducationalOrganization',
  'NGO',
] as const;

export const AVAILABILITY_OPTIONS = [
  { label: 'In Stock', value: 'https://schema.org/InStock' },
  { label: 'Out of Stock', value: 'https://schema.org/OutOfStock' },
  { label: 'Pre-Order', value: 'https://schema.org/PreOrder' },
  { label: 'BackOrder', value: 'https://schema.org/BackOrder' },
] as const;

export const SOFTWARE_CATEGORIES = [
  'BusinessApplication',
  'DeveloperApplication',
  'DesignApplication',
  'UtilitiesApplication',
  'GameApplication',
  'EducationalApplication',
  'FinanceApplication',
  'ProductivityApplication',
] as const;

export interface BreadcrumbEntry {
  id: string;
  name: string;
  item: string;
}

export interface RecipeStepEntry {
  id: string;
  name: string;
  text: string;
}

export interface HowToStepEntry {
  id: string;
  name: string;
  text: string;
  url: string;
}

export interface AllSchemaFormState {
  article: {
    articleType: 'Article' | 'BlogPosting' | 'NewsArticle';
    headline: string;
    description: string;
    url: string;
    imageUrl: string;
    authorName: string;
    authorUrl: string;
    publisherName: string;
    publisherLogoUrl: string;
    datePublished: string;
    dateModified: string;
  };
  product: {
    name: string;
    description: string;
    imageUrl: string;
    sku: string;
    mpn: string;
    brand: string;
    offerUrl: string;
    price: string;
    currency: string;
    availability: string;
    priceValidUntil: string;
    itemCondition: string;
    includeRating: boolean;
    ratingValue: string;
    reviewCount: string;
    includeReview: boolean;
    reviewAuthor: string;
    reviewRating: string;
    reviewBody: string;
    reviewDate: string;
  };
  localBusiness: {
    businessType: string;
    name: string;
    description: string;
    url: string;
    imageUrl: string;
    telephone: string;
    priceRange: string;
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
    latitude: string;
    longitude: string;
    daysOfWeek: string;
    opens: string;
    closes: string;
    sameAs: string;
  };
  organization: {
    orgType: string;
    name: string;
    legalName: string;
    url: string;
    logoUrl: string;
    description: string;
    email: string;
    telephone: string;
    foundingDate: string;
    sameAs: string;
  };
  person: {
    name: string;
    jobTitle: string;
    worksFor: string;
    url: string;
    imageUrl: string;
    email: string;
    description: string;
    sameAs: string;
  };
  breadcrumbs: BreadcrumbEntry[];
  event: {
    name: string;
    description: string;
    url: string;
    imageUrl: string;
    startDate: string;
    endDate: string;
    eventStatus: string;
    eventAttendanceMode: string;
    locationName: string;
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
    virtualUrl: string;
    organizerName: string;
    organizerUrl: string;
    price: string;
    currency: string;
    availability: string;
    offerUrl: string;
  };
  recipe: {
    name: string;
    description: string;
    authorName: string;
    imageUrl: string;
    prepTime: string;
    cookTime: string;
    totalTime: string;
    recipeYield: string;
    recipeCategory: string;
    recipeCuisine: string;
    keywords: string;
    calories: string;
    ingredientsText: string;
    steps: RecipeStepEntry[];
    includeRating: boolean;
    ratingValue: string;
    reviewCount: string;
  };
  video: {
    name: string;
    description: string;
    thumbnailUrl: string;
    uploadDate: string;
    duration: string;
    contentUrl: string;
    embedUrl: string;
    publisherName: string;
    publisherLogoUrl: string;
  };
  jobPosting: {
    title: string;
    description: string;
    datePosted: string;
    validThrough: string;
    employmentType: string;
    hiringOrgName: string;
    hiringOrgUrl: string;
    hiringOrgLogo: string;
    isRemote: boolean;
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
    applicantCountry: string;
    salaryCurrency: string;
    salaryMin: string;
    salaryMax: string;
    salaryUnit: 'YEAR' | 'MONTH' | 'HOUR';
  };
  softwareApp: {
    name: string;
    description: string;
    url: string;
    applicationCategory: string;
    operatingSystem: string;
    softwareVersion: string;
    price: string;
    currency: string;
    includeRating: boolean;
    ratingValue: string;
    reviewCount: string;
  };
  course: {
    name: string;
    description: string;
    url: string;
    providerName: string;
    providerUrl: string;
    courseCode: string;
    courseMode: 'online' | 'onsite' | 'blended';
    courseWorkload: string;
    price: string;
    currency: string;
  };
  website: {
    name: string;
    alternateName: string;
    url: string;
    description: string;
    searchTargetTemplate: string;
    queryInput: string;
  };
  faqs: FaqItem[];
  howTo: {
    name: string;
    description: string;
    imageUrl: string;
    totalTime: string;
    estimatedCostValue: string;
    estimatedCostCurrency: string;
    steps: HowToStepEntry[];
  };
}

export function createDefaultSchemaStates(): AllSchemaFormState {
  return {
    article: {
      articleType: 'BlogPosting',
      headline: 'How to Build Fast, Accessible Web Pages for Search',
      description: 'Step-by-step technical checklist covering semantic HTML, image metadata, and JSON-LD structured data.',
      url: 'https://example.com/blog/technical-seo-checklist',
      imageUrl: 'https://example.com/images/technical-seo-guide.jpg',
      authorName: 'Jordan Lee',
      authorUrl: 'https://example.com/authors/jordan-lee',
      publisherName: 'Example Digital Studio',
      publisherLogoUrl: 'https://example.com/assets/logo.png',
      datePublished: '2026-10-15',
      dateModified: '2026-11-14',
    },
    product: {
      name: 'StudioPro Mechanical Keyboard',
      description: 'Hot-swappable wireless mechanical keyboard with aluminum chassis and PBT keycaps.',
      imageUrl: 'https://example.com/images/studiopro-keyboard.jpg',
      sku: 'SP-KB-01',
      mpn: '925872',
      brand: 'StudioPro',
      offerUrl: 'https://example.com/products/studiopro-keyboard',
      price: '129.99',
      currency: 'USD',
      availability: 'https://schema.org/InStock',
      priceValidUntil: '2027-12-31',
      itemCondition: 'https://schema.org/NewCondition',
      includeRating: true,
      ratingValue: '4.8',
      reviewCount: '142',
      includeReview: true,
      reviewAuthor: 'Taylor Kim',
      reviewRating: '5',
      reviewBody: 'Solid aluminum build quality and crisp tactile switches for long writing sessions.',
      reviewDate: '2026-11-02',
    },
    localBusiness: {
      businessType: 'Dentist',
      name: 'Harborview Family Dental',
      description: 'Preventive, cosmetic, and emergency dental care serving downtown Portland families.',
      url: 'https://example.com/harborview-dental',
      imageUrl: 'https://example.com/images/harborview-clinic.jpg',
      telephone: '+1-503-555-0148',
      priceRange: '$$',
      streetAddress: '412 Oakwood Avenue, Suite 200',
      addressLocality: 'Portland',
      addressRegion: 'OR',
      postalCode: '97205',
      addressCountry: 'US',
      latitude: '45.5231',
      longitude: '-122.6765',
      daysOfWeek: 'Monday, Tuesday, Wednesday, Thursday, Friday',
      opens: '08:00',
      closes: '17:30',
      sameAs: 'https://www.instagram.com/harborviewdental\nhttps://www.facebook.com/harborviewdental',
    },
    organization: {
      orgType: 'Organization',
      name: 'Northstar Analytics Inc.',
      legalName: 'Northstar Analytics Incorporated',
      url: 'https://example.com',
      logoUrl: 'https://example.com/assets/northstar-logo.png',
      description: 'Independent software engineering studio building privacy-respecting web analytics tools.',
      email: 'hello@example.com',
      telephone: '+1-415-555-0192',
      foundingDate: '2022-03-10',
      sameAs: 'https://www.linkedin.com/company/northstar-example\nhttps://github.com/northstar-example',
    },
    person: {
      name: 'Elena Martinez',
      jobTitle: 'Principal Technical SEO Architect',
      worksFor: 'Northstar Analytics Inc.',
      url: 'https://example.com/team/elena-martinez',
      imageUrl: 'https://example.com/images/elena-portrait.jpg',
      email: 'elena@example.com',
      description: 'Author and technical architect specializing in structured data systems and web crawlability.',
      sameAs: 'https://www.linkedin.com/in/elena-martinez-example\nhttps://github.com/elena-example',
    },
    breadcrumbs: [
      { id: '1', name: 'Home', item: 'https://example.com' },
      { id: '2', name: 'Guides', item: 'https://example.com/guides' },
      { id: '3', name: 'Technical SEO Checklist', item: 'https://example.com/guides/technical-seo-checklist' },
    ],
    event: {
      name: 'Search Architecture Summit 2027',
      description: 'Annual two-day engineering conference covering technical SEO, structured data, and web performance.',
      url: 'https://example.com/events/search-summit-2027',
      imageUrl: 'https://example.com/images/search-summit-banner.jpg',
      startDate: '2027-04-15T09:00:00-07:00',
      endDate: '2027-04-16T17:00:00-07:00',
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/MixedEventAttendanceMode',
      locationName: 'Civic Convention Hall',
      streetAddress: '750 Market Street',
      addressLocality: 'San Francisco',
      addressRegion: 'CA',
      postalCode: '94102',
      addressCountry: 'US',
      virtualUrl: 'https://example.com/events/search-summit-2027/stream',
      organizerName: 'Web Engineering Guild',
      organizerUrl: 'https://example.com/guild',
      price: '149',
      currency: 'USD',
      availability: 'https://schema.org/InStock',
      offerUrl: 'https://example.com/events/search-summit-2027/tickets',
    },
    recipe: {
      name: 'Crisp Sourdough Focaccia',
      description: 'Overnight naturally leavened focaccia topped with rosemary, flaky sea salt, and extra-virgin olive oil.',
      authorName: 'Marco Rossi',
      imageUrl: 'https://example.com/images/sourdough-focaccia.jpg',
      prepTime: 'PT25M',
      cookTime: 'PT28M',
      totalTime: 'PT53M',
      recipeYield: '8 servings',
      recipeCategory: 'Bread',
      recipeCuisine: 'Italian',
      keywords: 'sourdough focaccia, homemade focaccia, olive oil bread',
      calories: '240 calories',
      ingredientsText:
        '500 g bread flour\n380 g lukewarm water\n100 g active sourdough starter\n10 g fine sea salt\n45 ml extra-virgin olive oil',
      steps: [
        { id: '1', name: 'Mix & Autolyse', text: 'Whisk flour, water, and active starter until hydrated, then rest 30 minutes before folding in salt.' },
        { id: '2', name: 'Bulk Fermentation', text: 'Perform 3 sets of coil folds spaced 30 minutes apart until the dough feels airy and doubled.' },
        { id: '3', name: 'Dimple & Bake', text: 'Transfer to an oiled pan, dimple with fingertips, drizzle olive oil, and bake at 220°C for 28 minutes.' },
      ],
      includeRating: true,
      ratingValue: '4.9',
      reviewCount: '86',
    },
    video: {
      name: 'JSON-LD Structured Data Tutorial for Beginners',
      description: 'Complete walkthrough demonstrating how to add and test Schema.org JSON-LD markup on static and dynamic web pages.',
      thumbnailUrl: 'https://example.com/images/jsonld-tutorial-thumb.jpg',
      uploadDate: '2026-10-08T10:00:00Z',
      duration: 'PT6M42S',
      contentUrl: 'https://example.com/videos/jsonld-tutorial.mp4',
      embedUrl: 'https://example.com/embed/jsonld-tutorial',
      publisherName: 'Example Learning Lab',
      publisherLogoUrl: 'https://example.com/assets/logo.png',
    },
    jobPosting: {
      title: 'Senior Full-Stack TypeScript Engineer',
      description: 'Build reliable search indexing pipelines, React developer tools, and automated schema validation services.',
      datePosted: '2026-11-10',
      validThrough: '2026-12-31',
      employmentType: 'FULL_TIME',
      hiringOrgName: 'Northstar Analytics Inc.',
      hiringOrgUrl: 'https://example.com',
      hiringOrgLogo: 'https://example.com/assets/northstar-logo.png',
      isRemote: false,
      streetAddress: '200 Congress Ave',
      addressLocality: 'Austin',
      addressRegion: 'TX',
      postalCode: '78701',
      addressCountry: 'US',
      applicantCountry: 'US',
      salaryCurrency: 'USD',
      salaryMin: '140000',
      salaryMax: '175000',
      salaryUnit: 'YEAR',
    },
    softwareApp: {
      name: 'SchemaCheck Desktop',
      description: 'Fast offline JSON-LD structured data linter and crawler preview utility for web engineers.',
      url: 'https://example.com/downloads/schemacheck',
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Windows, macOS, Linux',
      softwareVersion: '2.4.0',
      price: '0',
      currency: 'USD',
      includeRating: true,
      ratingValue: '4.7',
      reviewCount: '64',
    },
    course: {
      name: 'Technical SEO & Structured Data Foundations',
      description: 'Self-paced practical course covering crawling, XML sitemaps, canonical tags, and Schema.org JSON-LD.',
      url: 'https://example.com/courses/technical-seo',
      providerName: 'Web Academy Press',
      providerUrl: 'https://example.com/academy',
      courseCode: 'SEO-201',
      courseMode: 'online',
      courseWorkload: 'PT8H',
      price: '79',
      currency: 'USD',
    },
    website: {
      name: 'Example Tech Journal',
      alternateName: 'ETJ',
      url: 'https://example.com',
      description: 'Practical engineering guides, benchmarks, and web standards documentation.',
      searchTargetTemplate: 'https://example.com/search?q={search_term_string}',
      queryInput: 'required name=search_term_string',
    },
    faqs: [
      {
        id: '1',
        question: 'How do I add schema structured data to my website?',
        answer: 'Insert your JSON-LD script inside the HTML head element or via your CMS custom code injection settings.',
      },
      {
        id: '2',
        question: 'Is JSON-LD preferred over Microdata?',
        answer: 'Yes. Search engines recommend JSON-LD because it keeps structured metadata cleanly separated from visual HTML.',
      },
      {
        id: '3',
        question: 'Can multiple schema blocks appear on one page?',
        answer: 'Yes, you can include complementary schema blocks such as Organization alongside BreadcrumbList or Product.',
      },
    ],
    howTo: {
      name: 'How to Add JSON-LD Schema Markup to a Web Page',
      description: 'Three quick steps to generate, validate, and publish Schema.org markup on your website.',
      imageUrl: 'https://example.com/images/howto-schema-guide.jpg',
      totalTime: 'PT10M',
      estimatedCostValue: '0',
      estimatedCostCurrency: 'USD',
      steps: [
        { id: '1', name: 'Choose your Schema type', text: 'Select the Schema.org type matching the primary topic of your webpage.', url: 'https://example.com/schema#step1' },
        { id: '2', name: 'Validate required fields', text: 'Verify all URLs are absolute, dates follow ISO 8601, and prices include ISO currency.', url: 'https://example.com/schema#step2' },
        { id: '3', name: 'Paste script into head tag', text: 'Copy the generated <script type="application/ld+json"> snippet and publish your page.', url: 'https://example.com/schema#step3' },
      ],
    },
  };
}

function parseOptionalNumber(raw: string): number | undefined {
  const cleaned = (raw || '').trim();
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

function splitLinesOrCommas(raw: string): string[] {
  return (raw || '')
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function buildSchemaJsonLd(schemaType: SchemaType, state: AllSchemaFormState): Record<string, unknown> {
  if (schemaType === 'Article') {
    const a = state.article;
    const obj: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': a.articleType || 'Article',
      headline: a.headline,
      description: a.description,
    };
    if (a.url.trim()) obj.mainEntityOfPage = { '@type': 'WebPage', '@id': a.url.trim() };
    if (a.url.trim()) obj.url = a.url.trim();
    if (a.imageUrl.trim()) obj.image = [a.imageUrl.trim()];
    if (a.authorName.trim()) {
      obj.author = {
        '@type': 'Person',
        name: a.authorName.trim(),
        ...(a.authorUrl.trim() ? { url: a.authorUrl.trim() } : {}),
      };
    }
    if (a.publisherName.trim()) {
      obj.publisher = {
        '@type': 'Organization',
        name: a.publisherName.trim(),
        ...(a.publisherLogoUrl.trim()
          ? { logo: { '@type': 'ImageObject', url: a.publisherLogoUrl.trim() } }
          : {}),
      };
    }
    if (a.datePublished.trim()) obj.datePublished = a.datePublished.trim();
    if (a.dateModified.trim()) obj.dateModified = a.dateModified.trim();
    return obj;
  }

  if (schemaType === 'Product') {
    const p = state.product;
    const numericPrice = parseOptionalNumber(p.price);
    const offerObj: Record<string, unknown> = {
      '@type': 'Offer',
      priceCurrency: p.currency.trim().toUpperCase(),
      price: numericPrice !== undefined ? numericPrice : p.price.trim(),
      availability: p.availability || 'https://schema.org/InStock',
    };
    if (p.offerUrl.trim()) offerObj.url = p.offerUrl.trim();
    if (p.priceValidUntil.trim()) offerObj.priceValidUntil = p.priceValidUntil.trim();
    if (p.itemCondition.trim()) offerObj.itemCondition = p.itemCondition.trim();

    const obj: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p.name,
      description: p.description,
    };
    if (p.imageUrl.trim()) obj.image = [p.imageUrl.trim()];
    if (p.sku.trim()) obj.sku = p.sku.trim();
    if (p.mpn.trim()) obj.mpn = p.mpn.trim();
    if (p.brand.trim()) obj.brand = { '@type': 'Brand', name: p.brand.trim() };
    obj.offers = offerObj;

    if (p.includeRating && p.ratingValue.trim() && p.reviewCount.trim()) {
      const rv = parseOptionalNumber(p.ratingValue);
      const rc = parseOptionalNumber(p.reviewCount);
      obj.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: rv !== undefined ? rv : p.ratingValue.trim(),
        bestRating: 5,
        reviewCount: rc !== undefined ? Math.round(rc) : p.reviewCount.trim(),
      };
    }

    if (p.includeReview && p.reviewAuthor.trim()) {
      const revVal = parseOptionalNumber(p.reviewRating);
      obj.review = {
        '@type': 'Review',
        reviewRating: {
          '@type': 'Rating',
          ratingValue: revVal !== undefined ? revVal : p.reviewRating.trim(),
          bestRating: 5,
        },
        author: {
          '@type': 'Person',
          name: p.reviewAuthor.trim(),
        },
        ...(p.reviewBody.trim() ? { reviewBody: p.reviewBody.trim() } : {}),
        ...(p.reviewDate.trim() ? { datePublished: p.reviewDate.trim() } : {}),
      };
    }
    return obj;
  }

  if (schemaType === 'LocalBusiness') {
    const lb = state.localBusiness;
    const days = splitLinesOrCommas(lb.daysOfWeek);
    const sameAsList = splitLinesOrCommas(lb.sameAs);
    const lat = parseOptionalNumber(lb.latitude);
    const lng = parseOptionalNumber(lb.longitude);

    const obj: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': lb.businessType || 'LocalBusiness',
      name: lb.name,
      description: lb.description,
    };
    if (lb.url.trim()) obj.url = lb.url.trim();
    if (lb.imageUrl.trim()) obj.image = [lb.imageUrl.trim()];
    if (lb.telephone.trim()) obj.telephone = lb.telephone.trim();
    if (lb.priceRange.trim()) obj.priceRange = lb.priceRange.trim();
    obj.address = {
      '@type': 'PostalAddress',
      streetAddress: lb.streetAddress,
      addressLocality: lb.addressLocality,
      ...(lb.addressRegion.trim() ? { addressRegion: lb.addressRegion.trim() } : {}),
      ...(lb.postalCode.trim() ? { postalCode: lb.postalCode.trim() } : {}),
      addressCountry: lb.addressCountry,
    };
    if (lat !== undefined && lng !== undefined) {
      obj.geo = {
        '@type': 'GeoCoordinates',
        latitude: lat,
        longitude: lng,
      };
    }
    if (days.length > 0 && lb.opens.trim() && lb.closes.trim()) {
      obj.openingHoursSpecification = [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: days,
          opens: lb.opens.trim(),
          closes: lb.closes.trim(),
        },
      ];
    }
    if (sameAsList.length > 0) obj.sameAs = sameAsList;
    return obj;
  }

  if (schemaType === 'Organization') {
    const o = state.organization;
    const sameAsList = splitLinesOrCommas(o.sameAs);
    const obj: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': o.orgType || 'Organization',
      name: o.name,
      ...(o.legalName.trim() ? { legalName: o.legalName.trim() } : {}),
      url: o.url.trim(),
    };
    if (o.logoUrl.trim()) obj.logo = o.logoUrl.trim();
    if (o.description.trim()) obj.description = o.description.trim();
    if (o.foundingDate.trim()) obj.foundingDate = o.foundingDate.trim();
    if (o.email.trim()) obj.email = o.email.trim();
    if (o.telephone.trim()) obj.telephone = o.telephone.trim();
    if (sameAsList.length > 0) obj.sameAs = sameAsList;
    return obj;
  }

  if (schemaType === 'Person') {
    const p = state.person;
    const sameAsList = splitLinesOrCommas(p.sameAs);
    const obj: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: p.name,
    };
    if (p.url.trim()) obj.url = p.url.trim();
    if (p.imageUrl.trim()) obj.image = p.imageUrl.trim();
    if (p.jobTitle.trim()) obj.jobTitle = p.jobTitle.trim();
    if (p.worksFor.trim()) obj.worksFor = { '@type': 'Organization', name: p.worksFor.trim() };
    if (p.email.trim()) obj.email = p.email.trim();
    if (p.description.trim()) obj.description = p.description.trim();
    if (sameAsList.length > 0) obj.sameAs = sameAsList;
    return obj;
  }

  if (schemaType === 'BreadcrumbList') {
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: state.breadcrumbs.map((entry, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: entry.name,
        ...(entry.item.trim() ? { item: entry.item.trim() } : {}),
      })),
    };
  }

  if (schemaType === 'Event') {
    const ev = state.event;
    const numericPrice = parseOptionalNumber(ev.price);
    const isOnline = ev.eventAttendanceMode.includes('OnlineEventAttendanceMode');
    const isMixed = ev.eventAttendanceMode.includes('MixedEventAttendanceMode');

    const physicalPlace = {
      '@type': 'Place',
      name: ev.locationName,
      address: {
        '@type': 'PostalAddress',
        streetAddress: ev.streetAddress,
        addressLocality: ev.addressLocality,
        ...(ev.addressRegion.trim() ? { addressRegion: ev.addressRegion.trim() } : {}),
        ...(ev.postalCode.trim() ? { postalCode: ev.postalCode.trim() } : {}),
        addressCountry: ev.addressCountry,
      },
    };
    const virtualPlace = {
      '@type': 'VirtualLocation',
      url: ev.virtualUrl.trim() || ev.url.trim(),
    };

    const obj: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: ev.name,
      startDate: ev.startDate.trim(),
      ...(ev.endDate.trim() ? { endDate: ev.endDate.trim() } : {}),
      eventStatus: ev.eventStatus,
      eventAttendanceMode: ev.eventAttendanceMode,
      location: isOnline ? virtualPlace : isMixed ? [physicalPlace, virtualPlace] : physicalPlace,
    };
    if (ev.url.trim()) obj.url = ev.url.trim();
    if (ev.imageUrl.trim()) obj.image = [ev.imageUrl.trim()];
    if (ev.description.trim()) obj.description = ev.description.trim();
    if (ev.organizerName.trim()) {
      obj.organizer = {
        '@type': 'Organization',
        name: ev.organizerName.trim(),
        ...(ev.organizerUrl.trim() ? { url: ev.organizerUrl.trim() } : {}),
      };
    }
    if (ev.price.trim()) {
      obj.offers = {
        '@type': 'Offer',
        price: numericPrice !== undefined ? numericPrice : ev.price.trim(),
        priceCurrency: ev.currency.trim().toUpperCase(),
        availability: ev.availability,
        ...(ev.offerUrl.trim() ? { url: ev.offerUrl.trim() } : {}),
      };
    }
    return obj;
  }

  if (schemaType === 'Recipe') {
    const r = state.recipe;
    const ingredients = r.ingredientsText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const obj: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Recipe',
      name: r.name,
      description: r.description,
      image: r.imageUrl.trim() ? [r.imageUrl.trim()] : [],
      author: {
        '@type': 'Person',
        name: r.authorName,
      },
    };
    if (r.prepTime.trim()) obj.prepTime = r.prepTime.trim();
    if (r.cookTime.trim()) obj.cookTime = r.cookTime.trim();
    if (r.totalTime.trim()) obj.totalTime = r.totalTime.trim();
    if (r.recipeYield.trim()) obj.recipeYield = r.recipeYield.trim();
    if (r.recipeCategory.trim()) obj.recipeCategory = r.recipeCategory.trim();
    if (r.recipeCuisine.trim()) obj.recipeCuisine = r.recipeCuisine.trim();
    if (r.keywords.trim()) obj.keywords = r.keywords.trim();
    if (r.calories.trim()) {
      obj.nutrition = {
        '@type': 'NutritionInformation',
        calories: r.calories.trim(),
      };
    }
    obj.recipeIngredient = ingredients;
    obj.recipeInstructions = r.steps.map((st, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: st.name,
      text: st.text,
    }));
    if (r.includeRating && r.ratingValue.trim() && r.reviewCount.trim()) {
      const rv = parseOptionalNumber(r.ratingValue);
      const rc = parseOptionalNumber(r.reviewCount);
      obj.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: rv !== undefined ? rv : r.ratingValue.trim(),
        ratingCount: rc !== undefined ? Math.round(rc) : r.reviewCount.trim(),
      };
    }
    return obj;
  }

  if (schemaType === 'VideoObject') {
    const v = state.video;
    const obj: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: v.name,
      description: v.description,
      thumbnailUrl: v.thumbnailUrl.trim() ? [v.thumbnailUrl.trim()] : [],
      uploadDate: v.uploadDate.trim(),
    };
    if (v.duration.trim()) obj.duration = v.duration.trim();
    if (v.contentUrl.trim()) obj.contentUrl = v.contentUrl.trim();
    if (v.embedUrl.trim()) obj.embedUrl = v.embedUrl.trim();
    if (v.publisherName.trim()) {
      obj.publisher = {
        '@type': 'Organization',
        name: v.publisherName.trim(),
        ...(v.publisherLogoUrl.trim()
          ? { logo: { '@type': 'ImageObject', url: v.publisherLogoUrl.trim() } }
          : {}),
      };
    }
    return obj;
  }

  if (schemaType === 'JobPosting') {
    const j = state.jobPosting;
    const minSal = parseOptionalNumber(j.salaryMin);
    const maxSal = parseOptionalNumber(j.salaryMax);
    const obj: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'JobPosting',
      title: j.title,
      description: j.description,
      datePosted: j.datePosted.trim(),
      ...(j.validThrough.trim() ? { validThrough: j.validThrough.trim() } : {}),
      employmentType: j.employmentType,
      hiringOrganization: {
        '@type': 'Organization',
        name: j.hiringOrgName,
        ...(j.hiringOrgUrl.trim() ? { sameAs: j.hiringOrgUrl.trim() } : {}),
        ...(j.hiringOrgLogo.trim() ? { logo: j.hiringOrgLogo.trim() } : {}),
      },
    };
    if (j.isRemote) {
      obj.jobLocationType = 'TELECOMMUTE';
      if (j.applicantCountry.trim()) {
        obj.applicantLocationRequirements = {
          '@type': 'Country',
          name: j.applicantCountry.trim(),
        };
      }
    } else {
      obj.jobLocation = {
        '@type': 'Place',
        address: {
          '@type': 'PostalAddress',
          streetAddress: j.streetAddress,
          addressLocality: j.addressLocality,
          ...(j.addressRegion.trim() ? { addressRegion: j.addressRegion.trim() } : {}),
          ...(j.postalCode.trim() ? { postalCode: j.postalCode.trim() } : {}),
          addressCountry: j.addressCountry,
        },
      };
    }
    if (minSal !== undefined) {
      obj.baseSalary = {
        '@type': 'MonetaryAmount',
        currency: j.salaryCurrency.trim().toUpperCase(),
        value: {
          '@type': 'QuantitativeValue',
          ...(maxSal !== undefined && maxSal >= minSal
            ? { minValue: minSal, maxValue: maxSal }
            : { value: minSal }),
          unitText: j.salaryUnit,
        },
      };
    }
    return obj;
  }

  if (schemaType === 'SoftwareApplication') {
    const s = state.softwareApp;
    const numPrice = parseOptionalNumber(s.price);
    const obj: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: s.name,
      description: s.description,
      applicationCategory: s.applicationCategory,
      operatingSystem: s.operatingSystem,
      ...(s.url.trim() ? { url: s.url.trim() } : {}),
      ...(s.softwareVersion.trim() ? { softwareVersion: s.softwareVersion.trim() } : {}),
      offers: {
        '@type': 'Offer',
        price: numPrice !== undefined ? numPrice : s.price.trim(),
        priceCurrency: s.currency.trim().toUpperCase(),
      },
    };
    if (s.includeRating && s.ratingValue.trim() && s.reviewCount.trim()) {
      const rv = parseOptionalNumber(s.ratingValue);
      const rc = parseOptionalNumber(s.reviewCount);
      obj.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: rv !== undefined ? rv : s.ratingValue.trim(),
        reviewCount: rc !== undefined ? Math.round(rc) : s.reviewCount.trim(),
      };
    }
    return obj;
  }

  if (schemaType === 'Course') {
    const c = state.course;
    const numPrice = parseOptionalNumber(c.price);
    const obj: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: c.name,
      description: c.description,
      ...(c.url.trim() ? { url: c.url.trim() } : {}),
      ...(c.courseCode.trim() ? { courseCode: c.courseCode.trim() } : {}),
      provider: {
        '@type': 'Organization',
        name: c.providerName,
        ...(c.providerUrl.trim() ? { sameAs: c.providerUrl.trim() } : {}),
      },
      offers: {
        '@type': 'Offer',
        category: numPrice === 0 ? 'Free' : 'Paid',
        price: numPrice !== undefined ? numPrice : c.price.trim(),
        priceCurrency: c.currency.trim().toUpperCase(),
      },
      hasCourseInstance: {
        '@type': 'CourseInstance',
        courseMode: c.courseMode,
        ...(c.courseWorkload.trim() ? { courseWorkload: c.courseWorkload.trim() } : {}),
      },
    };
    return obj;
  }

  if (schemaType === 'WebSite') {
    const w = state.website;
    return {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: w.name,
      ...(w.alternateName.trim() ? { alternateName: w.alternateName.trim() } : {}),
      url: w.url.trim(),
      ...(w.description.trim() ? { description: w.description.trim() } : {}),
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: w.searchTargetTemplate.trim(),
        },
        'query-input': w.queryInput.trim() || 'required name=search_term_string',
      },
    };
  }

  if (schemaType === 'FAQPage') {
    const validFaqs = state.faqs.filter((f) => f.question.trim() || f.answer.trim());
    return {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: validFaqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.answer,
        },
      })),
    };
  }

  // HowTo
  const h = state.howTo;
  const costVal = parseOptionalNumber(h.estimatedCostValue);
  const obj: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: h.name,
    description: h.description,
    ...(h.imageUrl.trim() ? { image: h.imageUrl.trim() } : {}),
    ...(h.totalTime.trim() ? { totalTime: h.totalTime.trim() } : {}),
    ...(costVal !== undefined && h.estimatedCostCurrency.trim()
      ? {
          estimatedCost: {
            '@type': 'MonetaryAmount',
            currency: h.estimatedCostCurrency.trim().toUpperCase(),
            value: costVal,
          },
        }
      : {}),
    step: h.steps.map((st, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: st.name,
      text: st.text,
      ...(st.url.trim() ? { url: st.url.trim() } : {}),
    })),
  };
  return obj;
}

export interface PendingSchemaAiDraft {
  schemaType: SchemaType;
  nextState: AllSchemaFormState;
  previewSummary: Array<{ label: string; value: string }>;
  dataSource: 'AI estimate' | 'Calculated locally (TypeScript)';
  generatedAt: string;
}

export function buildPendingDraftFromJsonLd(
  schemaType: SchemaType,
  rawSchema: Record<string, any>,
  current: AllSchemaFormState,
  dataSource: 'AI estimate' | 'Calculated locally (TypeScript)',
  generatedAt: string
): PendingSchemaAiDraft {
  const next: AllSchemaFormState = JSON.parse(JSON.stringify(current));
  const summary: Array<{ label: string; value: string }> = [];
  const pushSummary = (label: string, val: unknown) => {
    const str = Array.isArray(val) ? `${val.length} item(s)` : String(val ?? '').trim();
    if (str) summary.push({ label, value: str.length > 140 ? str.slice(0, 137) + '...' : str });
  };

  const firstUrl = (val: unknown): string => {
    if (Array.isArray(val)) return String(val[0] ?? '');
    if (typeof val === 'string') return val;
    return '';
  };

  if (schemaType === 'Article') {
    const subtype = rawSchema['@type'];
    if (subtype === 'BlogPosting' || subtype === 'NewsArticle' || subtype === 'Article') {
      next.article.articleType = subtype;
    }
    if (rawSchema.headline) next.article.headline = String(rawSchema.headline);
    if (rawSchema.description) next.article.description = String(rawSchema.description);
    if (rawSchema.url) next.article.url = String(rawSchema.url);
    if (rawSchema.image) next.article.imageUrl = firstUrl(rawSchema.image);
    if (rawSchema.author?.name) next.article.authorName = String(rawSchema.author.name);
    if (rawSchema.author?.url) next.article.authorUrl = String(rawSchema.author.url);
    if (rawSchema.publisher?.name) next.article.publisherName = String(rawSchema.publisher.name);
    if (rawSchema.datePublished) next.article.datePublished = String(rawSchema.datePublished).slice(0, 10);
    if (rawSchema.dateModified) next.article.dateModified = String(rawSchema.dateModified).slice(0, 10);
    pushSummary('Headline', next.article.headline);
    pushSummary('Description', next.article.description);
    pushSummary('Author', next.article.authorName);
    pushSummary('Date Published', next.article.datePublished);
  } else if (schemaType === 'Product') {
    if (rawSchema.name) next.product.name = String(rawSchema.name);
    if (rawSchema.description) next.product.description = String(rawSchema.description);
    if (rawSchema.brand?.name) next.product.brand = String(rawSchema.brand.name);
    if (rawSchema.sku) next.product.sku = String(rawSchema.sku);
    if (rawSchema.image) next.product.imageUrl = firstUrl(rawSchema.image);
    if (rawSchema.offers?.price !== undefined) next.product.price = String(rawSchema.offers.price);
    if (rawSchema.offers?.priceCurrency) next.product.currency = String(rawSchema.offers.priceCurrency);
    if (rawSchema.offers?.url) next.product.offerUrl = String(rawSchema.offers.url);
    if (rawSchema.aggregateRating?.ratingValue) {
      next.product.includeRating = true;
      next.product.ratingValue = String(rawSchema.aggregateRating.ratingValue);
      if (rawSchema.aggregateRating.reviewCount) next.product.reviewCount = String(rawSchema.aggregateRating.reviewCount);
    }
    if (rawSchema.review?.author?.name) {
      next.product.includeReview = true;
      next.product.reviewAuthor = String(rawSchema.review.author.name);
      if (rawSchema.review.reviewBody) next.product.reviewBody = String(rawSchema.review.reviewBody);
    }
    pushSummary('Product Name', next.product.name);
    pushSummary('Brand', next.product.brand);
    pushSummary('Price', `${next.product.price} ${next.product.currency}`);
    pushSummary('Description', next.product.description);
  } else if (schemaType === 'LocalBusiness') {
    if (rawSchema['@type']) next.localBusiness.businessType = String(rawSchema['@type']);
    if (rawSchema.name) next.localBusiness.name = String(rawSchema.name);
    if (rawSchema.description) next.localBusiness.description = String(rawSchema.description);
    if (rawSchema.url) next.localBusiness.url = String(rawSchema.url);
    if (rawSchema.telephone) next.localBusiness.telephone = String(rawSchema.telephone);
    if (rawSchema.priceRange) next.localBusiness.priceRange = String(rawSchema.priceRange);
    if (rawSchema.image) next.localBusiness.imageUrl = firstUrl(rawSchema.image);
    if (rawSchema.address) {
      if (rawSchema.address.streetAddress) next.localBusiness.streetAddress = String(rawSchema.address.streetAddress);
      if (rawSchema.address.addressLocality) next.localBusiness.addressLocality = String(rawSchema.address.addressLocality);
      if (rawSchema.address.addressRegion) next.localBusiness.addressRegion = String(rawSchema.address.addressRegion);
      if (rawSchema.address.postalCode) next.localBusiness.postalCode = String(rawSchema.address.postalCode);
      if (rawSchema.address.addressCountry) next.localBusiness.addressCountry = String(rawSchema.address.addressCountry);
    }
    pushSummary('Business Type', next.localBusiness.businessType);
    pushSummary('Name', next.localBusiness.name);
    pushSummary('Address', `${next.localBusiness.streetAddress}, ${next.localBusiness.addressLocality}`);
    pushSummary('Phone', next.localBusiness.telephone);
  } else if (schemaType === 'Organization') {
    if (rawSchema['@type']) next.organization.orgType = String(rawSchema['@type']);
    if (rawSchema.name) next.organization.name = String(rawSchema.name);
    if (rawSchema.legalName) next.organization.legalName = String(rawSchema.legalName);
    if (rawSchema.url) next.organization.url = String(rawSchema.url);
    if (rawSchema.logo) next.organization.logoUrl = String(typeof rawSchema.logo === 'object' ? rawSchema.logo.url || '' : rawSchema.logo);
    if (rawSchema.description) next.organization.description = String(rawSchema.description);
    if (Array.isArray(rawSchema.sameAs)) next.organization.sameAs = rawSchema.sameAs.join('\n');
    pushSummary('Organization Name', next.organization.name);
    pushSummary('URL', next.organization.url);
    pushSummary('Description', next.organization.description);
  } else if (schemaType === 'Person') {
    if (rawSchema.name) next.person.name = String(rawSchema.name);
    if (rawSchema.jobTitle) next.person.jobTitle = String(rawSchema.jobTitle);
    if (rawSchema.worksFor?.name) next.person.worksFor = String(rawSchema.worksFor.name);
    if (rawSchema.url) next.person.url = String(rawSchema.url);
    if (rawSchema.image) next.person.imageUrl = firstUrl(rawSchema.image);
    if (rawSchema.description) next.person.description = String(rawSchema.description);
    if (Array.isArray(rawSchema.sameAs)) next.person.sameAs = rawSchema.sameAs.join('\n');
    pushSummary('Name', next.person.name);
    pushSummary('Job Title', next.person.jobTitle);
    pushSummary('Works For', next.person.worksFor);
  } else if (schemaType === 'BreadcrumbList') {
    if (Array.isArray(rawSchema.itemListElement) && rawSchema.itemListElement.length > 0) {
      next.breadcrumbs = rawSchema.itemListElement.map((item: any, idx: number) => ({
        id: String(idx + 1),
        name: String(item.name || `Page ${idx + 1}`),
        item: String(item.item || 'https://example.com'),
      }));
    }
    pushSummary('Breadcrumb Trail', next.breadcrumbs.map((b) => b.name).join(' > '));
  } else if (schemaType === 'Event') {
    if (rawSchema.name) next.event.name = String(rawSchema.name);
    if (rawSchema.description) next.event.description = String(rawSchema.description);
    if (rawSchema.startDate) next.event.startDate = String(rawSchema.startDate);
    if (rawSchema.endDate) next.event.endDate = String(rawSchema.endDate);
    if (rawSchema.url) next.event.url = String(rawSchema.url);
    if (rawSchema.image) next.event.imageUrl = firstUrl(rawSchema.image);
    if (rawSchema.organizer?.name) next.event.organizerName = String(rawSchema.organizer.name);
    if (rawSchema.offers?.price !== undefined) next.event.price = String(rawSchema.offers.price);
    if (rawSchema.offers?.priceCurrency) next.event.currency = String(rawSchema.offers.priceCurrency);
    if (rawSchema.location?.name) next.event.locationName = String(rawSchema.location.name);
    if (rawSchema.location?.address?.addressLocality) next.event.addressLocality = String(rawSchema.location.address.addressLocality);
    pushSummary('Event Name', next.event.name);
    pushSummary('Start Date', next.event.startDate);
    pushSummary('Venue', next.event.locationName);
  } else if (schemaType === 'Recipe') {
    if (rawSchema.name) next.recipe.name = String(rawSchema.name);
    if (rawSchema.description) next.recipe.description = String(rawSchema.description);
    if (rawSchema.author?.name) next.recipe.authorName = String(rawSchema.author.name);
    if (rawSchema.image) next.recipe.imageUrl = firstUrl(rawSchema.image);
    if (rawSchema.prepTime) next.recipe.prepTime = String(rawSchema.prepTime);
    if (rawSchema.cookTime) next.recipe.cookTime = String(rawSchema.cookTime);
    if (rawSchema.recipeYield) next.recipe.recipeYield = String(rawSchema.recipeYield);
    if (rawSchema.recipeCuisine) next.recipe.recipeCuisine = String(rawSchema.recipeCuisine);
    if (Array.isArray(rawSchema.recipeIngredient) && rawSchema.recipeIngredient.length > 0) {
      next.recipe.ingredientsText = rawSchema.recipeIngredient.map(String).join('\n');
    }
    if (Array.isArray(rawSchema.recipeInstructions) && rawSchema.recipeInstructions.length > 0) {
      next.recipe.steps = rawSchema.recipeInstructions.map((s: any, idx: number) => ({
        id: String(idx + 1),
        name: String(s.name || `Step ${idx + 1}`),
        text: String(s.text || ''),
      }));
    }
    pushSummary('Recipe Name', next.recipe.name);
    pushSummary('Prep / Cook', `${next.recipe.prepTime} / ${next.recipe.cookTime}`);
    pushSummary('Ingredients', next.recipe.ingredientsText.split('\n'));
  } else if (schemaType === 'VideoObject') {
    if (rawSchema.name) next.video.name = String(rawSchema.name);
    if (rawSchema.description) next.video.description = String(rawSchema.description);
    if (rawSchema.thumbnailUrl) next.video.thumbnailUrl = firstUrl(rawSchema.thumbnailUrl);
    if (rawSchema.uploadDate) next.video.uploadDate = String(rawSchema.uploadDate);
    if (rawSchema.duration) next.video.duration = String(rawSchema.duration);
    if (rawSchema.contentUrl) next.video.contentUrl = String(rawSchema.contentUrl);
    if (rawSchema.embedUrl) next.video.embedUrl = String(rawSchema.embedUrl);
    pushSummary('Video Title', next.video.name);
    pushSummary('Upload Date', next.video.uploadDate);
    pushSummary('Duration', next.video.duration);
  } else if (schemaType === 'JobPosting') {
    if (rawSchema.title) next.jobPosting.title = String(rawSchema.title);
    if (rawSchema.description) next.jobPosting.description = String(rawSchema.description);
    if (rawSchema.datePosted) next.jobPosting.datePosted = String(rawSchema.datePosted).slice(0, 10);
    if (rawSchema.validThrough) next.jobPosting.validThrough = String(rawSchema.validThrough).slice(0, 10);
    if (rawSchema.employmentType) next.jobPosting.employmentType = String(rawSchema.employmentType);
    if (rawSchema.hiringOrganization?.name) next.jobPosting.hiringOrgName = String(rawSchema.hiringOrganization.name);
    if (rawSchema.jobLocationType === 'TELECOMMUTE') next.jobPosting.isRemote = true;
    if (rawSchema.baseSalary?.value?.minValue !== undefined) next.jobPosting.salaryMin = String(rawSchema.baseSalary.value.minValue);
    if (rawSchema.baseSalary?.value?.maxValue !== undefined) next.jobPosting.salaryMax = String(rawSchema.baseSalary.value.maxValue);
    if (rawSchema.baseSalary?.currency) next.jobPosting.salaryCurrency = String(rawSchema.baseSalary.currency);
    pushSummary('Job Title', next.jobPosting.title);
    pushSummary('Hiring Org', next.jobPosting.hiringOrgName);
    pushSummary('Employment', next.jobPosting.employmentType);
  } else if (schemaType === 'SoftwareApplication') {
    if (rawSchema.name) next.softwareApp.name = String(rawSchema.name);
    if (rawSchema.description) next.softwareApp.description = String(rawSchema.description);
    if (rawSchema.applicationCategory) next.softwareApp.applicationCategory = String(rawSchema.applicationCategory);
    if (rawSchema.operatingSystem) next.softwareApp.operatingSystem = String(rawSchema.operatingSystem);
    if (rawSchema.offers?.price !== undefined) next.softwareApp.price = String(rawSchema.offers.price);
    if (rawSchema.offers?.priceCurrency) next.softwareApp.currency = String(rawSchema.offers.priceCurrency);
    pushSummary('Software Name', next.softwareApp.name);
    pushSummary('Category', next.softwareApp.applicationCategory);
    pushSummary('OS', next.softwareApp.operatingSystem);
  } else if (schemaType === 'Course') {
    if (rawSchema.name) next.course.name = String(rawSchema.name);
    if (rawSchema.description) next.course.description = String(rawSchema.description);
    if (rawSchema.provider?.name) next.course.providerName = String(rawSchema.provider.name);
    if (rawSchema.courseCode) next.course.courseCode = String(rawSchema.courseCode);
    if (rawSchema.offers?.price !== undefined) next.course.price = String(rawSchema.offers.price);
    pushSummary('Course Name', next.course.name);
    pushSummary('Provider', next.course.providerName);
  } else if (schemaType === 'WebSite') {
    if (rawSchema.name) next.website.name = String(rawSchema.name);
    if (rawSchema.url) next.website.url = String(rawSchema.url);
    if (rawSchema.description) next.website.description = String(rawSchema.description);
    const tpl = rawSchema.potentialAction?.target?.urlTemplate || rawSchema.potentialAction?.target;
    if (tpl) next.website.searchTargetTemplate = String(tpl);
    pushSummary('WebSite Name', next.website.name);
    pushSummary('Search Target', next.website.searchTargetTemplate);
  } else if (schemaType === 'FAQPage') {
    if (Array.isArray(rawSchema.mainEntity) && rawSchema.mainEntity.length > 0) {
      next.faqs = rawSchema.mainEntity.map((item: any, idx: number) => ({
        id: String(idx + 1),
        question: String(item.name || ''),
        answer: String(item.acceptedAnswer?.text || ''),
      }));
    }
    pushSummary('Questions Drafted', next.faqs.map((f) => f.question).join(' | '));
  } else if (schemaType === 'HowTo') {
    if (rawSchema.name) next.howTo.name = String(rawSchema.name);
    if (rawSchema.description) next.howTo.description = String(rawSchema.description);
    if (rawSchema.totalTime) next.howTo.totalTime = String(rawSchema.totalTime);
    if (Array.isArray(rawSchema.step) && rawSchema.step.length > 0) {
      next.howTo.steps = rawSchema.step.map((s: any, idx: number) => ({
        id: String(idx + 1),
        name: String(s.name || `Step ${idx + 1}`),
        text: String(s.text || ''),
        url: String(s.url || ''),
      }));
    }
    pushSummary('Task Title', next.howTo.name);
    pushSummary('Steps Drafted', next.howTo.steps.map((s) => s.name));
  }

  return {
    schemaType,
    nextState: next,
    previewSummary: summary,
    dataSource,
    generatedAt,
  };
}
