/* sortmoney.co: registration switch, scroll-in pictures, event counts and the early-list form. No other scripts. */
import { SORT } from './config.js';

const root = document.documentElement;
root.classList.add('js');

/* 1. Registration switch (config.js). Without JavaScript the page shows the unregistered copy. */
if (SORT.REGISTERED) {
  root.classList.add('reg');
  for (const el of document.querySelectorAll('[data-fill]')) el.textContent = SORT[el.dataset.fill] || '';
  const talk = document.getElementById('talk');
  if (talk && SORT.CONTACT_URL) talk.href = SORT.CONTACT_URL;
}

/* 2. Event counts: a name and nothing else (no cookies, no personal data), counted per day in our own database */
const sent = new Set();
function track(name) {
  if (sent.has(name)) return;           // once per visit is enough
  sent.add(name);
  try { navigator.sendBeacon('/home-event', name); } catch (e) { /* not essential */ }
}
for (const d of document.querySelectorAll('details[data-track]')) d.addEventListener('toggle', () => { if (d.open) track(d.dataset.track); });
for (const a of document.querySelectorAll('a[data-track]')) a.addEventListener('click', () => track(a.dataset.track));

/* 3. Pictures play once when they come into view (or when their expander opens) */
const pics = document.querySelectorAll('svg.ill');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting && e.boundingClientRect.width > 0) { e.target.classList.add('play'); io.unobserve(e.target); }
  }, { threshold: 0.35 });
  pics.forEach(p => io.observe(p));
} else pics.forEach(p => p.classList.add('play'));

/* 4. The main picture: starts as the pile, comes together once when it scrolls into view; Before / With a plan replay it */
const pic = document.getElementById('pic'), piccap = document.getElementById('piccap'), segs = document.querySelectorAll('.toppic [data-s]');
if (pic) {
  const CAPS = { before: '<b>Each piece on its own, all over the place.</b> Spending leaks, tax bills fly about, cover is too small, the loan weighs you down and investments stay small. Your goals get what is left.',
               after: '<b>Everything works together for your goals.</b> Spending trimmed, loans lighter, tax lower, cover the right size, investing maximised. Each choice is checked against the others, and more of your money flows into what matters.' };
  const show = st => { pic.classList.toggle('before', st === 'before'); segs.forEach(b => b.classList.toggle('on', b.dataset.s === st)); piccap.innerHTML = CAPS[st]; };
  let touched = false;
  segs.forEach(b => b.addEventListener('click', () => { touched = true; show(b.dataset.s); }));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) show('after');
  else {
    show('before');
    new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { setTimeout(() => { if (!touched) show('after'); }, 700); io.disconnect(); } }, { threshold: .5 }).observe(pic);
  }
}

/* 5. Early list */
const form = document.getElementById('early');
if (form) form.addEventListener('submit', async ev => {
  ev.preventDefault();
  const err = document.getElementById('early-err'), ok = document.getElementById('early-ok');
  const email = form.email.value.trim(), phone = form.phone.value.trim();
  err.hidden = true;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Please enter an email address we can reach you on.'; err.hidden = false; form.email.focus(); return; }
  if (phone && !/^[+\d][\d\s-]{7,15}$/.test(phone)) { err.textContent = 'Please check the phone number, or leave it empty.'; err.hidden = false; form.phone.focus(); return; }
  const btn = form.querySelector('button[type=submit]');
  btn.disabled = true;
  try {
    const res = await fetch('/early-list', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, phone, mind: form.mind.value }) });
    if (!res.ok) throw new Error(String(res.status));
    form.hidden = true; ok.hidden = false;
    track('early_list_submit');
  } catch (e) {
    err.textContent = 'That did not go through. Please try again in a moment.'; err.hidden = false;
  } finally { btn.disabled = false; }
});
