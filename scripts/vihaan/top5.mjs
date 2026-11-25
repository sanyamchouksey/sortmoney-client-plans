import fs from 'node:fs';
import E from '@/engine';
const json = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const DATA = E.inflate(json); E.derive(DATA.rows);
const IDX = E.index(DATA.rows, E.P.horizons);
const settings = E.presetSettings();
const eff = E.effectiveAll(E.METRICS, settings);
const out = {};
for (const h of [10, 5]) {
  const scores = E.score(IDX.byHorizon[h], E.METRICS, eff, settings.minPeers);
  for (const c of ['Large Cap', 'Mid Cap', 'Small Cap', 'Flexi Cap']) {
    const view = E.categoryView(IDX.byHorizon[h], scores, c, h, E.METRICS), t = E.topVsBenchmark(view);
    const g = E.mainGroup(view), all = g.pool.filter(r => typeof r.cagr === 'number' && typeof r.benchmark_cagr === 'number').map(r => r.cagr - r.benchmark_cagr).sort((a, b) => a - b);
    out[c + ' ' + h] = { n: t.n, excess: t.excess, reference: t.reference, beat: t.beat, start: t.funds[0].actual_start, end: t.funds[0].actual_end,
      funds: t.funds.map(r => r.scheme_name), pool: all.length, median: all[Math.floor(all.length / 2)], mean: all.reduce((s, x) => s + x, 0) / all.length };
  }
}
console.log(JSON.stringify({ preset: settings.preset, minPeers: settings.minPeers, asOf: DATA.summary?.weekly_cutoff, out }, null, 1));
