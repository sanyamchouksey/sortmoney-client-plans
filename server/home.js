/* The public home page of sortmoney.co and its two small endpoints. Source: SortMomey/home/ (published into
   public/home/ by SortMomey/home/publish.sh). Everything else on the site stays behind the password gate.

     GET  /              → public/home/index.html (public, indexable)
     GET  /home/…        → the page's own files (logo, script, config, OG image)
     GET  /sample1, /sample2, /sample3 → review versions of the home page (noindex)
     GET  /calculators/  → the free calculators (source SortMomey/calculators, published by its publish.sh)
     GET  /difference/   → how much more the same money could become (source SortMomey/difference, node build.mjs)
     GET  /rankings/health/, /rankings/term/, /policy-analyzer/ → insurer rankings and the policy upload form (source SortMomey/insurance)
     POST /policy-request ← that form (server/policy.js)
     POST /early-list    ← { email, phone, mind } from the "Join the early list" form → D1 table early_list
     POST /home-event    ← an event name (text) → D1 table home_events, one counter per name per day.
                           No cookies, no IP addresses, nothing personal.

   Each sign-up is also emailed to NOTIFY_TO through Resend once the RESEND_API_KEY secret is set (see notify below).

   Read the list in the Cloudflare dashboard (D1 → sortmoney-client-plans → Console):
     SELECT * FROM early_list ORDER BY created_at DESC;
     SELECT * FROM home_events ORDER BY day DESC, name; */

import { policyRequest } from './policy.js';

const EVENTS = new Set(['why_10000_open', 'scooter_open', 'mind_q_1', 'mind_q_2', 'mind_q_3', 'see_numbers_click', 'early_list_submit', 'how_it_works_open']);
const MINDS = new Set(['', 'Spending and saving each month', 'Paying less in charges', 'Insurance and family protection', 'Loans', 'Tax', 'Investing for a goal', 'Something else',
  'Paying less in commissions & fees', 'Planning taxes all year', 'Retirement & goal planning', 'Insurance, Will & family readiness']);

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

let ready = false;
async function setup(db) {
  if (ready) return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS early_list (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, phone TEXT, mind TEXT, created_at TEXT NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS home_events (name TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (name, day))')
  ]);
  ready = true;
}

export function isHome(path) {
  return path === '/' || path === '/early-list' || path === '/home-event' || /^\/home\/[\w.-]+$/.test(path) || path === '/home/'
    || path === '/calculators' || path === '/calculators/' || /^\/calculators\/[\w.-]+$/.test(path)
    || path === '/difference' || path === '/difference/' || /^\/difference\/[\w.-]+$/.test(path)
    || /^\/rankings(\/((health|term)(\/([\w.-]+)?)?)?)?$/.test(path) || /^\/policy-analyzer(\/([\w.-]+)?)?$/.test(path) || path === '/policy-request'
    || /^\/sample[123]\/?$/.test(path);
}

export async function home(request, env, next) {
  const url = new URL(request.url), path = url.pathname;

  if (path === '/') {
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Not allowed', { status: 405 });
    const res = await env.ASSETS.fetch(new Request(new URL('/home/', url), request));
    const out = new Response(res.body, res);
    out.headers.set('Cache-Control', 'public, max-age=300');
    return out;
  }
  if (path.startsWith('/home/')) return next();
  // /sample1, /sample2: review versions of the home page (source SortMomey/home/sampleN), public but not indexed
  const sample = path.match(/^\/(sample[123])\/?$/);
  if (sample) {
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Not allowed', { status: 405 });
    const res = await env.ASSETS.fetch(new Request(new URL('/' + sample[1] + '/', url), request));
    const out = new Response(res.body, res);
    out.headers.set('Cache-Control', 'public, max-age=300');
    out.headers.set('X-Robots-Tag', 'noindex');
    return out;
  }
  if (path === '/calculators') return Response.redirect(new URL('/calculators/', url), 301);
  if (path.startsWith('/calculators/')) return next();   // public: SIP, EMI, retirement and income tax calculators
  if (path === '/difference') return Response.redirect(new URL('/difference/', url), 301);
  if (path.startsWith('/difference/')) return next();   // public: the difference page
  if (path === '/rankings' || path === '/rankings/') return Response.redirect(new URL('/rankings/health/', url), 302);
  if (/^\/(rankings\/(health|term)|policy-analyzer)$/.test(path)) return Response.redirect(new URL(path + '/', url), 301);
  if (path.startsWith('/rankings/') || path.startsWith('/policy-analyzer/')) return next();   // public: insurer rankings, policy upload form
  if (path === '/policy-request') return policyRequest(request, env);

  if (request.method !== 'POST') return new Response('Not allowed', { status: 405 });
  if (request.headers.get('Origin') && request.headers.get('Origin') !== url.origin) return json({ error: 'Not allowed.' }, 403);
  const db = env.PLANS;
  if (!db) return json({ error: 'Not set up.' }, 503);
  await setup(db);

  if (path === '/home-event') {
    const name = (await request.text()).trim().slice(0, 40);
    if (!EVENTS.has(name)) return json({ error: 'Unknown event.' }, 400);
    const day = new Date().toISOString().slice(0, 10);
    await db.prepare('INSERT INTO home_events (name, day, n) VALUES (?, ?, 1) ON CONFLICT (name, day) DO UPDATE SET n = n + 1').bind(name, day).run();
    return new Response(null, { status: 204 });
  }

  // /early-list
  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? '').trim().slice(0, 200);
  const phone = String(body?.phone ?? '').trim().slice(0, 20);
  const mind = String(body?.mind ?? '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Please enter a valid email.' }, 400);
  if (phone && !/^[+\d][\d\s-]{7,15}$/.test(phone)) return json({ error: 'Please check the phone number.' }, 400);
  if (!MINDS.has(mind)) return json({ error: 'Unknown choice.' }, 400);
  const at = new Date();
  await db.prepare('INSERT INTO early_list (email, phone, mind, created_at) VALUES (?, ?, ?, ?)').bind(email, phone || null, mind || null, at.toISOString()).run();
  await notify(env, email, phone, mind, at);
  return json({ ok: true });
}

/* An email to Sanyam for every sign-up, sent through Resend (free plan). Needs the Pages secret RESEND_API_KEY from a
   Resend account opened with NOTIFY_TO: Resend's test sender (onboarding@resend.dev) only delivers to the account's
   own address, so no DNS set-up is needed. Without the secret nothing is sent; a failed email never loses a sign-up. */
const NOTIFY_TO = 'sanyam.chouksey18@gmail.com';
async function notify(env, email, phone, mind, at) {
  if (!env.RESEND_API_KEY) return;
  const when = at.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
  const lines = [`New waitlist sign-up on sortmoney.co`, ``, `Email: ${email}`];
  if (phone) lines.push(`Phone: ${phone}`);
  if (mind) lines.push(`On their mind: ${mind}`);
  lines.push(`When: ${when} IST`);
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'sort.money waitlist <onboarding@resend.dev>', to: [env.NOTIFY_TO || NOTIFY_TO], reply_to: email, subject: `Waitlist: ${email}`, text: lines.join('\n') })
    });
  } catch (e) { /* the sign-up is already saved */ }
}
