import React, { useEffect } from 'react';
import { BRAND_NAME, CONTACT_EMAIL } from '../config';
import { LAST_UPDATED_DATE } from '../seo/pages';
import { openCookieSettings } from '../utils/consent';

export const PrivacyPolicyPage: React.FC = () => {
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#cookie-settings') {
      openCookieSettings();
    }
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-4">
      {/* Page Title Header */}
      <div className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xs space-y-2">
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-text">
          Privacy Policy
        </h1>
        <p className="text-text-muted text-xs sm:text-sm">
          Last Updated: {LAST_UPDATED_DATE} | Effective Date: {LAST_UPDATED_DATE}
        </p>
      </div>

      {/* Main Privacy Body */}
      <div className="bg-surface rounded-2xl border border-border p-6 sm:p-10 shadow-xs space-y-8 text-text text-sm leading-relaxed">
        <p className="text-text-muted">
          This Privacy Policy describes how {BRAND_NAME} (&quot;we&quot;, &quot;our&quot;, or &quot;the Service&quot;) collects, uses, processes, and safeguards information when you visit and interact with our website. We are committed to maintaining transparent data practices, honoring regional consent rules, and collecting only the minimum information required to operate our free browser and AI utilities.
        </p>

        {/* 1. Information We Collect */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-text border-b border-border pb-2">
            1. Information We Collect
          </h2>
          <p>
            {BRAND_NAME} does not require user account registration, logins, passwords, or payment credentials. We do not collect names, physical mailing addresses, phone numbers, or credit card details.
          </p>
          <p>
            When you access our web server, standard technical request metadata—such as your IP address (used in memory strictly for rate-limiting and security protection), browser user agent, referring page URL, and timestamps—may be processed to enforce API rate limits and defend against automated abuse.
          </p>
          <p>
            When Google Analytics 4 is enabled for an environment and permitted by your consent preferences, we also collect anonymized interaction events describing tool feature usage (see Section 4 below for the exact list of tracked events).
          </p>
        </section>

        {/* 2. Local Browser Processing vs. Server-Side AI & URL Tools */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-text border-b border-border pb-2">
            2. Local Browser File Processing vs. Server-Side AI &amp; URL Tools
          </h2>
          <p>
            <strong>100% Client-Side Browser Utilities (Files &amp; Text Never Uploaded):</strong> Our deterministic SEO utilities (SERP pixel/character measurement, URL slug generation, keyword density &amp; readability audits, robots.txt rule testing, XML sitemap building, JSON-LD syntax validation), local browser Image &amp; OCR tools, PDF manipulation utilities, and plain Text formatting utilities execute entirely inside your browser using JavaScript, Canvas, and WebAssembly. Files you drop, paste, or select—and text you edit—stay strictly on your device and are never uploaded to our servers.
          </p>
          <p>
            <strong>Server-Side AI &amp; Live URL Checking Utilities:</strong> When you explicitly click a generation or check button for an AI-assisted tool (such as Keyword Research, AI Meta Suggestions, AI Writing utilities, Image Translator, or Text-to-Image) or a live URL inspection tool (such as HTTP Status Checker, Redirect Checker, or Meta Tag Analyzer), your submitted prompt, URL, or sanitized payload is transmitted over HTTPS to our backend proxy. AI requests are routed to Google Gemini APIs (and, where configured, Google Ads keyword metrics via DataForSEO) solely to fulfill your request, with optional Cloudflare Turnstile verification and rate limiting.
          </p>
          <p>
            To reduce duplicate API calls, generated AI and URL-check responses are cached temporarily in server memory using a Least Recently Used (LRU) cache (one hour for live URL checks and up to seven (7) days for AI text tools; optional DataForSEO keyword metrics are cached by SHA-256 hashed keyword and country code for up to thirty (30) days; optional third-party website traffic estimates are cached by normalized domain and country for up to seven (7) days). We never sell, rent, or permanently archive your submitted files, images, drafts, or queries.
          </p>
          <p>
            <strong>Optional Google Search Console Connection (Read-Only):</strong> Inside the Website Traffic Checker&apos;s &quot;Verify my own site&quot; mode, you may optionally sign in with Google OAuth using only the read-only <code className="font-mono text-xs px-1 py-0.5 bg-surface-2 rounded">https://www.googleapis.com/auth/webmasters.readonly</code> scope to view exact Search Console metrics for properties you own. Access tokens and fetched Search Console analytics are held strictly in ephemeral session memory during your active session, are never written to disk or any database, and are permanently cleared and revoked the moment you click &quot;Disconnect&quot; or close your session.
          </p>
        </section>

        {/* 3. Cookies, LocalStorage, and Consent Preferences */}
        <section id="cookie-settings" className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-text border-b border-border pb-2">
            3. Cookies, Browser Storage &amp; Your Choices
          </h2>
          <p>
            {BRAND_NAME} uses essential HTML5 <code className="font-mono text-xs px-1 py-0.5 bg-surface-2 rounded">localStorage</code> strictly to remember your light/dark interface theme (<code className="font-mono text-xs px-1 py-0.5 bg-surface-2 rounded">theme</code>) and your saved cookie consent selection (<code className="font-mono text-xs px-1 py-0.5 bg-surface-2 rounded">aiseo_cookie_consent_v1</code>). Essential storage remains active so your privacy choice is respected across visits.
          </p>
          <p>
            Optional analytics cookies (Google Analytics 4) and advertising cookies (Google AdSense, when enabled) are governed by Google Consent Mode v2. You can accept, reject, or customize optional storage categories at any time using the button below or via the <strong>&quot;Cookie settings&quot;</strong> link in the website footer.
          </p>
          <div>
            <button
              type="button"
              onClick={openCookieSettings}
              className="px-4 py-2 text-xs font-bold rounded-lg border border-border bg-surface-2 hover:bg-border text-text transition-colors cursor-pointer"
            >
              Open Cookie Settings
            </button>
          </div>
        </section>

        {/* 4. Google Analytics 4 & Google Consent Mode v2 */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-text border-b border-border pb-2">
            4. Google Analytics 4 &amp; Google Consent Mode v2
          </h2>
          <p>
            When a Google Analytics 4 Measurement ID (<code className="font-mono text-xs px-1 py-0.5 bg-surface-2 rounded">GA_MEASUREMENT_ID</code>) is configured by the site operator, we load Google Analytics 4 with IP anonymization enabled (<code className="font-mono text-xs px-1 py-0.5 bg-surface-2 rounded">anonymize_ip: true</code>). If no Measurement ID is configured, Google Analytics scripts are not loaded and zero analytics events are sent.
          </p>
          <p>
            When enabled and permitted under Consent Mode v2, we record page views and only the following five functional interaction events (without transmitting personal identities or pasted file contents):
          </p>
          <ul className="list-disc list-inside space-y-1.5 pl-2 text-text-muted">
            <li><strong className="text-text">tool_used</strong> &mdash; records which tool was executed (<code className="font-mono text-xs">tool_name</code>).</li>
            <li><strong className="text-text">result_copied</strong> &mdash; records when a user copies generated results or markup to the clipboard.</li>
            <li><strong className="text-text">csv_exported</strong> &mdash; records when a user exports a CSV report from a tool.</li>
            <li><strong className="font-mono text-xs font-bold text-text">embed_code_copied</strong> &mdash; records when widget HTML embed code is copied on the Embed Tools page.</li>
            <li><strong className="text-text">error_shown</strong> &mdash; records when a client or API validation error banner is displayed so reliability can be improved.</li>
          </ul>
          <p>
            <strong>EEA, UK &amp; Switzerland Regional Default:</strong> For visitors located in the European Economic Area (EEA), the United Kingdom, and Switzerland, Google Consent Mode v2 defaults <code className="font-mono text-xs px-1 py-0.5 bg-surface-2 rounded">analytics_storage</code>, <code className="font-mono text-xs px-1 py-0.5 bg-surface-2 rounded">ad_storage</code>, <code className="font-mono text-xs px-1 py-0.5 bg-surface-2 rounded">ad_user_data</code>, and <code className="font-mono text-xs px-1 py-0.5 bg-surface-2 rounded">ad_personalization</code> to <code className="font-mono text-xs px-1 py-0.5 bg-surface-2 rounded">&quot;denied&quot;</code> until you explicitly accept via the consent banner or Settings panel.
          </p>
        </section>

        {/* 5. Google AdSense and Third-Party Advertising Cookies */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-text border-b border-border pb-2">
            5. Google AdSense &amp; Advertising Consent
          </h2>
          <p>
            {BRAND_NAME} may display advertisements served by Google AdSense or partner networks to keep every tool 100% free. Advertising storage signals (<code className="font-mono text-xs px-1 py-0.5 bg-surface-2 rounded">ad_storage</code>, <code className="font-mono text-xs px-1 py-0.5 bg-surface-2 rounded">ad_user_data</code>, <code className="font-mono text-xs px-1 py-0.5 bg-surface-2 rounded">ad_personalization</code>) are controlled by your consent choice. Where AdSense ads are served to visitors in the EEA, UK, or Switzerland, a Google-certified Consent Management Platform (CMP) supporting IAB TCF v2.2 is used alongside Consent Mode v2.
          </p>
          <p>
            You may also manage personalized advertising preferences at Google Ads Settings (https://adssettings.google.com), the Network Advertising Initiative opt-out page (https://optout.networkadvertising.org), or the Digital Advertising Alliance portal (https://optout.aboutads.info).
          </p>
        </section>

        {/* 6. Data Retention */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-text border-b border-border pb-2">
            6. Data Retention
          </h2>
          <p>
            We adhere to strict data minimization principles:
          </p>
          <ul className="list-disc list-inside space-y-1.5 pl-2 text-text-muted">
            <li>Client-side browser file processing retains zero copies on any server.</li>
            <li>In-memory URL-check caches expire after one (1) hour and AI response caches expire automatically after seven (7) days.</li>
            <li>Optional DataForSEO keyword metric caches (keyed by SHA-256 hash + country) expire after thirty (30) days, and website traffic estimate caches (by domain + country) expire after seven (7) days.</li>
            <li>Optional Google Search Console OAuth tokens stay strictly in ephemeral session memory only (never stored in cookies, browser storage, or databases) and are cleared immediately upon clicking Disconnect.</li>
            <li>In-memory IP rate-limit counters reset every 10 minutes / 24 hours.</li>
            <li>Browser <code className="font-mono text-xs">localStorage</code> entries (theme and consent choice) stay on your device until you update Cookie settings or clear browser site data.</li>
          </ul>
        </section>

        {/* 7. Children's Privacy */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-text border-b border-border pb-2">
            7. Children&apos;s Privacy
          </h2>
          <p>
            Our website and online utilities are designed for webmasters, marketers, publishers, students, and general adult audiences. The Service is not directed to children under the age of thirteen (13), or sixteen (16) within the European Economic Area. We do not knowingly collect personally identifiable information from children.
          </p>
        </section>

        {/* 8. Your Rights (GDPR & CCPA) */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-text border-b border-border pb-2">
            8. Your Rights (GDPR &amp; CCPA)
          </h2>
          <p>
            Depending on your jurisdiction, you may hold statutory rights under the EU/UK GDPR, Swiss Federal Act on Data Protection (FADP), and the California Consumer Privacy Act (CCPA/CPRA), including rights of access, rectification, erasure, restriction of processing, portability, non-discrimination, and the right to withdraw consent at any time without affecting prior lawful processing.
          </p>
          <p>
            Because we do not maintain registered user accounts or personal identity profiles, withdrawing consent via <strong>&quot;Cookie settings&quot;</strong> in the footer immediately halts future optional analytics or ad storage in your browser.
          </p>
        </section>

        {/* 9. Changes to This Policy */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-text border-b border-border pb-2">
            9. Changes to This Policy
          </h2>
          <p>
            We may update this Privacy Policy periodically to reflect updates in analytics configuration, Search Console / IndexNow indexing integrations, new client-side or server-side tool capabilities, regulatory requirements, or Consent Mode practices. Changes take effect immediately upon posting with an updated &quot;Last Updated&quot; date.
          </p>
        </section>

        {/* 10. Contact */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-text border-b border-border pb-2">
            10. Contact
          </h2>
          <p>
            If you have questions or privacy requests regarding {BRAND_NAME}, please contact us at:
          </p>
          <div className="p-4 bg-surface-2 rounded-xl border border-border text-sm font-medium">
            <span>Email: </span>
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary font-bold hover:underline">
              {CONTACT_EMAIL}
            </a>
          </div>
        </section>
      </div>
    </div>
  );
};
