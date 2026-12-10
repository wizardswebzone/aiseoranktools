import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ExternalLink, Sparkles } from 'lucide-react';
import {
  AFFILIATE_COMMISSION_NOTE,
  getRecommendedToolForCategory,
  getRecommendedToolForPath,
} from '../config/affiliates';
import { ToolCategory } from '../seo/pages';
import { trackAffiliateClick } from '../utils/analytics';

export interface RecommendedToolProps {
  category?: ToolCategory;
  pagePath?: string;
  className?: string;
}

export const RecommendedTool: React.FC<RecommendedToolProps> = ({
  category,
  pagePath,
  className = '',
}) => {
  const location = useLocation();
  const effectivePath = pagePath ?? location.pathname;

  const recommendation =
    (category ? getRecommendedToolForCategory(category) : null) ||
    getRecommendedToolForPath(effectivePath);

  if (!recommendation) {
    return null;
  }

  return (
    <aside
      aria-label="Recommended Tool"
      className={`rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-xs space-y-2.5 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-primary">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Recommended Tool</span>
        </span>
        <span className="text-[11px] text-text-muted">
          {AFFILIATE_COMMISSION_NOTE} &middot;{' '}
          <Link to="/affiliate-disclosure" className="underline hover:text-text">
            Affiliate Disclosure
          </Link>
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm sm:text-base font-extrabold text-text">
            {recommendation.name}
          </h3>
          <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
            {recommendation.shortReason}
          </p>
        </div>

        <a
          href={recommendation.url}
          target="_blank"
          rel="sponsored noopener"
          onClick={() =>
            trackAffiliateClick(
              recommendation.id,
              recommendation.name,
              recommendation.category,
              effectivePath
            )
          }
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-border bg-surface-2 hover:bg-border text-text text-xs font-bold transition-colors shrink-0"
        >
          <span>{recommendation.ctaLabel || `Visit ${recommendation.name}`}</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </aside>
  );
};
