import React from 'react';
import { Link } from 'react-router-dom';
import { BRAND_NAME, CONTACT_EMAIL } from '../config';
import { AFFILIATE_COMMISSION_NOTE } from '../config/affiliates';
import { LAST_UPDATED_DATE } from '../seo/pages';
import { openCookieSettings } from '../utils/consent';

export const AffiliateDisclosurePage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-8 py-4">
      <div className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xs space-y-2">
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-text">
          Affiliate Disclosure
        </h1>
        <p className="text-text-muted text-xs sm:text-sm">
          Last Updated: {LAST_UPDATED_DATE} | Effective Date: {LAST_UPDATED_DATE}
        </p>
      </div>

      <div className="bg-surface rounded-2xl border border-border p-6 sm:p-10 shadow-xs space-y-8 text-text text-sm leading-relaxed">
        <p className="text-text-muted">
          {BRAND_NAME} operates free browser-based and AI-assisted SEO, writing, PDF, image, and text tools without paywalls or mandatory registration. To help cover infrastructure, API, and maintenance costs while keeping our utilities free for everyone, some pages include partner recommendations and display advertising.
        </p>

        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-text border-b border-border pb-2">
            1. Affiliate Relationships &amp; Commissions
          </h2>
          <p>
            Certain outbound software recommendations labeled <strong>&ldquo;Recommended Tool&rdquo;</strong> include partner or affiliate links tagged with <code className="font-mono text-xs px-1.5 py-0.5 bg-surface-2 rounded">rel=&quot;sponsored noopener&quot;</code>. When you click one of those links and later subscribe to or purchase a third-party service, <strong>{AFFILIATE_COMMISSION_NOTE.toLowerCase()}</strong> at zero additional cost to you.
          </p>
          <p>
            Affiliate partnerships never affect how our deterministic calculators, SERP snippet widths, readability formulas, keyword metrics, file converters, or technical validators compute results. Every recommended tool is mapped by category relevance so you only see software aligned with the workflow on that page.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-text border-b border-border pb-2">
            2. Display Advertising &amp; Consent
          </h2>
          <p>
            Where Google AdSense is enabled for a deployment, ad units load strictly inside fixed-height containers to prevent page layout shifts and are gated by your cookie consent choices. Visitors in the EEA, United Kingdom, and Switzerland never receive ad storage cookies unless they opt in.
          </p>
          <p>
            You can review or change your advertising and analytics preferences at any time via{' '}
            <button
              type="button"
              onClick={openCookieSettings}
              className="text-primary font-semibold underline cursor-pointer"
            >
              Cookie settings
            </button>{' '}
            or read our{' '}
            <Link to="/privacy-policy" className="text-primary font-semibold underline">
              Privacy Policy
            </Link>
            .
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold text-text border-b border-border pb-2">
            3. Questions or Sponsorship Inquiries
          </h2>
          <p>
            If you have questions about our affiliate disclosure, advertising placements, or done-for-you services, please email{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary font-semibold underline">
              {CONTACT_EMAIL}
            </a>{' '}
            or reach out through our{' '}
            <Link to="/contact" className="text-primary font-semibold underline">
              Contact page
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
};
