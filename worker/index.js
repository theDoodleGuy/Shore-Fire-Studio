// Shore Fire Studio: serves the static site and handles the quote form.
// Static files are served by Cloudflare straight from the repo (see wrangler.jsonc).
// Only POST /api/quote runs this code. It emails the enquiry to the inbox set
// in the CONTACT_TO secret, using Cloudflare Email Routing (free).
//
// Bot defences, cheapest first: same-site check, per-IP rate limit, honeypot
// field, too-fast-to-be-human timer, link-spam filter, then Cloudflare
// Turnstile (only once the TURNSTILE_SECRET secret is set).
import { EmailMessage } from 'cloudflare:email';

const FROM = 'website@shorefirestudio.com';
const LIMITS = { name: 100, business: 120, package: 60, contact: 160, message: 2000 };
const MIN_FILL_MS = 2500;   // humans can't find the form and type in under 2.5 seconds
const MAX_LINKS = 1;        // spam is full of links; a real enquiry rarely has more than one

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/quote') {
      if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);
      return handleQuote(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};

async function handleQuote(request, env) {
  // Only accept posts sent by our own pages: the browser's Origin must match this site.
  const origin = request.headers.get('origin') || '';
  let sameSite = false;
  try { sameSite = new URL(origin).host === new URL(request.url).host; } catch {}
  if (!sameSite) {
    console.log('Quote refused: origin', origin || '(none)');
    return json({ ok: false, error: 'Forbidden' }, 403);
  }

  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (env.QUOTE_LIMIT) {
    const { success } = await env.QUOTE_LIMIT.limit({ key: ip });
    if (!success) return json({ ok: false, error: 'Too many requests' }, 429);
  }

  let data;
  try { data = await request.json(); } catch { return json({ ok: false, error: 'Bad request' }, 400); }

  const f = {};
  for (const [k, max] of Object.entries(LIMITS)) f[k] = clean(data[k]).slice(0, max);
  if (!f.name || !f.contact) return json({ ok: false, error: 'Name and contact are required' }, 422);

  // Silent traps: tell the bot it worked so it doesn't adapt, but send nothing.
  const tooFast = !(Number(data.elapsed) >= MIN_FILL_MS);
  const links = (Object.values(f).join(' ').match(/https?:\/\/|www\./gi) || []).length;
  if (data.website || tooFast || links > MAX_LINKS) {
    console.log('Quote dropped as spam', { honeypot: !!data.website, tooFast, links });
    return json({ ok: true });
  }

  if (env.TURNSTILE_SECRET) {
    const human = await verifyTurnstile(env.TURNSTILE_SECRET, data.token, ip);
    if (!human) return json({ ok: false, error: 'Verification failed' }, 403);
  }

  if (!env.CONTACT_TO || !env.MAILER) {
    console.error('Quote form not configured: set the CONTACT_TO secret and enable Email Routing');
    return json({ ok: false, error: 'Not configured' }, 503);
  }

  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.contact) ? f.contact : null;
  const subject = `Quote request: ${f.package || 'general'} from ${f.name}`;
  const body = [
    `Name: ${f.name}`,
    `Business: ${f.business || '-'}`,
    `Contact: ${f.contact}`,
    `Interested in: ${f.package || '-'}`,
    '',
    f.message || '(no message)',
    '',
    '--',
    `Sent from the form on shorefirestudio.com at ${new Date().toUTCString()}`,
    email ? 'Hit reply to answer them directly.' : 'They left a phone number, so give them a ring.',
  ].join('\r\n');

  const headers = [
    `From: Shore Fire website <${FROM}>`,
    `To: ${env.CONTACT_TO}`,
    email ? `Reply-To: ${email}` : null,
    `Subject: ${encodeHeader(subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@shorefirestudio.com>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
  ].filter(Boolean).join('\r\n');

  const raw = `${headers}\r\n\r\n${base64(body).replace(/.{76}/g, '$&\r\n')}`;

  try {
    await env.MAILER.send(new EmailMessage(FROM, env.CONTACT_TO, raw));
  } catch (err) {
    console.error('Email send failed', err);
    return json({ ok: false, error: 'Send failed' }, 502);
  }
  return json({ ok: true });
}

async function verifyTurnstile(secret, token, ip) {
  if (!token || typeof token !== 'string') return false;
  const body = new FormData();
  body.append('secret', secret);
  body.append('response', token);
  body.append('remoteip', ip);
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const out = await r.json();
    if (!out.success) console.log('Turnstile rejected', out['error-codes']);
    return out.success === true;
  } catch (err) {
    // Turnstile itself is unreachable: let the enquiry through rather than lose a customer.
    // The other traps above still apply.
    console.error('Turnstile check failed, allowing', err);
    return true;
  }
}

// Strip control characters (blocks header injection) and trim.
const clean = v => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/\r?\n/g, ' ').trim();
const base64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const encodeHeader = s => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${base64(s)}?=`);
const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
});
