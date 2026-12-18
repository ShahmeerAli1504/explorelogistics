/* POST /api/submit — every form on the site posts here; the submission is emailed to dispatch.
   Body: { form: 'contact' | 'quote' | 'application', subject, fields: { label: value }, _honey } */
import { isConfigured, sendMail } from '../lib/mailer.js';

const REQUIRED = {
  contact: ['Name', 'Email', 'Message'],
  quote: ['Name', 'Email', 'Load details'],
  application: ['Applicant', 'Email', 'Phone', 'Electronic signature']
};
const MAX_BODY = 100_000, MAX_FIELDS = 40, MAX_LABEL = 80;
const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+$/;

/* Best-effort limit: the counter lives in one server instance, so it slows a flood
   rather than strictly capping it. Use Vercel Firewall rules for a hard limit. */
const LIMIT = 8, WINDOW = 10 * 60_000, hits = new Map();
function limited(ip) {
  const now = Date.now();
  for (const [k, h] of hits) if (h.until <= now) hits.delete(k);
  const h = hits.get(ip) ?? { n: 0, until: now + WINDOW };
  h.n++; hits.set(ip, h);
  return h.n > LIMIT;
}

const reply = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const fail = (status, message) => reply(status, { ok: false, message });

function sameSite(request) {
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  try { return new URL(request.headers.get('origin')).host === host; } catch { return false; }
}

export async function POST(request) {
  if (!sameSite(request)) return fail(403, 'Submissions are only accepted from the website.');
  if (!request.headers.get('content-type')?.startsWith('application/json')) return fail(415, 'Expected JSON.');
  if (Number(request.headers.get('content-length')) > MAX_BODY) return fail(413, 'Submission is too large.');

  const raw = await request.text();
  if (raw.length > MAX_BODY) return fail(413, 'Submission is too large.');
  let body;
  try { body = JSON.parse(raw); } catch { return fail(400, 'Invalid JSON.'); }
  if (body?._honey) return reply(200, { ok: true });   // bot filled the hidden field

  const required = Object.hasOwn(REQUIRED, body?.form) && REQUIRED[body.form];
  if (!required || !body.fields || typeof body.fields !== 'object') return fail(400, 'Unknown form.');

  const entries = Object.entries(body.fields);
  if (entries.length > MAX_FIELDS || entries.some(([k, v]) => k.length > MAX_LABEL || typeof v !== 'string')) return fail(400, 'Invalid fields.');
  const fields = entries.map(([k, v]) => [k, v.trim()]).filter(([, v]) => v);
  const values = new Map(fields);
  const missing = required.filter(k => !values.has(k));
  if (missing.length) return fail(400, `Missing: ${missing.join(', ')}`);
  if (!EMAIL.test(values.get('Email'))) return fail(400, 'Invalid email address.');

  if (limited(request.headers.get('x-real-ip') || 'unknown')) return fail(429, 'Too many submissions. Please try again later.');
  if (!isConfigured()) {
    console.error('[submit] GMAIL_USER / GMAIL_APP_PASSWORD are not set');
    return fail(503, 'Email is not configured.');
  }

  const subject = String(body.subject || `New ${body.form} submission`).replace(/\s+/g, ' ').trim().slice(0, 200);
  try {
    await sendMail({ subject, fields, replyTo: values.get('Email') });
    return reply(200, { ok: true });
  } catch (err) {
    console.error('[submit] Gmail send failed:', err.code, err.responseCode ?? '');   // no applicant data in logs
    return fail(502, 'Email could not be sent.');
  }
}
