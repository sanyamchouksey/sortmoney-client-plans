/* sortmoney.co: main picture, page dots, retirement switch, header menu, event counts and the waitlist form. */
import { SORT } from './config.js?v=11';

document.documentElement.classList.add('js');
if (SORT.REGISTERED) document.documentElement.classList.add('reg');

/* 1. Event counts: a name and nothing else (no cookies, no personal data) */
const sent = new Set();
function track(name) {
  if (sent.has(name)) return;
  sent.add(name);
  try { navigator.sendBeacon('/home-event', name); } catch (e) { /* not essential */ }
}

/* 2. Main picture (page 2): starts "Today (in silos)" and sorts itself out once seen; the buttons switch it by hand */
const card = document.getElementById('hero-visual-card');
if (card) {
  const pic = card.querySelector('#pic'), cap = card.querySelector('#piccap'), label = card.querySelector('#hero-status-label');
  const segs = card.querySelectorAll('[data-s]');
  const show = st => {
    pic.classList.toggle('before', st === 'before');
    segs.forEach(b => b.classList.toggle('on', b.dataset.s === st));
    cap.innerHTML = st === 'before'
      ? '<b>Today:</b> 3% idle cash, autopilot EMIs, March tax rush, SIPs never reviewed.'
      : '<b>Maximised:</b> all 5 parts linked together, flowing into your goals.';
    label.textContent = st === 'before' ? 'Today: in silos' : 'Maximised: all 5 connected';
  };
  let touched = false;
  segs.forEach(b => b.addEventListener('click', () => { touched = true; show(b.dataset.s); }));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) show('after');
  else {
    show('before');
    new IntersectionObserver((es, io) => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      setTimeout(() => { if (!touched) show('after'); }, 900);
    }, { threshold: .5 }).observe(pic);
  }
}

/* 3. Page dots on the right (wide screens) */
const dots = document.getElementById('page-dots');
const pages = [...document.querySelectorAll('.screen-page')];
if (dots) {
  dots.innerHTML = pages.map((p, i) => `<a href="#${p.id}" title="${p.dataset.pageLabel}" aria-label="${p.dataset.pageLabel}" data-target="${p.id}"${i === 0 ? ' class="active"' : ''}></a>`).join('');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) dots.querySelectorAll('a').forEach(a => a.classList.toggle('active', a.dataset.target === e.target.id));
    }), { threshold: .45 });
    pages.forEach(p => io.observe(p));
  }
}

/* 4. sort.retirement: "Planning ahead" or "Already retired" */
const retBtns = document.querySelectorAll('[data-ret]');
const RET = {
  ahead: ['₹4.7 crore at 60', 'from ₹25,000 a month started at age 35', 'Every goal, its own plan.'],
  retired: ['₹27 to ₹85 lakh more income', 'from a ₹1 crore corpus lasting 25 years, rising with inflation', 'Income that lasts 25 years.']
};
retBtns.forEach(btn => btn.addEventListener('click', () => {
  const mode = btn.dataset.ret;
  retBtns.forEach(b => b.classList.toggle('on', b === btn));
  document.getElementById('ret-callout-b').textContent = RET[mode][0];
  document.getElementById('ret-callout-s').textContent = RET[mode][1];
  document.getElementById('ret-head').textContent = RET[mode][2];
  // toggleAttribute, not .hidden: the pictures are SVG elements, which have no .hidden property
  for (const id of ['ret-svg-', 'ret-pts-']) {
    document.getElementById(id + 'ahead').toggleAttribute('hidden', mode !== 'ahead');
    document.getElementById(id + 'retired').toggleAttribute('hidden', mode === 'ahead');
  }
}));

/* 5. Header menu: dropdowns open on click (and on hover with a mouse); Menu button on phones */
const hdr = document.getElementById('hdr'), menubtn = document.getElementById('menubtn');
const dds = [...document.querySelectorAll('.dd')];
const closeAll = except => dds.forEach(d => { if (d !== except) d.classList.remove('open'); });
const closeMenu = () => { hdr.classList.remove('open'); menubtn.textContent = 'Menu'; menubtn.setAttribute('aria-expanded', 'false'); };
dds.forEach(d => d.querySelector('.ddbtn').addEventListener('click', e => { e.stopPropagation(); closeAll(d); d.classList.toggle('open'); }));
document.addEventListener('click', e => { if (!e.target.closest('.dd')) closeAll(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeAll(); closeMenu(); } });
menubtn.addEventListener('click', () => { const o = hdr.classList.toggle('open'); menubtn.textContent = o ? 'Close' : 'Menu'; menubtn.setAttribute('aria-expanded', String(o)); });
document.querySelectorAll('#mainnav a[href^="#"]').forEach(a => a.addEventListener('click', () => { closeAll(); closeMenu(); }));

/* 6. Waitlist */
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
    const res = await fetch('/early-list', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, phone: '', mind: form.mind.value }) });
    if (!res.ok) throw new Error(String(res.status));
    ok.hidden = false; form.reset();
    track('early_list_submit');
  } catch (e) {
    err.textContent = 'That did not go through. Please try again in a moment.'; err.hidden = false;
  } finally { btn.disabled = false; }
});
