// POST /api/contact — saves an enquiry to Supabase (table: enquiries).
// Runs server-side on Vercel. The service-role key never reaches the browser.
import { createHash } from 'node:crypto';

const TYPES = ['Business website', 'Landing page', 'Redesign', 'Web app / forms', 'Not sure yet'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
const json = (res, code, body) => { res.setHeader('Cache-Control', 'no-store'); return res.status(code).json(body); };

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return json(res, 405, { ok: false, error: 'method_not_allowed' }); }

  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, IP_HASH_SALT, N8N_WEBHOOK_URL } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return json(res, 500, { ok: false, error: 'not_configured' });

  // Same-site requests only.
  const origin = req.headers.origin;
  if (origin) {
    try { if (new URL(origin).host !== req.headers.host) return json(res, 403, { ok: false, error: 'forbidden' }); }
    catch { return json(res, 403, { ok: false, error: 'forbidden' }); }
  }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body && typeof body === 'object' ? body : {};

  // Honeypot: bots fill it. Pretend success, store nothing.
  if (body['bot-field']) return json(res, 200, { ok: true });

  const name = clean(body.name, 120);
  const email = clean(body.email, 200).toLowerCase();
  const service = TYPES.includes(body.type) ? body.type : 'Not sure yet';
  const message = clean(body.message, 4000);
  const consent = body.consent === true || body.consent === 'on' || body.consent === 'true';

  if (!name || !EMAIL.test(email) || !message || !consent) return json(res, 400, { ok: false, error: 'invalid' });

  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = fwd || req.socket?.remoteAddress || '';
  const ipHash = createHash('sha256').update(`${IP_HASH_SALT || 'webco'}:${ip}`).digest('hex');
  const base = SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/enquiries';
  const auth = { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` };

  try {
    // Simple rate limit: 3 enquiries per IP per hour.
    const since = new Date(Date.now() - 3600_000).toISOString();
    const rl = await fetch(`${base}?select=id&ip_hash=eq.${ipHash}&created_at=gte.${encodeURIComponent(since)}&limit=3`, { headers: auth });
    if (rl.ok && (await rl.json()).length >= 3) return json(res, 429, { ok: false, error: 'rate_limited' });

    const ins = await fetch(base, {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({
        name, email, service, message, consent: true,
        user_agent: clean(req.headers['user-agent'], 300), ip_hash: ipHash,
      }),
    });
    if (!ins.ok) return json(res, 502, { ok: false, error: 'save_failed' });

    // Optional: ping an n8n workflow (email / WhatsApp alert). Never blocks the visitor.
    if (N8N_WEBHOOK_URL) {
      fetch(N8N_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, service, message }) }).catch(() => {});
    }
    return json(res, 200, { ok: true });
  } catch {
    return json(res, 502, { ok: false, error: 'save_failed' });
  }
}
