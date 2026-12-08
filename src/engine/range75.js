/* The likely range for a monthly SIP across several funds, from what really happened: every rolling SIP period of the
   same length in the index history (src/engine/marketMonthly.js, January 2006 to September 2026), with the funds in
   the same proportions. The range is the middle 75% of those periods' returns (12.5th to 87.5th percentile), moved so
   its middle sits on the realistic return. For each year of the plan the periods are that many years long; past
   18 years there are too few periods, so the 18-year spread is used.
   Each fund follows the index for its kind (large, mid, small, flexi or US); debt, liquid and money market funds are
   steady. All funds take the same months, so diversification counts only as much as it really helped. */

import { MARKET } from '@/engine/marketMonthly';

const N = MARKET.months.length, C = Object.fromEntries(MARKET.cols.map((c, i) => [c, i]));
export const RANGE = { lo: 0.125, hi: 0.875, maxYears: 18, from: MARKET.from, to: MARKET.to };

/* Which index a fund follows, from its kind and name. null: a steady fund (debt, liquid, money market). */
export function indexOf(f) {
  const t = ((f.kind || '') + ' ' + (f.name || '')).toLowerCase();
  if (/liquid|money market|debt|gilt|bond|arbitrage|overnight|duration|corporate|banking & psu/.test(t)) return null;
  if (/small/.test(t)) return [[C.small, 1]];
  if (/large\s*(&|and)\s*mid/.test(t)) return [[C.large, .5], [C.mid, .5]];
  if (/mid/.test(t)) return [[C.mid, 1]];
  if (/nasdaq|qqq|\bus\b|s&p|international|global|overseas|world/.test(t)) return [[C.us, 1]];
  if (/flexi|multi|focused|value|contra|elss|tax saver|dividend/.test(t)) return [[C.flexi, 1]];
  if (/large|bluechip|nifty 50|nifty 100|sensex|top 100/.test(t)) return [[C.large, 1]];
  return [[C.flexi, 1]];
}
export const indexName = ix => !ix ? 'steady (debt)' : ix.length > 1 ? 'Nifty 100 and Midcap 150' : ['Nifty 100', 'Nifty Midcap 150', 'Nifty Smallcap 250', 'Nifty 500', 'Nasdaq-100'][ix[0][0]];

/* The steady yearly return that turns ₹1 a month for `months` into `value`. */
function irr(value, months) { let lo = -0.9, hi = 1.5; for (let i = 0; i < 50; i++) { const r = (lo + hi) / 2, rm = Math.pow(1 + r, 1 / 12) - 1; let v = 0; for (let k = 0; k < months; k++) v = (v + 1) * (1 + rm); v > value ? hi = r : lo = r; } return (lo + hi) / 2 * 100; }

const cache = new Map();
/* funds: [{ share (0–1), ret, kind, name }]. Returns, for years 1..years, the spread of real rolling SIP returns
   around their middle: { dlo, dhi } in % a year, plus the number of periods it rests on. */
export function spread(funds, years, lump = false) {
  const k = JSON.stringify([funds.map(f => [f.share, f.ret, f.kind, f.name]), years, lump]);
  if (cache.has(k)) return cache.get(k);
  const F = funds.filter(f => f.share > 0).map(f => ({ share: f.share, ix: indexOf(f), g: Math.pow(1 + (f.ret || 0) / 100, 1 / 12) }));
  const out = [null];
  for (let y = 1; y <= years; y++) {
    const M = Math.min(y, RANGE.maxYears) * 12, vals = [];
    for (let s = 0; s + M <= N; s++) {
      const v = F.map(f => lump ? f.share : 0);   // a lump sum goes in once at the start; a SIP puts in ₹1 a month
      for (let t = 0; t < M; t++) { const r = MARKET.months[s + t]; for (let i = 0; i < F.length; i++) { const f = F[i]; v[i] = (v[i] + (lump ? 0 : f.share)) * (f.ix ? 1 + f.ix.reduce((a, [j, w]) => a + w * r[j], 0) : f.g); } }
      vals.push(v.reduce((a, b) => a + b, 0));
    }
    vals.sort((a, b) => a - b);
    const ret = x => lump ? (Math.pow(x, 12 / M) - 1) * 100 : irr(x, M);
    const at = q => vals[Math.min(vals.length - 1, Math.floor(q * vals.length))], mid = ret(at(.5));
    out.push({ dlo: ret(at(RANGE.lo)) - mid, dhi: ret(at(RANGE.hi)) - mid, periods: vals.length, years: M / 12 });
  }
  // longer periods never spread wider than shorter ones did, so the band narrows smoothly over time
  for (let y = 2; y < out.length; y++) { out[y].dlo = Math.max(out[y].dlo, out[y - 1].dlo); out[y].dhi = Math.min(out[y].dhi, out[y - 1].dhi); }
  cache.set(k, out); return out;
}

/* What the SIP plan grows to in `years` at a steady yearly return r (%). */
export function grow(plan, years, r) {
  const rm = Math.pow(1 + r / 100, 1 / 12) - 1; let v = plan.lump || 0, sip = plan.monthly;
  for (let t = 0; t < years * 12; t++) { if (t && t % 12 === 0) sip *= 1 + (plan.raise || 0) / 100; v = (v + sip) * (1 + rm); }
  return v;
}
