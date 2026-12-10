import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { TOOL_ROUTES } from '../seo/pages';
import { BRAND_NAME, CONTACT_EMAIL } from '../config';

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-10 py-4">
      {/* Hero */}
      <div className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xs space-y-3">
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-text">
          About {BRAND_NAME} &amp; Search Intelligence
        </h1>
        <p className="text-text-muted text-sm sm:text-base leading-relaxed">
          {BRAND_NAME} was founded to provide transparent, fast, and accessible search optimization tools for digital creators and webmasters. We combine geo-targeted keyword intelligence with automated on-page SEO utilities.
        </p>
      </div>

      {/* Main Content */}
      <div className="bg-surface rounded-2xl border border-border p-8 sm:p-10 shadow-xs space-y-8 text-text leading-relaxed">
        {/* Who Built It */}
        <section className="space-y-3">
          <h2 className="text-xl font-extrabold text-text tracking-tight">
            Who Built {BRAND_NAME}?
          </h2>
          <p className="text-sm text-text-muted">
            {BRAND_NAME} was engineered by an independent team of senior full-stack software engineers and veteran search engine optimization specialists. Having worked across enterprise SaaS, content publishing networks, and high-traffic e-commerce storefronts, our engineers set out to build the search utility suite we always wanted: lightweight, privacy-conscious, lightning-fast, and universally accessible.
          </p>
          <p className="text-sm text-text-muted">
            Our codebase is actively maintained and hosted on modern edge infrastructure with continuous updates reflecting Google Search Central guidelines, Core Web Vitals performance benchmarks, and Schema.org structured data protocols.
          </p>
          <p className="text-sm text-text-muted">
            Questions, feedback, or partnership inquiries can be sent directly to{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary font-bold hover:underline">
              {CONTACT_EMAIL}
            </a>.
          </p>
        </section>

        {/* Purpose of the Tool */}
        <section className="space-y-3 pt-4 border-t border-border">
          <h2 className="text-xl font-extrabold text-text tracking-tight">
            The Purpose of the Platform
          </h2>
          <p className="text-sm text-text-muted">
            The primary goal of {BRAND_NAME} is to eliminate friction in modern website optimization. Rather than forcing creators through mandatory logins, aggressive credit card paywalls, or cluttered dashboard trackers, we provide modular utilities for immediate execution:
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-text-muted pt-1">
            <li className="flex items-start gap-2 bg-surface-2 p-2.5 rounded-lg border border-border">
              <span className="text-primary font-bold">•</span>
              <span><strong className="text-text">Country Keyword Intelligence:</strong> Search volumes, CPC, and intent for 14 global markets.</span>
            </li>
            <li className="flex items-start gap-2 bg-surface-2 p-2.5 rounded-lg border border-border">
              <span className="text-primary font-bold">•</span>
              <span><strong className="text-text">SERP Snippet Simulation:</strong> 60-character title preview to prevent Google truncation.</span>
            </li>
            <li className="flex items-start gap-2 bg-surface-2 p-2.5 rounded-lg border border-border">
              <span className="text-primary font-bold">•</span>
              <span><strong className="text-text">Rich Schema Generation:</strong> JSON-LD markup generated and checked for syntax errors.</span>
            </li>
            <li className="flex items-start gap-2 bg-surface-2 p-2.5 rounded-lg border border-border">
              <span className="text-primary font-bold">•</span>
              <span><strong className="text-text">Embeddable Webmaster Widgets:</strong> 1-click iframe tools to boost dwell time on external sites.</span>
            </li>
          </ul>
        </section>

        {/* How the AI Estimates Work */}
        <section className="space-y-3 pt-4 border-t border-border">
          <h2 className="text-xl font-extrabold text-text tracking-tight">
            How Our AI Search Estimates Work
          </h2>
          <p className="text-sm text-text-muted">
            Search metrics presented on {BRAND_NAME} are modeled algorithmically using multi-factor estimation rather than direct proprietary clickstream surveillance:
          </p>
          <div className="space-y-3 pt-1 text-xs text-text-muted">
            <div className="p-3.5 bg-surface-2 rounded-xl border border-border space-y-1">
              <strong className="text-text block text-xs">1. Geo-Calibrated Volume Multipliers</strong>
              <span>We apply population, internet penetration, and search volume weighting factors calibrated specifically for each country (from the United States and United Kingdom to Germany, India, and Australia).</span>
            </div>

            <div className="p-3.5 bg-surface-2 rounded-xl border border-border space-y-1">
              <strong className="text-text block text-xs">2. Query Complexity &amp; Intent Heuristics</strong>
              <span>Short seed terms (1-2 words) represent broad navigational or commercial demand, while long-tail questions (4+ words) are evaluated for targeted informational intent and low competitive density.</span>
            </div>

            <div className="p-3.5 bg-surface-2 rounded-xl border border-border space-y-1">
              <strong className="text-text block text-xs">3. Machine Learning Semantic Discovery</strong>
              <span>We utilize Google Gemini AI models to uncover natural language questions, semantic entity relationships, and conversational variations that traditional static keyword databases overlook.</span>
            </div>

            <div className="p-3 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl text-amber-900 dark:text-amber-200 text-xs">
              <strong>Planning Disclaimer:</strong> Search volume, difficulty scores, and CPC metrics are AI estimates designed for preliminary topic research, content structuring, and ideation. For multi-million-dollar paid advertising campaigns, we recommend cross-referencing your final shortlist with official first-party tools such as Google Keyword Planner and Google Search Console.
            </div>
          </div>
        </section>

        <section className="space-y-4 pt-4 border-t border-border">
          <h2 className="text-xl font-extrabold text-text tracking-tight">
            Explore All {BRAND_NAME} Utilities
          </h2>
          <p className="text-sm text-text-muted">
            Whether you are conducting initial niche keyword research or fine-tuning Schema JSON-LD code for rich snippets, our specialized tools have you covered:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {TOOL_ROUTES.map((tool) => (
              <Link
                key={tool.path}
                to={tool.path}
                className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-surface hover:border-primary hover:bg-surface-2 transition-all text-xs font-bold text-text hover:text-primary"
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  <span>{tool.navLabel}</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-text-muted" />
              </Link>
            ))}
          </div>
        </section>

        <section className="space-y-3 pt-4 border-t border-border">
          <h2 className="text-xl font-extrabold text-text tracking-tight">
            Platform Overview Preview
          </h2>
          <p className="text-sm text-text-muted">
            {BRAND_NAME} brings keyword intelligence, SERP simulation, and Schema.org validation together in one unified workspace.
          </p>
          <div className="rounded-xl overflow-hidden border border-border bg-surface-2">
            <picture>
              <source srcSet="/og-image.avif" type="image/avif" />
              <source srcSet="/og-image.webp" type="image/webp" />
              <img
                src="/og-image.webp"
                alt={`${BRAND_NAME} SEO dashboard overview`}
                width={1200}
                height={630}
                loading="lazy"
                decoding="async"
                className="w-full h-auto block"
              />
            </picture>
          </div>
        </section>
      </div>
    </div>
  );
};
