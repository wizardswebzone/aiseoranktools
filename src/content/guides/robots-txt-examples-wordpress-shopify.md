---
title: "Robots.txt Examples for WordPress and Shopify (Copy & Test)"
description: "Copy ready-to-use robots.txt examples for WordPress and Shopify stores. Learn what to disallow, why never to block CSS or JS, and how to test rules."
slug: "robots-txt-examples-wordpress-shopify"
date: "2026-10-24"
updated: "2026-11-12"
author: "AI SEO Rank Tools Editorial Team"
category: "Technical SEO"
relatedTool: "/robots-txt-sitemap-generator"
faqs:
  - question: "Where should my robots.txt file live on WordPress or Shopify?"
    answer: "Your robots.txt file must always be served from the root directory of your domain, such as https://example.com/robots.txt. WordPress generates a virtual file automatically unless you upload a static physical file, while Shopify manages a default template that you customize through robots.txt.liquid."
  - question: "Should I disallow wp-content/themes or Shopify assets in robots.txt?"
    answer: "No. Modern search crawlers render full pages using CSS, JavaScript, and web fonts. Blocking CSS or JS directories prevents Googlebot from seeing your layout, mobile responsiveness, or dynamic content properly."
  - question: "Does blocking a URL in robots.txt remove it from Google Search?"
    answer: "No. Disallow directives stop crawlers from requesting URLs, not from indexing URLs discovered via external links. If a blocked page already exists in the search index, Google may keep showing the URL without a snippet. Use a noindex meta tag or X-Robots-Tag header when removal is your goal."
  - question: "Can I add AI crawler rules like GPTBot or ClaudeBot to robots.txt?"
    answer: "Yes. You can declare dedicated User-agent sections for GPTBot, ClaudeBot, Google-Extended, or CCBot to allow or disallow automated AI training crawlers separately from standard search indexing bots."
---

A single misplaced slash in a `robots.txt` file can stop search engines from crawling your catalog overnight, while an overly permissive setup can waste crawl activity on faceted filter URLs, internal search pages, and cart parameters. Because WordPress and Shopify power a huge share of small business sites and online stores, getting crawl directives right on those two platforms solves most real-world crawl hygiene issues immediately.

This guide shares battle-tested `robots.txt` configurations for both WordPress and Shopify, explains every directive line by line, warns against common mistakes that still break modern rendering, and walks through how to test paths before pushing changes live.

## How Crawlers Read Robots.txt Rules

Before pasting directives into your theme or root folder, keep four core parsing behaviors in mind:

1. **First-line path matching follows longest-match precedence for Google and Bing.** Historically, order decided ties, whereas modern search parsers apply the most specific (longest matching character string) rule between `Allow` and `Disallow`. If both match identically in length, `Allow` wins.
2. **User-agent groups reset cleanly.** When you define a specific section such as `User-agent: GPTBot`, directives under `User-agent: *` no longer automatically inherit into that specialized block. Any rule you still want enforced for a named crawler must be repeated inside its own section.
3. **Robots.txt controls crawling, not index removal.** Adding `Disallow: /private-page/` prevents bots from fetching the page, yet if external websites link to `/private-page/`, search engines can still index the bare URL without reading its contents. To keep a page out of search results, leave it crawlable and place `<meta name="robots" content="noindex">` in the `<head>` (or password-protect it).
4. **Always keep CSS, JavaScript, and public media crawlable.** Search crawlers execute scripts and compute visual layout metrics. Blocking `/wp-includes/`, `/wp-content/themes/`, or `/assets/` breaks page rendering verification.

## Ready-to-Use Robots.txt for WordPress

By default, WordPress serves a clean baseline `robots.txt` automatically. However, busy WooCommerce stores, membership portals, and large multi-author blogs benefit from explicit rules that block login screens, internal query parameters, and duplicate cart endpoints while keeping AJAX handlers and static assets accessible.

```txt
User-agent: *
Disallow: /wp-admin/
Allow: /wp-admin/admin-ajax.php
Disallow: /wp-login.php
Disallow: /wp-register.php
Disallow: /?s=
Disallow: /search/
Disallow: /cart/
Disallow: /checkout/
Disallow: /my-account/
Disallow: /*?add-to-cart=
Disallow: /*?replytocom=

Sitemap: https://example.com/sitemap_index.xml
```

### Line-by-Line WordPress Breakdown

* **`Disallow: /wp-admin/` combined with `Allow: /wp-admin/admin-ajax.php`:** Blocks dashboard login routes from pointless crawl hits while ensuring front-end plugins that communicate with `admin-ajax.php` render normally during Googlebot rendering passes.
* **`Disallow: /?s=` and `Disallow: /search/`:** Prevents search engines from crawling infinite combinations of internal site-search result URLs (`?s=cheap+shoes`, `?s=asdf`). Internal search results typically provide poor landing experiences anyway.
* **`Disallow: /cart/`, `/checkout/`, `/my-account/`, and `/*?add-to-cart=`:** Essential for WooCommerce shops. Dynamic cart parameters create thousands of near-empty URL variations if left unchecked, and checkout pages already belong outside organic search discovery.
* **`Disallow: /*?replytocom=`:** Stops older comment reply query strings from spawning duplicate URLs for every individual blog comment thread.
* **`Sitemap:` line:** Point directly to your actual sitemap index—`/sitemap_index.xml` for Yoast SEO or Rank Math, `/wp-sitemap.xml` for native core WordPress sitemaps.

### Should WordPress Disallow `/wp-content/uploads/` or `/feed/`?

Think twice before blocking `/wp-content/uploads/`. That folder stores every product photo, featured blog graphic, and embedded diagram. Disallowing it removes those images from Google Image Search. Similarly, unless your RSS feeds generate millions of automated hits causing server load issues, leaving `/feed/` crawlable or controlling it with `X-Robots-Tag: noindex` HTTP headers is safer than a blanket disallow.

## How Shopify Manages Robots.txt (and When to Edit It)

Unlike traditional servers where you drop a plain text file onto FTP or Nginx, Shopify generates an optimized `/robots.txt` automatically out of the box. For small catalogs, Shopify's default template already handles admin panels, carts, checkout steps, internal searches, and order confirmation URLs effectively.

Here is what Shopify's built-in rules generally cover without touching any code:

* Disallows `/admin`, `/cart`, `/orders`, `/checkouts/`, `/checkout`, and `/carts`
* Disallows `/account` login and profile pages
* Disallows filtered collection parameter traps such as `/*+*` and `*?*oseid=`
* Disallows `/?q=` internal storefront search query paths and `/search`
* Includes extra `Disallow` policies specifically tuned for `AdsBot-Google` and `Pinterest`
* Points crawlers to your store's primary `/sitemap.xml`

### When Should You Customize Shopify's `robots.txt.liquid`?

Only override Shopify's defaults when you encounter concrete crawl waste shown inside Google Search Console's Page Indexing report or server log analyses. Common legitimate reasons include:

1. **Blocking redundant tag combinations:** Shopify themes often generate `/collections/shoes/size-10+color-black+brand-acme` URLs from layered sidebar filters that produce thin duplicate grids.
2. **Controlling regional or currency query strings:** If apps inject custom tracking parameters like `?currency=` or `?variant=` excessively into internal links.
3. **Managing AI crawler access:** Adding dedicated directives for `GPTBot`, `ClaudeBot`, or `Google-Extended` while leaving `Googlebot` and `Bingbot` untouched.
4. **Blocking `/collections/vendors?q=` or `/collections/types?q=`:** Automated vendor/type archive pages sometimes create hundreds of unwanted indexable combinations.

### Safe `robots.txt.liquid` Customization Example for Shopify

In Shopify Admin (**Online Store -> Themes -> Edit Code -> Templates -> Add a new template -> robots**), Shopify builds `templates/robots.txt.liquid`. Rather than rewriting Shopify's safety rules from scratch, loop through `robots.default_groups` and append targeted additions cleanly:

```liquid
{% for group in robots.default_groups %}
  {{- group.user_agent -}}

  {% for rule in group.rules %}
    {{- rule -}}
  {% endfor %}

  {%- if group.user_agent.value == '*' -%}
{{ 'Disallow: /collections/*?sort_by=*' }}
{{ 'Disallow: /collections/*?filter.*' }}
{{ 'Disallow: /collections/vendors?q=*' }}
{{ 'Disallow: /collections/types?q=*' }}
  {%- endif -%}

  {%- if group.sitemap != blank -%}
    {{ group.sitemap }}
  {%- endif -%}
{% endfor %}

User-agent: GPTBot
Disallow: /checkout
Disallow: /cart

User-agent: Google-Extended
Allow: /
```

Preserving `robots.default_groups` guarantees you still inherit future Shopify platform updates to checkout, POS, and security endpoint exclusions automatically.

## WordPress vs. Shopify Crawl Rules Side-by-Side

| Crawl Concern | WordPress Directive | Shopify Default / Liquid Behavior | Index Removal Alternative |
| --- | --- | --- | --- |
| Admin / Login | `Disallow: /wp-admin/` | `Disallow: /admin` (automatic) | Password auth / HTTP 403 |
| Site Search | `Disallow: /?s=` & `/search/` | `Disallow: /search` (automatic) | `<meta name="robots" content="noindex">` |
| Cart & Checkout | `Disallow: /cart/` & `/checkout/` | `Disallow: /cart` & `/checkouts/` | `X-Robots-Tag: noindex` |
| Faceted Filters | `Disallow: /*?filter_` | `Disallow: /collections/*?filter.*` | Canonical tag + `noindex` |
| Static Assets | Keep **Allowed** (`/wp-content/themes/`) | Keep **Allowed** (`/cdn/` & `/assets/`) | Never block CSS/JS |
| Sitemaps | `Sitemap: https://domain/sitemap_index.xml` | `Sitemap: https://domain/sitemap.xml` | Submit in Search Console |

## Common Robots.txt Mistakes That Hurt Crawl Efficiency

Even experienced developers make subtle syntax mistakes because `robots.txt` silently ignores invalid formatting rather than throwing server errors.

### 1. Using `Disallow: /` on Production After Staging Launch

Many staging environments block all bots with `User-agent: *` and `Disallow: /`. If someone migrates files carelessly or toggles *"Discourage search engines from indexing this site"* in WordPress **Settings -> Reading**, every crawler stops visiting the live domain. Always check `/robots.txt` immediately after site launches or theme swaps.

### 2. Expecting Wildcards to Work Without Testing Edge Cases

Googlebot and Bingbot both support `*` (matching any sequence of zero or more characters) and `$` (matching the exact end of the URL). However, small typos cause surprises:

* `Disallow: /sale` blocks `/sale`, `/sale/`, AND `/salesforce-integration/`! Always include a trailing slash (`/sale/`) if you only want to block paths inside that folder.
* `Disallow: /*.pdf$` blocks URLs ending specifically in `.pdf` while permitting `/pdf-guide-tutorial/`.

### 3. Ignoring Duplicate Staging Subdomains or HTTPS Protocols

Each host and protocol (`http://`, `https://`, `staging.example.com`) maintains its own independent `robots.txt` response. If a staging subdomain mirrors production, protect it with HTTP Basic Authentication rather than relying on `robots.txt` alone, because password prompts prevent both crawling and accidental indexing simultaneously.

### 4. Blocking URLs That Already Hold Backlinks

Suppose an old `/spring-promo/` page accumulated links from partner blogs before retiring. Blocking `/spring-promo/` in `robots.txt` stops Googlebot from seeing any `noindex` tag or `301` redirect you put there. Allow crawling long enough for search engines to process your redirect or `noindex` response first, or serve an explicit `410 Gone` HTTP header instead.

## How to Generate and Test Your Robots.txt Before Going Live

Never publish an edited `robots.txt` blindly on an active revenue site. Follow this three-step workflow:

1. **Draft accurate syntax visually:** Use our [Robots.txt & Sitemap Generator](/robots-txt-sitemap-generator) to assemble WordPress, Shopify, or custom CMS allow/disallow directives alongside an exact `Sitemap:` declaration without stray whitespace errors.
2. **Test real URLs against specific bots:** Open our [Robots.txt Tester](/robots-txt-tester) and paste either a live domain or your proposed draft rules. Test homepage URLs, product slugs, blog posts, CSS bundles, `/wp-admin/admin-ajax.php`, and filter strings (`?sort_by=price-ascending`) against `Googlebot`, `Bingbot`, `GPTBot`, and `ClaudeBot` to confirm longest-match precedence resolves exactly as expected.
3. **Verify live sitemap accessibility:** Check that the sitemap URL referenced at the bottom of your file returns HTTP `200 OK` and valid XML using the [Sitemap Validator](/sitemap-validator).

Taking five minutes to verify your `robots.txt` with real URL test cases protects essential revenue templates from accidental blocking while keeping search crawlers focused cleanly on pages you want visitors to discover.
