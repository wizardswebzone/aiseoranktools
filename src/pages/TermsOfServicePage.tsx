import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { BRAND_NAME, CONTACT_EMAIL } from '../config/site';

export const TermsOfServicePage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-8 py-4">
      {/* Hero */}
      <div className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xs space-y-3">
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-text">
          {BRAND_NAME} Terms of Service
        </h1>
        <p className="text-text-muted text-sm sm:text-base leading-relaxed">
          These terms govern your access to the free {BRAND_NAME} search suite and embeddable widgets. By accessing our platform, you agree to our fair usage standards and analytical estimates disclaimer.
        </p>
      </div>

      <div className="bg-surface rounded-2xl border border-border p-8 sm:p-10 shadow-xs space-y-6 text-text-muted text-sm leading-relaxed">
        {/* Prominent Estimates Disclaimer */}
        <div className="p-4 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong className="block font-bold mb-0.5">Important Disclaimer Regarding SEO Metrics &amp; Estimates:</strong>
            All search volumes, keyword difficulty (KD) ratings, cost-per-click (CPC) values, and ranking timeline insights provided by {BRAND_NAME} are algorithmic estimates generated for strategy and planning purposes. Actual Google search volume and organic rankings fluctuate based on Google algorithm updates, competitor actions, and website authority. Users should always verify mission-critical data in Google Keyword Planner and Google Search Console.
          </div>
        </div>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-text">1. Acceptance of Terms</h2>
          <p>
            By visiting {BRAND_NAME}, utilizing our keyword discovery engines, or embedding our widgets onto external web properties, you acknowledge that you have read, understood, and agreed to be bound by these Terms of Service.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-text">2. Free Online Tool &amp; Permitted Use</h2>
          <p>
            {BRAND_NAME} is provided as a free online search optimization utility. You are granted a non-exclusive, revocable license to utilize the analytical tools for personal, commercial, and client SEO optimization. Automated scraping, aggressive denial-of-service attempts, automated bot queries, or reverse-engineering of backend infrastructure is strictly prohibited.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-text">3. Universal Embed Widget Guidelines</h2>
          <p>
            Webmasters embedding the {BRAND_NAME} widget may place the iframe on any publicly accessible website. Webmasters must retain the visible &ldquo;Powered by {BRAND_NAME}&rdquo; attribution link back to the tool page and must not alter the widget code to obscure proprietary service marks without written licensing consent.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-text">4. No Guarantee of Specific Search Rankings</h2>
          <p>
            While {BRAND_NAME} adheres to Google Search Central best practices and modern search heuristics, search engines employ complex, constantly evolving neural ranking algorithms. We do not guarantee specific numerical search rankings or traffic quantities on any search engine.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-text">5. Limitation of Liability &amp; Inquiries</h2>
          <p>
            Under no circumstances shall {BRAND_NAME} or its operators be liable for indirect, incidental, or consequential damages resulting from the use or inability to use this platform. For legal inquiries, please contact{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary font-bold hover:underline">
              {CONTACT_EMAIL}
            </a>.
          </p>
          <p className="text-xs text-text-muted pt-2">
            Last Updated: November 2026
          </p>
        </section>
      </div>
    </div>
  );
};
