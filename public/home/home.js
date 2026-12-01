/* sortmoney.co: main picture, header menu, event counts and the waitlist form. No other scripts. */
import { SORT } from './config.js?v=9';

document.documentElement.classList.add('js');
if (SORT.REGISTERED) document.documentElement.classList.add('reg');

/* 1. Event counts: a name and nothing else (no cookies, no personal data) */
const sent = new Set();
function track(name) {
  if (sent.has(name)) return;
  sent.add(name);
  try { navigator.sendBeacon('/home-event', name); } catch (e) { /* not essential */ }
}

/* 2. Main picture: starts "Today (in silos)", switches to "Maximised" once seen; the buttons switch it by hand */
const engine = document.getElementById('engine');
if (engine) {
  const btns = engine.querySelectorAll('[data-mode-btn]'), cap = document.getElementById('classic-cap');
  const CAPS = { before: 'Today: active in silos, not yet maximised', max: 'Maximised: every piece boosting the rest and powering your goals' };
  const set = m => { engine.dataset.mode = m; btns.forEach(b => b.classList.toggle('on', b.dataset.modeBtn === m)); cap.textContent = CAPS[m]; };
  let touched = false;
  btns.forEach(b => b.addEventListener('click', () => { touched = true; set(b.dataset.modeBtn); }));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) set('max');
  else {
    set('before');
    new IntersectionObserver((es, io) => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      setTimeout(() => { if (!touched) set('max'); }, 1800);
    }, { threshold: .4 }).observe(engine);
  }
}

/* 3. Header menu: dropdowns open on click (and on hover with a mouse); Menu button on phones */
const hdr = document.getElementById('hdr'), menubtn = document.getElementById('menubtn');
const dds = [...document.querySelectorAll('.dd')];
const closeAll = except => dds.forEach(d => { if (d !== except) d.classList.remove('open'); });
dds.forEach(d => d.querySelector('.ddbtn').addEventListener('click', e => { e.stopPropagation(); closeAll(d); d.classList.toggle('open'); }));
document.addEventListener('click', e => { if (!e.target.closest('.dd')) closeAll(); });
const closeMenu = () => { hdr.classList.remove('open'); menubtn.textContent = 'Menu'; };
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeAll(); closeMenu(); } });
menubtn.addEventListener('click', () => { hdr.classList.toggle('open'); menubtn.textContent = hdr.classList.contains('open') ? 'Close' : 'Menu'; });
document.querySelectorAll('#mainnav a[href^="#"]').forEach(a => a.addEventListener('click', () => { closeAll(); closeMenu(); }));

/* 4. Waitlist */
const form = document.getElementById('early');
if (form) form.addEventListener('submit', async ev => {
  ev.preventDefault();
  const err = document.getElementById('early-err'), ok = document.getElementById('early-ok');
  const email = form.email.value.trim();
  err.hidden = true; ok.hidden = true;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Please enter a valid email address.'; err.hidden = false; form.email.focus(); return; }
  const btn = form.querySelector('button[type=submit]');
  btn.disabled = true;
  try {
    const res = await fetch('/early-list', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, phone: '', mind: '' }) });
    if (!res.ok) throw new Error(String(res.status));
    ok.hidden = false; form.reset();
    track('early_list_submit');
  } catch (e) {
    err.textContent = 'That did not go through. Please try again in a moment.'; err.hidden = false;
  } finally { btn.disabled = false; }
});

/* 5. sort.retirement: "Planning ahead" or "Already retired" */
const rsec = document.getElementById('retirement');
if (rsec) rsec.querySelectorAll('.rtoggle button').forEach(b => b.addEventListener('click', () => {
  rsec.dataset.rv = b.dataset.rv;
  rsec.querySelectorAll('.rtoggle button').forEach(x => x.classList.toggle('on', x === b));
}));
