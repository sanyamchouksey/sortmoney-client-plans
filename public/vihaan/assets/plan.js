// Portfolio calculations. Weights in the editor are percentages; rates are decimal fractions.
const assets = DATA.assets;
const sum = values => values.reduce((total, n) => total + n, 0);
const dot = (left, right) => sum(left.map((v, i) => v * right[i]));
const fees = assets.map(asset => sum(asset.funds.map(f => f[1])) / asset.funds.length);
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

function model(weights, isBenchmark = false) {
  const fractions = weights.map(n => n / 100);
  const fee = isBenchmark ? 0.0019 : dot(fractions, fees);
  const rate = dot(fractions, assets.map(a => a.rate)) - fee;
  const annual = DATA.history.map((row, i) => dot(fractions, row) - fee * (i === 20 ? 0.75 : 1));
  const wealth = [1];
  for (const r of annual) wealth.push(wealth.at(-1) * (1 + r));
  const decades = Array.from({length: 11}, (_, i) => (wealth[i + 10] / wealth[i]) ** 0.1 - 1);
  const worst = Math.min(...decades);
  const start = 2006 + decades.indexOf(worst);
  const fullYears = annual.slice(0, 20);
  const volatility = Math.sqrt(dot(fractions, DATA.covariance.map(row => dot(row, fractions))));
  const downside = Math.sqrt(sum(fullYears.map(r => Math.min(0, r - 0.07) ** 2)) / 20);
  const average = sum(fullYears) / fullYears.length;
  const realizedVol = Math.sqrt(sum(fullYears.map(r => (r-average)**2)) / (fullYears.length-1));
  const historicalSharpe = realizedVol > 1e-7 ? (average-.07)/realizedVol : null;
  const projected = projection(weights, rate, !isBenchmark);
  return {
    fee, rate, projected, wealth, volatility, realizedVol, historicalSharpe, worst, start, annual, decades,
    historic: wealth.at(-1) ** (1 / 20.75) - 1,
    worstYear: Math.min(...fullYears),
    worstYearDate: 2006 + fullYears.indexOf(Math.min(...fullYears)),
    sharpe: volatility > 0 ? (rate - .07) / volatility : null,
    sortino: downside > 1e-10 ? (sum(fullYears) / 20 - .07) / downside : null,
  };
}

function rebalanceTest(weights, rule, contribute, start = 0) {
  const target = weights.map(n => n / 100);
  const fee = dot(target, fees);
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
    holdings = holdings.map((n, j) => n * (1 + row[j] - fee * (i === 20 ? .75 : 1)));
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
