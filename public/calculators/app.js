/* sortmoney.co/calculators: reads the inputs, shows the results. All maths is in engine.js. */
import { sipGrowth, sipNeeded, emi, retirement, TERM, termCover, termPremium, compareRegimes, hraExempt, oldDeductions, inr, short } from './engine.js?v=2';

const $ = id => document.getElementById(id);
const num = id => { const v = parseFloat($(id).value.replace(/,/g, '')); return Number.isFinite(v) && v >= 0 ? v : 0; };
const pct = id => num(id) / 100;
const fmtPct = x => `${+(x * 100).toFixed(2)}%`;
const bar = parts => `<div class="bar">${parts.map(([v, c, label, ink]) => `<span style="flex:${Math.max(v, 0)} 1 0;background:${c};color:${ink || '#2a1e5c'}">${label}</span>`).join('')}</div>`
  + `<div class="legend">${parts.map(([v, c, label, , name]) => `<span><i style="background:${c}"></i>${name}: ${short(v)}</span>`).join('')}</div>`;
const share = (a, total) => total > 0 ? `${Math.round(a / total * 100)}%` : '';

/* ---------- Tabs (the URL hash picks one: /calculators/#emi) ---------- */
const TABS = ['sip', 'emi', 'retirement', 'term', 'tax'];
function openTab(t) {
  if (!TABS.includes(t)) t = 'sip';
  document.querySelectorAll('[data-tab]').forEach(b => { const on = b.dataset.tab === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
  TABS.forEach(x => { $('panel-' + x).hidden = x !== t; });
}
document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { history.replaceState(null, '', '#' + b.dataset.tab); openTab(b.dataset.tab); }));
addEventListener('hashchange', () => openTab(location.hash.slice(1)));
openTab(location.hash.slice(1));

/* Amounts typed as plain numbers are also shown in words (₹50 lakh) under the box */
function words() { document.querySelectorAll('.amt[data-for]').forEach(el => { const v = num(el.dataset.for); el.textContent = v >= 1e5 ? short(v) : ''; }); }

/* ---------- SIP ---------- */
let sipMode = 'grow';
document.querySelectorAll('[data-sipmode]').forEach(b => b.addEventListener('click', () => {
  sipMode = b.dataset.sipmode;
  document.querySelectorAll('[data-sipmode]').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('#panel-sip [data-only]').forEach(el => { el.hidden = el.dataset.only !== sipMode; });
  renderSip();
}));
document.querySelectorAll('#panel-sip [data-only="need"]').forEach(el => { el.hidden = true; });

function renderSip() {
  const years = Math.max(1, num('sip-years')), ret = pct('sip-ret'), stepUp = pct('sip-step'), lump = num('sip-lump');
  const sip = sipMode === 'grow' ? num('sip-amt') : sipNeeded({ target: num('sip-target'), years, ret, stepUp, lump });
  const g = sipGrowth({ sip, years, ret, stepUp, lump });
  const head = sipMode === 'grow'
    ? `<div class="big"><div><small>You put in</small><b>${short(g.invested)}</b></div><div><small>Growth</small><b>${short(g.gain)}</b></div><div class="hl"><small>Value in ${years} years</small><b>${short(g.value)}</b></div></div>`
    : `<div class="big"><div class="hl"><small>Monthly SIP needed</small><b>${inr(sip)}</b></div><div><small>You put in</small><b>${short(g.invested)}</b></div><div><small>Reaches</small><b>${short(g.value)}</b></div></div>`;
  const say = sipMode === 'grow'
    ? `<p class="say">${inr(sip)} a month${stepUp ? `, raised ${fmtPct(stepUp)} a year (to ${inr(g.lastSip)} in the last year)` : ''}, at ${fmtPct(ret)} a year, grows to <b>${short(g.value)}</b>. Growth is ${share(g.gain, g.value)} of it.</p>`
    : `<p class="say">To reach <b>${short(num('sip-target'))}</b> in ${years} years at ${fmtPct(ret)}, start with <b>${inr(sip)} a month</b>${stepUp ? ` and raise it ${fmtPct(stepUp)} every year` : ''}.</p>`;
  $('sip-res').innerHTML = head + say + bar([[g.invested, '#e4dcf6', share(g.invested, g.value), null, 'Put in'], [g.gain, '#00e29a', share(g.gain, g.value), null, 'Growth']]);

  // combinations: returns × step-up
  const rets = [...new Set([ret - 0.02, ret, ret + 0.02].map(x => Math.max(0, +x.toFixed(4))))], steps = [...new Set([0, 0.05, 0.10, stepUp].map(x => +x.toFixed(4)))].sort((a, b) => a - b);
  $('sip-combo-p').textContent = sipMode === 'grow' ? `What ${inr(sip)} a month grows to in ${years} years, at other returns and step-ups. Your choice is highlighted.` : `Monthly SIP needed for ${short(num('sip-target'))} in ${years} years, at other returns and step-ups. Your choice is highlighted.`;
  $('sip-combo').innerHTML = `<tr><th>Return a year</th>${steps.map(s => `<th>Step-up ${fmtPct(s)}</th>`).join('')}</tr>` + rets.map(r => `<tr><td>${fmtPct(r)}</td>${steps.map(s => {
    const v = sipMode === 'grow' ? short(sipGrowth({ sip, years, ret: r, stepUp: s, lump }).value) : inr(sipNeeded({ target: num('sip-target'), years, ret: r, stepUp: s, lump }));
    return `<td class="${Math.abs(r - ret) < 1e-9 && Math.abs(s - stepUp) < 1e-9 ? 'me' : ''}">${v}</td>`; }).join('')}</tr>`).join('');
}

/* ---------- EMI ---------- */
function renderEmi() {
  const loan = num('emi-loan'), rate = pct('emi-rate'), years = Math.max(1, num('emi-years'));
  const e = emi({ loan, rate, years });
  $('emi-res').innerHTML = `<div class="big"><div class="hl"><small>Monthly EMI</small><b>${inr(e.emi)}</b></div><div><small>Total interest</small><b>${short(e.interest)}</b></div><div><small>Total you pay</small><b>${short(e.total)}</b></div></div>`
    + `<p class="say">Over ${years} years you pay <b>${short(e.interest)}</b> in interest on a ${short(loan)} loan: ${share(e.interest, loan)} of the loan itself.</p>`
    + bar([[loan, '#e4dcf6', share(loan, e.total), null, 'Loan'], [e.interest, '#ff2782', share(e.interest, e.total), null, 'Interest']]);
  const tenures = [...new Set([10, 15, 20, 25, 30, years])].filter(t => t <= 30).sort((a, b) => a - b);
  const rates = [...new Set([rate - 0.01, rate - 0.005, rate, rate + 0.005, rate + 0.01].map(x => Math.max(0, +x.toFixed(4))))];
  $('emi-combo').innerHTML = `<tr><th>Rate</th>${tenures.map(t => `<th>${t} yrs</th>`).join('')}</tr>` + rates.map(r => `<tr><td>${fmtPct(r)}</td>${tenures.map(t => `<td class="${Math.abs(r - rate) < 1e-9 && t === years ? 'me' : ''}">${inr(emi({ loan, rate: r, years: t }).emi)}</td>`).join('')}</tr>`).join('')
    + `<tr><td>Interest at ${fmtPct(rate)}</td>${tenures.map(t => `<td>${short(emi({ loan, rate, years: t }).interest)}</td>`).join('')}</tr>`;
  $('emi-years-t').innerHTML = `<tr><th>Year</th><th>Interest</th><th>Loan repaid</th><th>Still owed</th></tr>` + e.byYear.map(y => `<tr><td>${y.year}</td><td>${inr(y.interest)}</td><td>${inr(y.principal)}</td><td>${inr(y.balance)}</td></tr>`).join('');
}

/* ---------- Retirement ---------- */
function retInput(over = {}) {
  return { age: num('r-age'), retireAge: num('r-retire'), lifeAge: num('r-life'), expense: num('r-exp'), infl: pct('r-infl'),
    preRet: pct('r-pre'), postRet: pct('r-post'), saved: num('r-saved'), stepUp: pct('r-step'), ...over };
}
function renderRet() {
  const i = retInput();
  if (i.retireAge <= i.age || i.lifeAge <= i.retireAge) { $('r-res').innerHTML = '<p class="say">Please check the ages: retire after today, and plan income beyond the retirement age.</p>'; $('r-combo').innerHTML = ''; return; }
  const r = retirement(i);
  $('r-res').innerHTML = `<div class="big"><div><small>Monthly expenses at ${i.retireAge}</small><b>${inr(r.monthlyThen)}</b></div><div><small>Corpus needed at ${i.retireAge}</small><b>${short(r.corpus)}</b></div><div class="hl"><small>Monthly SIP from now</small><b>${inr(r.sip)}</b></div></div>`
    + `<p class="say">${inr(i.expense)} a month today will cost about <b>${inr(r.monthlyThen)}</b> a month at ${i.retireAge}. To pay that until ${i.lifeAge}, you need <b>${short(r.corpus)}</b> (${short(r.todayMoney)} in today's money). What you have saved grows to ${short(r.savedGrows)}; a SIP of <b>${inr(r.sip)} a month</b>${i.stepUp ? `, raised ${fmtPct(i.stepUp)} a year,` : ''} covers the rest.</p>`
    + bar([[Math.min(r.savedGrows, r.corpus), '#cdeef5', share(Math.min(r.savedGrows, r.corpus), r.corpus), null, 'From savings'], [r.gap, '#00b2d4', share(r.gap, r.corpus), null, 'From the SIP']]);
  const ages = [...new Set([55, 58, 60, 62, 65, i.retireAge])].filter(a => a > i.age && a < i.lifeAge).sort((a, b) => a - b);
  const rets = [...new Set([i.preRet - 0.02, i.preRet, i.preRet + 0.02].map(x => Math.max(0, +x.toFixed(4))))];
  $('r-combo').innerHTML = `<tr><th>Return until retiring</th>${ages.map(a => `<th>Retire at ${a}</th>`).join('')}</tr>` + rets.map(p => `<tr><td>${fmtPct(p)}</td>${ages.map(a => `<td class="${a === i.retireAge && Math.abs(p - i.preRet) < 1e-9 ? 'me' : ''}">${inr(retirement(retInput({ retireAge: a, preRet: p })).sip)}</td>`).join('')}</tr>`).join('')
    + `<tr><td>Corpus needed</td>${ages.map(a => `<td>${short(retirement(retInput({ retireAge: a })).corpus)}</td>`).join('')}</tr>`;
}

/* ---------- Term insurance ---------- */
function termInput(over = {}) {
  return { expense: num('c-exp'), otherIncome: num('c-other'), years: Math.max(1, num('c-years')), loans: num('c-loans'), goals: num('c-goals'),
    saved: num('c-saved'), existing: num('c-have'), infl: pct('c-infl'), ret: pct('c-ret'), ...over };
}
/* Quotes vary, so the premium is always shown as a range, to the nearest ₹500 */
function premiumRange(age, cover) {
  const p = termPremium(age, cover), r = x => inr(Math.round(x / 500) * 500);
  return p === null ? 'Ask for quotes' : p === 0 ? 'None' : `${r(p * (1 - TERM.spread))} to ${r(p * (1 + TERM.spread))}`;
}
function renderTerm() {
  const age = num('c-age'), until = num('c-until'), income = num('c-income'), i = termInput();
  if (age < 18 || until <= age) { $('c-res').innerHTML = '<p class="say">Please check the ages: you should be 18 or older, and stop working after today.</p>'; $('c-sum').innerHTML = $('c-combo').innerHTML = ''; return; }
  const c = termCover(i), term = until - age, total = c.cover + i.existing;
  const low = income * TERM.incomeLow, high = income * TERM.incomeHigh;
  const check = income <= 0 || c.cover === 0 ? '' : `<p class="say small">A quick check: 10 to 15 times your yearly income is ${short(low)} to ${short(high)}. With this cover you would have ${short(total)} in all, ${total < low ? 'below that range, as your family needs less or already has more' : total > high ? 'above that range; insurers limit cover by income, so you may be offered less' : 'within that range'}.</p>`;
  const say = c.cover > 0
    ? `If you were not there, your family would need <b>${short(c.need)}</b> today: ${inr(c.monthly)} a month for ${i.years} years, rising ${fmtPct(i.infl)} a year${i.loans + i.goals > 0 ? `, plus ${short(i.loans + i.goals)} for loans and goals` : ''}. After what is already there, the gap is ${short(c.gap)}, so <b>${short(c.cover)}</b> of cover until you are ${until} would fill it.`
    : `Your savings and existing cover (<b>${short(i.saved + i.existing)}</b>) already meet what your family would need (<b>${short(c.need)}</b>), so these figures show no need for extra cover.`;
  $('c-res').innerHTML = `<div class="big"><div class="hl"><small>Extra cover needed</small><b>${c.cover > 0 ? short(c.cover) : 'None'}</b></div>${c.cover > 0 ? `<div><small>Keep it for</small><b>${term} years</b></div><div><small>Rough yearly premium</small><b>${premiumRange(age, c.cover)}</b></div>` : ''}</div>`
    + `<p class="say">${say}</p>`
    + (c.need > 0 ? bar([[c.living, '#00e29a', share(c.living, c.need), null, 'Living expenses'], [i.loans, '#ff2782', share(i.loans, c.need), null, 'Loans'], [i.goals, '#ff9e1b', share(i.goals, c.need), null, 'Goals']].filter(p => p[0] > 0)) : '')
    + check;
  const row = (name, v, strong) => `<tr${strong ? ' style="font-weight:700"' : ''}><td>${name}</td><td>${v}</td></tr>`;
  $('c-sum').innerHTML = row(`Living expenses for ${i.years} years`, short(c.living)) + row('Loans', short(i.loans)) + row('Goals', short(i.goals)) + row('Your family would need', short(c.need), true)
    + row('Less savings and investments', short(-i.saved)) + row('Less life cover you have', short(-i.existing)) + row('Gap', short(c.gap), true)
    + `<tr><td>Extra cover, rounded up</td><td class="me">${c.cover > 0 ? short(c.cover) : 'None'}</td></tr>`;

  // combinations: monthly expenses × years
  const yrs = [...new Set([20, 25, 30, 40, i.years])].sort((a, b) => a - b);
  const exps = [...new Set([0.75, 1, 1.25].map(k => i.expense * k))];
  const cell = (e, y) => termCover(termInput({ expense: e, years: y })).cover;
  $('c-combo').innerHTML = `<tr><th>Monthly expenses</th>${yrs.map(y => `<th>${y} yrs</th>`).join('')}</tr>` + exps.map(e => `<tr><td>${inr(e)}</td>${yrs.map(y => `<td class="${e === i.expense && y === i.years ? 'me' : ''}">${cell(e, y) > 0 ? short(cell(e, y)) : 'None'}</td>`).join('')}</tr>`).join('');
}

/* ---------- Income tax ---------- */
function taxInput() {
  const age = $('t-age').value;
  const hraEx = hraExempt({ basic: num('t-basic'), hra: num('t-hra'), rent: num('t-rent'), metro: $('t-metro').value === 'yes' });
  const d = oldDeductions({ c80: num('t-80c'), nps1b: num('t-nps'), hiSelf: num('t-hi'), hiParents: num('t-hip'), parentsSenior: num('t-hip') > 25000, homeLoan: num('t-home'), hraEx, age });
  return { salary: num('t-salary'), other: num('t-other'), age, deductions: d.total, d };
}
function renderTax() {
  const inp = taxInput(), c = compareRegimes(inp);
  const card = (t, name) => `<div class="${c.better === t.regime ? 'win' : ''}"><h3>${name}${c.better === t.regime ? '<em>Pays less</em>' : ''}</h3><b>${inr(t.total)}</b><span>${inr(t.total / 12)} a month</span>
    <dl><dt>Standard deduction</dt><dd>${inr(t.sd)}</dd>${t.regime === 'old' ? `<dt>Other deductions</dt><dd>${inr(t.deductions)}</dd>` : ''}<dt>Taxable income</dt><dd>${inr(t.taxable)}</dd><dt>Tax (after rebate, surcharge)</dt><dd>${inr(t.beforeCess)}</dd><dt>Cess 4%</dt><dd>${inr(t.cess)}</dd></dl></div>`;
  const income = inp.salary + inp.other;
  const be = c.breakEven === null ? 'At this income the old regime cannot beat the new one.' : `The old regime pays less only when your deductions add up to more than <b>${inr(c.breakEven)}</b>; yours are ${inr(inp.deductions)}.`;
  $('t-res').innerHTML = `<div class="vs">${card(c.new, 'New regime')}${card(c.old, 'Old regime')}</div>`
    + `<p class="say">${c.saving < 1 ? 'Both regimes come to the same tax.' : `The <b>${c.better} regime saves ${inr(c.saving)}</b> a year (${inr(c.saving / 12)} a month).`} ${be}</p>`
    + `<p class="say small">Tax is ${income > 0 ? (Math.min(c.new.total, c.old.total) / income * 100).toFixed(1) : 0}% of your income in the better regime. Old-regime deductions counted: 80C ${inr(inp.d.c80)}, 80D ${inr(inp.d.d80)}, NPS ${inr(inp.d.nps1b)}, home loan ${inr(inp.d.homeLoan)}, HRA ${inr(inp.d.hra)}.</p>`;
  const sals = [...new Set([800000, 1200000, 1500000, 2000000, 2500000, 3000000, 5000000, inp.salary])].sort((a, b) => a - b);
  $('t-combo').innerHTML = `<tr><th>Salary</th><th>New regime</th><th>Old regime</th><th>Better</th></tr>` + sals.map(s => {
    const x = compareRegimes({ ...inp, salary: s }), me = s === inp.salary ? ' style="font-weight:700"' : '';
    return `<tr${me}><td>${short(s)}${s === inp.salary ? ' (you)' : ''}</td><td class="${x.better === 'new' ? 'me' : ''}">${inr(x.new.total)}</td><td class="${x.better === 'old' ? 'me' : ''}">${inr(x.old.total)}</td><td>${x.saving < 1 ? 'Same' : `${x.better === 'new' ? 'New' : 'Old'} by ${inr(x.saving)}`}</td></tr>`; }).join('');
}

/* ---------- Menu ---------- */
const hdr = $('hdr'), menubtn = $('menubtn'), dds = [...document.querySelectorAll('.dd')];
const setDd = (d, open) => { d.classList.toggle('open', open); d.querySelector('.ddbtn').setAttribute('aria-expanded', String(open)); };
const setMenu = open => { hdr.classList.toggle('open', open); menubtn.textContent = open ? 'Close' : 'Menu'; menubtn.setAttribute('aria-expanded', String(open)); };
const closeAll = () => dds.forEach(d => setDd(d, false));
dds.forEach(d => d.querySelector('.ddbtn').addEventListener('click', () => { const open = !d.classList.contains('open'); closeAll(); setDd(d, open); }));
menubtn.addEventListener('click', () => setMenu(!hdr.classList.contains('open')));
document.addEventListener('click', e => { if (!e.target.closest('.dd')) closeAll(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeAll(); setMenu(false); } });
document.querySelectorAll('.ddpanel a[href^="#"]').forEach(a => a.addEventListener('click', () => { closeAll(); setMenu(false); document.querySelector('.tabs').scrollIntoView(); }));

/* ---------- Commas in ₹ amounts, as they are typed (15,00,000) ---------- */
const digits = t => t.replace(/\D/g, '');
document.querySelectorAll('[data-money]').forEach(el => {
  el.addEventListener('beforeinput', e => {   // deleting next to a comma removes the digit beyond it
    const at = el.selectionStart;
    if (at !== el.selectionEnd) return;
    if (e.inputType === 'deleteContentBackward' && el.value[at - 1] === ',') el.setSelectionRange(at - 1, at - 1);
    if (e.inputType === 'deleteContentForward' && el.value[at] === ',') el.setSelectionRange(at + 1, at + 1);
  });
  el.addEventListener('input', e => {
    const after = digits(el.value.slice(el.selectionEnd)).length;   // digits to the right of the cursor stay to its right
    const d = digits(e.inputType === 'insertFromPaste' ? el.value.replace(/\.\d*/, '') : el.value).slice(0, 13);
    el.value = d === '' ? '' : Number(d).toLocaleString('en-IN');
    let at = el.value.length;
    for (let left = after; left > 0 && at > 0; at--) if (el.value[at - 1] !== ',') left--;
    if (document.activeElement === el) el.setSelectionRange(at, at);
  });
  el.addEventListener('blur', () => { if (el.value === '') el.value = '0'; });
});

/* ---------- Wire up ---------- */
const renderAll = () => { words(); renderSip(); renderEmi(); renderRet(); renderTerm(); renderTax(); };
document.querySelectorAll('input,select').forEach(el => el.addEventListener('input', renderAll));
renderAll();
