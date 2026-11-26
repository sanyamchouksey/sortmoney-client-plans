/* How a goal's asset mix moves from today until its date (the glide path), the same rule the sort.money risk
   assessment uses: equity is capped by the years left (90% with 10+ years, 70% with 7 to 10, 50% with 5 to 7,
   30% with 3 to 5, 10% with 1 to 3), and never goes above the goal's own mix today. Gold shrinks with equity and is
   gone in the last 3 years. Cash stays as set. What leaves equity and gold moves to debt. In the final year
   everything sits in a liquid fund or deposits, so the money is there when it is needed.
   The goal's figures (what it grows to, the monthly amount it needs) still use today's mix throughout. */

import { MIXKEYS } from '@/plan/lists';

export const CAPS = [[1, 0], [3, 0.10], [5, 0.30], [7, 0.50], [10, 0.70], [Infinity, 0.90]];
export const capAt = left => CAPS.find(([lim]) => left < lim)[1];

export function glidePath(mix, years) {
  const tot = MIXKEYS.reduce((a, [k]) => a + (mix[k] || 0), 0) || 100, m = k => (mix[k] || 0) / tot;
  const eq0 = m('equity'), gold0 = m('gold'), cash0 = m('cash'), N = Math.max(1, years), step = N > 20 ? 0.5 : 0.25, pts = [];
  for (let i = 0; ; i++) {
    const at = Math.min(N, i * step), left = N - at;
    let p;
    if (left < 1) p = { eq: 0, gold: 0, debt: 0, liquid: 1 };
    else {
      const eq = Math.min(eq0, capAt(left)), gold = left < 3 ? 0 : eq0 > 0 ? gold0 * eq / eq0 : gold0, liquid = cash0;
      p = { eq, gold, debt: Math.max(0, 1 - eq - gold - liquid), liquid };
    }
    pts.push({ at: +at.toFixed(2), left: +left.toFixed(2), ...p });
    if (at >= N) break;
  }
  return pts;
}
