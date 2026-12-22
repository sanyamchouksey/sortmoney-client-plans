/* The maths behind sortmoney.co/calculators. No page code here, so tests/engine.test.mjs can check every figure.
   Money is in ₹, rates are yearly fractions (0.12 = 12%), and SIPs are paid at the start of each month at a monthly
   rate of the yearly rate ÷ 12 (the convention most Indian SIP calculators use). */

/* ---------- SIP ---------- */

/* Value of a monthly SIP (rising stepUp a year) plus a lump sum invested today, after `years` years */
export function sipGrowth({ sip = 0, years = 10, ret = 0.12, stepUp = 0, lump = 0 }) {
  const m = ret / 12, months = Math.round(years * 12);
  let bal = lump, invested = lump, pay = sip;
  const byYear = [];
  for (let k = 0; k < months; k++) {
    if (k > 0 && k % 12 === 0) pay *= 1 + stepUp;
    bal += pay; invested += pay;
    bal *= 1 + m;
    if ((k + 1) % 12 === 0) byYear.push({ year: (k + 1) / 12, invested, value: bal });
  }
  return { invested, value: bal, gain: bal - invested, byYear, lastSip: pay };
}

/* The first-year monthly SIP that reaches `target` (after what the lump sum grows to on its own) */
export function sipNeeded({ target, years = 10, ret = 0.12, stepUp = 0, lump = 0 }) {
  const fromLump = sipGrowth({ sip: 0, years, ret, stepUp, lump }).value;
  const perRupee = sipGrowth({ sip: 1, years, ret, stepUp, lump: 0 }).value;
  return Math.max(0, (target - fromLump) / perRupee);
}

/* ---------- EMI ---------- */

export function emi({ loan, rate, years }) {
  const r = rate / 12, n = Math.round(years * 12);
  const pay = r === 0 ? loan / n : loan * r * (1 + r) ** n / ((1 + r) ** n - 1);
  let bal = loan, yearInt = 0, yearPrin = 0;
  const byYear = [];
  for (let k = 0; k < n; k++) {
    const int = bal * r, prin = pay - int;
    bal -= prin; yearInt += int; yearPrin += prin;
    if ((k + 1) % 12 === 0 || k === n - 1) { byYear.push({ year: Math.ceil((k + 1) / 12), interest: yearInt, principal: yearPrin, balance: Math.max(0, bal) }); yearInt = 0; yearPrin = 0; }
  }
  return { emi: pay, total: pay * n, interest: pay * n - loan, byYear };
}

/* What pays a yearly income for n years, taken at the start of each year and rising with inflation, while the rest earns ret */
export function risingIncome({ firstYear, n, infl, ret }) {
  const q = (1 + infl) / (1 + ret);
  return Math.abs(q - 1) < 1e-12 ? firstYear * n : firstYear * (1 - q ** n) / (1 - q);
}

/* ---------- Retirement ---------- */

/* Corpus needed on the day you retire so that a yearly income, rising with inflation, lasts until lifeAge.
   Income is taken at the start of each year; the corpus earns postRet meanwhile. */
export function retirement({ age = 30, retireAge = 60, lifeAge = 85, expense = 50000, infl = 0.06, preRet = 0.12, postRet = 0.08, saved = 0, stepUp = 0 }) {
  const years = Math.max(0, retireAge - age), n = Math.max(0, lifeAge - retireAge);
  const firstYear = expense * 12 * (1 + infl) ** years;
  const corpus = risingIncome({ firstYear, n, infl, ret: postRet });
  const savedGrows = saved * (1 + preRet / 12) ** (years * 12);
  const gap = Math.max(0, corpus - savedGrows);
  const sip = years > 0 ? sipNeeded({ target: gap, years, ret: preRet, stepUp }) : 0;
  return { years, n, monthlyThen: firstYear / 12, corpus, savedGrows, gap, sip, todayMoney: corpus / (1 + infl) ** years };
}

/* ---------- Term insurance ---------- */

/* Yearly premium for ₹1 crore of cover by age at purchase: healthy non-smoking man, cover to about 60 to 65.
   Same table and small-cover loading as Wealth Check (wealth-check/src/sections/insurance/parameters.js, sources listed
   there, checked 26 Nov 2026). From age 45 the figures are our own extrapolation, so show them only as a rough range. */
export const TERM = {
  perCrore: [[18, 7500], [25, 8500], [30, 11000], [35, 15000], [40, 22000], [45, 32000], [50, 48000], [55, 75000], [60, 120000], [65, 190000]],
  roundTo: 2500000,       // cover is rounded up to the next ₹25 lakh, also the smallest cover most insurers sell
  smallCover: 5000000, smallLoading: 1.3,
  spread: 0.2,            // quotes differ between insurers: shown as 20% either side
  incomeLow: 10, incomeHigh: 15   // the usual rule of thumb: 10 to 15 times yearly income
};

/* Rough yearly premium; null outside the ages in the table */
export function termPremium(age, cover) {
  const t = TERM.perCrore;
  if (!(cover > 0)) return 0;
  if (age < t[0][0] || age > t.at(-1)[0]) return null;
  const k = Math.max(1, t.findIndex(([a]) => a >= age)), [a0, p0] = t[k - 1], [a1, p1] = t[k];
  return (p0 + (p1 - p0) * (age - a0) / (a1 - a0)) * cover / 1e7 * (cover < TERM.smallCover ? TERM.smallLoading : 1);
}

/* Life cover needed today: the family's expenses for `years` years (less income that carries on), loans and goals,
   minus savings and life cover already in place. Goals are taken at today's cost, as if the money set aside for them
   grows as fast as their price. */
export function termCover({ expense = 0, otherIncome = 0, years = 30, loans = 0, goals = 0, saved = 0, existing = 0, infl = 0.06, ret = 0.07 }) {
  const monthly = Math.max(0, expense - otherIncome);
  const living = risingIncome({ firstYear: monthly * 12, n: years, infl, ret });
  const need = living + loans + goals;
  const gap = Math.max(0, need - saved - existing);
  return { monthly, living, need, gap, cover: gap > 0 ? Math.ceil(gap / TERM.roundTo) * TERM.roundTo : 0 };
}

/* ---------- Income tax, resident individual, FY 2026-27 (tax year 2026-27, AY 2027-28) ----------
   Same rules as Wealth Check's tax section (wealth-check/src/sections/taxes/parameters.js, sources listed there):
   Finance Act 2025 slabs, unchanged by Budget 2026; Income-tax Act 2025 in force from 1 April 2026.
   Covers salary and other income at normal rates; capital gains and other special-rate income are not covered. */
export const TAX = {
  year: 'FY 2026-27',
  newSlabs: [[400000, 0], [800000, 0.05], [1200000, 0.10], [1600000, 0.15], [2000000, 0.20], [2400000, 0.25], [Infinity, 0.30]],
  oldSlabs: {
    below60: [[250000, 0], [500000, 0.05], [1000000, 0.20], [Infinity, 0.30]],
    from60: [[300000, 0], [500000, 0.05], [1000000, 0.20], [Infinity, 0.30]],
    from80: [[500000, 0], [1000000, 0.20], [Infinity, 0.30]]
  },
  rebate: { new: { limit: 1200000, max: 60000 }, old: { limit: 500000, max: 12500 } },
  standardDeduction: { new: 75000, old: 50000 },
  surcharge: { new: [[5000000, 0.10], [10000000, 0.15], [20000000, 0.25]], old: [[5000000, 0.10], [10000000, 0.15], [20000000, 0.25], [50000000, 0.37]] },
  cess: 0.04,
  limits: { c80: 150000, nps1b: 50000, hiSelf: 25000, hiSelfSenior: 50000, hiParents: 25000, hiParentsSenior: 50000, homeLoan: 200000 }
};

function slabTax(x, slabs) {
  let tax = 0, low = 0;
  for (const [up, rate] of slabs) { if (x > low) tax += (Math.min(x, up) - low) * rate; low = up; }
  return tax;
}
/* Tax after rebate, before surcharge and cess */
function baseTax(x, regime, age) {
  const t = slabTax(x, regime === 'new' ? TAX.newSlabs : TAX.oldSlabs[age] || TAX.oldSlabs.below60);
  const rb = TAX.rebate[regime];
  if (x <= rb.limit) return Math.max(0, t - rb.max);
  if (regime === 'new') return Math.min(t, x - rb.limit);   // marginal relief just above ₹12 lakh
  return t;
}
const surRate = (x, regime) => { let r = 0; for (const [from, rate] of TAX.surcharge[regime]) if (x > from) r = rate; return r; };
/* Tax plus surcharge, with marginal relief at each surcharge step */
function withSurcharge(x, regime, age) {
  const b = baseTax(x, regime, age), rate = surRate(x, regime);
  let total = b * (1 + rate);
  if (rate > 0) {
    const from = [...TAX.surcharge[regime]].reverse().find(([f]) => x > f)[0];
    const atStep = baseTax(from, regime, age) * (1 + surRate(from, regime));
    total = Math.min(total, atStep + (x - from));
  }
  return total;
}

export function hraExempt({ basic = 0, hra = 0, rent = 0, metro = true }) {
  return Math.max(0, Math.min(hra, rent - 0.10 * basic, (metro ? 0.50 : 0.40) * basic));
}

/* Old-regime deductions, each kept within its limit */
export function oldDeductions({ c80 = 0, nps1b = 0, hiSelf = 0, hiParents = 0, homeLoan = 0, hraEx = 0, age = 'below60', parentsSenior = false }) {
  const L = TAX.limits;
  const parts = {
    c80: Math.min(c80, L.c80), nps1b: Math.min(nps1b, L.nps1b),
    d80: Math.min(hiSelf, age === 'below60' ? L.hiSelf : L.hiSelfSenior) + Math.min(hiParents, parentsSenior ? L.hiParentsSenior : L.hiParents),
    homeLoan: Math.min(homeLoan, L.homeLoan), hra: hraEx
  };
  return { ...parts, total: Object.values(parts).reduce((a, b) => a + b, 0) };
}

export function taxFor({ regime, salary = 0, other = 0, age = 'below60', deductions = 0, salaried = true }) {
  const sd = salaried && salary > 0 ? Math.min(salary, TAX.standardDeduction[regime]) : 0;
  const taxable = Math.max(0, salary - sd + other - (regime === 'old' ? deductions : 0));
  const beforeCess = withSurcharge(taxable, regime, age);
  const cess = beforeCess * TAX.cess;
  return { regime, sd, deductions: regime === 'old' ? deductions : 0, taxable, beforeCess, cess, total: beforeCess + cess };
}

/* Both regimes, which is lower, and the deductions at which the old regime would start to win */
export function compareRegimes(input) {
  const nw = taxFor({ ...input, regime: 'new' }), old = taxFor({ ...input, regime: 'old' });
  let lo = 0, hi = Math.max(0, input.salary + (input.other || 0)), breakEven = null;
  if (taxFor({ ...input, regime: 'old', deductions: hi }).total < nw.total) {
    for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (taxFor({ ...input, regime: 'old', deductions: mid }).total < nw.total) hi = mid; else lo = mid; }
    breakEven = hi;
  }
  return { new: nw, old, better: old.total < nw.total ? 'old' : 'new', saving: Math.abs(old.total - nw.total), breakEven };
}

/* ---------- Formatting ---------- */
export const inr = x => '₹' + Math.round(x).toLocaleString('en-IN');
export function short(x) {
  const a = Math.abs(x), sign = x < 0 ? '−' : '';
  if (a >= 1e7) return `${sign}₹${(a / 1e7).toFixed(a >= 1e9 ? 0 : 2)} crore`;
  if (a >= 1e5) return `${sign}₹${(a / 1e5).toFixed(2)} lakh`;
  return sign + inr(a);
}
