import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderGit2,
  Mail,
  Send,
} from 'lucide-react';
import {
  EXPERT_SERVICES,
  HIRE_EXPERT_CONTACT,
  PORTFOLIO_LINKS,
} from '../config/services';
import { BRAND_NAME } from '../config';
import { trackServiceCtaClick } from '../utils/analytics';

export const HireAnExpertPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [serviceId, setServiceId] = useState(EXPERT_SERVICES[0]?.id || 'technical-seo-audit');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !details.trim()) return;
    trackServiceCtaClick('hire_an_expert_form', serviceId);
    setSubmitted(true);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-10 py-4">
      {/* Header */}
      <section className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xs space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold uppercase tracking-wider">
          <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Done-For-You Implementation</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-text">
          Hire an SEO &amp; Technical Implementation Expert
        </h1>
        <p className="text-text-muted text-sm sm:text-base leading-relaxed max-w-3xl">
          Want hands-on help shipping technical SEO audits, Schema.org JSON-LD, WordPress or Shopify optimizations, and AI-assisted editorial workflows? Review our core service packages, inspect selected work, and send your project details below.
        </p>
      </section>

      {/* Services Grid */}
      <section className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-black text-text tracking-tight">
          Services Offered
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {EXPERT_SERVICES.map((service) => (
            <div
              key={service.id}
              className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="text-xs font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{service.turnaround}</span>
                </div>
                <h3 className="text-base font-extrabold text-text">{service.title}</h3>
                <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                  {service.description}
                </p>
                <ul className="space-y-1.5 pt-1 text-xs text-text">
                  {service.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => {
                  setServiceId(service.id);
                  document.getElementById('hire-expert-form')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="w-full py-2 px-3 rounded-xl border border-border bg-surface-2 hover:bg-border text-text text-xs font-bold transition-colors cursor-pointer"
              >
                Select {service.title.split(',')[0]}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Portfolio Links + Inquiry Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-surface rounded-2xl border border-border p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <FolderGit2 className="w-5 h-5 text-primary" aria-hidden="true" />
              <h2 className="text-lg font-extrabold text-text">Selected Portfolio &amp; Work</h2>
            </div>
            <div className="space-y-3">
              {PORTFOLIO_LINKS.map((item) => {
                const isExternal = /^https?:\/\//i.test(item.url);
                return (
                  <div
                    key={item.title}
                    className="p-4 rounded-xl bg-surface-2 border border-border space-y-1.5"
                  >
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
                      {item.tag}
                    </div>
                    <h3 className="text-sm font-extrabold text-text">{item.title}</h3>
                    <p className="text-xs text-text-muted leading-relaxed">{item.summary}</p>
                    {isExternal ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener"
                        className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline pt-1"
                      >
                        <span>View Case Study</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        to={item.url}
                        className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline pt-1"
                      >
                        <span>Inspect Live Work</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-border text-xs text-text-muted space-y-1">
              <div className="flex items-center gap-2 font-bold text-text">
                <Mail className="w-4 h-4 text-primary" aria-hidden="true" />
                <span>Direct Email</span>
              </div>
              <a
                href={`mailto:${HIRE_EXPERT_CONTACT.email}`}
                className="text-primary hover:underline font-semibold inline-block"
              >
                {HIRE_EXPERT_CONTACT.email}
              </a>
              <div>Typical response: {HIRE_EXPERT_CONTACT.responseTime}</div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div
          id="hire-expert-form"
          className="lg:col-span-7 bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xs"
        >
          {submitted ? (
            <div className="text-center py-10 space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-extrabold text-text">Project Request Received</h2>
              <p className="text-xs sm:text-sm text-text-muted max-w-md mx-auto">
                Thank you for reaching out to the {BRAND_NAME} specialist team. We will review your site details and reply ({HIRE_EXPERT_CONTACT.responseTime.toLowerCase()}).
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setName('');
                  setEmail('');
                  setWebsiteUrl('');
                  setDetails('');
                }}
                className="mt-2 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                Submit Another Request
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-lg font-extrabold text-text">Request a Done-For-You Scope</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="expert-name" className="text-xs font-bold text-text block">
                    Your Name
                  </label>
                  <input
                    id="expert-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full px-3.5 py-2.5 text-xs border border-input-border bg-input-bg text-input-text rounded-lg"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="expert-email" className="text-xs font-bold text-text block">
                    Work Email
                  </label>
                  <input
                    id="expert-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full px-3.5 py-2.5 text-xs border border-input-border bg-input-bg text-input-text rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="expert-url" className="text-xs font-bold text-text block">
                    Website URL (optional)
                  </label>
                  <input
                    id="expert-url"
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full px-3.5 py-2.5 text-xs border border-input-border bg-input-bg text-input-text rounded-lg"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="expert-service" className="text-xs font-bold text-text block">
                    Service Focus
                  </label>
                  <select
                    id="expert-service"
                    value={serviceId}
                    onChange={(e) => setServiceId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs border border-input-border bg-input-bg text-input-text rounded-lg cursor-pointer"
                  >
                    {EXPERT_SERVICES.map((svc) => (
                      <option key={svc.id} value={svc.id}>
                        {svc.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="expert-details" className="text-xs font-bold text-text block">
                  Project Goals &amp; Platform (WordPress, Shopify, Custom)
                </label>
                <textarea
                  id="expert-details"
                  required
                  rows={5}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Share your target URL, CMS platform, main bottlenecks, and timeline..."
                  className="w-full px-3.5 py-2.5 text-xs border border-input-border bg-input-bg text-input-text rounded-lg resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-extrabold transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Send Project Inquiry</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
