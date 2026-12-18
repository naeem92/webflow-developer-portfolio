import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import nodemailer from 'nodemailer';

if (existsSync(new URL('./.env', import.meta.url))) process.loadEnvFile(new URL('./.env', import.meta.url));

const env = process.env;
const PORT = Number(env.PORT) || 3000;

// Only these files are served — no directory access, no path traversal.
const FILES = {
  '/': ['public/index.html', 'text/html; charset=utf-8'],
  '/index.html': ['public/index.html', 'text/html; charset=utf-8'],
  '/Naeem-Akram-CV.pdf': ['public/Naeem-Akram-CV.pdf', 'application/pdf'],
};

const smtpReady = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS && env.MAIL_TO);
const transporter = smtpReady && nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: Number(env.SMTP_PORT) || 587,
  secure: env.SMTP_SECURE === 'true', // true for port 465, false for 587 (STARTTLS)
  auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const oneLine = s => String(s ?? '').replace(/[\r\n]+/g, ' ').trim();

export function validate(body) {
  const data = {
    name: oneLine(body?.name),
    email: oneLine(body?.email),
    subject: oneLine(body?.subject),
    message: String(body?.message ?? '').trim(),
  };
  const errors = {};
  if (data.name.length < 2 || data.name.length > 100) errors.name = 'Please enter your name.';
  if (!EMAIL_RE.test(data.email) || data.email.length > 200) errors.email = 'Please enter a valid email address.';
  if (data.subject.length > 150) errors.subject = 'Subject is too long (max 150 characters).';
  if (data.message.length < 10 || data.message.length > 5000) errors.message = 'Message must be 10–5000 characters.';
  return { data, errors, spam: Boolean(body?.company) }; // "company" is a hidden honeypot field
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Email clients ignore <style> and web fonts, so everything is inline with system-font fallbacks.
export function emailHtml({ name, email, subject, message }, date = new Date()) {
  const replyHref = `mailto:${esc(email)}?subject=${esc(encodeURIComponent(`Re: ${subject || 'Your enquiry'}`))}`;
  const when = date.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Karachi' });
  const font = "'Inter Tight','Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const mono = "'JetBrains Mono',Menlo,Consolas,monospace";
  const row = (label, value) => `
            <tr>
              <td style="padding:14px 0;border-bottom:1px solid #eef0f5;font:500 11px/1.4 ${mono};letter-spacing:1.5px;text-transform:uppercase;color:#8a8fa3;width:96px;vertical-align:top">${label}</td>
              <td style="padding:14px 0;border-bottom:1px solid #eef0f5;font:500 15px/1.5 ${font};color:#11131b;word-break:break-word">${value}</td>
            </tr>`;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>New portfolio enquiry</title></head>
<body style="margin:0;padding:0;background:#f4f5fa">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(name)}: ${esc(message.slice(0, 120))}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5fa">
    <tr><td align="center" style="padding:40px 16px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
        <tr><td style="padding:0 4px 20px">
          <table role="presentation" cellpadding="0" cellspacing="0"><tr>
            <td style="width:36px;height:36px;background:#4353ff;border-radius:10px;text-align:center;font:800 13px/36px ${font};color:#ffffff">NA</td>
            <td style="padding-left:12px;font:700 16px ${font};color:#11131b">Naeem Akram <span style="color:#8a8fa3;font-weight:500">· Portfolio</span></td>
          </tr></table>
        </td></tr>
        <tr><td style="background:#ffffff;border:1px solid #e6e8f0;border-radius:20px;overflow:hidden">
          <div style="height:4px;background:#4353ff;background-image:linear-gradient(120deg,#4353ff,#8a6bff,#3ee0cf)"></div>
          <div style="padding:36px 36px 12px">
            <div style="font:500 12px ${mono};letter-spacing:2px;text-transform:uppercase;color:#4353ff">● New enquiry</div>
            <h1 style="margin:14px 0 6px;font:700 28px/1.15 ${font};letter-spacing:-0.5px;color:#11131b">${esc(subject || 'New message from your portfolio')}</h1>
            <div style="font:400 14px ${font};color:#6b7085">${esc(when)} (PKT)</div>
          </div>
          <div style="padding:8px 36px 0">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${row('Name', esc(name))}${row('Email', `<a href="mailto:${esc(email)}" style="color:#4353ff;text-decoration:none">${esc(email)}</a>`)}${row('Subject', esc(subject || '—'))}
            </table>
          </div>
          <div style="padding:28px 36px 8px">
            <div style="font:500 11px ${mono};letter-spacing:1.5px;text-transform:uppercase;color:#8a8fa3;margin-bottom:12px">Message</div>
            <div style="background:#f7f8fc;border:1px solid #eef0f5;border-left:3px solid #4353ff;border-radius:12px;padding:20px 22px;font:400 15.5px/1.7 ${font};color:#2a2e3d;word-break:break-word">${esc(message).replace(/\r?\n/g, '<br>')}</div>
          </div>
          <div style="padding:28px 36px 36px">
            <a href="${replyHref}" style="display:inline-block;background:#4353ff;color:#ffffff;font:600 15px ${font};text-decoration:none;padding:14px 26px;border-radius:999px">Reply to ${esc(name.split(/\s+/)[0])} &nbsp;→</a>
          </div>
        </td></tr>
        <tr><td style="padding:22px 8px 0;text-align:center;font:400 12.5px/1.6 ${font};color:#8a8fa3">
          Sent from the contact form on your portfolio.<br>Hit reply to answer ${esc(name)} directly.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

// shortcut: in-memory rate limit, resets on restart and is per-process; move to Redis if you run several instances.
const hits = new Map();
function rateLimited(ip, limit = 5, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > limit;
}

const json = (res, status, obj) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
};

async function readJson(req, max = 20_000) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > max) throw Object.assign(new Error('Payload too large'), { status: 413 });
  }
  try { return JSON.parse(raw); } catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }); }
}

// Shared by the local server and the Vercel function in api/contact.js.
export async function handleContact(req, res) {
  const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress;
  if (rateLimited(ip)) return json(res, 429, { error: 'Too many messages. Please try again later.' });

  let body;
  try {
    // Vercel pre-parses JSON into req.body; the plain Node server does not.
    body = req.body !== undefined ? (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) : await readJson(req);
  } catch (e) { return json(res, e.status || 400, { error: e.message || 'Invalid JSON' }); }

  const { data, errors, spam } = validate(body);
  if (spam) return json(res, 200, { ok: true }); // pretend success so bots don't retry
  if (Object.keys(errors).length) return json(res, 400, { error: 'Please fix the highlighted fields.', fields: errors });
  if (!transporter) return json(res, 503, { error: 'Email is not configured on the server yet.' });

  try {
    await transporter.sendMail({
      from: env.MAIL_FROM || env.SMTP_USER,
      to: env.MAIL_TO,
      replyTo: { name: data.name, address: data.email },
      subject: `Portfolio enquiry: ${data.subject || 'New message'} — ${data.name}`,
      text: `Name: ${data.name}\nEmail: ${data.email}\nSubject: ${data.subject || '-'}\n\n${data.message}`,
      html: emailHtml(data),
    });
    json(res, 200, { ok: true });
  } catch (err) {
    console.error('SMTP send failed:', err.message);
    json(res, 502, { error: 'Could not send your message right now. Please email me directly.' });
  }
}

const server = http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  if (path === '/api/contact') {
    if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
    return handleContact(req, res);
  }
  const file = FILES[path];
  if (!file || req.method !== 'GET') { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'Content-Type': file[1] });
  res.end(await readFile(new URL(`./${file[0]}`, import.meta.url)));
});

if (process.argv[1] === new URL(import.meta.url).pathname) {
  server.listen(PORT, async () => {
    console.log(`Portfolio running at http://localhost:${PORT}`);
    if (!transporter) return console.warn('SMTP not configured: copy .env.example to .env and fill it in.');
    try { await transporter.verify(); console.log(`SMTP ready (${env.SMTP_HOST}), sending to ${env.MAIL_TO}`); }
    catch (e) { console.error('SMTP connection failed:', e.message); }
  });
}
