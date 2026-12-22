import type { Express, Request, Response } from "express";
import { CONTACT_EMAIL, SITE_NAME } from "../src/config";

// Contact form endpoint: emails every message from /contact to CONTACT_EMAIL.
// Needs RESEND_API_KEY in the hosting environment (free key from resend.com).
// Optional: CONTACT_FORM_TO (inbox override), CONTACT_FORM_FROM (verified sender).

const recentByIp = new Map<string, number[]>();
const HOUR = 60 * 60 * 1000;

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const hits = (recentByIp.get(ip) || []).filter((t) => now - t < HOUR);
  if (hits.length >= 5) {
    recentByIp.set(ip, hits);
    return true;
  }
  hits.push(now);
  recentByIp.set(ip, hits);
  if (recentByIp.size > 5000) recentByIp.clear();
  return false;
}

export function registerContactRoute(app: Express): void {
  app.post("/api/contact", async (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;

    // Honeypot field: real visitors never fill it, bots usually do.
    if (clean(body.website, 200)) {
      res.json({ ok: true });
      return;
    }

    const name = clean(body.name, 120);
    const email = clean(body.email, 200);
    const subject = clean(body.subject, 80) || "General Support";
    const message = clean(body.message, 5000);

    if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ ok: false, error: "Please enter your name, a valid email address and a message." });
      return;
    }

    const ip = String(req.ip || req.socket?.remoteAddress || "unknown");
    if (isRateLimited(ip)) {
      res.status(429).json({ ok: false, error: "Too many messages sent. Please try again in an hour." });
      return;
    }

    const fallbackError = `Sorry, your message could not be sent. Please email us directly at ${CONTACT_EMAIL}.`;
    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      console.error("[contact] RESEND_API_KEY is not set. Message not emailed:", JSON.stringify({ name, email, subject, message }));
      res.status(503).json({ ok: false, error: fallbackError });
      return;
    }

    const to = process.env.CONTACT_FORM_TO?.trim() || CONTACT_EMAIL;
    const from = process.env.CONTACT_FORM_FROM?.trim() || `${SITE_NAME} <onboarding@resend.dev>`;
    const text = `New contact form message on ${SITE_NAME}\n\nName: ${name}\nEmail: ${email}\nTopic: ${subject}\n\n${message}`;
    const html = `<h2>New contact form message</h2>
<p><strong>Name:</strong> ${escapeHtml(name)}<br>
<strong>Email:</strong> ${escapeHtml(email)}<br>
<strong>Topic:</strong> ${escapeHtml(subject)}</p>
<p style="white-space:pre-wrap">${escapeHtml(message)}</p>
<p style="color:#888;font-size:12px">Reply to this email to answer ${escapeHtml(name)} directly.</p>`;

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from,
          to: [to],
          reply_to: email,
          subject: `[${SITE_NAME}] ${subject} from ${name}`,
          text,
          html,
        }),
      });
      if (!response.ok) {
        console.error("[contact] Email provider error", response.status, await response.text());
        res.status(502).json({ ok: false, error: fallbackError });
        return;
      }
      console.log(`[contact] Message from ${email} emailed to ${to}`);
      res.json({ ok: true });
    } catch (err) {
      console.error("[contact] Failed to send message", err);
      res.status(502).json({ ok: false, error: fallbackError });
    }
  });
}
