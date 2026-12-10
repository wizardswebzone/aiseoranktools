import React from 'react';
import { Link } from 'react-router-dom';
import { FooterConfig } from '../types';
import {
  CATEGORIES,
  CATEGORY_TOOL_MAP,
  COMPANY_LINKS,
  LEGAL_LINKS,
  TOOL_CATEGORIES_ORDER,
  TOOL_ROUTES,
  getHubPathForToolCategory,
} from '../seo/pages';
import { openCookieSettings } from '../utils/consent';
import { BRAND_NAME } from '../config';
import { AdSlot } from './AdSlot';

interface FooterProps {
  footerConfig: FooterConfig;
}

export const Footer: React.FC<FooterProps> = ({ footerConfig }) => {
  return (
    <footer className="cv-footer bg-surface text-text-muted border-t border-border mt-16 pt-12 pb-8 text-xs relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <AdSlot position="footer" />

        {/* 4-Column Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Column 1: Tools by Category */}
          <div className="md:col-span-5 space-y-3">
            <p className="text-text font-bold text-xs uppercase tracking-wider">
              Tools by Category
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-text-muted">
              {TOOL_CATEGORIES_ORDER.map((catKey) => {
                const cat = CATEGORIES[catKey];
                const tools = CATEGORY_TOOL_MAP[catKey] || [];
                return (
                  <div key={catKey} className="space-y-1.5">
                    <Link
                      to={getHubPathForToolCategory(catKey)}
                      className="text-[11px] font-bold uppercase tracking-wider text-text hover:text-primary transition-colors inline-block"
                    >
                      {cat.name}
                    </Link>
                    <ul className="space-y-1">
                      {tools.map((tool) => (
                        <li key={tool.path}>
                          <Link
                            to={tool.path}
                            className="hover:text-primary transition-colors inline-block"
                          >
                            {tool.navLabel}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Column 2: Company (About, Contact, Embed Tools) */}
          <div className="md:col-span-2 space-y-3">
            <p className="text-text font-bold text-xs uppercase tracking-wider">
              Company
            </p>
            <ul className="flex flex-col space-y-1.5 text-text-muted">
              {COMPANY_LINKS.map((item) => (
                <li key={item.path}>
                  <Link to={item.path} className="hover:text-text transition-colors">
                    {item.navLabel}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Legal (Privacy Policy, Terms of Service) */}
          <div className="md:col-span-2 space-y-3">
            <p className="text-text font-bold text-xs uppercase tracking-wider">
              Legal
            </p>
            <ul className="flex flex-col space-y-1.5 text-text-muted">
              {LEGAL_LINKS.map((item) => (
                <li key={item.path}>
                  <Link to={item.path} className="hover:text-text transition-colors">
                    {item.navLabel}
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={openCookieSettings}
                  className="hover:text-text transition-colors text-left cursor-pointer"
                >
                  Cookie settings
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Site Description */}
          <div className="md:col-span-3 space-y-3">
            <Link to="/" className="inline-flex items-center group">
              <img
                src="/logo-light.svg"
                alt={footerConfig.brandName || BRAND_NAME}
                width={740}
                height={128}
                loading="lazy"
                decoding="async"
                className="brand-logo-light h-7 sm:h-8 w-auto object-contain"
              />
              <img
                src="/logo-dark.svg"
                alt={footerConfig.brandName || BRAND_NAME}
                width={740}
                height={128}
                loading="lazy"
                decoding="async"
                className="brand-logo-dark h-7 sm:h-8 w-auto object-contain"
              />
            </Link>

            <p className="text-text-muted text-xs leading-relaxed">
              {BRAND_NAME} offers {TOOL_ROUTES.length} free SEO, AI writing, video, image, PDF, and text utilities. Browser tools process files locally without uploads; AI tools send requests securely to our server without storing inputs.
            </p>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-text-muted text-[11px]">
          <div>&copy; 2026 {footerConfig.brandName || BRAND_NAME}. All rights reserved.</div>
          <div>
            <span>{TOOL_ROUTES.length} Free SEO, AI &amp; Browser Utilities</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
