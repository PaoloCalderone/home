// Contact form of home.paolinosound.com (Cloudflare Worker).
// Receives POST /api/contact and forwards the message by email.
// It never stores the message or writes its content to the logs.

const FROM = 'contact@paolinosound.com';
const TOPICS = new Set(['Not sure yet', 'Audio or music', 'Software or app', 'Website or web tool', 'Something else']);
const EMAIL_RE = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/;
const TEXT = {
  it: {
    no: "Richiesta non accettata.",
    long: "Il messaggio è troppo lungo.",
    rate: "Troppi invii ravvicinati. Riprova fra un minuto.",
    bad: "Richiesta non valida.",
    ok: "Grazie, ti rispondo appena possibile.",
    email: "Controlla l'indirizzo email.",
    fail: "Invio non riuscito. Riprova più tardi o scrivi a contact@paolinosound.com.",
    sent: "Richiesta inviata",
    unsent: "Richiesta non inviata",
    back: "Torna al sito",
    name: "Scrivi il tuo nome.",
    topic: "Scegli un argomento.",
    message: "Raccontami qualcosa del tuo progetto.",
    privacy: "Conferma di aver letto l'informativa privacy.",
  },
  en: {
    no: "Request not accepted.",
    long: "The message is too long.",
    rate: "Too many attempts. Try again in a minute.",
    bad: "Invalid request.",
    ok: "Thank you. I'll reply as soon as I can.",
    email: "Check the email address.",
    fail: "Not sent. Try again later or write to contact@paolinosound.com.",
    sent: "Message sent",
    unsent: "Message not sent",
    back: "Back to the site",
    name: "Enter your name.",
    topic: "Choose a topic.",
    message: "Tell me something about your project.",
    privacy: "Confirm that you have read the privacy notice.",
  },
};
const MAX_BODY = 32_768;

const line = (value, max) =>
  (typeof value === 'string' ? value : '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);

// With JavaScript the form gets JSON; without it, a plain page.
function reply(request, lang, status, key) {
  const ok = status < 400;
  const t = TEXT[lang];
  const headers = { 'cache-control': 'no-store' };
  if ((request.headers.get('accept') || '').includes('application/json')) {
    return Response.json({ ok, message: t[key] }, { status, headers });
  }
  const title = ok ? t.sent : t.unsent;
  const back = lang === 'it' ? '/it#contact' : '/#contact';
  return new Response(
    `<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><body style="font:18px/1.6 sans-serif;background:#0a0a09;color:#efece3;max-width:40em;margin:15vh auto;padding:0 24px"><h1>${title}</h1><p>${t[key]}</p><p><a style="color:#c9f24f" href="${back}">${t.back}</a></p></body></html>`,
    { status, headers: { ...headers, 'content-type': 'text/html; charset=utf-8' } }
  );
}

async function contact(request, env) {
  const url = new URL(request.url);
  const lang = url.searchParams.get('lang') === 'it' ? 'it' : 'en';
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return reply(request, lang, 403, 'no');
  if (Number(request.headers.get('content-length') || 0) > MAX_BODY) {
    return reply(request, lang, 413, 'long');
  }

  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const { success } = await env.CONTACT_LIMIT.limit({ key: ip });
  if (!success) return reply(request, lang, 429, 'rate');

  let form;
  try {
    form = await request.formData();
  } catch {
    return reply(request, lang, 400, 'bad');
  }

  // Trap field: invisible to people, filled in by bots.
  if (line(form.get('website'), 10)) return reply(request, lang, 200, 'ok');

  const name = line(form.get('name'), 120);
  const email = line(form.get('email'), 254);
  const topic = line(form.get('topic'), 40);
  const raw = form.get('message');
  const message = (typeof raw === 'string' ? raw : '').trim().slice(0, 5000);

  if (!name) return reply(request, lang, 400, 'name');
  if (!EMAIL_RE.test(email)) return reply(request, lang, 400, 'email');
  if (!TOPICS.has(topic)) return reply(request, lang, 400, 'topic');
  if (!message) return reply(request, lang, 400, 'message');
  if (!form.get('privacy')) return reply(request, lang, 400, 'privacy');

  try {
    await env.EMAIL.send({
      to: env.CONTACT_TO,
      from: { email: FROM, name: 'Form home.paolinosound.com' },
      replyTo: email,
      subject: `New project from home: ${topic}`,
      text: `Name: ${name}\nEmail: ${email}\nTopic: ${topic}\nPage language: ${lang}\n\n${message}\n`,
    });
  } catch (err) {
    console.error('Email not sent:', err && err.code ? err.code : 'error'); // never personal data
    return reply(request, lang, 502, 'fail');
  }
  return reply(request, lang, 200, 'ok');
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/contact') return new Response('Not found', { status: 404 });
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } });
    return contact(request, env);
  },
};
