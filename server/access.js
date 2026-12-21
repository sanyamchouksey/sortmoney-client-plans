/* The password gate in front of every client plan (runs on Cloudflare, before any page is sent).

   - Each plan is at /<client> (for example /yashkarwa) and has its own password. Only a salted fingerprint of it is
     kept (server/passwords.js); set or change one with:  node scripts/set-password.mjs <client>
   - Someone opening a plan sees a sort.money password page. The right password sets a cookie for that plan only
     (30 days, this browser), so they are not asked again on every visit. Changing the password logs everyone out.
   - A plan with no password fingerprint is not shown at all ("not found"): nothing is ever public by mistake.
   - Only the page code and styles (no client figures) are open to everyone: /_next/static/…, /plan-app.js,
     and the Vihaan plan's simulation API (/vihaan/api/v1/simulations).
   - A plan can also be plain pages in public/<client>/ (Vihaan: public/vihaan/), behind the same gate.
   - The public home page of sortmoney.co (/, /home/…, /early-list, /home-event) is open to everyone: server/home.js.
     The Next.js page that lists the clients is never served online.
   - Everything else is "not found" online.
   - Sample plans (SAMPLES below, for example /corporatesample) hold made-up figures and open without a password.
     They have no online copy, so each visitor's changes stay in their own browser and the sample stays as it is.
   - Adviser tools (TOOLS below, for example /concentrationcheck) are plain pages in public/<tool>/, built in SortMomey.
     They sit behind the same gate with their own password (node scripts/set-password.mjs <tool>); only the password
     page's wording differs. OPEN_TOOLS (/funds1, /funds2, /funds3 and the plain versions /fundss1, /fundss2) are open to anyone with the link.
   - /<client>/data is the plan's online copy (server/plans.js): the page loads and autosaves it, with the same password. */

import { PASSWORDS } from './passwords.js';
import { planData } from './plans.js';
import { home, isHome } from './home.js';

// /vihaan/api/v1/simulations runs portfolio simulations from market data only (no client figures); it stays open so a
// copy of the Vihaan pages opened from disk can still call it (server/vihaan/api.js).
const PUBLIC = [/^\/_next\/static\//, /^\/plan-app\.js$/, /^\/favicon\.ico$/, /^\/vihaan\/api\/v1\/simulations$/];
const DAYS = 30;
const SAMPLES = new Set(['corporatesample']);   // made-up figures only: open to anyone, never saved online
const TOOLS = { concentrationcheck: 'Concentration check' };  // adviser tools in public/<tool>/: password page wording only
// Open adviser tools: plain pages in public/<tool>/ built from public market data only (no client figures are stored),
// open to anyone with the link at the user's choice, never indexed. funds1: the fund hindsight check, built in SortMomey/fund-retro.
// funds3: funds2 with the new score (alpha, last 6 months, activeness) and yearly new picks, made from funds2's page code.
const OPEN_TOOLS = new Set(['funds1', 'funds2', 'funds3', 'fundss1', 'fundss2']);

const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
async function fingerprint(password, rec) {   // the same PBKDF2-SHA256 as scripts/set-password.mjs
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(rec.salt), iterations: rec.iterations }, key, 256));
}
async function sign(secret, id) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode('sort.money plan ' + id));
  return hex(mac);
}
function same(a, b) {   // compares two strings without stopping at the first difference
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function cookieOf(request, name) {
  const m = (request.headers.get('Cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([a-f0-9]{64})'));
  return m ? m[1] : '';
}
const PRIVATE = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' };

function notFound() {
  return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Not found | sort.money</title><body style="font:15px/1.5 system-ui,sans-serif;color:#1b2a35;padding:60px 24px;text-align:center">Nothing here.</body>',
    { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', ...PRIVATE } });
}

/* plans in the new design use the name sortmoney (sort.money belongs to someone else); the rest change later */
const NEW_NAME = new Set(['lalitmausaji', 'yashkarwa1', 'drgauravsorted1']);
function passwordPage(id, wrong) {
  const tool = Object.hasOwn(TOOLS, id) ? TOOLS[id] : null;
  const B = NEW_NAME.has(id) ? 'sortmoney' : 'sort.money';
  const words = tool ? { title: tool, h1: tool, p: `This ${B} tool is private. Please enter its password.`, button: 'Open' }
    : { title: 'Your plan', h1: 'Your financial plan', p: `This plan is private. Please enter the password ${B} shared with you.`, button: 'Open my plan' };
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${words.title} | ${B}</title>
<style>*{box-sizing:border-box;border-radius:0}body{margin:0;background:#fff;color:#1b2a35;font:400 15px/1.5 Montserrat,system-ui,-apple-system,'Segoe UI',sans-serif;display:grid;place-items:center;min-height:100vh;padding:24px}
main{width:min(400px,100%)}.mark{font-weight:600;font-size:22px;letter-spacing:-.3px;margin-bottom:36px}.mark span{color:#8629ec}h1{font-size:24px;font-weight:600;margin:0 0 8px}p{color:#6a6477;font-size:14px;margin:0 0 22px}
label{display:block;font-size:12px;color:#6a6477;margin-bottom:7px}input{width:100%;font:inherit;padding:11px 12px;background:#f7f2ff;border:1px solid #b594ea;box-shadow:0 2px 0 #d9c5f5;color:#1b2a35}input:focus{outline:none;border-color:#8629ec;background:#fff}
button{margin-top:16px;width:100%;font:inherit;font-weight:600;font-size:14px;padding:12px;background:#8629ec;color:#fff;border:1px solid #8629ec;box-shadow:0 2px 0 #6417bd;cursor:pointer}button:active{transform:translateY(2px);box-shadow:none}
.err{color:#e8006f;font-size:13px;margin:12px 0 0}</style></head>
<body><main><div class="mark">sort<span>${B === 'sortmoney' ? 'money' : '.money'}</span></div><h1>${words.h1}</h1><p>${words.p}</p>
<form method="post" action="/${id}"><label for="pw">Password</label><input id="pw" name="password" type="password" autocomplete="current-password" required autofocus>
${wrong ? '<p class="err" role="alert">That password didn’t match. Please try again.</p>' : ''}<button type="submit">${words.button}</button></form></main></body></html>`;
  return new Response(html, { status: 401, headers: { 'Content-Type': 'text/html; charset=utf-8', ...PRIVATE } });
}

export async function gate({ request, next, env }) {
  const url = new URL(request.url), path = url.pathname;
  if (PUBLIC.some(r => r.test(path))) return next();
  if (isHome(path)) return home(request, env, next);

  // /yashkarwa, /yashkarwa.txt, /yashkarwa/… all belong to the plan "yashkarwa"
  const id = (path.split('/')[1] || '').replace(/\.(html|txt)$/, '').toLowerCase();
  // /DrGauravsorted → /drgauravsorted: plan addresses are lower case, so a capitalised link still opens the plan
  const first = path.split('/')[1] || '';
  if (first !== first.toLowerCase() && Object.hasOwn(PASSWORDS, id)) return Response.redirect(new URL('/' + first.toLowerCase() + path.slice(first.length + 1) + url.search, url).toString(), 301);
  if (OPEN_TOOLS.has(id)) {
    if (request.method !== 'GET' && request.method !== 'HEAD') return notFound();
    const res = await next(), out = new Response(res.body, res);
    out.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return out;
  }
  if (SAMPLES.has(id)) {
    if (path === '/' + id + '/data' || request.method !== 'GET' && request.method !== 'HEAD') return notFound();
    const res = await next(), out = new Response(res.body, res);
    out.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return out;
  }
  const rec = /^[a-z0-9-]+$/.test(id) && Object.hasOwn(PASSWORDS, id) ? PASSWORDS[id] : null;
  if (!rec) return notFound();

  // the cookie is signed with the password's fingerprint, so changing the password signs everyone out
  const name = 'smp_' + id.replace(/-/g, '_'), token = await sign(rec.hash, id);
  const isPage = path === '/' + id || path === '/' + id + '/';

  if (isPage && request.method === 'POST') {
    const form = await request.formData().catch(() => null);
    const typed = String(form?.get('password') ?? '');
    if (!same(await fingerprint(typed, rec), rec.hash)) return passwordPage(id, true);
    return new Response(null, { status: 303, headers: { Location: '/' + id, 'Set-Cookie': `${name}=${token}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`, ...PRIVATE } });
  }

  if (!same(cookieOf(request, name), token)) return isPage ? passwordPage(id, false) : new Response('Password needed', { status: 401, headers: PRIVATE });

  if (path === '/' + id + '/data') {
    const res = await planData(request, env, id);
    for (const [k, v] of Object.entries(PRIVATE)) res.headers.set(k, v);
    return res;
  }

  const res = await next(), out = new Response(res.body, res);
  for (const [k, v] of Object.entries(PRIVATE)) out.headers.set(k, v);
  return out;
}
