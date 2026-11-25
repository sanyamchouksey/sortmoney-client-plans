"""Vihaan: historic base returns = 25th percentile of rolling 10-year returns (month-end windows).

series.json holds month-end levels: NSE total-return indices (official, niftyindices.com; the Mutual fund comparison
folder's data/tri files from 2006, earlier months fetched from the same NSE endpoint), Nasdaq-100 with 0.7% a year
dividends (0.2% before 2004) and gold, both converted at the US Federal Reserve's USD/INR rate (FRED DEXINUS),
and Bitcoin (Yahoo Finance daily closes). Run:  python3 scripts/vihaan/base-returns.py
Copy the printed values into public/vihaan/assets/data.js (assets[i].base) and server/vihaan/market.mjs (rates).

Active-fund extra: top5.mjs reuses the fund scorecard's own engine (SortMomey/fund-scorecard), bundled with esbuild:
  cd SortMomey/fund-scorecard && ../node_modules/.bin/esbuild <Client Plans>/scripts/vihaan/top5.mjs --bundle \\
     --platform=node --format=esm --alias:@=./src --outfile=/tmp/top5.mjs && node /tmp/top5.mjs public/data/scorecard.json
"""
import json, os
S = json.load(open(os.path.join(os.path.dirname(__file__), 'series.json')))
END = '2026-09'
def pct(x, q):
    x = sorted(x); k = (len(x) - 1) * q; f = int(k)
    return x[f] + (x[min(f + 1, len(x) - 1)] - x[f]) * (k - f)
def base(key, start):
    s = S[key]; ms = [m for m in sorted(s) if start <= m <= END]
    v = [(s[ms[i + 120]] / s[ms[i]]) ** 0.1 - 1 for i in range(len(ms) - 120)]
    return dict(p25=round(pct(v, .25), 4), median=round(pct(v, .5), 4), worst=round(min(v), 4), start=ms[0], periods=len(v))
# Indian indices: one common window from the backend's start. Nasdaq-100 and gold: full records (2006-26 was their boom).
for name, key, start in [('Indian large cap (Nifty 100 TRI)', 'nifty100', '2005-12'), ('Indian mid cap (Midcap 150 TRI)', 'mid150', '2005-12'),
                         ('Indian small cap (Smallcap 250 TRI)', 'small250', '2005-12'), ('Indian flexi cap (Nifty 500 TRI)', 'nifty500', '2005-12'),
                         ('US Nasdaq-100 in INR', 'nasdaq_inr', '1985-12'), ('Gold in INR', 'gold_inr', '2000-08'),
                         ('Nifty 50 TRI (comparison)', 'nifty50', '2005-12')]:
    print(f'{name:38}', base(key, start))
