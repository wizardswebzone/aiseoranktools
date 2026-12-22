import React, { useEffect, useState } from 'react';
import { Mail, Send, CheckCircle2, Globe, Clock } from 'lucide-react';
import { BRAND_NAME, CONTACT_EMAIL } from '../config/site';

export const ContactPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('General Support');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const topic = new URLSearchParams(window.location.search).get('topic');
    if (topic === 'Remove Widget Branding') {
      setSubject('Remove Widget Branding');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSending(true);
    setError('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message, website }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setError(data.error || `Sorry, your message could not be sent. Please email us at ${CONTACT_EMAIL}.`);
        return;
      }
      setSubmitted(true);
    } catch {
      setError(`Sorry, your message could not be sent. Please email us at ${CONTACT_EMAIL}.`);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10 py-4">
      {/* Hero */}
      <div className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xs space-y-3">
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-text">
          Contact {BRAND_NAME} Team
        </h1>
        <p className="text-text-muted text-sm sm:text-base leading-relaxed">
          Have questions, feedback, or integration requests regarding our SEO tool suite? Reach out to our engineering and support specialists for prompt assistance and partnership inquiries.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Contact Info */}
        <div className="md:col-span-5 space-y-4">
          <div className="bg-surface rounded-2xl border border-border p-6 shadow-xs space-y-4">
            <h2 className="text-lg font-bold text-text">Get in Touch</h2>
            <p className="text-xs text-text-muted leading-relaxed">
              We welcome suggestions for new SEO metrics, tool capabilities, and embeddable widget features. Our team responds within 24 business hours.
            </p>

            <div className="space-y-3 pt-2 text-xs">
              <div className="flex items-center gap-3 text-text">
                <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-text">Email Inquiries</div>
                  <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary hover:underline">{CONTACT_EMAIL}</a>
                </div>
              </div>

              <div className="flex items-center gap-3 text-text">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-text">Response Window</div>
                  <div className="text-text-muted">Monday - Friday (under 24h)</div>
                </div>
              </div>

              <div className="flex items-center gap-3 text-text">
                <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-text">Universal Integration</div>
                  <div className="text-text-muted">Available for websites worldwide</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="md:col-span-7 bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xs">
          {submitted ? (
            <div className="text-center py-10 space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-text">Message Received!</h2>
              <p className="text-xs text-text-muted max-w-sm mx-auto">
                Thank you for contacting the {BRAND_NAME} team. We will review your message and get back to you shortly.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setName('');
                  setEmail('');
                  setMessage('');
                }}
                className="mt-4 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-lg font-bold text-text">Send Us a Direct Message</h2>

              <div className="space-y-1">
                <label htmlFor="contact-name" className="text-xs font-bold text-text block">
                  Full Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Name"
                  className="w-full px-3.5 py-2.5 text-xs border border-input-border bg-input-bg text-input-text rounded-lg"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="contact-email" className="text-xs font-bold text-text block">
                  Email Address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 text-xs border border-input-border bg-input-bg text-input-text rounded-lg"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="contact-subject" className="text-xs font-bold text-text block">
                  Topic
                </label>
                <select
                  id="contact-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-input-border bg-input-bg text-input-text rounded-lg cursor-pointer"
                >
                  <option value="General Support">General Support</option>
                  <option value="Feature Request">New Feature Request</option>
                  <option value="Widget Integration">Universal Embed Widget Question</option>
                  <option value="Remove Widget Branding">Remove Widget Branding</option>
                  <option value="Bug Report">Technical Bug Report</option>
                  <option value="Partnership">Partnership or API Inquiry</option>
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="contact-message" className="text-xs font-bold text-text block">
                  Your Message
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we assist your website rankings?"
                  className="w-full px-3.5 py-2.5 text-xs border border-input-border bg-input-bg text-input-text rounded-lg resize-none"
                />
              </div>

              {/* Honeypot field to stop spam bots. Hidden from real visitors. */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={sending}
                className="w-full py-2.5 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sending ? 'Sending...' : 'Submit Message'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
