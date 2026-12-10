import React, { useState } from 'react';
import {
  CheckCircle2,
  Code2,
  FileUp,
  History,
  Layers,
  ShieldOff,
  Sparkles,
} from 'lucide-react';
import { BRAND_NAME } from '../config';
import {
  ProPlanInterest,
  submitProWaitlistSignup,
  validateProWaitlistEmail,
} from '../firebase';
import { trackProSignup } from '../utils/analytics';

interface ProFeatureItem {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PRO_FEATURES: ProFeatureItem[] = [
  {
    title: 'Zero Ads Anywhere',
    description:
      'Enjoy a distraction-free workspace across every SEO, PDF, image, and AI writing utility with all ad slots removed.',
    icon: ShieldOff,
  },
  {
    title: 'Larger File Uploads & Exports',
    description:
      'Process larger PDFs, multi-page scanned documents, and high-resolution images smoothly with expanded memory budgets.',
    icon: FileUp,
  },
  {
    title: 'Batch Processing Queues',
    description:
      'Convert, compress, resize, and audit dozens of files or keyword URLs simultaneously with one-click ZIP and CSV bundles.',
    icon: Layers,
  },
  {
    title: 'Saved Project History',
    description:
      'Access previous keyword research tables, SERP audits, readability scores, and tool outputs safely across sessions.',
    icon: History,
  },
  {
    title: 'Developer REST API Access',
    description:
      'Automate bulk keyword clustering, metadata validation, and readability scoring directly inside your CMS or CI pipeline.',
    icon: Code2,
  },
];

export const ProPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [planInterest, setPlanInterest] = useState<ProPlanInterest>('pro_monthly');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    let validatedEmail: string;
    try {
      validatedEmail = validateProWaitlistEmail(email);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const saved = await submitProWaitlistSignup({
        email: validatedEmail,
        planInterest,
        source: '/pro',
      });
      trackProSignup(planInterest);
      setSubmittedEmail(saved.email);
      setEmail('');
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      if (rawMsg.includes('Quota exceeded')) {
        setErrorMsg(
          'Waitlist storage is temporarily busy due to daily quota limits. Please try again tomorrow.'
        );
      } else {
        setErrorMsg(
          'Unable to save your waitlist signup right now. Please verify your email and try again.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-10 py-4">
      {/* Hero */}
      <section className="bg-surface rounded-2xl border border-border p-6 sm:p-10 shadow-xs space-y-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Upcoming Pro Waitlist &middot; No Payments Yet</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-text">
          {BRAND_NAME} Pro — Early Access Waitlist
        </h1>
        <p className="text-text-muted text-sm sm:text-base leading-relaxed max-w-3xl">
          Every core tool in {BRAND_NAME} stays 100% free. We are building an optional Pro tier for teams, agencies, and power creators who want no ads, larger file limits, batch queues, saved history, and API access. Join the waitlist below—no payment or credit card required.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Planned Pro Features */}
        <section className="lg:col-span-7 space-y-4">
          <h2 className="text-xl font-black text-text tracking-tight">
            Planned Pro Capabilities
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {PRO_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="bg-surface rounded-2xl border border-border p-5 shadow-xs space-y-2.5"
                >
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <Icon className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-extrabold text-text">{feat.title}</h3>
                  <p className="text-xs text-text-muted leading-relaxed">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Waitlist Signup Form */}
        <section className="lg:col-span-5 bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xs space-y-5">
          {submittedEmail ? (
            <div className="text-center py-8 space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-extrabold text-text">You&apos;re on the Pro Waitlist!</h2>
              <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                We&apos;ve saved <strong className="text-text">{submittedEmail}</strong>. You will be notified first when Pro early access opens—no payments are active yet.
              </p>
              <button
                type="button"
                onClick={() => setSubmittedEmail(null)}
                className="px-4 py-2 rounded-lg border border-border bg-surface-2 hover:bg-border text-text text-xs font-bold transition-colors cursor-pointer"
              >
                Register Another Email
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-text">Join the Pro Waitlist</h2>
                <p className="text-xs text-text-muted leading-relaxed">
                  Reserve early access pricing before launch. Zero payment required today.
                </p>
              </div>

              <div className="space-y-1">
                <label htmlFor="pro-waitlist-email" className="text-xs font-bold text-text block">
                  Email Address
                </label>
                <input
                  id="pro-waitlist-email"
                  type="email"
                  required
                  maxLength={160}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full px-3.5 py-2.5 text-xs border border-input-border bg-input-bg text-input-text rounded-lg"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="pro-waitlist-plan" className="text-xs font-bold text-text block">
                  Interested Plan
                </label>
                <select
                  id="pro-waitlist-plan"
                  value={planInterest}
                  onChange={(e) => setPlanInterest(e.target.value as ProPlanInterest)}
                  className="w-full px-3.5 py-2.5 text-xs border border-input-border bg-input-bg text-input-text rounded-lg cursor-pointer"
                >
                  <option value="pro_monthly">Pro Individual (No Ads, Batch, History)</option>
                  <option value="pro_annual">Pro Annual (Early-Bird Discount)</option>
                  <option value="team_api">Team &amp; Developer API Plan</option>
                </select>
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2"
                >
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 bg-primary hover:bg-primary-hover disabled:opacity-60 text-white rounded-lg text-xs font-extrabold transition-colors shadow-xs cursor-pointer"
              >
                {submitting ? 'Saving to Waitlist…' : 'Join Free Waitlist'}
              </button>

              <p className="text-[11px] text-text-muted leading-relaxed">
                No credit card or billing details collected. Unsubscribe anytime with one click.
              </p>
            </form>
          )}
        </section>
      </div>
    </div>
  );
};
