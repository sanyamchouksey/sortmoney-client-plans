/* Writes src/engine/marketMonthly.js: monthly total returns (in rupees) of the indices the 75% range is built from,
   taken from the month-end levels in public/vihaan/assets/data.js (December 2005 – September 2026).
   Run again after that file's monthly levels are refreshed:   node scripts/market-monthly.mjs */
import fs from 'node:fs';
import path from 'node:path';
const root = path.join(import.meta.dirname, '..');
const DATA = new Function(fs.readFileSync(path.join(root, 'public/vihaan/assets/data.js'), 'utf8') + ';return DATA')();
const m = DATA.monthly, L = m.levels;
// columns in data.js: 0 Nifty 50, 1 Midcap 150, 2 Smallcap 250, 3 Nifty 500, 4 Nasdaq-100 INR, 5 gold, 6 Bitcoin, 7 Nifty 100
const COLS = { large: 7, mid: 1, small: 2, flexi: 3, us: 4 };
const R = [];
for (let t = 1; t < L.length; t++) R.push(Object.values(COLS).map(c => +(L[t][c] / L[t - 1][c] - 1).toFixed(6)));
const [y0, m0] = m.start.split('-').map(Number), first = new Date(Date.UTC(y0, m0, 1)).toISOString().slice(0, 7);
fs.writeFileSync(path.join(root, 'src/engine/marketMonthly.js'), `/* Monthly total returns in rupees, ${first} to ${m.end}, made by scripts/market-monthly.mjs from the month-end levels
   in public/vihaan/assets/data.js. Columns: large = Nifty 100 TRI, mid = Nifty Midcap 150 TRI, small = Nifty Smallcap 250 TRI,
   flexi = Nifty 500 TRI, us = Nasdaq-100 in rupees. Market data only, no client figures. */
export const MARKET = { from: '${first}', to: '${m.end}', cols: ${JSON.stringify(Object.keys(COLS))}, months: ${JSON.stringify(R)} };
`);
console.log('wrote', R.length, 'months', first, 'to', m.end);
