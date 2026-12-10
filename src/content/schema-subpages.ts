import { ToolSeoContent } from './types';

function makeSubpageContent(cfg: {
  toolName: string;
  path: string;
  whatIsHeading: string;
  whatIsParagraphs: string[];
  howToHeading: string;
  steps: Array<{ title: string; description: string }>;
  exampleScenario: string;
  exampleInput: Record<string, string>;
  exampleOutput: Record<string, string>;
  exampleExplanation: string;
  tips: string[];
  faqs: Array<{ question: string; answer: string }>;
  relatedTools: Array<{ name: string; path: string; description: string }>;
}): ToolSeoContent {
  return {
    toolName: cfg.toolName,
    path: cfg.path,
    whatIs: {
      heading: cfg.whatIsHeading,
      paragraphs: cfg.whatIsParagraphs,
    },
    howToUse: {
      heading: cfg.howToHeading,
      steps: cfg.steps.map((s, i) => ({
        step: i + 1,
        title: s.title,
        description: s.description,
      })),
    },
    example: {
      heading: 'Example',
      scenario: cfg.exampleScenario,
      input: cfg.exampleInput,
      output: cfg.exampleOutput,
      explanation: cfg.exampleExplanation,
    },
    tipsAndMistakes: {
      heading: 'Tips & common mistakes',
      items: cfg.tips,
    },
    faqs: {
      heading: 'Frequently Asked Questions',
      items: cfg.faqs,
    },
    relatedTools: {
      heading: 'Related tools',
      items: cfg.relatedTools,
    },
  };
}

export const localBusinessSchemaContent = makeSubpageContent({
  toolName: 'LocalBusiness Schema Markup Generator',
  path: '/schema-markup-generator/local-business',
  whatIsHeading: 'What is the LocalBusiness Schema Markup Generator?',
  whatIsParagraphs: [
    'The LocalBusiness Schema Markup Generator builds syntax-checked Schema.org JSON-LD structured data for brick-and-mortar shops, medical practices, service contractors, and hospitality venues directly in your browser. By explicitly labeling your business subtype—such as Restaurant, Dentist, Plumber, Bakery, or AutoRepair—you give Google Search, Google Maps, and AI discovery platforms machine-readable facts about your street address, phone number, service hours, and price range.',
    'Accurate local structured data reduces ambiguity when multiple businesses share similar names across cities. Every field in this builder maps cleanly to Google local business structured data guidelines and passes deterministic validation for absolute URLs, PostalAddress properties, and opening hours syntax before you deploy it to your location landing page.',
  ],
  howToHeading: 'How to use the LocalBusiness Schema Markup Generator',
  steps: [
    {
      title: 'Pick your exact LocalBusiness subtype',
      description:
        'Select the most specific Schema.org subtype from the dropdown, such as Dentist, Plumber, Restaurant, MedicalClinic, or Electrician, so crawlers classify your primary trade precisely.',
    },
    {
      title: 'Add core contact details and absolute URLs',
      description:
        'Enter your official business name, phone number with country code, full website URL, storefront image URL, and typical price range symbol such as $$ or $$$.',
    },
    {
      title: 'Complete your PostalAddress and map coordinates',
      description:
        'Fill in streetAddress, city, state/region, postal code, and ISO country code so your JSON-LD matches your visible contact footer and Google Business Profile.',
    },
    {
      title: 'Set weekly opening hours and social profiles',
      description:
        'Specify open days and 24-hour opening/closing times (e.g., 08:00 to 17:30) plus official sameAs social or directory profile URLs.',
    },
    {
      title: 'Review validator checks and test externally',
      description:
        'Confirm zero red errors appear in the built-in validator, then copy the script tag or download the .json file and check it in Google Rich Results Test or Schema.org Validator.',
    },
  ],
  exampleScenario:
    'A family dental office in Portland wants search engines and local directories to parse its exact clinic address, emergency phone line, and weekday hours accurately.',
  exampleInput: {
    'Business Subtype': 'Dentist',
    'Business Name': 'Harborview Family Dental',
    'Address': '412 Oakwood Avenue, Suite 200, Portland, OR 97205, US',
    'Hours': 'Mon–Fri 08:00–17:30',
  },
  exampleOutput: {
    '@type': 'Dentist',
    'PostalAddress': 'Complete with street, locality, region, postalCode, US',
    'OpeningHours': 'OpeningHoursSpecification with 5 days',
    'Validator Status': 'Passed with 0 errors and 0 warnings',
  },
  exampleExplanation:
    'Using the specific Dentist @type instead of a generic LocalBusiness label helps search engines connect your location page with dental treatment queries while keeping NAP consistency intact.',
  tips: [
    'Match NAP word-for-word: Ensure your business Name, Street Address, and Phone number in JSON-LD match what human visitors read on your contact page and Google Business Profile.',
    'Choose the narrowest subtype available: Use Restaurant, Plumber, Dentist, or RoofingContractor whenever applicable rather than leaving @type as generic LocalBusiness.',
    'Format opening hours in 24-hour notation: Write 08:00 and 17:30 in HH:MM format so Schema.org OpeningHoursSpecification parsers never reject AM/PM strings.',
    'Use a dedicated location URL for multi-branch companies: Each physical storefront page should carry its own specific location page url and PostalAddress rather than duplicating headquarters data everywhere.',
    'Include an image URL on your domain: Always link a crisp, crawlable storefront or logo image URL using https:// so local knowledge cards have valid media.',
  ],
  faqs: [
    {
      question: 'Which LocalBusiness subtype should my company choose?',
      answer:
        'Always select the narrowest Schema.org category matching your core storefront or trade—such as Restaurant for dining rooms, Dentist for dental clinics, or Plumber for plumbing contractors. Selecting a specialized subtype clarifies your business sector for Google Maps and AI search while remaining fully compatible with standard LocalBusiness attributes.',
    },
    {
      question: 'Should I put LocalBusiness schema on every page of my site?',
      answer:
        'Single-location companies should place LocalBusiness markup primarily on the homepage or official contact page rather than duplicating heavy location blocks across blog articles. Multi-location brands should maintain unique LocalBusiness JSON-LD per individual city or branch page so each URL describes its exact storefront address, phone number, and hours.',
    },
    {
      question: 'Does adding GeoCoordinates latitude and longitude help local SEO?',
      answer:
        'Including exact GeoCoordinates latitude and longitude alongside PostalAddress provides unambiguous map coordinates for automated crawlers and navigation systems. Precise coordinates are particularly valuable for newly built commercial plazas, multi-suite medical parks, or rural service offices where street-number geocoding occasionally places map pins blocks away.',
    },
    {
      question: 'Why does the validator check for an absolute URL on LocalBusiness?',
      answer:
        'Search engine structured data parsers evaluate JSON-LD blocks independently of relative browser link resolution rules. Supplying full absolute https:// URLs for your business website, storefront photo, and external sameAs social profiles prevents broken entity links and avoids Google Search Console structured data warnings during automated indexing.',
    },
    {
      question: 'What is the sameAs property in LocalBusiness schema?',
      answer:
        'The sameAs array lists official external web profiles controlled directly by the same local business, such as your verified Instagram, Facebook, LinkedIn company page, Yelp listing, or Wikidata entry. Connecting these external profiles helps search knowledge graphs confirm brand identity and consolidate local authority signals.',
    },
    {
      question: 'Can a service-area business without a storefront use LocalBusiness schema?',
      answer:
        'Yes, mobile service trades such as plumbers, electricians, and locksmiths regularly use specialized LocalBusiness subtypes. Only publish exact street addresses that you openly display on your website to visitors; otherwise populate city, region, postal code, and country fields transparently to align with your public business listing.',
    },
    {
      question: 'How should business opening hours be formatted in JSON-LD?',
      answer:
        'Write opening and closing times inside OpeningHoursSpecification using strict 24-hour HH:MM notation—such as 08:00 and 17:30—paired with standardized Schema.org day-of-week names. Avoid AM/PM strings or ambiguous abbreviations like Mon-Fri inside time fields so local business crawlers parse your schedule cleanly without syntax errors.',
    },
    {
      question: 'Do customer ratings in LocalBusiness require visible reviews on the page?',
      answer:
        'Yes, Google prohibits adding AggregateRating scores to LocalBusiness markup unless genuine customer reviews or ratings are transparently visible to users on that exact page and collected directly rather than copied from third-party directories. Leaving out unverified star ratings avoids manual structured data penalties.',
    },
  ],
  relatedTools: [
    {
      name: 'Schema Markup Generator',
      path: '/schema-markup-generator',
      description: 'Build and validate all 15 Schema.org structured data types in one workspace.',
    },
    {
      name: 'Organization Schema Generator',
      path: '/schema-markup-generator/organization',
      description: 'Define corporate brand identity, official logo, and parent organization entity details.',
    },
    {
      name: 'Breadcrumb Schema Generator',
      path: '/schema-markup-generator/breadcrumb',
      description: 'Structure multi-city or service hierarchy navigation paths cleanly in search snippets.',
    },
    {
      name: 'Robots.txt & Sitemap Generator',
      path: '/robots-txt-sitemap-generator',
      description: 'Publish clean XML sitemaps covering all regional service landing pages.',
    },
  ],
});

export const productSchemaContent = makeSubpageContent({
  toolName: 'Product Schema Markup Generator',
  path: '/schema-markup-generator/product',
  whatIsHeading: 'What is the Product Schema Markup Generator?',
  whatIsParagraphs: [
    'The Product Schema Markup Generator creates Google-compliant JSON-LD structured data for online retail listings, SaaS plans, and merchant product pages. It supports complete nested Offer pricing blocks, AggregateRating star summaries, and customer Review snippets directly in your browser without requiring e-commerce plugins.',
    'Because Google product snippets rely strictly on clean numeric prices paired with 3-letter ISO 4217 currencies and valid stock availability URLs, this generator enforces numeric formatting and runs a built-in validator against every required and recommended Google Merchant property.',
  ],
  howToHeading: 'How to use the Product Schema Markup Generator',
  steps: [
    {
      title: 'Enter product identity and SKU identifiers',
      description:
        'Provide your exact product name, concise description, brand name, absolute image URL, and optional SKU or MPN inventory codes.',
    },
    {
      title: 'Configure Offer price, currency, and availability',
      description:
        'Input a clean numeric price (such as 129.99 without currency symbols), a 3-letter ISO currency code like USD or EUR, stock status, and priceValidUntil date.',
    },
    {
      title: 'Add optional AggregateRating metrics',
      description:
        'Enable AggregateRating only when genuine customer ratings appear visibly on the product page, entering both the average rating value and total review count.',
    },
    {
      title: 'Include a verified customer Review',
      description:
        'Optionally toggle the Review block to attach an individual customer review author, numerical score, and short review excerpt.',
    },
    {
      title: 'Validate pricing and deploy the script',
      description:
        'Check the live validator badge for zero red errors, copy the formatted <script type="application/ld+json"> tag or download the .json file, and verify via Google Rich Results Test.',
    },
  ],
  exampleScenario:
    'An electronics store launching a wireless mechanical keyboard wants Google Search to parse its $129.99 in-stock offer and 4.8-star verified buyer rating.',
  exampleInput: {
    'Product Name': 'StudioPro Mechanical Keyboard',
    'Price & Currency': '129.99 USD (InStock)',
    'AggregateRating': '4.8 / 5 across 142 reviews',
    'SKU': 'SP-KB-01',
  },
  exampleOutput: {
    '@type': 'Product',
    'offers.price': '129.99 (JSON number) + priceCurrency: "USD"',
    'aggregateRating': '4.8 ratingValue, 142 reviewCount',
    'Validator Status': 'All Google Product requirements satisfied',
  },
  exampleExplanation:
    'Outputting numeric price without dollar signs and matching visible page reviews gives Google Shopping and organic product listings clean eligibility for price, availability, and rating details.',
  tips: [
    'Keep price purely numeric: Never include "$", "€", or commas inside the offers.price value; use the separate priceCurrency field (such as USD or GBP) instead.',
    'Only mark up reviews visible on the page: Google manual actions penalize self-serving or hidden star ratings; AggregateRating must reflect genuine visible customer reviews on that exact URL.',
    'Include high-resolution absolute image URLs: Supply complete https:// URLs pointing directly to product photos rather than relative file paths.',
    'Update availability status dynamically: Ensure OutOfStock or PreOrder pages update their JSON-LD availability URL rather than keeping outdated InStock claims.',
    'Set priceValidUntil on promotional offers: Adding an ISO 8601 expiration date satisfies Merchant Center rich snippet recommendations cleanly.',
  ],
  faqs: [
    {
      question: 'Why does Google warn when Product offers.price contains a dollar sign?',
      answer:
        'Schema.org and Google Merchant parsers require offers.price to contain a clean JSON numeric value such as 49.99 while offers.priceCurrency holds the 3-letter ISO 4217 code like USD or EUR. Mixing currency symbols, commas, or text into the price string breaks automated currency parsing and causes rich-result validation failures.',
    },
    {
      question: 'Should I put Product schema on category pages listing multiple items?',
      answer:
        'No, Google structured data documentation instructs merchants to limit Product markup to dedicated single-product detail pages rather than collection or category grids. Keeping each Product script tied to one purchasable SKU ensures pricing, stock availability, and review ratings match the primary item displayed on that URL.',
    },
    {
      question: 'Is SKU or MPN required for Product rich results?',
      answer:
        'SKU, MPN, and GTIN barcodes are recommended merchant identifiers rather than strictly mandatory fields in Product structured data. However, providing accurate manufacturer codes or SKUs makes it much easier for Google Shopping and product graphs to match your catalog listings with verified global product entities.',
    },
    {
      question: 'Can free digital products or lead magnets use Product schema?',
      answer:
        'Yes, entering 0 as the numeric offers.price paired with an ISO currency code such as USD is completely valid Schema.org syntax for free downloadable resources. That said, if you are publishing downloadable software tools, mobile apps, or web applications, SoftwareApplication schema usually provides a stronger semantic match.',
    },
    {
      question: 'How should sale prices be formatted in Product offers?',
      answer:
        'Enter the active current selling price shoppers pay at checkout inside offers.price rather than the crossed-out list price, and set an ISO 8601 priceValidUntil date in YYYY-MM-DD format indicating when promotional pricing ends. Keeping schema prices synchronized with visible page prices prevents Merchant Center mismatches.',
    },
    {
      question: 'Do I need both AggregateRating and an individual Review?',
      answer:
        'Google Product validation requires at least one of offers, aggregateRating, or review to qualify for merchant rich enhancements. Providing valid Offer pricing alongside genuine AggregateRating summary metrics and a verified customer Review gives crawlers and buyers complete confidence when evaluating your product snippet.',
    },
    {
      question: 'Why must AggregateRating reflect visible on-page customer reviews?',
      answer:
        'Google enforces strict policies against self-serving or fabricated star ratings hidden inside JSON-LD. Your ratingValue and reviewCount must match authentic customer reviews readable directly on that exact product page; marking up company-wide testimonials on individual SKU pages risks losing rich snippets across your domain.',
    },
    {
      question: 'What availability URL values does Google Product schema recognize?',
      answer:
        'Always use canonical Schema.org availability URLs such as https://schema.org/InStock, https://schema.org/OutOfStock, or https://schema.org/PreOrder inside offers.availability rather than plain words like "available". Updating stock availability dynamically ensures shoppers clicking through from organic search snippets never encounter sold-out merchandise marked as ready to ship.',
    },
  ],
  relatedTools: [
    {
      name: 'LocalBusiness Schema Generator',
      path: '/schema-markup-generator/local-business',
      description: 'Add brick-and-mortar retail store hours, address, and storefront details.',
    },
    {
      name: 'Breadcrumb Schema Generator',
      path: '/schema-markup-generator/breadcrumb',
      description: 'Connect category and subcategory hierarchy paths to your product URLs.',
    },
    {
      name: 'Organization Schema Generator',
      path: '/schema-markup-generator/organization',
      description: 'Verify your OnlineStore brand name, logo, and return-policy entity markup.',
    },
    {
      name: 'SERP Snippet Preview',
      path: '/serp-snippet-preview',
      description: 'Optimize product page title tags and meta descriptions before publishing.',
    },
  ],
});

export const articleSchemaContent = makeSubpageContent({
  toolName: 'Article & BlogPosting Schema Generator',
  path: '/schema-markup-generator/article',
  whatIsHeading: 'What is the Article & BlogPosting Schema Markup Generator?',
  whatIsParagraphs: [
    'The Article Schema Markup Generator creates structured JSON-LD metadata for blog posts, editorial guides, tutorials, and news stories. Supporting Article, BlogPosting, and NewsArticle subtypes, it pairs headlines, canonical URLs, featured images, author profiles, and publisher organizations into a single Google-recommended script block.',
    'Structured article metadata clarifies publication timing, editorial authorship, and primary headline text for Google Search, Discover, and AI citation engines. Our built-in validator checks that your headline stays under Google recommended 110 characters, dates follow strict ISO 8601 syntax, and all image or author URLs are absolute.',
    'Whether you maintain a personal WordPress blog, an enterprise SaaS documentation hub, or a high-frequency digital publication, consistent Article JSON-LD helps search crawlers connect content updates to verified human contributors without requiring server-side plugins or manual JSON editing.',
  ],
  howToHeading: 'How to use the Article Schema Markup Generator',
  steps: [
    {
      title: 'Choose Article, BlogPosting, or NewsArticle',
      description:
        'Select BlogPosting for standard blog articles, Article for evergreen educational resources, or NewsArticle for timely journalistic reporting.',
    },
    {
      title: 'Write a concise headline and description',
      description:
        'Enter your article headline (ideally 110 characters or fewer) along with a clear summary description and canonical page URL.',
    },
    {
      title: 'Add an absolute featured image URL',
      description:
        'Supply a full https:// URL for your primary article cover image so visual search and Discover thumbnails parse reliably.',
    },
    {
      title: 'Link author and publisher entities',
      description:
        'Provide the human author name plus author profile URL alongside your publisher organization name and logo URL.',
    },
    {
      title: 'Specify ISO 8601 publication and modified dates',
      description:
        'Use YYYY-MM-DD format for datePublished and dateModified, check the built-in validator panel, and copy or download your JSON-LD.',
    },
  ],
  exampleScenario:
    'A technical marketing blog publishes an updated on-page checklist and wants clear author attribution and publication dates visible to search crawlers.',
  exampleInput: {
    'Subtype': 'BlogPosting',
    'Headline': 'How to Build Fast, Accessible Web Pages for Search',
    'Author': 'Jordan Lee (https://example.com/authors/jordan-lee)',
    'Dates': 'Published 2026-10-15 | Modified 2026-11-14',
  },
  exampleOutput: {
    '@type': 'BlogPosting',
    'mainEntityOfPage': 'WebPage referencing canonical article URL',
    'datePublished / dateModified': 'Valid ISO 8601 dates',
    'Validator Status': '0 errors, 0 warnings',
  },
  exampleExplanation:
    'Linking author.url to a real author bio page reinforces authorship transparency while valid ISO 8601 modified dates signal fresh editorial updates cleanly.',
  tips: [
    'Keep headlines at or under 110 characters: Long headlines may trigger truncation warnings in Google Search Console structured data reports.',
    'Always include author.url: Linking an author name to their dedicated profile or LinkedIn page helps search engines disambiguate real writers.',
    'Update dateModified only for meaningful revisions: Changing modification timestamps without updating article content can erode freshness trust.',
    'Use high-resolution crawlable cover images: Ensure featured images are not blocked by robots.txt and use explicit https:// URLs.',
    'Match schema dates to visible bylines: Publication dates inside JSON-LD should agree with the date rendered on the article page itself.',
  ],
  faqs: [
    {
      question: 'Should I choose Article or BlogPosting for a company blog?',
      answer:
        'BlogPosting is a more specific subtype of Article well suited for standard company blog posts, tutorials, and guides, whereas NewsArticle fits timely journalistic reporting. Both Article and BlogPosting receive identical support across Google Search and Discover features, while selecting the tighter subtype clarifies publishing context cleanly.',
    },
    {
      question: 'Is author.url mandatory in Article structured data?',
      answer:
        'While author.name is the minimum core property, Google documentation explicitly recommends adding an author.url pointing to a writer biography page or verified social profile. Linking author URLs helps search algorithms disambiguate writers sharing common names and connect expertise cleanly across multiple published guides.',
    },
    {
      question: 'What happens if my headline exceeds 110 characters?',
      answer:
        'Google recommends keeping Article headlines at or below 110 characters so news cards and Discover previews do not get truncated abruptly mid-sentence. Headlines exceeding 110 characters trigger a warning in our built-in validator and may appear clipped across compact mobile article carousels and Search Console diagnostics.',
    },
    {
      question: 'Can a blog post have an Organization as the author?',
      answer:
        'Yes, Google permits Organization as an article author for institutional documentation, changelog bulletins, or official corporate announcements. However, whenever an identifiable human expert wrote or reviewed an editorial guide, crediting a Person author alongside an authentic bio URL gives stronger authorship transparency.',
    },
    {
      question: 'How should I format datePublished and dateModified?',
      answer:
        'Format every date strictly in ISO 8601 syntax, such as 2026-11-14 for date-only values or 2026-11-14T09:00:00Z when including exact time and UTC offset. Human-readable date formats like "Nov 14, 2026" fail structured data parsing, and dateModified should match visible page update notices.',
    },
    {
      question: 'Can I combine BlogPosting schema with BreadcrumbList on blog posts?',
      answer:
        'Yes, embedding separate JSON-LD script tags—or linked @graph entities—for BlogPosting and BreadcrumbList on every blog post works cleanly across Google Search and Discover. Combining both schemas gives automated crawlers complete article authorship alongside clear site category hierarchy without duplicating fields across scripts.',
    },
    {
      question: 'What image sizes are best for Article structured data?',
      answer:
        'Google recommends high-resolution featured images at least 1200 pixels wide when targeting Google Discover visibility, served in crawlable JPEG, PNG, or WebP formats via full https:// URLs. Providing crisp images free of watermarks or blocked robots.txt rules prevents visual thumbnail disqualification.',
    },
    {
      question: 'Should I change dateModified every time a minor typo is fixed?',
      answer:
        'No, reserve dateModified updates for meaningful editorial revisions such as refreshed statistics, new sections, or rewritten instructions rather than automated nightly builds or minor punctuation fixes. Keeping schema dates truthful and aligned with visible bylines preserves freshness trust with crawlers.',
    },
  ],
  relatedTools: [
    {
      name: 'Content Outline Generator',
      path: '/content-outline-generator',
      description: 'Plan structured H2/H3 headings and FAQ sections before writing your article.',
    },
    {
      name: 'Breadcrumb Schema Generator',
      path: '/schema-markup-generator/breadcrumb',
      description: 'Pair blog category trails cleanly alongside your BlogPosting JSON-LD.',
    },
    {
      name: 'Video Schema Generator',
      path: '/schema-markup-generator/video',
      description: 'Mark up explainer videos embedded inside your blog tutorials.',
    },
    {
      name: 'Content Audit Tool',
      path: '/content-audit',
      description: 'Check readability, word count, heading hierarchy, and keyword density before publishing.',
    },
  ],
});

export const eventSchemaContent = makeSubpageContent({
  toolName: 'Event Schema Markup Generator',
  path: '/schema-markup-generator/event',
  whatIsHeading: 'What is the Event Schema Markup Generator?',
  whatIsParagraphs: [
    'The Event Schema Markup Generator builds Schema.org Event JSON-LD for conferences, live webinars, concerts, workshops, and community meetups. It supports physical Place addresses, VirtualLocation livestream URLs, and Hybrid attendance modes along with ticket pricing, organizer attribution, and official event status codes.',
    'Because date formatting and attendance mode mistakes frequently disqualify event pages from rich event listings, this tool validates ISO 8601 startDate and endDate timestamps, checks absolute URLs, and verifies numeric ticket Offer formatting with ISO currency codes.',
    'Providing unambiguous start times, ticket availability states, and organizer links helps event pages stay accurate in local discovery feeds, automated calendar integrations, and brand search results—reducing missed signups caused by confusing timezone notation or outdated venue information.',
  ],
  howToHeading: 'How to use the Event Schema Markup Generator',
  steps: [
    {
      title: 'Enter the event title and summary',
      description:
        'Provide an accurate, descriptive event name and concise description explaining what attendees will experience.',
    },
    {
      title: 'Set ISO 8601 start and end timestamps',
      description:
        'Enter startDate and endDate including timezone offsets (such as 2027-04-15T09:00:00-07:00) so schedules display cleanly across regions.',
    },
    {
      title: 'Select attendance mode and location details',
      description:
        'Choose In-Person, Online Only, or Hybrid attendance mode, then supply either physical venue address fields, a VirtualLocation stream URL, or both.',
    },
    {
      title: 'Configure ticket Offer and organizer details',
      description:
        'Enter numeric ticket price (0 for free events), 3-letter currency code, ticket availability, and the hosting organizer name and URL.',
    },
    {
      title: 'Validate and publish onto the event page',
      description:
        'Confirm zero red errors appear in the validator, copy or download the JSON-LD, and verify with Google Rich Results Test.',
    },
  ],
  exampleScenario:
    'A software engineering guild is hosting a two-day hybrid conference in San Francisco and wants search listings to show exact dates, venue address, and livestream access.',
  exampleInput: {
    'Event Name': 'Search Architecture Summit 2027',
    'Attendance': 'Hybrid (Physical + VirtualLocation)',
    'Start Date': '2027-04-15T09:00:00-07:00',
    'Ticket Price': '149 USD',
  },
  exampleOutput: {
    '@type': 'Event',
    'eventAttendanceMode': 'MixedEventAttendanceMode',
    'location': '[Place (San Francisco), VirtualLocation]',
    'Validator Status': 'Passed all required & recommended Google Event checks',
  },
  exampleExplanation:
    'Modeling both the physical convention venue and livestream URL under MixedEventAttendanceMode gives search engines complete clarity for both in-person and remote attendees.',
  tips: [
    'Never stuff dates or promos into the event name: Keep dates inside startDate and pricing inside offers rather than writing "50% Off Today Only!" in the name field.',
    'Always include timezone offsets: Using 2027-04-15T09:00:00-07:00 avoids time confusion across international timezones.',
    'Use eventStatus instead of deleting cancelled events: Switching eventStatus to EventCancelled or EventPostponed tells Google immediately when plans change.',
    'Use price 0 for free webinars: Still include an Offer with numeric price 0 and currency like USD so free registration is explicitly structured.',
    'Create one page per event: List individual event URLs rather than putting dozens of unrelated calendar dates onto a single generic schedule URL.',
  ],
  faqs: [
    {
      question: 'How do I mark up a free online webinar in Event schema?',
      answer:
        'Set Attendance Mode to Online Only, enter your registration or stream page URL inside VirtualLocation, and set ticket price to 0 paired with your 3-letter ISO currency code such as USD. Search engines interpret numeric price 0 with an explicit currency code as free public event admission.',
    },
    {
      question: 'Why does my Event schema need a timezone in startDate?',
      answer:
        'Because prospective attendees search from multiple regions and devices, ISO 8601 timestamps with explicit UTC offsets—such as -07:00 or Z—ensure search results and calendar parsers convert event start hours accurately. Omitting timezone offsets creates ambiguity and triggers warnings inside structured data inspection tools.',
    },
    {
      question: 'What is MixedEventAttendanceMode?',
      answer:
        'MixedEventAttendanceMode tells search engines an event accepts both in-person attendees at a physical venue and remote participants joining via livestream. When selected, valid Event JSON-LD outputs an array containing both a physical Place address object and a VirtualLocation object with your online streaming URL.',
    },
    {
      question: 'Should recurring weekly classes use Event schema?',
      answer:
        'No, Google reserves Event structured data strictly for distinct scheduled happenings—such as workshops, concerts, webinars, or conferences—each with its own fixed start date and landing page. Avoid placing Event markup on generic store hours, recurring weekly drop-in classes without dates, or unrelated retail sales promotions.',
    },
    {
      question: 'What happens if an event sells out or is postponed?',
      answer:
        'Leave the published event URL live rather than deleting the page immediately, and update offers.availability to SoldOut or eventStatus to EventPostponed or EventCancelled. Updating Schema.org status properties notifies search crawlers promptly so prospective attendees see accurate live ticketing and scheduling status.',
    },
    {
      question: 'Is an organizer URL required for Event markup?',
      answer:
        'Organizer name and official website URL are recommended properties in Google Event guidelines rather than strictly blocking errors. Still, providing both establishes clear hosting accountability, connects your workshop or conference to your verified brand entity, and gives attendees confidence before registering.',
    },
    {
      question: 'Should I put dates or ticket prices inside the Event name field?',
      answer:
        'No, keep the event name restricted strictly to the clean official title of your event without dates, city tags, or discount slogans. Search guidelines consider stuffing dates or "50% Off Today" promos into the event name manipulative; store timing in startDate and pricing cleanly in offers.',
    },
    {
      question: 'Can I list multiple unrelated events on one calendar page?',
      answer:
        'For cleanest rich-result eligibility, publish a dedicated URL for each individual event carrying its own single Event JSON-LD script. When showcasing a monthly calendar summary, link each event card to its individual detail URL rather than cramming dozens of unrelated events into one ambiguous page.',
    },
  ],
  relatedTools: [
    {
      name: 'Schema Markup Generator',
      path: '/schema-markup-generator',
      description: 'Switch across all 15 supported Schema.org structured data types in one workspace.',
    },
    {
      name: 'LocalBusiness Schema Generator',
      path: '/schema-markup-generator/local-business',
      description: 'Generate structured data for permanent venues, restaurants, or storefronts.',
    },
    {
      name: 'Organization Schema Generator',
      path: '/schema-markup-generator/organization',
      description: 'Establish verified entity markup for your event hosting organization.',
    },
    {
      name: 'SERP Snippet Preview',
      path: '/serp-snippet-preview',
      description: 'Craft concise event page titles and descriptions within desktop pixel limits.',
    },
  ],
});

export const recipeSchemaContent = makeSubpageContent({
  toolName: 'Recipe Schema Markup Generator',
  path: '/schema-markup-generator/recipe',
  whatIsHeading: 'What is the Recipe Schema Markup Generator?',
  whatIsParagraphs: [
    'The Recipe Schema Markup Generator builds Schema.org Recipe JSON-LD formatted for food blogs, culinary publishers, and nutrition sites. It outputs complete arrays for ingredients, numbered HowToStep cooking instructions, ISO 8601 preparation and cooking times, calorie estimates, cuisine tags, and optional AggregateRating reviews.',
    'Because Google recipe cards require absolute image URLs and valid ISO 8601 duration strings (such as PT25M), our built-in validator checks every duration, instruction step, and ingredient entry locally in TypeScript before you publish.',
    'Well-structured Recipe markup also improves compatibility with mobile cooking views, voice-guided kitchen displays, and visual discovery carousels, giving food writers complete control over step labels, servings yield, and verified nutritional metadata without relying on heavy WordPress plugin bloat.',
  ],
  howToHeading: 'How to use the Recipe Schema Markup Generator',
  steps: [
    {
      title: 'Add recipe title, author, and food photo URL',
      description:
        'Enter your recipe name, short appetizing description, creator name, and a direct https:// image URL showing the finished dish.',
    },
    {
      title: 'Specify ISO 8601 prep, cook, and total durations',
      description:
        'Enter durations using Schema.org ISO 8601 syntax—for example PT20M for 20 minutes or PT1H15M for 1 hour 15 minutes.',
    },
    {
      title: 'Include yield, category, cuisine, and calories',
      description:
        'Fill in servings yield, dish category (such as Bread or Dinner), cuisine origin, and optional nutrition calories per serving.',
    },
    {
      title: 'List ingredients and step-by-step instructions',
      description:
        'Type each ingredient on its own line and organize cooking directions into clear HowToStep blocks with step titles and instructions.',
    },
    {
      title: 'Validate durations and copy or download JSON-LD',
      description:
        'Check the validator output for any missing recommended properties, then copy the script tag or download the .json file to your recipe template.',
    },
  ],
  exampleScenario:
    'A culinary creator publishes an overnight sourdough focaccia recipe and wants clear cooking times, ingredient lists, and step-by-step instructions parsed accurately.',
  exampleInput: {
    'Recipe Name': 'Crisp Sourdough Focaccia',
    'Prep / Cook / Total': 'PT25M / PT28M / PT53M',
    'Yield & Cuisine': '8 servings • Italian',
    'Instructions': '3 structured HowToStep blocks',
  },
  exampleOutput: {
    '@type': 'Recipe',
    'recipeIngredient': '5 line-separated ingredient items',
    'recipeInstructions': '3 numbered HowToStep objects',
    'Validator Status': '0 errors, 0 warnings',
  },
  exampleExplanation:
    'Formatting each preparation instruction as an explicit HowToStep and prep/cook times as ISO 8601 durations enables rich recipe carousels and assistant readouts.',
  tips: [
    'Always use ISO 8601 durations: Write "PT15M" instead of "15 minutes"; human-readable time strings trigger structured data errors.',
    'Put one ingredient with quantity per line: Write "500 g bread flour" cleanly on its own line rather than grouping multiple items with semicolons.',
    'Use high-resolution landscape and square-friendly food photos: Include at least one crisp, watermark-free https:// image URL of the prepared recipe.',
    'Do not omit totalTime when specifying prepTime and cookTime: Keeping prepTime + cookTime consistent with totalTime avoids parser confusion.',
    'Ensure recipeInstructions match visible steps: Every HowToStep in JSON-LD should reflect real instructions visible on your recipe card.',
  ],
  faqs: [
    {
      question: 'How do I write prepTime and cookTime in ISO 8601 duration format?',
      answer:
        'Always begin ISO 8601 cooking durations with PT followed by hours using H and minutes using M, with no spaces between units. For instance, 15 minutes becomes PT15M, one hour becomes PT1H, and 1 hour 30 minutes becomes PT1H30M; multi-day fermentation prep adds days before T like P1DT2H.',
    },
    {
      question: 'Why are recipeIngredient and recipeInstructions separate arrays?',
      answer:
        'Search engines render ingredients as a scannable shopping list while presenting recipeInstructions step by step for hands-free kitchen reading. Separating measurements inside recipeIngredient from numbered HowToStep instructions lets Google Search, voice assistants, and smart displays parse quantities independently from preparation steps without muddled text.',
    },
    {
      question: 'Does Recipe schema require nutrition calorie counts?',
      answer:
        'NutritionInformation is a recommended property rather than a strictly mandatory requirement in Google Recipe guidelines. Still, providing accurate calories per serving enriches recipe card metadata, helps dietary searchers evaluate meals faster, and improves compatibility when your food blog publishes macro or nutritional breakdowns on the page.',
    },
    {
      question: 'Can I attach a video to a Recipe schema?',
      answer:
        'Yes, you can generate a matching VideoObject using our Video schema tab and embed both JSON-LD blocks on your recipe page, or link the video object cleanly. Including a step-by-step preparation video alongside dish photography increases eligibility for visual recipe carousels and Google video previews.',
    },
    {
      question: 'Should recipe ratings be hardcoded if visitors cannot leave reviews?',
      answer:
        'No, only enable AggregateRating in Recipe schema when real reader star ratings or reviews are actively collected and visibly displayed on that specific recipe page. Hardcoding artificial 5-star scores when no review mechanism exists violates Google structured data spam policies and risks rich-card removal.',
    },
    {
      question: 'What should go in the recipeCategory field?',
      answer:
        'Enter concise, widely recognized course or dish classifications such as Breakfast, Appetizer, Main Course, Bread, Salad, or Dessert rather than long keyword-stuffed sentences. Pairing clear recipeCategory and recipeCuisine values helps Google group your dish accurately inside dietary and meal-type search filters.',
    },
    {
      question: 'How should multiple ingredients be structured in recipeIngredient?',
      answer:
        'List one single ingredient along with its exact measurement unit per line—such as "500 g bread flour" or "2 tbsp extra-virgin olive oil"—rather than grouping several items together with semicolons. Clean line-by-line entries serialize into crisp Schema.org string arrays that recipe apps import cleanly.',
    },
    {
      question: 'Do recipe instructions need to appear verbatim on the visible page?',
      answer:
        'Every HowToStep and ingredient inside your Recipe JSON-LD should match the actual cooking steps and quantities visible to human readers on the recipe card. Hiding extra keyword lists or steps inside JSON-LD that readers cannot see on the page violates structured data quality rules.',
    },
  ],
  relatedTools: [
    {
      name: 'Video Schema Generator',
      path: '/schema-markup-generator/video',
      description: 'Generate VideoObject markup for step-by-step recipe walkthrough videos.',
    },
    {
      name: 'Article Schema Generator',
      path: '/schema-markup-generator/article',
      description: 'Mark up editorial culinary stories, kitchen equipment guides, and seasonal posts.',
    },
    {
      name: 'Breadcrumb Schema Generator',
      path: '/schema-markup-generator/breadcrumb',
      description: 'Connect recipe category and cuisine hubs cleanly in search breadcrumbs.',
    },
    {
      name: 'Image Alt Text Generator',
      path: '/image-alt-text-generator',
      description: 'Create descriptive food photography alt tags and filenames for Google Images.',
    },
  ],
});

export const organizationSchemaContent = makeSubpageContent({
  toolName: 'Organization Schema Markup Generator',
  path: '/schema-markup-generator/organization',
  whatIsHeading: 'What is the Organization Schema Markup Generator?',
  whatIsParagraphs: [
    'The Organization Schema Markup Generator outputs clean Schema.org JSON-LD representing your company, brand, online retailer, school, or nonprofit entity. By uniting your official website URL, crisp logo URL, legal corporate name, contact details, founding date, and verified social media sameAs links, Organization schema establishes a strong entity anchor for Knowledge Panels and brand search results.',
    'Because broken relative logo paths or malformed social URLs weaken entity resolution, our built-in plain-TypeScript validator checks every URL field, verifies ISO 8601 founding dates, and confirms strict https://schema.org context compliance.',
    'Publishing accurate Organization metadata on your primary homepage and About page also disambiguates companies with similar brand names across markets, ensuring search crawlers associate your official social accounts, customer service channels, and merchant policies with your canonical domain.',
  ],
  howToHeading: 'How to use the Organization Schema Markup Generator',
  steps: [
    {
      title: 'Select your Organization subtype',
      description:
        'Choose Organization for general businesses, OnlineStore for e-commerce brands, Corporation for registered corporate entities, EducationalOrganization, or NGO.',
    },
    {
      title: 'Enter official brand name and canonical URL',
      description:
        'Provide your public brand name, optional registered legalName, and primary homepage https:// URL.',
    },
    {
      title: 'Attach an accessible brand logo URL',
      description:
        'Input the full https:// URL of your primary company logo (square or horizontal clean mark, unobstructed by robots.txt).',
    },
    {
      title: 'Add contact details and founding date',
      description:
        'Include corporate description, foundingDate in YYYY-MM-DD format, public email, and official customer telephone number.',
    },
    {
      title: 'List official sameAs social profiles',
      description:
        'Paste one profile URL per line—such as LinkedIn, GitHub, YouTube, Wikipedia, or Instagram—validate zero errors, and deploy on your homepage or About page.',
    },
  ],
  exampleScenario:
    'An independent software analytics company wants search engines to connect its corporate homepage, brand logo, and verified LinkedIn and GitHub profiles cleanly.',
  exampleInput: {
    'Organization Type': 'Organization',
    'Name': 'Northstar Analytics Inc.',
    'URL & Logo': 'https://example.com • https://example.com/assets/northstar-logo.png',
    'sameAs': 'LinkedIn company page + GitHub organization URL',
  },
  exampleOutput: {
    '@type': 'Organization',
    'sameAs Array': '2 verified absolute profile URLs',
    'foundingDate': '2022-03-10 (ISO 8601)',
    'Validator Status': 'Passed with 0 errors and 0 warnings',
  },
  exampleExplanation:
    'Combining official brand domain, logo URL, and external sameAs links helps Google consolidate brand entity signals cleanly across Knowledge Graph systems.',
  tips: [
    'Place Organization schema primarily on your homepage and About page: Avoid pasting redundant heavy brand blocks if your subpages already reference Organization cleanly.',
    'Use a high-clarity logo file: Google recommends crisp PNG, JPEG, or WebP logos at least 112x112px on a crawlable HTTPS URL rather than inline data URIs.',
    'Include only active, official social profiles in sameAs: Broken or third-party fan links dilute entity confidence.',
    'Use OnlineStore when representing an e-commerce merchant: The OnlineStore subtype unlocks richer merchant-level return policy and brand context.',
    'Keep legalName and common brand name clear: Fill legalName if your trademarked storefront name differs from your registered corporate entity.',
  ],
  faqs: [
    {
      question: 'What is the difference between Organization and LocalBusiness schema?',
      answer:
        'Organization represents an overarching company, online brand, school, or nonprofit entity—even when operating without public storefronts—whereas LocalBusiness targets physical brick-and-mortar offices, restaurants, clinics, or retail branches with street addresses and opening hours. Multi-branch brands often pair Organization on the homepage with LocalBusiness on branch pages.',
    },
    {
      question: 'Where should I put Organization JSON-LD on my site?',
      answer:
        'Google recommends placing your primary Organization JSON-LD markup on your homepage or official About page—the canonical page explaining who operates the website—rather than pasting heavy duplicate corporate blocks on every article. Deeper pages can still reference your company concisely inside Article publisher or JobPosting hiringOrganization fields.',
    },
    {
      question: 'Does Organization schema create a Google Knowledge Panel automatically?',
      answer:
        'No structured data markup can guarantee or force a Google Knowledge Panel to appear, since panel generation depends on broader web notability, authoritative citations, and entity recognition. However, valid Organization JSON-LD with verified logo and sameAs links helps Google Knowledge Graph algorithms verify official company details accurately.',
    },
    {
      question: 'Can my brand logo in Organization schema be an SVG?',
      answer:
        'Although Schema.org permits SVG URLs generically, Google Search logo guidelines specifically recommend crawlable raster image formats such as PNG, JPEG, or WebP sized at least 112 by 112 pixels. Serving a clean raster logo ensures Knowledge Panels and merchant brand displays render reliably without compatibility gaps.',
    },
    {
      question: 'What URLs belong in the sameAs property?',
      answer:
        'Populate sameAs strictly with official external profile URLs owned and verified by your organization, such as your LinkedIn company profile, Instagram, Facebook, YouTube channel, X account, GitHub organization, or Wikipedia and Wikidata entries. Avoid adding third-party review directories or fan pages you do not control.',
    },
    {
      question: 'Should customer support phone numbers omit spaces or symbols?',
      answer:
        'Include an explicit international dialing prefix such as +1-415-555-0192 with hyphens separating groups so automated contact parsers identify country codes unambiguously. Keeping your JSON-LD telephone number identical to the customer support number printed in your site header and footer builds strong entity consistency.',
    },
    {
      question: 'When should I choose the OnlineStore subtype over generic Organization?',
      answer:
        'Choose OnlineStore whenever your website sells physical or digital products directly online without relying primarily on physical walk-in retail stores. The OnlineStore subtype gives Google Merchant systems clear e-commerce context alongside your brand name, official logo, customer service phone number, and sameAs links.',
    },
    {
      question: 'Why should legalName be included if it differs from our brand name?',
      answer:
        'Many startups and retail storefronts trade under a concise customer-facing brand name that differs from their registered corporate entity such as "Northstar Analytics Inc." Including both name and legalName disambiguates trademark records, merchant verification checks, and corporate entity graphs without forcing clumsy suffixes into titles.',
    },
  ],
  relatedTools: [
    {
      name: 'Schema Markup Generator',
      path: '/schema-markup-generator',
      description: 'Generate and validate all 15 Schema.org JSON-LD types in one tool.',
    },
    {
      name: 'LocalBusiness Schema Generator',
      path: '/schema-markup-generator/local-business',
      description: 'Add street address, map geo, and opening hours for physical branches.',
    },
    {
      name: 'JobPosting Schema Generator',
      path: '/schema-markup-generator/job-posting',
      description: 'Publish structured career listings linked to your hiring organization.',
    },
    {
      name: 'Breadcrumb Schema Generator',
      path: '/schema-markup-generator/breadcrumb',
      description: 'Map clear site navigation paths for deeper corporate & product pages.',
    },
  ],
});

export const breadcrumbSchemaContent = makeSubpageContent({
  toolName: 'BreadcrumbList Schema Markup Generator',
  path: '/schema-markup-generator/breadcrumb',
  whatIsHeading: 'What is the BreadcrumbList Schema Markup Generator?',
  whatIsParagraphs: [
    'The BreadcrumbList Schema Markup Generator creates clean Schema.org JSON-LD navigation trails that clarify where a page sits inside your website architecture. Instead of displaying raw messy folder URLs or tracking parameters underneath page titles in Google Search results, valid BreadcrumbList markup lets search engines render human-readable category hierarchies.',
    'Each row represents a numbered ListItem position starting at 1, paired with its visible anchor text label and absolute https:// page URL. You can reorder levels cleanly with up/down controls and verify every URL and sequential position number with our deterministic validator.',
    'Clean breadcrumb trails also strengthen topical site taxonomy for e-commerce catalogs, knowledge bases, and editorial hubs—helping users understand section context directly on the search results page before clicking through to deeper landing pages.',
  ],
  howToHeading: 'How to use the BreadcrumbList Schema Markup Generator',
  steps: [
    {
      title: 'Start with position 1 (your root homepage)',
      description:
        'Set the first item label to "Home" (or your brand name) and its URL to your exact canonical root domain, such as https://example.com.',
    },
    {
      title: 'Add intermediate category or hub levels',
      description:
        'Enter your section or category pages in hierarchical order—such as Blog or Technical Guides—linking each label to its live absolute category URL.',
    },
    {
      title: 'End with the current page item',
      description:
        'Add the final destination page title and canonical URL, or click "Add Breadcrumb Level" to expand deep e-commerce category trees.',
    },
    {
      title: 'Reorder or trim levels cleanly',
      description:
        'Use the up/down arrows to adjust hierarchy steps; position numbers update automatically in strict sequential order.',
    },
    {
      title: 'Validate URLs and copy or export JSON-LD',
      description:
        'Confirm zero red errors in the validator panel, copy the <script type="application/ld+json"> snippet or download .json, and deploy on the matching template.',
    },
  ],
  exampleScenario:
    'A documentation site wants Google Search results for a technical checklist article to show "Home > Guides > Technical SEO Checklist" cleanly instead of a long directory slug.',
  exampleInput: {
    'Level 1': 'Home -> https://example.com',
    'Level 2': 'Guides -> https://example.com/guides',
    'Level 3': 'Technical SEO Checklist -> https://example.com/guides/technical-seo-checklist',
  },
  exampleOutput: {
    '@type': 'BreadcrumbList',
    'itemListElement': '3 sequential ListItem objects (position 1, 2, 3)',
    'URL Validation': 'All item URLs confirmed absolute https://',
    'Validator Status': 'Passed with 0 errors and 0 warnings',
  },
  exampleExplanation:
    'Explicit sequential ListItem positions and clean category labels make your site hierarchy immediately scannable both for Google SERP breadcrumb displays and internal crawling.',
  tips: [
    'Reflect actual site navigation rather than keyword lists: Breadcrumb labels should match the short, clickable navigation trail visible on the page itself.',
    'Always supply absolute URLs: Never enter "/guides" inside item; use full "https://example.com/guides" URLs on every ListItem.',
    'Keep labels concise (1–4 words): Short category names display far cleaner in narrow mobile SERP headers than long multi-phrase sentences.',
    'Maintain strict 1, 2, 3 position numbering: Missing or duplicate position integers break BreadcrumbList validation immediately.',
    'Include the final current page as the last ListItem: Even though Google allows omitting item on the terminal item, providing the canonical URL explicitly is cleanest.',
  ],
  faqs: [
    {
      question: 'Do I need BreadcrumbList schema on my homepage?',
      answer:
        'No, BreadcrumbList markup describes a hierarchical trail leading from your root domain down to deeper category hubs, articles, or product pages. Adding a one-step breadcrumb on the homepage itself adds zero architectural context, so reserve BreadcrumbList scripts strictly for level-two hub pages and deeper child URLs.',
    },
    {
      question: 'Should the final breadcrumb item include a URL?',
      answer:
        'Although Google documentation permits omitting the item URL on the terminal ListItem representing the current page, supplying the explicit canonical https:// URL on every ListItem guarantees clean validation in both Google Rich Results Test and the strict Schema.org Validator without ambiguous relative-entity warnings.',
    },
    {
      question: 'Can a product page have multiple BreadcrumbList trails?',
      answer:
        'Yes, when an e-commerce SKU legitimately belongs to two primary storefront departments—such as Electronics > Keyboards and Accessories > Wireless—Schema.org permits outputting multiple BreadcrumbList objects. However, selecting a single canonical primary path keeps taxonomy cleaner and ensures Google displays predictable breadcrumbs underneath your snippet.',
    },
    {
      question: 'Why did my BreadcrumbList show an error on relative URLs?',
      answer:
        'Schema.org JSON-LD item fields require full absolute URLs beginning with https:// or http:// because external crawlers and validation tools parse structured data outside live browser routing context. Relative directory paths such as "/guides" or "/blog" trigger instant URL errors in both Google and Schema validators.',
    },
    {
      question: 'Does BreadcrumbList markup replace visual HTML breadcrumbs?',
      answer:
        'No, JSON-LD breadcrumb metadata works best alongside a clean visible HTML navigation trail wrapped in an accessible nav landmark matching those exact labels and destination links. Visible breadcrumbs improve human site exploration and help visitors jump up one category level effortlessly on desktop and mobile screens.',
    },
    {
      question: 'How long does it take for Google to show updated breadcrumbs?',
      answer:
        'Google updates search result breadcrumb labels only after recrawling and reprocessing the updated page HTML, which typically takes anywhere from several days to a few weeks depending on crawl frequency and site authority. Inspecting the live URL inside Google Search Console confirms when Googlebot saw your latest JSON-LD.',
    },
    {
      question: 'How many levels should a clean BreadcrumbList include?',
      answer:
        'Keep most BreadcrumbList trails between three and five levels deep—starting at Home, stepping through parent hub and category pages, and ending at the current article or product. Overly deep seven-level trails or long keyword-stuffed breadcrumb names get clipped visually inside narrow mobile search snippet containers.',
    },
    {
      question: 'Should BreadcrumbList position numbers always start at 1?',
      answer:
        'Yes, every ListItem position integer inside itemListElement must start strictly at 1 for the root homepage and increment sequentially by 1 without gaps or duplicates. Starting at zero or repeating position numbers invalidates BreadcrumbList parsing and disqualifies the trail from structured breadcrumb displays.',
    },
  ],
  relatedTools: [
    {
      name: 'Schema Markup Generator',
      path: '/schema-markup-generator',
      description: 'Generate and validate all 15 Schema.org structured data types in one tool.',
    },
    {
      name: 'Article Schema Generator',
      path: '/schema-markup-generator/article',
      description: 'Pair article structured data with your category breadcrumb trails.',
    },
    {
      name: 'Product Schema Generator',
      path: '/schema-markup-generator/product',
      description: 'Combine e-commerce product Offers with multi-level category breadcrumbs.',
    },
    {
      name: 'Robots.txt & Sitemap Generator',
      path: '/robots-txt-sitemap-generator',
      description: 'Ensure every category hub URL in your breadcrumb trail is crawlable and indexed.',
    },
  ],
});

export const videoSchemaContent = makeSubpageContent({
  toolName: 'VideoObject Schema Markup Generator',
  path: '/schema-markup-generator/video',
  whatIsHeading: 'What is the VideoObject Schema Markup Generator?',
  whatIsParagraphs: [
    'The VideoObject Schema Markup Generator produces Schema.org JSON-LD structured data for embedded tutorials, product demos, webinars, and self-hosted video pages. By explicitly providing a crawlable thumbnail URL, ISO 8601 upload timestamp, ISO duration string, and video playback URLs (contentUrl or embedUrl), you help Google Video Search and Search previews index your video content accurately.',
    'Video markup frequently fails Search Console validation because of invalid uploadDate timezones or missing thumbnail URLs. Our built-in validator verifies absolute URL syntax on thumbnailUrl, contentUrl, and embedUrl as well as strict ISO 8601 duration and date checks.',
    'Adding complete VideoObject metadata helps search engines understand embedded video context alongside your written tutorial copy, supporting clean indexing of instructional walkthroughs, product demonstrations, and recorded presentations without extra manual coding.',
  ],
  howToHeading: 'How to use the VideoObject Schema Markup Generator',
  steps: [
    {
      title: 'Enter a clear video title and summary',
      description:
        'Input your descriptive video name and concise description explaining what viewers learn or watch.',
    },
    {
      title: 'Add a crawlable thumbnailUrl',
      description:
        'Paste a complete https:// URL pointing directly to an accessible JPEG, PNG, or WebP video thumbnail image.',
    },
    {
      title: 'Set ISO 8601 uploadDate and duration',
      description:
        'Enter uploadDate in ISO 8601 format (such as 2026-10-08T10:00:00Z) and video duration (such as PT6M42S for 6 minutes 42 seconds).',
    },
    {
      title: 'Provide contentUrl or embedUrl',
      description:
        'Add the direct video file stream URL (contentUrl) and/or iframe embed player URL (embedUrl) using absolute https:// links.',
    },
    {
      title: 'Validate fields and copy or export JSON-LD',
      description:
        'Check for zero red errors in the validator badge, then copy the script tag or download the .json file and embed it on the video watch page.',
    },
  ],
  exampleScenario:
    'An engineering tutorial channel embeds a 6-minute JSON-LD walkthrough on its documentation page and wants Google Search to understand the thumbnail, duration, and embed player.',
  exampleInput: {
    'Video Title': 'JSON-LD Structured Data Tutorial for Beginners',
    'Upload Date': '2026-10-08T10:00:00Z',
    'Duration': 'PT6M42S',
    'Media URLs': 'thumbnailUrl + contentUrl + embedUrl (absolute HTTPS)',
  },
  exampleOutput: {
    '@type': 'VideoObject',
    'duration': 'Valid ISO 8601 duration (PT6M42S)',
    'uploadDate': 'Valid ISO 8601 UTC timestamp',
    'Validator Status': '0 errors, 0 warnings',
  },
  exampleExplanation:
    'Supplying valid ISO 8601 duration and upload timestamps alongside an accessible high-res thumbnail ensures Google Video crawlers do not drop your embedded media during indexing.',
  tips: [
    'Make sure your thumbnailUrl returns HTTP 200 and is not blocked by robots.txt: Google skips video rich previews whenever thumbnail fetches fail.',
    'Always provide contentUrl or embedUrl: Supplying at least one playable media URL helps Google verify that the page genuinely hosts a watchable video.',
    'Use ISO 8601 duration accurately: Format 4 minutes 12 seconds as PT4M12S—do not enter "04:12".',
    'Embed VideoObject only on pages where the video is prominently featured: Putting video markup on pages without a visible player violates Google Video indexing rules.',
    'Include publisher organization details: Adding publisher.name and logo reinforces brand attribution inside video carousels.',
  ],
  faqs: [
    {
      question: 'What is the difference between contentUrl and embedUrl in VideoObject?',
      answer:
        'The contentUrl property points directly to the raw playable media stream—such as an .mp4 or .m3u8 file—whereas embedUrl points to a standalone player iframe endpoint such as a YouTube or Vimeo embed URL. Providing at least one, or both when accessible, helps Google verify and index your video cleanly.',
    },
    {
      question: 'How do I format a 1 hour 5 minute video duration in ISO 8601?',
      answer:
        'Write PT1H5M0S or PT1H5M with zero internal spaces or colons. Every Schema.org video duration starts strictly with PT to denote time duration, followed sequentially by hours (H), minutes (M), and seconds (S); informal strings like "1:05:00" fail Google Search Console VideoObject validation immediately.',
    },
    {
      question: 'Do I still need VideoObject schema if I embed a YouTube video?',
      answer:
        'Yes, adding VideoObject markup onto your own tutorial or documentation page helps Google associate the embedded video with your host webpage rather than solely ranking the standalone youtube.com watch URL. Ensure the player renders prominently above the fold or as main instructional media on that URL.',
    },
    {
      question: 'Why does Google require uploadDate in ISO 8601 format?',
      answer:
        'Google relies on standardized ISO 8601 uploadDate timestamps—such as 2026-10-08T10:00:00Z—to sort video recency filters, index fresh broadcasts, and display accurate publication badges internationally. Plain text calendar dates or missing timezone offsets trigger Search Console video indexing warnings across global regions.',
    },
    {
      question: 'What image dimensions work best for VideoObject thumbnailUrl?',
      answer:
        'Google recommends crawlable video thumbnails at least 112 pixels wide—ideally 1280 by 720 pixels matching a standard 16:9 widescreen aspect ratio—served as JPEG, PNG, or WebP over HTTPS without robots.txt restrictions. High-contrast thumbnails free of tiny corner text perform best across video search cards.',
    },
    {
      question: 'Can a single blog guide contain both Article and VideoObject markup?',
      answer:
        'Yes, publishing Article or BlogPosting JSON-LD alongside a VideoObject script on the same page works smoothly when the article embeds an instructional video directly supporting the written guide. Keeping both schemas accurate to visible content helps crawlers understand written sections and video media together.',
    },
    {
      question: 'Should VideoObject schema be added to pages with decorative background loops?',
      answer:
        'No, Google reserves Video indexing strictly for pages where watching the video is a core purpose of the page—such as tutorials, product demos, webinars, or reviews—not silent decorative hero loops or tiny sidebar thumbnails. Only deploy VideoObject when a genuine watchable player exists for visitors.',
    },
    {
      question: 'Why did my VideoObject fail when thumbnailUrl returned 403 or was blocked?',
      answer:
        'Googlebot-Image must be able to fetch your thumbnailUrl cleanly with HTTP 200 status to verify video previews. Hotlink protection rules, CDN firewall challenges, or Disallow entries inside robots.txt prevent Google from fetching the thumbnail and frequently stop the page from qualifying for video search appearances.',
    },
  ],
  relatedTools: [
    {
      name: 'Article Schema Generator',
      path: '/schema-markup-generator/article',
      description: 'Generate editorial BlogPosting markup for pages hosting embedded tutorial videos.',
    },
    {
      name: 'Recipe Schema Generator',
      path: '/schema-markup-generator/recipe',
      description: 'Pair VideoObject demos with structured Recipe ingredients and cooking steps.',
    },
    {
      name: 'YouTube Description Generator',
      path: '/youtube-description-generator',
      description: 'Create video descriptions with clickable 00:00 Key Moments timestamps.',
    },
    {
      name: 'Robots.txt & Sitemap Generator',
      path: '/robots-txt-sitemap-generator',
      description: 'Verify media directories and video pages are open for Googlebot crawling.',
    },
  ],
});

export const jobPostingSchemaContent = makeSubpageContent({
  toolName: 'JobPosting Schema Markup Generator',
  path: '/schema-markup-generator/job-posting',
  whatIsHeading: 'What is the JobPosting Schema Markup Generator?',
  whatIsParagraphs: [
    'The JobPosting Schema Markup Generator builds Schema.org JSON-LD for company career portals, recruiting agencies, and hiring landing pages. It captures required Google for Jobs fields—including clean job title, detailed HTML-free or crisp description, ISO 8601 posting and expiration dates, employmentType, hiring organization details, physical PostalAddress or remote TELECOMMUTE status, and transparent salary ranges.',
    'Because expired validThrough dates, missing hiring organization URLs, or malformed salary objects often prevent career pages from qualifying for job search experiences, this generator emits numeric QuantitativeValue salary bounds paired with 3-letter currency codes and validates every required field locally.',
    'Publishing accurate JobPosting structured data on open role pages helps recruiting teams surface verified compensation bands, remote eligibility rules, and direct application deadlines cleanly across automated job aggregation feeds without relying on expensive enterprise applicant tracking plugins.',
  ],
  howToHeading: 'How to use the JobPosting Schema Markup Generator',
  steps: [
    {
      title: 'Enter the exact job title and role description',
      description:
        'Use a clean, standard job title (without promotional hype or salary tags inside the title string) and write a clear overview of responsibilities.',
    },
    {
      title: 'Set datePosted, validThrough, and employmentType',
      description:
        'Provide ISO 8601 posting and expiration dates (YYYY-MM-DD) along with FULL_TIME, PART_TIME, CONTRACTOR, TEMPORARY, or INTERN.',
    },
    {
      title: 'Add hiringOrganization details',
      description:
        'Enter your company name, official website URL (sameAs), and optional square company logo URL.',
    },
    {
      title: 'Configure on-site jobLocation or 100% Remote TELECOMMUTE',
      description:
        'For office or hybrid roles, fill out street, city, state, and country; for remote positions, toggle 100% Remote Role and specify applicant country requirements.',
    },
    {
      title: 'Add baseSalary range, validate, and publish',
      description:
        'Enter numeric minimum/maximum salary with currency and YEAR/MONTH/HOUR unitText, verify zero red validator errors, and copy or download the JSON-LD.',
    },
  ],
  exampleScenario:
    'An Austin software studio opens a full-time Senior TypeScript Engineer position and wants Google Job Search to parse its exact role description, Austin office address, and $140k–$175k compensation range.',
  exampleInput: {
    'Job Title': 'Senior Full-Stack TypeScript Engineer',
    'Employment': 'FULL_TIME • Austin, TX, US',
    'Dates': 'Posted 2026-11-10 | Valid Through 2026-12-31',
    'Base Salary': '140,000 – 175,000 USD / YEAR',
  },
  exampleOutput: {
    '@type': 'JobPosting',
    'baseSalary': 'MonetaryAmount (QuantitativeValue minValue/maxValue numbers)',
    'validThrough': '2026-12-31 (ISO 8601)',
    'Validator Status': 'Passed all required & recommended Google JobPosting checks',
  },
  exampleExplanation:
    'Structuring salary bounds as numeric QuantitativeValue numbers and setting a realistic validThrough deadline ensures accurate, compliant career indexing.',
  tips: [
    'Keep the title field strictly limited to the role name: Do not write "Senior Engineer — URGENT HIRING — $150k!" inside the title field; put compensation strictly inside baseSalary.',
    'Always set an accurate validThrough expiration date: Remove JobPosting markup or return HTTP 404/410 once a position closes so candidates never see expired roles.',
    'Use TELECOMMUTE only for 100% remote jobs: Hybrid roles requiring in-office days should use a standard physical jobLocation instead of TELECOMMUTE.',
    'Include applicantLocationRequirements for remote roles: Specify the country or state eligible to apply (e.g., US) whenever remote eligibility is geographically restricted.',
    'Provide numeric minValue and maxValue salaries: Transparent baseSalary markup helps job boards display compensation cleanly without parsing guesswork.',
  ],
  faqs: [
    {
      question: 'How do I mark up a 100% remote job in JobPosting schema?',
      answer:
        'Enable the "100% Remote Role (TELECOMMUTE)" option, which automatically adds jobLocationType set to TELECOMMUTE and allows you to specify applicantLocationRequirements such as country US or GB. Google for Jobs also still permits an optional physical headquarters location alongside TELECOMMUTE when clarifying where the company operates.',
    },
    {
      question: 'What happens if I omit validThrough on a JobPosting?',
      answer:
        'If an application deadline exists, Google strongly recommends including validThrough in strict ISO 8601 format such as 2026-12-31 so expired listings drop automatically on time. Always remove JobPosting JSON-LD or return HTTP 404 or 410 once a position closes so applicants never land on filled roles.',
    },
    {
      question: 'Should hybrid jobs use jobLocationType TELECOMMUTE?',
      answer:
        'No, Google JobPosting guidelines strictly restrict jobLocationType: TELECOMMUTE to 100% remote positions where employees are never required to commute to a physical office. Hybrid roles requiring partial on-site attendance should declare the office PostalAddress inside jobLocation and describe the hybrid schedule inside the description.',
    },
    {
      question: 'Can recruiters omit company names for confidential searches?',
      answer:
        'Google JobPosting policies require hiringOrganization.name to display either the actual hiring employer or the recruiting agency transparently on the visible career page. Leaving hiringOrganization blank or masking the name behind vague placeholders causes structured data validation errors and disqualifies listings from Google Jobs results.',
    },
    {
      question: 'Why must baseSalary minValue and maxValue be numbers?',
      answer:
        'Inside QuantitativeValue salary blocks, minValue and maxValue must be clean numeric JSON numbers like 140000 and 175000 without currency symbols or thousands commas. Putting "$140,000" inside numeric fields breaks JSON parsers and prevents Google salary range histograms and compensation filters from reading your pay band.',
    },
    {
      question: 'What employmentType values does Google recognize?',
      answer:
        'Google for Jobs recognizes uppercase standardized constants including FULL_TIME, PART_TIME, CONTRACTOR, TEMPORARY, INTERN, VOLUNTEER, PER_DIEM, and OTHER—or an array combining multiple valid constants if appropriate. Using informal strings like "Full time" or "Permanent" fails strict structured data checks across career portals.',
    },
    {
      question: 'Should job descriptions in JSON-LD include promotional HTML or emojis?',
      answer:
        'Keep the job description factual and structured using simple readable paragraphs covering responsibilities, qualifications, benefits, and location requirements rather than decorative emojis or sales hype. Never add compensation numbers, urgent badges, or city names inside the role title field—place title strictly on the job role itself.',
    },
    {
      question: 'Can I put JobPosting schema on a careers page listing ten open jobs?',
      answer:
        'Google recommends hosting each open role on its own dedicated canonical URL carrying a single matching JobPosting script, linked from your main careers directory page. Putting ten separate JobPosting scripts onto one combined overview URL makes expiration tracking harder and can confuse direct-apply rich listing links.',
    },
  ],
  relatedTools: [
    {
      name: 'Schema Markup Generator',
      path: '/schema-markup-generator',
      description: 'Generate and validate all 15 Schema.org JSON-LD types in one tool.',
    },
    {
      name: 'Organization Schema Generator',
      path: '/schema-markup-generator/organization',
      description: 'Define your hiring company official name, logo, and verified brand profiles.',
    },
    {
      name: 'LocalBusiness Schema Generator',
      path: '/schema-markup-generator/local-business',
      description: 'Add full street address and contact details for local storefront employers.',
    },
    {
      name: 'Content Audit Tool',
      path: '/content-audit',
      description: 'Check clarity and readability scores on detailed job descriptions.',
    },
  ],
});

export const SCHEMA_SUBPAGE_CONTENT_MAP: Record<string, ToolSeoContent> = {
  '/schema-markup-generator/local-business': localBusinessSchemaContent,
  '/schema-markup-generator/product': productSchemaContent,
  '/schema-markup-generator/article': articleSchemaContent,
  '/schema-markup-generator/event': eventSchemaContent,
  '/schema-markup-generator/recipe': recipeSchemaContent,
  '/schema-markup-generator/organization': organizationSchemaContent,
  '/schema-markup-generator/breadcrumb': breadcrumbSchemaContent,
  '/schema-markup-generator/video': videoSchemaContent,
  '/schema-markup-generator/job-posting': jobPostingSchemaContent,
};
