/* POST /policy-request: the form on sortmoney.co/policy-analyzer/ (source SortMomey/insurance). Checks the details and
   the PDFs, then hands them to the mail Worker sortmoney-health-mailer (service binding MAILER, source in the
   sortmoney-health repo), which emails them to sortmoney with the PDFs attached. Nothing is stored here.
   health.sortmoney.co/analyse/ uses the same Worker. */

const MAX_BYTES = 15 * 1024 * 1024, MAX_FILES = 4;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);

function b64(buf) {   // in chunks, so a large PDF does not overflow the call stack
  const bytes = new Uint8Array(buf); let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function policyRequest(request, env) {
  if (request.method !== 'POST') return json({ ok: false, error: 'Use the form on /policy-analyzer/.' }, 405);
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return json({ ok: false, error: 'Not allowed.' }, 403);
  if (Number(request.headers.get('Content-Length')) > MAX_BYTES + 1024 * 1024) return json({ ok: false, error: 'The files add up to more than 15 MB.' }, 413);
  const form = await request.formData().catch(() => null);
  if (!form) return json({ ok: false, error: 'The form could not be read. Please try again.' }, 400);
  if (clean(form.get('website'), 200)) return json({ ok: true, ref: 'SM-' + Date.now().toString(36).toUpperCase() });   // a bot filled the hidden field

  const name = clean(form.get('name'), 120), email = clean(form.get('email'), 160), phone = clean(form.get('phone'), 20);
  if (!name) return json({ ok: false, error: 'Please enter your name.' }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, error: 'Please enter a valid email.' }, 400);
  if (phone.replace(/\D/g, '').length < 10) return json({ ok: false, error: 'Please enter a 10-digit mobile number.' }, 400);
  if (form.get('consent') !== 'yes') return json({ ok: false, error: 'Please tick the box to agree.' }, 400);

  const files = form.getAll('files').filter(x => x && typeof x === 'object' && x.size);
  const later = form.get('later') === 'yes' && !files.length;   // they ticked "I will share my policy later"
  if (!files.length && !later) return json({ ok: false, error: 'Please upload your policy, or tick that you will share it later.' }, 400);
  if (files.length > MAX_FILES) return json({ ok: false, error: `Up to ${MAX_FILES} files, please.` }, 400);
  if (files.reduce((a, x) => a + x.size, 0) > MAX_BYTES) return json({ ok: false, error: 'The files add up to more than 15 MB.' }, 413);
  const attachments = [];
  for (const file of files) {
    const buf = await file.arrayBuffer();
    if (new TextDecoder().decode(new Uint8Array(buf, 0, Math.min(5, buf.byteLength))) !== '%PDF-') return json({ ok: false, error: `${clean(file.name, 80)} is not a PDF.` }, 400);
    const filename = clean(file.name, 100).replace(/[^\w.\- ()]+/g, '_') || 'policy.pdf';
    attachments.push({ filename: /\.pdf$/i.test(filename) ? filename : filename + '.pdf', content: b64(buf), type: 'application/pdf', disposition: 'attachment' });
  }

  if (!env.MAILER) return json({ ok: false, error: 'Uploads are not switched on yet. Please try again later.' }, 503);
  const ref = 'SM-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + crypto.randomUUID().slice(0, 4).toUpperCase();
  const res = await env.MAILER.fetch('https://mailer/send', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ref, name, email, phone, message: later ? 'NO POLICY ATTACHED: they ticked "I will share my policy later", so ask for it. Sent from sortmoney.co/policy-analyzer' : 'Sent from sortmoney.co/policy-analyzer', received: new Date().toISOString(), ip: request.headers.get('CF-Connecting-IP') || '', attachments }) }).catch(() => null);
  if (!res || !res.ok) return json({ ok: false, error: `Your ${later ? 'details' : 'policy'} could not be sent just now. Please try again in a few minutes.` }, 502);
  return json({ ok: true, ref });
}
