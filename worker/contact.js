// Contact form of home.paolinosound.com (Cloudflare Worker).
// Receives POST /api/contact and forwards the message by email.
// It never stores the message or writes its content to the logs.

const FROM = 'contact@paolinosound.com';
const TOPICS = new Set(['Not sure yet', 'Audio or music', 'Software or app', 'Website or web tool', 'Something else']);
const EMAIL_RE = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/;
const MAX_BODY = 32_768;

const line = (value, max) =>
  (typeof value === 'string' ? value : '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);

// With JavaScript the form gets JSON; without it, a plain page.
function reply(request, status, message) {
  const ok = status < 400;
  const headers = { 'cache-control': 'no-store' };
  if ((request.headers.get('accept') || '').includes('application/json')) {
    return Response.json({ ok, message }, { status, headers });
  }
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${ok ? 'Message sent' : 'Message not sent'}</title><body style="font:18px/1.6 sans-serif;background:#0a0a09;color:#efece3;max-width:40em;margin:15vh auto;padding:0 24px"><h1>${ok ? 'Message sent' : 'Message not sent'}</h1><p>${message}</p><p><a style="color:#c9f24f" href="/#contact">Back to the site</a></p></body></html>`,
    { status, headers: { ...headers, 'content-type': 'text/html; charset=utf-8' } }
  );
}

async function contact(request, env) {
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return reply(request, 403, 'Request not accepted.');
  if (Number(request.headers.get('content-length') || 0) > MAX_BODY) {
    return reply(request, 413, 'The message is too long.');
  }

  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const { success } = await env.CONTACT_LIMIT.limit({ key: ip });
  if (!success) return reply(request, 429, 'Too many attempts. Try again in a minute.');

  let form;
  try {
    form = await request.formData();
  } catch {
    return reply(request, 400, 'Invalid request.');
  }

  // Trap field: invisible to people, filled in by bots.
  if (line(form.get('website'), 10)) return reply(request, 200, "Thank you. I'll reply as soon as I can.");

  const name = line(form.get('name'), 120);
  const email = line(form.get('email'), 254);
  const topic = line(form.get('topic'), 40);
  const raw = form.get('message');
  const message = (typeof raw === 'string' ? raw : '').trim().slice(0, 5000);

  if (!name) return reply(request, 400, 'Enter your name.');
  if (!EMAIL_RE.test(email)) return reply(request, 400, 'Check the email address.');
  if (!TOPICS.has(topic)) return reply(request, 400, 'Choose a topic.');
  if (!message) return reply(request, 400, 'Tell me something about your project.');
  if (!form.get('privacy')) return reply(request, 400, 'Confirm that you have read the privacy notice.');

  try {
    await env.EMAIL.send({
      to: env.CONTACT_TO,
      from: { email: FROM, name: 'Form home.paolinosound.com' },
      replyTo: email,
      subject: `New project from home: ${topic}`,
      text: `Name: ${name}\nEmail: ${email}\nTopic: ${topic}\n\n${message}\n`,
    });
  } catch (err) {
    console.error('Email not sent:', err && err.code ? err.code : 'error'); // never personal data
    return reply(request, 502, `Not sent. Try again later or write to ${FROM}.`);
  }
  return reply(request, 200, "Thank you. I'll reply as soon as I can.");
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/contact') return new Response('Not found', { status: 404 });
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } });
    return contact(request, env);
  },
};
