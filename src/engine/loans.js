/* A goal paid partly with a loan (usually a home): the down payment that is saved for, the loan for the rest,
   and its EMI. The EMI starts in the goal's year and runs for the loan's years. While working, it comes out of the
   money that could be invested; after work stops, it is drawn from investments (src/engine/projection.js). */

import { P } from '@/engine/parameters';

export const loanOf = g => ({ on: false, ...P.LOAN, ...(g.loan || {}) });

/* Monthly EMI for a loan of `amount` at `rate` % a year over `years` years (reducing balance, monthly rests). */
export function emiOf(amount, rate, years) {
  const n = Math.round(years * 12), r = rate / 1200;
  if (n <= 0 || amount <= 0) return 0;
  return r ? amount * r * (1 + r) ** n / ((1 + r) ** n - 1) : amount / n;
}

/* The goal's cost in its year, what is saved for (all of it, or the down payment), the loan and its EMI. */
export function goalLoan(g, s) {
  const L = loanOf(g), n = Math.max(0, g.year - 2026), then = g.amount * (1 + (g.inflation ?? s.inflation) / 100) ** n;
  const target = L.on ? then * L.down / 100 : then, amount = then - target;
  return { ...L, then, target, amount, emi: L.on ? emiOf(amount, L.rate, L.years) : 0, from: g.year, to: g.year + Math.round(L.years) - 1 };
}

/* All goal EMIs paid in a calendar year (₹ for the year). */
export function emiInYear(s, year) {
  return (s.goals || []).reduce((a, g) => { if (g.hold) return a; const l = goalLoan(g, s); return a + (l.on && year >= l.from && year <= l.to ? l.emi * 12 : 0); }, 0);
}
