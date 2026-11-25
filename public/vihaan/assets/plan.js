// Portfolio calculations. Weights in the editor are percentages; rates are decimal fractions.
const assets = DATA.assets;
const sum = values => values.reduce((total, n) => total + n, 0);
const dot = (left, right) => sum(left.map((v, i) => v * right[i]));
const fees = assets.map(asset => sum(asset.funds.map(f => f[1])) / asset.funds.length);
// Three switches, saved in this browser and shared by every page:
//   basis      'sip' (monthly instalments) or 'lump' (one-time): how historic 10-year returns are measured
//   funds      'active' (top 5 active funds: index base + their extra return) or 'index' (index funds: base less their cost)
//   rebalance  false (default: contributions go in at the target mix, holdings then drift) or true (reset each January)
const settingsKey = 'sortmoney.vihaan.settings.v1';
const settings = {basis: 'sip', funds: 'active', rebalance: false};
try {
  const saved = JSON.parse(localStorage.getItem(settingsKey)) || {};
  if (['sip', 'lump'].includes(saved.basis)) settings.basis = saved.basis;
  if (['active', 'index'].includes(saved.funds)) settings.funds = saved.funds;
  if (typeof saved.rebalance === 'boolean') settings.rebalance = saved.rebalance;
} catch {}
function saveSettings() { try { localStorage.setItem(settingsKey, JSON.stringify(settings)); } catch {} }

// Extra return of the top 5 active funds over their benchmark (after their costs), editable in the appendix.
const extrasKey = 'sortmoney.vihaan.extras.v1';
const defaultExtras = assets.map(a => a.active ? a.active.extra : 0);
let extras = defaultExtras.slice();
try {
  const saved = JSON.parse(localStorage.getItem(extrasKey));
  if (Array.isArray(saved) && saved.length === assets.length && saved.every((x, i) => Number.isFinite(x) && x >= -0.05 && x <= 0.1 && (assets[i].active || x === 0))) extras = saved;
} catch {}
function saveExtras() { try { localStorage.setItem(extrasKey, JSON.stringify(extras)); } catch {} }

// Month-end levels, Dec 2005 – Sep 2026. Fixed income grows 7% a year. Bitcoin is left out of the history: it had no
// price before Sep 2014, and its 2015–2025 run (+1,280% in 2017) would dominate the record; its share is spread over the others.
const levels = DATA.monthly.levels, months = levels.length - 1, column = DATA.monthly.column;
const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const monthLabel = i => monthNames[(11 + i) % 12] + ' ' + (2005 + Math.floor((11 + i) / 12));
const levelSeries = col => levels.map((row, i) => col === null ? 1.07 ** (i / 12) : row[col]);
const assetSeries = assets.map((a, j) => j === 7 ? null : levelSeries(column[j]));
const niftySeries = levelSeries(DATA.monthly.benchmarkColumn);
const withCost = (s, fee) => s.map((v, i) => v * (1 - fee / 12) ** i);

// The yearly return over a window from month i to month i+n. value(k, e) = growth of 1 invested at month k by month e.
// Lump sum: one investment at the start. SIP: one instalment at the start of each of the n months, valued at the
// end; the return is the yearly rate that would grow those instalments to the same value (XIRR).
function windowReturn(value, i, n, basis) {
  if (basis === 'lump') return value(i, i + n) ** (12 / n) - 1;
  let worth = 0;
  for (let k = i; k < i + n; k++) worth += value(k, i + n);
  let lo = -0.9, hi = 2;
  for (let step = 0; step < 60; step++) {
    const r = (lo + hi) / 2, m = (1 + r) ** (1 / 12);
    let grown = 0;
    for (let k = i; k < i + n; k++) grown += m ** (i + n - k);
    if (grown < worth) lo = r; else hi = r;
  }
  return (lo + hi) / 2;
}
function rolling(value, years, basis = settings.basis) {
  const n = 12 * years, list = [];
  for (let i = 0; i + n <= months; i++) list.push({value: windowReturn(value, i, n, basis), start: i});
  const sorted = list.map(x => x.value).sort((a, b) => a - b);
  const worst = list.reduce((a, b) => b.value < a.value ? b : a), best = list.reduce((a, b) => b.value > a.value ? b : a);
  const at = q => { const k = (sorted.length - 1) * q, f = Math.floor(k); return sorted[f] + (sorted[Math.min(f + 1, sorted.length - 1)] - sorted[f]) * (k - f); };
  return {worst, best, median: at(.5), p25: at(.25), count: list.length, below: (cut) => list.filter(x => x.value < cut).length / list.length,
    label: x => monthLabel(x.start) + ' to ' + monthLabel(x.start + n)};
}

// Historic base of each asset: the 25th percentile of its index's rolling 10-year returns (before costs), on the
// chosen basis, over one common window for every index. Fixed income and Bitcoin use stated assumptions.
const baseCache = {};
function bases(basis = settings.basis) {
  if (!baseCache[basis]) {
    const of = s => rolling((k, e) => s[e] / s[k], 10, basis);
    baseCache[basis] = {
      assets: assets.map((a, j) => a.base.assumption !== undefined ? {rate: a.base.assumption} : (r => ({rate: r.p25, median: r.median, worst: r.worst.value, periods: r.count}))(of(assetSeries[j]))),
      nifty: (r => ({rate: r.p25, median: r.median, worst: r.worst.value, periods: r.count}))(of(niftySeries))
    };
  }
  return baseCache[basis];
}
const useActive = () => settings.funds === 'active';
// Cost taken off each asset's expected return: none for active classes (their extra is already after costs),
// the index fund's cost when index funds are chosen, the holding's own cost otherwise.
const costs = () => assets.map((a, i) => a.active ? (useActive() ? 0 : a.indexFund.fee) : fees[i]);
// Cost in the historic record: the fund's own cost (active fund or index fund), as the history is the index itself.
const historyFees = () => assets.map((a, i) => !useActive() && a.indexFund ? a.indexFund.fee : fees[i]);
const currentRates = () => bases().assets.map((b, i) => b.rate + (useActive() ? extras[i] : 0));
const benchmarkRates = () => currentRates().map((r, i) => i === 0 ? bases().nifty.rate : r);
const benchmark = [100, 0, 0, 0, 0, 0, 0, 0];

function projection(weights, rate, useReserve) {
  let core = 0;
  let reserve = 0;
  const values = [], mixes = [];
  for (let age = 1; age <= 21; age++) {
    core *= 1 + rate;
    reserve *= 1.07;
    if (age < 21) core += 1; // All balances are in lakh.
    if (useReserve && age >= 18) {
      const transfer = core * (age === 21 ? 0.10 : 0.15);
      core -= transfer;
      reserve += transfer;
    }
    const total = core + reserve;
    values.push(total);
    const share = core / total;
    mixes.push([sum(weights.slice(0, 5)), weights[5], weights[6], weights[7]].map(w => w * share).concat(100 * reserve / total));
  }
  return { values, mixes };
}

// Growth of the mix over the historic record. With rebalancing, the holdings are reset to the target mix each
// January; without, money goes in at the target mix and each holding then grows on its own.
function historyOf(fractions, fee, isBenchmark, rebalance = settings.rebalance) {
  if (isBenchmark) { const s = withCost(niftySeries, DATA.benchmark.fee); return {path: s.map(v => v / s[0]), value: (k, e) => s[e] / s[k]}; }
  const live = fractions.map((w, j) => j === 7 ? 0 : w), total = sum(live), w = live.map(x => x / total);
  const grown = assetSeries.map((s, j) => w[j] ? withCost(s, fee[j]) : null);
  if (!rebalance) {
    const value = (k, e) => sum(w.map((x, j) => x ? x * grown[j][e] / grown[j][k] : 0));
    return {path: levels.map((_, i) => value(0, i)), value};
  }
  const path = [1];
  let hold = null;
  for (let i = 1; i <= months; i++) {
    if (!hold || (i - 1) % 12 === 0) hold = w.map(x => path.at(-1) * x);
    hold = hold.map((h, j) => h ? h * grown[j][i] / grown[j][i - 1] : 0);
    path.push(sum(hold));
  }
  return {path, value: (k, e) => path[e] / path[k]};
}
function drawdown(values) {
  let peak = 0, worst = 0, from = 0, low = 0;
  values.forEach((v, i) => {
    if (v > values[peak]) peak = i;
    if (v / values[peak] - 1 < worst) { worst = v / values[peak] - 1; from = peak; low = i; }
  });
  const back = values.findIndex((v, i) => i > low && v >= values[from]);
  return {worst, from, low, back};
}
function model(weights, isBenchmark = false) {
  const fractions = weights.map(n => n / 100);
  const fee = isBenchmark ? DATA.benchmark.fee : dot(fractions, historyFees());
  const cost = isBenchmark ? DATA.benchmark.fee : dot(fractions, costs());
  const rates = isBenchmark ? benchmarkRates() : currentRates();
  const active = !isBenchmark && useActive() ? dot(fractions, extras) : 0;
  const {path, value} = historyOf(fractions, historyFees(), isBenchmark);
  const five = rolling(value, 5), ten = rolling(value, 10);
  // Gain from rebalancing, measured on the whole record (Jan 2006 to Sep 2026, about the plan's 20 years) on the chosen
  // basis: the return with a January reset less the return with none. Counted only when rebalancing is on. For a SIP it
  // is negative for every plan: new money already goes in at the target mix, and a reset sells what grew most.
  // (A 10-year window flatters it: its weakest stretches, 2010 to 2020, favoured resets; over 20 years drift won.)
  const gain = !isBenchmark && settings.rebalance ? windowReturn(value, 0, months, settings.basis) - windowReturn(historyOf(fractions, historyFees(), false, false).value, 0, months, settings.basis) : 0;
  const rate = isBenchmark ? bases().nifty.rate - DATA.benchmark.fee : dot(fractions, rates) - cost + gain;
  const wealth = Array.from({length: 21}, (_, y) => path[12 * y]).concat(path[months]);
  const annual = wealth.slice(1).map((v, i) => v / wealth[i] - 1);
  const fullYears = annual.slice(0, 20);
  const volatility = Math.sqrt(dot(fractions, DATA.covariance.map(row => dot(row, fractions))));
  const downside = Math.sqrt(sum(fullYears.map(r => Math.min(0, r - 0.07) ** 2)) / 20);
  const average = sum(fullYears) / fullYears.length;
  const realizedVol = Math.sqrt(sum(fullYears.map(r => (r-average)**2)) / (fullYears.length-1));
  const historicalSharpe = realizedVol > 1e-7 ? (average-.07)/realizedVol : null;
  const projected = projection(weights, rate, !isBenchmark);
  return {
    isBenchmark, fractions, fee, cost, gain, active, rates, rate, projected, wealth, path, five, ten, fall: drawdown(path), volatility, realizedVol, historicalSharpe, annual,
    worstYear: Math.min(...fullYears),
    worstYearDate: 2006 + fullYears.indexOf(Math.min(...fullYears)),
    sharpe: volatility > 0 ? (rate - .07) / volatility : null,
    sortino: downside > 1e-10 ? (sum(fullYears) / 20 - .07) / downside : null,
  };
}

function rebalanceTest(weights, rule, contribute, start = 0) {
  const target = weights.map(n => n / 100);
  const fee = dot(target, historyFees());
  let holdings = target.map(() => 0);
  let resets = 0;
  DATA.history.forEach((row, i) => {
    if (i < start) return;
    if (i === start || (contribute && i < 20)) {
      const next = sum(holdings) + 1;
      const gaps = target.map((w, j) => Math.max(0, next * w - holdings[j]));
      const gapTotal = sum(gaps);
      holdings = holdings.map((n, j) => n + (rule === 'inflows' ? gaps[j] / gapTotal : target[j]));
    }
    // Bitcoin is left out of the history, as in the track record: its holding earns the rest of the mix's return.
    const live = target.map((w, j) => j === 7 ? 0 : w), mean = dot(live, row) / sum(live);
    holdings = holdings.map((n, j) => n * (1 + (j === 7 ? mean : row[j]) - fee * (i === 20 ? .75 : 1)));
    const total = sum(holdings);
    const crossed = holdings.some((n, j) => Math.abs(n / total - target[j]) > .05 + 1e-12);
    if (i < 20 && (rule === 'yearly' || (rule === 'band' && crossed))) {
      holdings = target.map(w => w * total);
      resets++;
    }
  });
  return { value: sum(holdings), resets, endMix: holdings.map(n => 100 * n / sum(holdings)) };
}

// Redistribute tenths of a percentage point by largest remainder, preserving a 100% total.
function balanceWeights(base, index, percent, defaults) {
  const targetUnits = 1000 - Math.round(percent * 10);
  let shares = base.map((w, i) => i === index ? 0 : w);
  if (!sum(shares)) shares = defaults.map((w, i) => i === index ? 0 : w);
  if (!sum(shares)) shares = base.map((_, i) => i === index ? 0 : 1);
  const total = sum(shares);
  const parts = shares.map(w => w / total * targetUnits);
  const units = parts.map(Math.floor);
  const rank = parts.map((p, i) => ({i, remainder:p - units[i]}))
    .filter(item => item.i !== index).sort((a,b) => b.remainder - a.remainder);
  const remaining = targetUnits - sum(units);
  for (let k = 0; k < remaining; k++) units[rank[k].i]++;
  units[index] = 1000 - targetUnits;
  return units.map(n => n / 10);
}
