import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home, ArrowRight } from 'lucide-react';
import { TOOL_ROUTES } from '../seo/pages';
import { BRAND_NAME } from '../config';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="max-w-3xl mx-auto py-12 text-center space-y-6">
      <div className="w-16 h-16 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-sm">
        <Compass className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <span className="text-xs font-black uppercase tracking-wider text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 px-3 py-1 rounded-full border border-rose-200 dark:border-rose-800">
          Error 404 • Page Not Found
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-text tracking-tight">
          Requested URL Could Not Be Found
        </h1>
        <p className="text-sm text-text-muted max-w-md mx-auto">
          The page or tool URL you are looking for on {BRAND_NAME} has been moved or does not exist. Use the links below to explore our free online tools.
        </p>
      </div>

      <div className="pt-2 flex justify-center">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-bold transition-all shadow-md"
        >
          <Home className="w-4 h-4" />
          <span>Return to Homepage</span>
        </Link>
      </div>

      {/* Quick Tools Links */}
      <div className="pt-8 border-t border-border text-left space-y-4">
        <h2 className="text-sm font-extrabold text-text uppercase tracking-wider">
          Available SEO Tools
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {TOOL_ROUTES.map((tool) => (
            <Link
              key={tool.path}
              to={tool.path}
              className="flex items-center justify-between p-3 rounded-lg border border-border bg-surface hover:border-primary hover:bg-surface-2 transition-all text-xs font-semibold text-text hover:text-primary"
            >
              <span>{tool.navLabel}</span>
              <ArrowRight className="w-3.5 h-3.5 text-text-muted" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};
