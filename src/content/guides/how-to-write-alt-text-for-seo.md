---
title: "How to Write Alt Text for SEO & Accessibility With Examples"
description: "Learn how to write descriptive image alt text for accessibility and Google Images, complete with real e-commerce, chart, and decorative icon examples."
slug: "how-to-write-alt-text-for-seo"
date: "2026-10-21"
updated: "2026-11-12"
author: "AI SEO Rank Tools Editorial Team"
category: "On-Page SEO"
relatedTool: "/image-alt-text-generator"
faqs:
  - question: "How long should image alt text be?"
    answer: "Keep most alt attributes between 80 and 125 characters. Concise, plain-language sentences describe what appears in the image completely without forcing screen-reader users to listen to long paragraphs."
  - question: "When should an image use an empty alt attribute (alt=\"\")?"
    answer: "Use an empty alt=\"\" attribute on purely decorative icons, background dividers, and stylistic flourishes that add zero informational context, so assistive screen readers skip them smoothly."
  - question: "Should I put keywords in every image alt attribute?"
    answer: "Include your target topic or product identifier only when it accurately describes what is visible inside the image frame. Repeating exact-match keywords unnaturally creates clutter and hurts accessibility."
  - question: "Does alt text help images appear in Google Image search?"
    answer: "Yes. Search crawlers combine alt text, nearby captions, file names, and surrounding copy to understand visual subjects for Google Image search and visual discovery features."
---

Every image inside an article or product page carries two jobs at once: helping visually impaired visitors understand the page via screen readers, and giving search crawlers concrete text context about what a photo, diagram, or product shot actually depicts. When alt attributes are missing, auto-filled with camera filenames like `IMG_4821.jpg`, or packed with repetitive keywords, both readers and crawlers lose vital information.

Writing great alt text requires neither technical complexity nor clever SEO tricks. It relies on clear observation, thoughtful context, and a consistent repeatable formula tailored to the type of visual you are publishing.

## What Makes Alt Text Work for Both Readers and Search Engines

Assistive screen-reader software announces an image and immediately reads its `alt` attribute aloud before moving to the next element. Meanwhile, image crawlers parse that same attribute alongside your filename, surrounding paragraph, and image dimensions to classify subjects, products, brands, and instructional diagrams.

Because **good accessibility and clear search context reinforce one another**, the single best rule is simple: *describe the specific visual content and purpose of the image as if explaining it over the phone to someone who cannot see your screen.*

### Avoid Redundant Opening Phrases

Screen readers already announce *"Image"* or *"Graphic"* automatically whenever they encounter an `<img>` HTML tag. Starting your attribute with `"Image of..."` or `"Picture showing..."` wastes characters and forces listeners to hear `"Image, image of a stainless steel pour-over kettle"` twice. Jump straight into the subject itself.

### Aim for 80 to 125 Characters

Although HTML places no hard limit on `alt` string length, concise descriptions—typically **80 to 125 characters** (around 10 to 18 words)—deliver sufficient visual detail without dragging out screen-reader navigation. Use longer captions or an adjacent summary paragraph when explaining complex infographics or multi-series financial charts.

## Alt Text Formula by Image Type (With Real Examples)

Different pages demand different levels of detail. An e-commerce buyer checking shoe materials needs color, model, and angle details, whereas a software tutorial reader cares about which button or setting is highlighted.

| Image Type | Key Visual Details to Capture | Weak Alt Text Example | Strong SEO & Accessible Alt Text |
| --- | --- | --- | --- |
| Product Photo | Brand, model, color, angle, key feature | `shoes` or `running-shoe-1` | `Men's navy mesh trail running shoes side profile showing lugged rubber outsole` |
| Tutorial Screenshot | App screen, highlighted setting, action | `settings screenshot` | `WordPress Permalinks screen highlighting the Post name URL structure option selected` |
| Data Chart / Graph | Metric measured, timeframe, primary trend | `seo traffic chart` | `Line graph showing organic clicks rising from 1,200 to 4,800 per month from Jan to Oct` |
| Portrait / Team Photo | Person's name, role, setting/action | `ceo headshot` | `Maya Patel smiling at her standing desk beside dual coding monitors` |
| Decorative Icon / Divider | Visual ornament only (no info value) | `blue arrow icon` | `alt=""` (intentionally empty so screen readers skip decorative graphics) |

## Step-by-Step Examples: Bad, Better, Best

Comparing drafts side by side makes it easy to calibrate specificity without slipping into keyword stuffing.

### Example 1: E-Commerce Ceramic Espresso Cup

* **Missing / Auto-generated:** `alt="DSC00912.webp"` — Gives crawlers and assistive tools zero information.
* **Keyword-stuffed (avoid):** `alt="espresso cup ceramic espresso mug best espresso cup coffee mug handmade mug buy espresso cup"` — Unnatural for human listeners and reads like automated spam.
* **Balanced & Helpful:** `alt="Matte speckled stoneware 3oz espresso cup and matching saucer on oak table"` — Captures material, capacity, color, and styling cleanly in 76 characters while incorporating the product phrase naturally.

### Example 2: Workflow Diagram in a Technical Guide

* **Too Vague:** `alt="diagram"` or `alt="redirect flow"` — Fails to communicate what the diagram teaches.
* **Strong:** `alt="Diagram illustrating a 301 permanent redirect path from old HTTP URL directly to canonical HTTPS URL in one hop"` — Summarizes the exact lesson visually conveyed in the chart.

### Example 3: Hero Photo on a Local Service Page

* **Weak:** `alt="plumber Austin Texas best plumber near me"` — Keyword stuffing instead of depicting the photograph.
* **Strong:** `alt="Licensed technician inspecting copper kitchen sink pipes with a digital pressure gauge in Austin"` — Grounded in observable scene details while mentioning authentic service location context.

## When to Use Empty Alt Text (`alt=""`)

Not every image belongs in search indexes or screen-reader narration. Icons sitting right beside matching text labels (for instance, a tiny magnifying glass inside a `"Search"` button or decorative wave dividers between page sections) add noise if read aloud repeatedly.

Notice the crucial syntax distinction:

* **Correct decorative markup:** `<img src="/icons/sparkle.svg" alt="" width="16" height="16" />` — Leaving an empty string signals assistive tools to skip the element silently.
* **Incorrect omitted attribute:** `<img src="/icons/sparkle.svg" width="16" height="16" />` — Omitting the `alt` attribute completely causes many screen readers to read the entire raw file path or filename aloud character by character.

## Five Image Optimization Habits That Complement Alt Text

Alt text works best when the rest of your image markup supports clean crawling and fast rendering:

1. **Use descriptive hyphenated filenames before uploading:** Rename `Screenshot 2026-11-01.png` to `core-web-vitals-lcp-report.webp` before uploading into your CMS. Keep words lowercase and separated by hyphens rather than underscores.
2. **Match surrounding caption and paragraph context:** When a figure caption sits immediately below an image, avoid copying the exact same sentence into both `<figcaption>` and `alt`. Use `alt` to describe the visual composition and `<figcaption>` to share editorial commentary, source credits, or takeaways.
3. **Convert heavy photos to WebP or AVIF:** Smaller modern formats improve Largest Contentful Paint (LCP) cleanly on mobile connections without sacrificing sharp visual edges.
4. **Declare explicit `width` and `height` HTML attributes:** Reserving aspect-ratio space on every `<img>` tag eliminates Cumulative Layout Shift (CLS) while images stream in.
5. **Use `loading="lazy"` only below the fold:** Leave your main hero or featured top image eager (and optionally apply `fetchpriority="high"`) so critical visual assets paint without waiting for intersection observers.

## Common Alt Text Mistakes to Watch For

Even experienced content teams occasionally introduce subtle metadata errors during busy publishing workflows:

* **Writing alt text solely for invisible background CSS:** Decorative gradients or patterns loaded via CSS `background-image` do not accept `alt` attributes—and should not hold meaningful diagrams. Place meaningful charts or product photos in real HTML `<img>` elements.
* **Leaving CMS "Title" confused with "Alt Text":** The HTML `title` attribute creates a mouse-hover tooltip and does not substitute for `alt`. Always populate `alt` first.
* **Skipping infographics text transcripts:** If an infographic holds five key statistics inside raster pixels, include a crisp summary in the `alt` attribute *and* write out the full data table or bullet breakdown inside visible page HTML below the graphic.
* **Forgetting audit checks on published templates:** Theme icons, author avatars, and related-post thumbnails often ship without `alt` attributes. Inspect live pages periodically using our [Meta Tag Analyzer](/meta-tag-analyzer) to see your exact page image alt-coverage ratio.

## Faster Drafting Workflow for Blog & Product Teams

When you are publishing a multi-image tutorial or launching dozens of SKU photos, writing distinct, non-repetitive alt text from scratch for five consecutive visuals can slow editors down. Use our free [Image Alt Text Generator](/image-alt-text-generator) to draft tailored, natural alt text options, clean hyphenated `.webp` filenames, and caption pairings aligned to each image role—from hero banners to tutorial screenshots and comparison graphics.

Review every draft against what actually appears in the photograph, adjust specific colors or UI labels to match reality, keep each tag concise, and your visuals will become immediately clearer for every visitor and search crawler alike.
