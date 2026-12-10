/**
 * Modular Cookie Consent Banner & Settings Dialog (Google Consent Mode v2)
 *
 * IMPORTANT FOR ADSENSE IN THE EEA, UK & SWITZERLAND:
 * For Google AdSense in the EEA, UK, and Switzerland, a Google-certified Consent
 * Management Platform (CMP) must be used.
 *
 * This component is intentionally isolated from SEO tools and analytics logic so
 * it can be swapped cleanly for a Google-certified CMP whenever AdSense is enabled
 * in regulated regions.
 */
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cookie, ShieldCheck, X } from 'lucide-react';
import {
  getStoredConsentPreference,
  initializeConsentMode,
  isEeaUkChRegion,
  onOpenCookieSettings,
  saveConsentPreference,
} from '../utils/consent';

export const CookieConsentBanner: React.FC = () => {
  const [showBanner, setShowBanner] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [adsEnabled, setAdsEnabled] = useState(false);

  useEffect(() => {
    initializeConsentMode();
    const saved = getStoredConsentPreference();
    const inRestrictedRegion = isEeaUkChRegion();

    if (saved) {
      setAnalyticsEnabled(saved.analytics);
      setAdsEnabled(saved.ads);
      setShowBanner(false);
    } else {
      // Default to denied in EEA, UK, and Switzerland; pre-checked toggles only outside regulated regions
      setAnalyticsEnabled(!inRestrictedRegion);
      setAdsEnabled(!inRestrictedRegion);
      setShowBanner(true);
    }

    return onOpenCookieSettings(() => {
      const current = getStoredConsentPreference();
      if (current) {
        setAnalyticsEnabled(current.analytics);
        setAdsEnabled(current.ads);
      } else {
        const restricted = isEeaUkChRegion();
        setAnalyticsEnabled(!restricted);
        setAdsEnabled(!restricted);
      }
      setShowSettings(true);
    });
  }, []);

  const handleAcceptAll = () => {
    saveConsentPreference(true, true, 'accepted');
    setAnalyticsEnabled(true);
    setAdsEnabled(true);
    setShowBanner(false);
    setShowSettings(false);
  };

  const handleRejectAll = () => {
    saveConsentPreference(false, false, 'rejected');
    setAnalyticsEnabled(false);
    setAdsEnabled(false);
    setShowBanner(false);
    setShowSettings(false);
  };

  const handleSaveCustom = () => {
    saveConsentPreference(analyticsEnabled, adsEnabled, 'custom');
    setShowBanner(false);
    setShowSettings(false);
  };

  // Shared equal-prominence button style for Accept, Reject, and Settings
  const equalActionBtnClass =
    'flex-1 min-h-[38px] px-3 py-2 text-xs font-bold rounded-lg border border-border bg-surface-2 hover:bg-border text-text transition-colors text-center cursor-pointer whitespace-nowrap';

  return (
    <>
      {/* Fixed compact bottom banner (zero CLS impact, smaller box than hero copy) */}
      {showBanner && !showSettings && (
        <aside
          aria-label="Cookie consent notice"
          className="fixed bottom-3 right-3 left-3 sm:left-auto sm:w-[420px] z-50 bg-surface border border-border rounded-xl p-3.5 shadow-lg space-y-2.5"
        >
          <div className="flex items-start gap-2.5">
            <Cookie className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs text-text-muted leading-snug">
              We use optional analytics &amp; ad cookies.{' '}
              <Link to="/privacy-policy" className="text-primary underline font-semibold">
                Privacy Policy
              </Link>
              .
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button type="button" onClick={handleAcceptAll} className={equalActionBtnClass}>
              Accept
            </button>
            <button type="button" onClick={handleRejectAll} className={equalActionBtnClass}>
              Reject
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className={equalActionBtnClass}
            >
              Settings
            </button>
          </div>
        </aside>
      )}

      {/* Cookie Settings Modal */}
      {showSettings && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-settings-heading"
        >
          <div className="bg-surface border border-border rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-primary shrink-0" />
                <h2 id="cookie-settings-heading" className="text-base font-extrabold text-text">
                  Cookie &amp; Consent Settings
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                aria-label="Close cookie settings"
                className="p-1.5 rounded-lg text-text-muted hover:text-text hover:bg-surface-2 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-text-muted leading-relaxed">
              Manage your Google Consent Mode preferences. For visitors in the EEA, UK, and Switzerland,
              analytics and ad storage remain denied unless you grant consent. Read our{' '}
              <Link
                to="/privacy-policy"
                onClick={() => setShowSettings(false)}
                className="text-primary font-semibold underline"
              >
                Privacy Policy
              </Link>{' '}
              for full details.
            </p>

            <div className="space-y-3 text-xs">
              {/* Essential */}
              <div className="p-3 rounded-xl bg-surface-2 border border-border flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-text">Essential Storage</div>
                  <div className="text-text-muted">
                    Preserves theme preference and your consent choice locally.
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 font-bold text-[11px] shrink-0">
                  Always On
                </span>
              </div>

              {/* Analytics Storage */}
              <label className="p-3 rounded-xl bg-surface border border-border flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="font-bold text-text">
                    Analytics (analytics_storage)
                  </div>
                  <div className="text-text-muted">
                    Measures tool usage, copies, CSV exports, and errors via GA4 when configured.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={analyticsEnabled}
                  onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                  className="w-4 h-4 shrink-0 cursor-pointer"
                />
              </label>

              {/* Advertising Storage */}
              <label className="p-3 rounded-xl bg-surface border border-border flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="font-bold text-text">
                    Advertising (ad_storage)
                  </div>
                  <div className="text-text-muted">
                    Supports Google AdSense ad measurement and personalization signals.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={adsEnabled}
                  onChange={(e) => setAdsEnabled(e.target.checked)}
                  className="w-4 h-4 shrink-0 cursor-pointer"
                />
              </label>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-border">
              <button type="button" onClick={handleRejectAll} className={equalActionBtnClass}>
                Reject
              </button>
              <button type="button" onClick={handleSaveCustom} className={equalActionBtnClass}>
                Save settings
              </button>
              <button type="button" onClick={handleAcceptAll} className={equalActionBtnClass}>
                Accept
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
