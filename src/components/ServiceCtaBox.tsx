import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, CheckCircle2 } from 'lucide-react';
import { SERVICE_CTA_CONFIG } from '../config/services';
import { trackServiceCtaClick } from '../utils/analytics';

export interface ServiceCtaBoxProps {
  guideSlug?: string;
  source?: string;
  className?: string;
}

export const ServiceCtaBox: React.FC<ServiceCtaBoxProps> = ({
  guideSlug,
  source = 'guide_article',
  className = '',
}) => {
  return (
    <aside
      aria-label="Done-for-you SEO & implementation services"
      className={`rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 p-6 sm:p-7 space-y-4 ${className}`}
    >
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-700 text-white text-[11px] font-extrabold uppercase tracking-wider">
        <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Done-For-You Service</span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-2.5">
          <h2 className="text-xl font-black text-text tracking-tight">
            {SERVICE_CTA_CONFIG.heading}
          </h2>
          <p className="text-sm text-text-muted leading-relaxed">
            {SERVICE_CTA_CONFIG.subheading}
          </p>
          <ul className="space-y-1.5 text-xs text-text">
            {SERVICE_CTA_CONFIG.highlights.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CheckCircle2
                  className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <Link
          to={SERVICE_CTA_CONFIG.ctaPath}
          onClick={() => trackServiceCtaClick(source, guideSlug)}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-extrabold transition-colors shadow-xs shrink-0"
        >
          <span>{SERVICE_CTA_CONFIG.ctaLabel}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    </aside>
  );
};
