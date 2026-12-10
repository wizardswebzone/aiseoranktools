import React, { useState, useEffect } from 'react';
import { Lock, Shield, Save, Check, RefreshCw, KeyRound, AlertTriangle } from 'lucide-react';
import { SiteConfig } from '../types';
import { getStoredSiteConfig, saveStoredSiteConfig, resetDefaultSiteConfig } from '../utils/siteConfig';
import { BRAND_NAME } from '../config';

interface AdminPageProps {
  onConfigUpdated?: (newConfig: SiteConfig) => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({ onConfigUpdated }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [checkingSession, setCheckingSession] = useState<boolean>(true);
  const [csrfToken, setCsrfToken] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState<SiteConfig>(getStoredSiteConfig());
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Verify server-side httpOnly session cookie on load (never trust client storage for auth)
  useEffect(() => {
    let active = true;
    fetch('/api/admin/session', { credentials: 'same-origin' })
      .then(async (res) => {
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          if (data?.authenticated && data?.csrfToken) {
            setIsAuthenticated(true);
            setCsrfToken(data.csrfToken);
            if (data.config) {
              setConfig(data.config);
              saveStoredSiteConfig(data.config);
            }
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Enforce noindex on the admin route
  useEffect(() => {
    let metaTag = document.querySelector('meta[name="robots"]');
    const originalContent = metaTag ? metaTag.getAttribute('content') : null;

    if (!metaTag) {
      metaTag = document.createElement('meta');
      metaTag.setAttribute('name', 'robots');
      document.head.appendChild(metaTag);
    }
    metaTag.setAttribute('content', 'noindex, nofollow');

    return () => {
      if (metaTag) {
        if (originalContent) {
          metaTag.setAttribute('content', originalContent);
        } else {
          metaTag.remove();
        }
      }
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && (data.success || data.ok) && data.csrfToken) {
        setIsAuthenticated(true);
        setCsrfToken(data.csrfToken);
        setPasswordInput('');
      } else {
        setErrorMsg(data.error || data.message || 'Invalid administrator password. Access denied.');
      }
    } catch {
      setErrorMsg('Failed to communicate with authentication server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({}),
      });
    } catch {}
    setIsAuthenticated(false);
    setCsrfToken('');
    setPasswordInput('');
  };

  const handleSave = async () => {
    setActionError(null);
    try {
      const res = await fetch('/api/admin/config', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify(config),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          setIsAuthenticated(false);
          setCsrfToken('');
        }
        setActionError(data.error || 'Failed to save configuration.');
        return;
      }
      saveStoredSiteConfig(config);
      if (onConfigUpdated) {
        onConfigUpdated(config);
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch {
      setActionError('Network error while saving configuration.');
    }
  };

  const handleReset = async () => {
    setActionError(null);
    const defaultCfg = resetDefaultSiteConfig();
    try {
      const res = await fetch('/api/admin/config', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify(defaultCfg),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setActionError(data.error || 'Failed to reset configuration.');
        return;
      }
      setConfig(defaultCfg);
      if (onConfigUpdated) {
        onConfigUpdated(defaultCfg);
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch {
      setActionError('Network error while resetting configuration.');
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-[40vh] flex items-center justify-center py-12 px-4 text-xs font-semibold text-text-muted">
        Verifying session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center py-12 px-4">
        <div className="max-w-md w-full bg-surface rounded-2xl border border-border p-8 shadow-md space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-xl bg-surface-2 text-text flex items-center justify-center mx-auto shadow-xs border border-border">
              <Lock className="w-6 h-6 text-primary" />
            </div>
            <h1 className="text-2xl font-black text-text tracking-tight">
              Administrative Gateway
            </h1>
            <p className="text-xs text-text-muted">
              Private portal for site settings and branding customizations.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-pass" className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5">
                Admin Password
              </label>
              <div className="relative">
                <input
                  id="admin-pass"
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter administrator password..."
                  className="w-full px-3.5 py-2.5 text-sm border border-input-border bg-input-bg text-input-text rounded-xl focus:outline-none focus:ring-2 focus:ring-input-border-focus pl-10"
                  required
                />
                <KeyRound className="w-4 h-4 text-text-muted absolute left-3.5 top-3" />
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-primary hover:bg-primary-hover text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span>{loading ? 'Verifying...' : 'Unlock Admin Controls'}</span>
            </button>
          </form>

          <div className="pt-2 text-center text-[11px] text-text-muted border-t border-border">
            Protected with <code className="bg-surface-2 px-1 py-0.5 rounded">noindex, nofollow</code>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-6">
      {/* Admin Header */}
      <div className="bg-surface border border-border rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center font-bold">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-text">
              {BRAND_NAME} Admin Console
            </h1>
            <p className="text-xs text-text-muted">
              Private settings panel (hidden from public users and excluded from search engines)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-1.5 bg-surface-2 hover:bg-surface text-text rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 border border-border cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-1.5 bg-rose-600/10 text-rose-600 dark:text-rose-400 hover:bg-rose-600/20 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
          >
            Logout
          </button>
        </div>
      </div>

      {actionError && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {saveSuccess && (
        <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 rounded-xl text-xs font-bold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Site configuration saved successfully and synced with application storage!</span>
        </div>
      )}

      {/* Header Config Section */}
      <div className="bg-surface rounded-2xl border border-border p-6 shadow-xs space-y-5">
        <h2 className="text-base font-extrabold text-text border-b border-border pb-3">
          Header &amp; Navigation Settings
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Brand Name
            </label>
            <input
              type="text"
              value={config.header.brandName}
              onChange={(e) =>
                setConfig({
                  ...config,
                  header: { ...config.header, brandName: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-xs border border-input-border bg-input-bg text-input-text rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Brand Tagline
            </label>
            <input
              type="text"
              value={config.header.tagline}
              onChange={(e) =>
                setConfig({
                  ...config,
                  header: { ...config.header, tagline: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-xs border border-input-border bg-input-bg text-input-text rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Brand Badge Label
            </label>
            <input
              type="text"
              value={config.header.badgeText}
              onChange={(e) =>
                setConfig({
                  ...config,
                  header: { ...config.header, badgeText: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-xs border border-input-border bg-input-bg text-input-text rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Top Announcement Banner Text
            </label>
            <input
              type="text"
              value={config.header.announcementText}
              onChange={(e) =>
                setConfig({
                  ...config,
                  header: { ...config.header, announcementText: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-xs border border-input-border bg-input-bg text-input-text rounded-lg"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2">
          <input
            id="show-announcement"
            type="checkbox"
            checked={config.header.showAnnouncement}
            onChange={(e) =>
              setConfig({
                ...config,
                header: { ...config.header, showAnnouncement: e.target.checked },
              })
            }
            className="rounded text-primary"
          />
          <label htmlFor="show-announcement" className="text-xs font-semibold text-text cursor-pointer">
            Display Top Announcement Banner to Public Users
          </label>
        </div>
      </div>

      {/* Footer Config Section */}
      <div className="bg-surface rounded-2xl border border-border p-6 shadow-xs space-y-5">
        <h2 className="text-base font-extrabold text-text border-b border-border pb-3">
          Footer &amp; Legal Notices
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Footer Brand Label
            </label>
            <input
              type="text"
              value={config.footer.brandName}
              onChange={(e) =>
                setConfig({
                  ...config,
                  footer: { ...config.footer, brandName: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-xs border border-input-border bg-input-bg text-input-text rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Footer Tagline Summary
            </label>
            <input
              type="text"
              value={config.footer.tagline}
              onChange={(e) =>
                setConfig({
                  ...config,
                  footer: { ...config.footer, tagline: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-xs border border-input-border bg-input-bg text-input-text rounded-lg"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Copyright Notice
            </label>
            <input
              type="text"
              value={config.footer.copyrightText}
              onChange={(e) =>
                setConfig({
                  ...config,
                  footer: { ...config.footer, copyrightText: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-xs border border-input-border bg-input-bg text-input-text rounded-lg"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-border flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save All Configuration Changes</span>
          </button>
        </div>
      </div>
    </div>
  );
};
