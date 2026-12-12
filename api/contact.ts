/**
 * POST /api/contact — Vercel Serverless Function (Node runtime).
 * Validates the message and delivers it to the inbox through Resend (https://resend.com/vercel).
 *
 * Environment variables (set in Vercel → Project → Settings → Environment Variables; never commit values):
 *   RESEND_API_KEY      required — Resend API key (server only)
 *   CONTACT_FROM_EMAIL  required for production — a sender on a domain verified in Resend, e.g. "Jeet Gohel <contact@yourdomain.com>".
 *                       If unset, Resend's shared test sender (onboarding@resend.dev) is used; Resend only delivers that to the
 *                       email address of the Resend account itself.
 *   CONTACT_TO_EMAIL    optional — recipient (default goheljeet563@gmail.com)
 *   GOOGLE_SHEET_WEBHOOK_URL    optional — URL of the Google Apps Script web app that appends each message to a Google Sheet
 *                               (see docs/google-sheet-setup.md). Never exposed to the browser.
 *   GOOGLE_SHEET_SECRET optional — shared secret that the Apps Script checks before writing a row
 * At least one of RESEND_API_KEY / GOOGLE_SHEET_WEBHOOK_URL must be set. The form reports success only if a destination really accepted the message.
 */
type Req = { method?: string; headers: Record<string, string | string[] | undefined>; body?: unknown; socket?: { remoteAddress?: string } };
type Res = { status(code: number): Res; json(body: unknown): void; setHeader(name: string, value: string): void };

const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
const DEFAULT_TO = 'goheljeet563@gmail.com';
const TEST_FROM = 'Portfolio contact <onboarding@resend.dev>';
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;

/* ---- best-effort rate limit (per warm function instance; complements Resend's own limits) ---- */
const hits = new Map<string, number[]>();
const WINDOW = 60 * 60 * 1000, MAX_PER_WINDOW = 5, MIN_GAP = 15 * 1000;
function limited(ip: string, now = Date.now()) {
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW);
  const blocked = list.length >= MAX_PER_WINDOW || (list.length > 0 && now - list[list.length - 1] < MIN_GAP);
  if (!blocked) list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW)) hits.delete(k);
  return blocked;
}

const clean = (s: unknown, max: number) => (typeof s === 'string' ? s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max) : '');
const oneLine = (s: string) => s.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const header = (req: Req, name: string) => { const v = req.headers[name]; return Array.isArray(v) ? v[0] : v; };

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false, error: 'Method not allowed.' }); }

  // same-origin only (the form is served from this site)
  const origin = header(req, 'origin'), host = header(req, 'host');
  if (origin) { try { const o = new URL(origin); if (o.host !== host && !/^localhost(:\d+)?$/.test(o.host)) return res.status(403).json({ ok: false, error: 'Forbidden.' }); } catch { return res.status(403).json({ ok: false, error: 'Forbidden.' }); } }

  let body: Record<string, unknown> = {};
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : ((req.body as Record<string, unknown>) ?? {}); } catch { return res.status(400).json({ ok: false, error: 'Invalid request.' }); }

  // honeypot: real visitors never see or fill this field. Pretend success so bots learn nothing.
  if (clean(body.website, 200)) return res.status(200).json({ ok: true });

  const name = oneLine(clean(body.name, 100)), email = clean(body.email, 254).toLowerCase(), message = clean(body.message, 5000);
  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = 'Please enter your name.';
  if (!EMAIL_RE.test(email)) errors.email = 'Please enter a valid email address.';
  if (message.length < 10) errors.message = 'Write at least a short sentence (10+ characters).';
  if (Object.keys(errors).length) return res.status(400).json({ ok: false, error: 'Please check the highlighted fields.', errors });

  const ip = (header(req, 'x-forwarded-for') ?? '').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';
  if (limited(ip)) return res.status(429).json({ ok: false, error: 'Too many messages in a short time. Please try again a little later.' });

  const apiKey = env.RESEND_API_KEY, sheetUrl = (env.GOOGLE_SHEET_WEBHOOK_URL || '').trim();
  if (!apiKey && !sheetUrl) { console.error('contact: neither RESEND_API_KEY nor GOOGLE_SHEET_WEBHOOK_URL is configured'); return res.status(503).json({ ok: false, error: 'The contact form is not available right now. Please email me directly.' }); }
  const to = (env.CONTACT_TO_EMAIL || DEFAULT_TO).trim(), from = (env.CONTACT_FROM_EMAIL || TEST_FROM).trim();

  const subject = `New portfolio message from ${name}`.slice(0, 140);
  const text = `${message}\n\n— ${name} <${email}>\nSent from the portfolio contact form.`;
  const html = `<div style="font:16px/1.55 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#1f1a17;max-width:560px">
<p style="margin:0 0 4px"><strong>${esc(name)}</strong> &lt;${esc(email)}&gt;</p>
<p style="margin:0 0 18px;color:#5d544a;font-size:13px">sent a message through your portfolio contact form — just hit reply.</p>
<div style="white-space:pre-wrap;border-left:3px solid #ff6a4a;padding:4px 0 4px 14px">${esc(message)}</div></div>`;

  async function sendEmail(): Promise<boolean> {
    if (!apiKey) return false;
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 10000);
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST', signal: ctl.signal,
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [to], reply_to: email, subject, text, html }),
      });
      const data = (await r.json().catch(() => ({}))) as { id?: string; message?: string; name?: string };
      if (!r.ok || !data.id) { console.error('contact: Resend rejected the message', r.status, data.name ?? '', data.message ?? ''); return false; }
      return true;
    } catch (e) { console.error('contact: email failed', e instanceof Error ? e.name : 'error'); return false; }
    finally { clearTimeout(timer); }
  }

  /** Append a row to the Google Sheet through the Apps Script web app (it answers {"ok":true} only after appendRow succeeds). */
  async function saveToSheet(): Promise<boolean> {
    if (!sheetUrl) return false;
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 10000);
    try {
      const r = await fetch(sheetUrl, {
        method: 'POST', signal: ctl.signal, redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ secret: env.GOOGLE_SHEET_SECRET || '', name, email, message, ip, userAgent: (header(req, 'user-agent') ?? '').slice(0, 200) }),
      });
      const data = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!r.ok || data.ok !== true) { console.error('contact: sheet rejected the row', r.status, data.error ?? ''); return false; }
      return true;
    } catch (e) { console.error('contact: sheet failed', e instanceof Error ? e.name : 'error'); return false; }
    finally { clearTimeout(timer); }
  }

  const [mailed, saved] = await Promise.all([sendEmail(), saveToSheet()]);
  if (mailed || saved) return res.status(200).json({ ok: true, emailed: mailed, saved });
  return res.status(502).json({ ok: false, error: 'The message could not be delivered. Please try again, or email me directly.' });
}
