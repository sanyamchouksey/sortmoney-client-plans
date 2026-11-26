/* Goals & investing → under each goal: the glide path, a stacked-area chart of how its mix moves from today until
   the goal date (src/engine/glide.js). The same chart as the risk assessment's results. Labels are page text, so
   they stay readable at any width. */

import { glidePath } from '@/engine/glide';

const pc = v => Math.round(v * 100) + '%';

export function glideChart(g) {
  const N = Math.max(1, g.year - 2026), G = glidePath(g.mix, N), X = at => 1000 * at / N, Y = f => 100 - 100 * f;
  let cum = G.map(() => 0), polys = '';
  for (const k of ['eq', 'gold', 'debt', 'liquid']) {
    const lo = cum.slice(), hi = cum.map((c, i) => c + (G[i][k] || 0));
    if (hi.some((v, i) => v - lo[i] > 0.0005)) {
      const top = G.map((p, i) => `${X(p.at).toFixed(1)},${Y(hi[i]).toFixed(2)}`), bot = G.map((p, i) => `${X(p.at).toFixed(1)},${Y(lo[i]).toFixed(2)}`).reverse();
      polys += `<polygon class="g-${k}" points="${top.concat(bot).join(' ')}"/>`;
    }
    cum = hi;
  }
  const L = [10, 7, 5, 3, 1].filter(l => l < N && N - l > N * 0.05 && l > N * 0.03);
  const lines = `<line x1="0" x2="1000" y1="50" y2="50" class="gl" vector-effect="non-scaling-stroke"/>` + L.map(l => `<line x1="${X(N - l).toFixed(1)}" x2="${X(N - l).toFixed(1)}" y1="0" y2="100" class="gm" vector-effect="non-scaling-stroke"/>`).join('');
  const xl = `<span class="first">${N}</span>` + L.map(l => `<span style="left:${(100 * (N - l) / N).toFixed(2)}%">${l}</span>`).join('') + '<span class="last">0</span>';
  const now = G[0], key = [['eq', 'Equity'], ['gold', 'Gold'], ['debt', 'Debt']].map(([k, n]) => `<span><i class="sw g-${k}"></i>${n} <small>${pc(now[k])} now</small></span>`).join('') +
    `<span><i class="sw g-liquid"></i>Liquid fund or deposits <small>(final year${now.liquid > 0.004 && N > 1 ? '; ' + pc(now.liquid) + ' now' : ''})</small></span>`;
  return `<div class="goalglide"><h3>How the mix changes until ${g.year}</h3>
  <div class="glidewrap" role="img" aria-label="How this goal’s mix moves from equity towards debt and cash until ${g.year}"><div class="gy" aria-hidden="true"><span>100%</span><span>50%</span><span>0%</span></div><div class="gplot"><svg class="glide" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">${polys}${lines}</svg><div class="gx" aria-hidden="true">${xl}</div><div class="gcap" aria-hidden="true"><span>Now</span><span>Years left until the goal</span><span>Goal date</span></div></div></div>
  <div class="glegend">${key}</div>
  <p class="note">Equity steps down as the date comes closer (at most 70% with 7 to 10 years left, 50% with 5 to 7, 30% with 3 to 5, 10% with 1 to 3), and in the final year the money waits in a liquid fund or deposits. Move existing money gradually; new money goes to debt first. The figures above use today’s mix.</p></div>`;
}
