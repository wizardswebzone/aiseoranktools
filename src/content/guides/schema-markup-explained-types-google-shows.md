---
title: "Schema Markup Explained: Types Google Still Shows in Search"
description: "Understand JSON-LD structured data, which Schema.org types still trigger Google rich results, what changed with FAQ and HowTo, and validation steps."
slug: "schema-markup-explained-types-google-shows"
date: "2026-10-26"
updated: "2026-11-12"
author: "AI SEO Rank Tools Editorial Team"
category: "Technical SEO"
relatedTool: "/schema-markup-generator"
faqs:
  - question: "What schema markup format does Google recommend?"
    answer: "Google explicitly recommends JSON-LD placed inside a <script type=\"application/ld+json\"> element in the page HTML because it is cleaner to generate, validate, and maintain without altering visible page layout."
  - question: "Does Google still display FAQ or HowTo rich results?"
    answer: "Google significantly scaled back HowTo rich results across search and restricts FAQ rich results primarily to authoritative government and health websites. However, valid FAQPage and HowTo schema can still help AI search engines parse structured entities cleanly."
  - question: "Does adding valid Schema.org markup directly increase rankings?"
    answer: "No. Structured data helps search engines understand page entities accurately and makes eligible pages qualify for enhanced rich visual displays, which can improve visibility and click clarity, without serving as a direct ranking signal."
  - question: "Should I test markup in both Schema.org Validator and Google Rich Results Test?"
    answer: "Yes. Schema Markup Validator verifies full Schema.org vocabulary syntax, while Google's Rich Results Test specifically confirms whether required and recommended properties for Google-supported rich features are present."
---

Structured data (often called Schema markup) acts like a machine-readable summary card embedded inside your page HTML. While human visitors read visual headlines, prices, star ratings, and recipe cook times directly on screen, search crawlers and AI answer engines rely on standardized **Schema.org JSON-LD** vocabulary to identify entities—organizations, products, authors, events, courses, and breadcrumbed site hierarchies—without guessing from messy layout markup.

Because Google regularly updates which rich snippets it renders on desktop and mobile results, knowing which Schema types actively trigger visual enhancements—and which ones have been retired or restricted—saves engineering time and prevents broken expectations.

## Why JSON-LD Is the Standard Format

You can express Schema.org properties using Microdata, RDFa, or JSON-LD, but **JSON-LD (`<script type="application/ld+json">`)** is the universally preferred approach. Instead of scattering `itemprop` attributes across dozens of fragile HTML template tags, JSON-LD stores one self-contained JSON object inside `<head>` or `<body>`. Whenever your front-end CSS or layout changes, your structured data stays intact cleanly.

Every valid block must follow two foundational ground rules:

1. `"@context": "https://schema.org"` and a clear `"@type"` declaration.
2. **Strict parity with visible content:** Google's structured data guidelines prohibit marking up reviews, prices, job salaries, or FAQ answers inside JSON-LD unless visitors can actually read those exact details on the rendered page.

## Schema.org Types That Still Generate Active Google Rich Features

Not every Schema.org category produces a visual badge or expanded snippet in Google Search. Focus first on types actively supported in current Rich Results documentation where your content genuinely qualifies.

| Schema Type | Primary Use Case | Active Search Feature / Display | Key Required Properties |
| --- | --- | --- | --- |
| `Product` (+ `Offer`, `AggregateRating`) | Store product & merchant pages | Price, stock availability badge, star review ratings | `name`, `offers` (`price`, `priceCurrency`), `review` or `aggregateRating` |
| `Article` / `BlogPosting` | News, tutorials, editorial guides | Clean headline, date metadata, publisher/author attribution | `headline`, `datePublished`, `author`, `image` |
| `LocalBusiness` (and subtypes like `Dentist`, `Restaurant`) | Brick-and-mortar service locations | Entity disambiguation for hours, address, phone, geo | `name`, `address` (`PostalAddress`), `url`, optional `openingHoursSpecification` |
| `BreadcrumbList` | Nested categories, documentation, multi-step paths | Clean hierarchy trail replacing raw URL slugs beneath title | `itemListElement` with `ListItem` (`position`, `name`, `item`) |
| `Organization` & `WebSite` | Homepage brand identity + site search | Brand logo knowledge graph signals + search site alignment | `name`, `url`, `logo`, optional `sameAs` social profiles |
| `VideoObject` | Pages embedding original hosted videos | Thumbnail badge, duration, key moment chapters | `name`, `description`, `thumbnailUrl`, `uploadDate` |
| `Event` | Conferences, webinars, concerts, workshops | Date, venue name, ticket offer snippets | `name`, `startDate`, `location` |
| `Recipe` | Culinary guides and cooking instructions | Prep/cook time, calories, rating, step carousel | `name`, `image`, `recipeIngredient`, `recipeInstructions` |
| `JobPosting` | Active careers & open role listings | Google Jobs board inclusion with salary & location | `title`, `description`, `datePosted`, `hiringOrganization`, `jobLocation` |
| `Course` | Online workshops, degree modules, paid classes | Course provider & pricing snippet enrichment | `name`, `description`, `provider` |
| `SoftwareApplication` | Web apps, SaaS utilities, mobile downloads | Application category, OS compatibility, free/paid offer | `name`, `applicationCategory`, `offers` (`price`, `priceCurrency`) |

## What Happened to `FAQPage` and `HowTo` Rich Results?

Two of the most widely adopted schemas in SEO history saw major visibility changes you should keep in mind before promising rich accordions to clients:

* **`FAQPage`:** Google drastically narrowed visual FAQ accordion displays in search results to well-known authoritative government and health websites. Commercial blogs and SaaS product pages rarely receive expandable FAQ dropdowns in traditional Google SERPs anymore.
* **`HowTo`:** Google deprecated `HowTo` rich result cards on both mobile and desktop search interfaces.

Does that mean `FAQPage` and `HowTo` markup are useless or harmful? Not at all. Cleanly formatted `FAQPage` and `HowTo` JSON-LD remain completely valid Schema.org syntax, trigger zero penalties when matched honestly to visible Q&As or tutorials, and provide unambiguous question-answer or step-by-step structure for AI search systems, voice assistants, and emerging answer engines. Just view them as **clarity signals for machines**, not guaranteed SERP accordion decorations.

## Common Validation Errors That Break Rich Results

Even a single trailing comma or unescaped quote silently invalidates an entire `<script type="application/ld+json">` block. Catch these common formatting errors before shipping templates:

### 1. Invalid JSON Syntax & Missing Quotes

Hand-editing JSON inside CMS custom HTML fields often leaves trailing commas after the final array item or unescaped double quotes inside description text. Always run a strict JSON parse check before publishing.

### 2. Relative URLs Instead of Complete HTTPS URLs

Fields like `url`, `item`, `logo`, `image`, and `thumbnailUrl` should always use full absolute URLs including `https://` rather than relative paths such as `/images/hero.webp`. Search engines need unambiguous canonical endpoints.

### 3. Broken Date Formatting (Not ISO 8601)

Writing `"November 12, 2026"` or `"11/12/2026"` inside `datePublished`, `dateModified`, `startDate`, or `uploadDate` triggers parser warnings. Format dates strictly using **ISO 8601** (`2026-11-12` or `2026-11-12T09:00:00Z`).

### 4. Currency Symbols Inside Numeric `price` Fields

Set `"price": 49.99` (a clean number without `$` or `€`) alongside a separate three-letter ISO 4217 `"priceCurrency": "USD"` field inside your `Offer` block. Combining `"$49.99"` into one field breaks Google merchant validation.

### 5. Missing Sub-Properties Inside Nested Objects

For example, declaring `"author": "Jane Doe"` as a flat plain string triggers warnings on modern `Article` schemas. Wrap author cleanly inside `{ "@type": "Person", "name": "Jane Doe", "url": "https://example.com/about" }` so crawlers connect your authorship entity reliably.

## Choosing the Right Schema Stack by Website Type

Implementing every schema type in the Schema.org vocabulary creates unnecessary maintenance work and increases the risk of conflicting entity claims. Instead, start with the minimal stack tailored cleanly to your site category:

| Website Category | Core Sitewide Types | Page-Specific Rich Result Types |
| --- | --- | --- |
| Blog / Editorial Publication | `Organization`, `WebSite` (optional `SearchAction`), `BreadcrumbList` | `Article` or `BlogPosting`, plus `VideoObject` on tutorial posts |
| E-Commerce Catalog | `Organization`, `WebSite`, `BreadcrumbList` on category & item pages | `Product` with `Offer` pricing/availability, `AggregateRating`, and `Review` |
| Local Service Business | `LocalBusiness` subtype (`Plumber`, `Dentist`, `Restaurant`) with `PostalAddress` & `OpeningHoursSpecification` | `BreadcrumbList` across service landing pages, `Article` on local advice posts |
| SaaS / Software Product | `Organization`, `WebSite`, `BreadcrumbList` | `SoftwareApplication` with OS/category details, `Product` if offering public pricing tiers |
| Online Training / Academy | `Organization`, `BreadcrumbList` | `Course` with clear provider details, `VideoObject` for preview lessons |

### Keeping Structured Data Synced When Content Changes

The most reliable schema setup is template-driven rather than hand-copied one time and forgotten. Whenever a product goes out of stock, an event date shifts, or an article receives a major annual rewrite:

* Update `"availability"` inside your `Offer` markup dynamically (`https://schema.org/OutOfStock` vs `InStock`) so Google doesn't display misleading stock status.
* Refresh `"dateModified"` cleanly whenever substantive facts or pricing benchmarks change—never fake today's timestamp when nothing meaningful changed on the page.
* Keep `"@id"` identifiers consistent across pages so crawlers connect your `Article` author, `Publisher` organization, and homepage entity cleanly into one unified knowledge graph.

## How to Generate, Validate, and Test Your Schema Step by Step

You don't need to memorize every Schema.org property table manually:

1. Open our [Schema Markup Generator](/schema-markup-generator) and pick your exact schema type—including `Article`, `Product`, `LocalBusiness` subtypes (`Restaurant`, `Dentist`, `Plumber`), `Event`, `Recipe`, `VideoObject`, `JobPosting`, `SoftwareApplication`, `Course`, `BreadcrumbList`, `WebSite`, `FAQPage`, or `HowTo`.
2. Fill in your page details cleanly and check the built-in plain-code validator panel. Red errors indicate missing required properties or malformed dates/URLs, while amber warnings highlight recommended enhancements.
3. Click **Copy** or **Download `.json`**, paste the `<script type="application/ld+json">` snippet into your page `<head>` (or server SSR output), and run both Google's Rich Results Test and Schema.org's Validator directly via the quick-test buttons.
4. For live pages already deployed, verify what crawlers see in production HTML with our [Meta Tag Analyzer](/meta-tag-analyzer), which lists every JSON-LD `@type` detected on the live URL.

Keeping structured data concise, accurate, and matched cleanly to visible page elements ensures search engines and AI systems interpret every key page across your website without ambiguity.

