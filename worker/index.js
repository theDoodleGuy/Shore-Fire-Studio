// Shore Fire Studio: serves the static site and handles the quote form.
// Static files are served by Cloudflare straight from the repo (see wrangler.jsonc).
// Only POST /api/quote runs this code. It emails the enquiry to the inbox set
// in the CONTACT_TO secret, using Cloudflare Email Routing (free).
import { EmailMessage } from 'cloudflare:email';

const FROM = 'website@shorefirestudio.com';
const LIMITS = { name: 100, business: 120, package: 60, contact: 160, message: 2000 };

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
  let data;
  try { data = await request.json(); } catch { return json({ ok: false, error: 'Bad request' }, 400); }

  // Honeypot: real visitors never see or fill this field. Pretend it worked.
  if (data.website) return json({ ok: true });

  const f = {};
  for (const [k, max] of Object.entries(LIMITS)) f[k] = clean(data[k]).slice(0, max);
  if (!f.name || !f.contact) return json({ ok: false, error: 'Name and contact are required' }, 422);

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

// Strip control characters (blocks header injection) and trim.
const clean = v => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/\r?\n/g, ' ').trim();
const base64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const encodeHeader = s => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${base64(s)}?=`);
const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
});
