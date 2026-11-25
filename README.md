# sort.money client plans (Next.js)

This is the Next.js version of `sort-money-plan-karwa (Montserrat).html`, set up like the risk profile (risk.sortmoney.co).
The calculations, screens, dialogs and styles are copied over unchanged, one file per job. The original HTML file is kept in
this folder for reference. One project holds every client's plan: each client has a file of starting figures, and each
plan has its own address (Yash & Rashmi Karwa: `/yashkarwa`).

**Online at sortmoney.co**, each plan behind its own password: Yash & Rashmi Karwa's is **sortmoney.co/yashkarwa**.
A plan can also still go to a client as a single HTML file (Appendix → Records & exports → **Download this HTML**).

## Run it
```
npm install
npm run dev      # http://localhost:3001, for working on it (the list of plans; Karwa is at /yashkarwa)
npm run build    # builds the site as static files into out/
npm run preview  # serves out/ at http://localhost:3002 to check the build
```

## What changed from the original HTML
- **The monthly cashflow routine** (Cashflow → This month's transfers, and How this works). Income lands in the
  **Salary account**, and **monthly investing is paid straight from Salary**. Two transfers go out each month:
  the monthly spending to **account 1, Basic spends**, and the pots to **account 2, Yearly spends**.
  Tax, work costs and the working buffer stay in Salary. (Before: everything went to Spend-it, with the yearly money in an
  arbitrage fund inside it, and investing went through a separate Invest-it account.) The amounts are the same as before;
  only where the money goes has changed. Imported records may use the new account names; the old ones are still accepted.
- **Online saving.** On sortmoney.co, every change on a plan is saved to its online copy a moment after the edit
  (`src/ui/state/sync.js` → `/<client>/data` → `server/plans.js`, behind the same password), so the plan is the same on
  every device. The sidebar shows "Saved online · <time>". The copy lives in Cloudflare D1, database
  `sortmoney-client-plans` (binding `PLANS` in `wrangler.toml`); an older version is kept in `plan_history` before each
  editing session, and D1's Time Travel can restore any point in the last 30 days. If two devices edit at once, the
  later one is shown the newer version and asked to redo its last change. Each browser also keeps its own copy, so the
  page works offline. The downloaded HTML file and a local preview save on that device only.
- **Cashflow → Money flow tab.** A flow chart of the month: Income → Salary → account 1, account 2, monthly investing and
  what stays in Salary, each split further. Account 2 pays **three liquid mutual funds** by SIP (Travel, Shopping, and
  Gadgets & home upkeep), and each fund is redeemed back into account 2 when a bill is due; the other pots stay in account 2.
  Which fund each pot is kept in is a drop-down in "How account 2 is divided" (the pot's `fund` in the client JSON;
  the fund names are `LIQUID` in `src/plan/lists.js`). The tab also has the month step by step and This month's transfers.
  Colours follow the accounts everywhere: Salary purple, 1 Basic spends green, 2 Yearly spends blue, investing orange.
- **Every client in one project**: starting figures in `src/clients/<client>.json`, one page per client.
- **The logo** is the sort.money pebble logo from risk.sortmoney.co (drawn as shapes, with the same motion), and
  **Montserrat is built in**, so plans look right offline and in downloaded copies.
- **Download this HTML** builds a single file that works on its own (styles, page code and the figures as they are now).
- **Calculation notes** now show the returns used for each part of a mix (equity 12%, debt 7%, gold 8%, cash 4%).
  The original printed `'+RET.equity+'` there by mistake.
- Pieces of the original that nothing on the page could open any more (old dialogs for pot settings, insurer suggestions,
  funds and "Your income & plan", replaced by editing in place) were left out. Everything you could do in the original
  page still works.

## How Goals & investing works
- **Savings you can allocate** = accounts and investments (not property or deposits paid) less the emergency money,
  which is set aside first. Everyday float, retirement and each goal take from what is left.
- **Monthly investing**: the page shows what income allows (income after tax, less spending and work costs); you enter
  what you will invest; then you enter how much of it goes to retirement and to each goal. What is not given a job is
  shown as "left for other goals", and over-allocating is flagged.
- **A goal on loan** (a home): say yes to "Take a loan for part of it?", then the down payment %, loan rate and years.
  The goal's savings only need to cover the down payment; the EMI is shown, comes out of what can be invested from the
  goal's year, and is drawn from investments if it runs past the age you stop working.

## "I want to change…": where to look

| To change… | Open |
|---|---|
| A client's figures (income, spending plan, savings, loans, cover, goals…) or their workbook / statement-folder links | `src/clients/<client>.json` (`links` at the end) |
| **Add a client** | `src/clients/index.js` (the steps are at the top) |
| The calculator suite, Monthly Spending Agent or policy-wording links | `src/config/settings.js` |
| Logo shapes or colours, favicon | `src/config/brand.js` (master files in the Sort.style folder, `logo/`) |
| How the logo is drawn / its animation | `src/ui/layout/logo.js` / `src/styles/26-pebble-logo.css` |
| Returns per asset class, the mix a new goal starts with, the "In place / Building" and "Nearly there" thresholds, EMI warning levels | `src/engine/parameters.js` |
| How a number is worked out | `src/engine/<topic>.js` (below) |
| A goal taken partly on loan (down payment, EMI); the loan a new goal starts with | `src/engine/loans.js`; starting values `LOAN` in `src/engine/parameters.js` |
| Goals & investing → "Give your savings and monthly investing a job" | `src/ui/screens/goals.js` (what can be invested and what is left: `canInvest`, `unallocated` in `src/engine/goals.js`) |
| **The monthly account routine** (Salary, Basic spends, Yearly spends): wording and layout | `src/ui/sections/accounts.js` (the amounts: `totals()` in `src/engine/totals.js`) |
| "How this works" and the other Cashflow folds, and the two Cashflow tabs | `src/ui/screens/cashflow.js` |
| The Money flow tab: flow chart, account 2's split, the month step by step | `src/ui/sections/moneyFlow.js` (the amounts: `src/engine/flow.js`; colours: `src/styles/29-money-flow.css`) |
| A screen (Dashboard, Cashflow, Savings & loans, Protection, Goals & investing, Projections, Appendix) | `src/ui/screens/<screen>.js` |
| A part of a screen (spending lists, personal details, health explorer, shortlist, goals, review…) | `src/ui/sections/<part>.js` |
| A chart | `src/ui/charts/<chart>.js` |
| A dialog | `src/ui/dialogs/<dialog>.js` |
| What a button does | `src/ui/flow/action.js` (screen moves and list edits: `planActions.js`) |
| What happens when a box is changed | `src/ui/events/changes.js` |
| The side panel, top bar or the months in the month picker | `src/ui/render.js` |
| Lists: asset types, what savings are for, risk profiles, fund types, document groups, next-step lines, record accounts and flows | `src/plan/lists.js` |
| What a restored backup may contain | `src/plan/validate.js` |
| The spending-records CSV (template, import checks, export) | `src/plan/csv.js` |
| The set-up steps on the dashboard | `src/plan/setupSteps.js` |
| "Download this HTML" | `src/ui/records/htmlCopy.js` (the page code it includes: `src/app/plan-app.js/route.js`) |
| A plan's password | `node scripts/set-password.mjs <client>` (saves to `server/passwords.js`) |
| The password page, or how long someone stays signed in to a plan | `server/access.js` |
| Page title (browser tab) | `src/app/[client]/page.js`; the home page list: `src/app/page.js` |
| Colours, fonts, spacing | `src/styles/<section>.css` |

## Folder map

```
functions/_middleware.js      Cloudflare: every request passes the password gate first (route only, no logic)
server/access.js              The password gate: one password per plan, the password page, the 30-day cookie
server/passwords.js           Each plan's password, as a salted fingerprint only
scripts/set-password.mjs      Sets or changes a plan's password: node scripts/set-password.mjs <client>
wrangler.toml                 Cloudflare settings: the output folder
src/
├─ app/                       Next.js routes
│  ├─ layout.js               <html>, favicon, and all styles in one <style data-sm="1"> tag
│  ├─ page.js                 The home page: the list of client plans
│  ├─ [client]/page.js        One client's plan (/yashkarwa), with their figures in <script id="seed">
│  └─ plan-app.js/route.js    /plan-app.js: the page code as one script, for "Download this HTML"
├─ clients/
│  ├─ index.js                The list of clients (how to add one is at the top)
│  └─ yashkarwa.json          Yash & Rashmi Karwa: starting figures and links
├─ components/
│  └─ PlanApp.js              React wrapper: renders <div id="app"> and starts src/ui/main.js in the browser
├─ config/
│  ├─ settings.js             Links shared by every plan: calculators, spending agent, policy wordings
│  └─ brand.js                Logo as vector shapes (pebbles + wordmark) and favicon
├─ engine/                    The calculations: pure, no page code
│  ├─ parameters.js           P: the fixed judgement numbers
│  ├─ helpers.js              Adding up, copying a plan, age, "have vs need" status
│  ├─ totals.js               Income, tax, spending and the account routine; the plan in a later month
│  ├─ projection.js           Retirement year by year, and the zero-ending funding goal
│  ├─ protection.js           Emergency money, term cover, health cover and bonuses
│  ├─ pots.js                 The yearly pots
│  ├─ flow.js                 The Money flow tab's amounts: each account's split, and the three liquid funds
│  ├─ actuals.js              Recorded spending for a month
│  ├─ standing.js             Net worth, and the savings that can be given a job (after emergency money)
│  ├─ loans.js                A goal partly on loan: down payment, loan, EMI by year
│  └─ goals.js                Each goal's bucket, mix returns, the monthly investing retirement needs
├─ plan/                      What a plan holds
│  ├─ seed.js                 Reads the client's figures (and links) from the page
│  ├─ lists.js                Shared lists
│  ├─ validate.js             Checks a saved or restored plan
│  ├─ csv.js                  The spending-records CSV
│  └─ setupSteps.js           The set-up steps on the dashboard
├─ ui/                        The page in the browser
│  ├─ main.js                 Starts everything
│  ├─ render.js               Side panel, top bar (planning month) and the open screen
│  ├─ state/store.js          The plan saved on this device; shared page state and its setters
│  ├─ screens/                dashboard, cashflow, savingsLoans, protection, goals, projections, appendix
│  ├─ sections/               Parts of screens: accounts (the monthly routine), budgetList, details, spendPrompt,
│  │                          healthExplorer, shortlist, mix, funds, goalFold, goalsTable, goalSim, retirement,
│  │                          review, calculations, documents, records, tools, setup
│  ├─ charts/                 retirement, cover, health, goal, mini (the dashboard's small chart)
│  ├─ dialogs/                modal (the box and its fields), item (goal or document), nextSteps, risk,
│  │                          protection (health cover rules), assumptions, cash
│  ├─ flow/                   action.js (what each button does), planActions.js, navigation.js, lists.js (add/remove rows)
│  ├─ records/                download, openFile (restore / import), spendFile, monthlySummary, htmlCopy
│  ├─ events/                 clicks, changes, typing (sliders), submit (dialogs), keys
│  ├─ layout/                 logo.js (the animated logo), pageHeader.js (screen titles)
│  ├─ parts/                  basics (buttons, links, notes, pills), folds (drop-down sections), rows (list rows and boxes)
│  └─ utils/                  dom.js ($, esc, toast), format.js (₹, months, %, reading 15L or 1.2cr)
└─ styles/                    29 numbered CSS files, joined in number order by loadStyles.js
   ├─ 01-fonts.css            Montserrat, built in
   ├─ 02-… to 25-…            The sort.money house style as in the plan (08: accounts, 24: dashboard, 25: goals & projections)
   ├─ 26-pebble-logo.css      The logo and its motion
   └─ 27-plans-index.css      The home page list
```

## Rules worth keeping
- **Styles:** every `.css` file in `src/styles` is included in file-name order. To add styles, add a numbered file. They must
  stay in the inline `<style data-sm="1">` tag in `layout.js`, because "Download this HTML" copies its styles from there.
- **Shared page state** (`state`, `view`, `month`, `scenario`…) lives in `src/ui/state/store.js`. Other files read these
  values directly, but change them only through the setters at the bottom of that file (`setState(...)`, `setView(...)`…).
- **Imports** use `@/` for `src/`, e.g. `import { P } from '@/engine/parameters'`.
- With `npm run dev`, refresh the page after editing anything in `src/ui`, so the plan doesn't start twice.
- **Saved on the device:** each plan is saved in the browser it is used in, under its `exportId`. "Reset this browser copy"
  (Appendix → Records & exports) goes back to the client's file. A downloaded copy gets its own `exportId`.
- **The plan year:** plans start in 2026. Projections count from 2026, ages are worked out on 28 Oct 2026, and the month
  picker starts at November 2026. These dates are in the calculations (`currentAge` in `src/engine/helpers.js`,
  `projection.js`, `goals.js`, `effective` in `totals.js`) and in `src/ui/state/store.js` and `src/ui/render.js`.
  A plan that starts in a later year needs them changed.

## Online (Cloudflare Pages)
- GitHub: private repository `sanyamchouksey/sortmoney-client-plans`, branch `main`. **Pushing `main` redeploys the site.**
- Cloudflare Pages project `sortmoney-client-plans`, on the domain **sortmoney.co** (and `sortmoney-client-plans.pages.dev`).
  Build command `npm run build`, output folder `out`, Node version from `.node-version`.
- **Passwords:** each plan has its own password. Only a salted fingerprint of it is kept, in `server/passwords.js`
  (the password itself is never stored). To set or change one, run `node scripts/set-password.mjs <client>`
  (it asks for the password without showing it), then commit and push. A plan with no password is simply
  "not found". Changing a password signs everyone out of that plan.
- What is public: only the page code and styles (`/_next/static/…`, `/plan-app.js`), which hold no client figures,
  and the Vihaan simulation API (`/vihaan/api/v1/simulations`, market data only).
  The home page list of clients is "not found" online.
- **Adding a client online:** add their file (see `src/clients/index.js`), set their password with
  `node scripts/set-password.mjs <client>`, then commit and push. Their plan is at `sortmoney.co/<client>`.
- Optional: a Cloudflare rate-limiting rule on `POST sortmoney.co/*` slows down anyone guessing passwords.

## Vihaan's investment plan (plain pages, not a client JSON)
Vihaan's plan compares three portfolios (Plans A, B and C) for a 20-year goal. It is three ordinary pages, not the
Next.js plan screens: **sortmoney.co/vihaan** (overview), `/vihaan/customize/`, `/vihaan/appendix/`, behind the same
password gate (`node scripts/set-password.mjs vihaan`). Each browser saves its own three mixes; nothing goes to D1.

| To change… | Open |
|---|---|
| Asset returns, fund costs, covariance matrix, starting weights | `public/vihaan/assets/data.js` |
| Expected returns: historic base (25th percentile of rolling 10-year returns) and the active-fund extra | recompute with `scripts/vihaan/base-returns.py` and `scripts/vihaan/top5.mjs`, then update `assets[i].base` / `assets[i].active` in `data.js` and `rates` in `server/vihaan/market.mjs`. Clients can edit the extra in the appendix (saved in their browser). |
| Portfolio history, risk ratios, rebalancing, glide path | `public/vihaan/assets/plan.js` |
| Page navigation, charts, saved mixes, the allocation editor | `public/vihaan/assets/navigation.js` |
| Styles | `public/vihaan/assets/house.css`, `report.css` |
| The simulation engine and its market data (2006–2025 INR calendar years) | `server/vihaan/simulate.mjs`, `market.mjs` |
| The simulation API (`/vihaan/api/v1/simulations`: GET describes it, POST runs it) | `server/vihaan/api.js`, routed by `functions/vihaan/api/v1/simulations.js` |

- The API is public (no client figures, cross-origin allowed) so a copy of the pages opened from disk still gets
  simulations from sortmoney.co. Inputs: 1–4 portfolios of 8 asset weights in the order large, mid, small, flexi,
  Nasdaq-100, gold, fixed income, Bitcoin; 1–40 years; 64–1,024 paths; body at most 8 KiB. The last portfolio is the reference.
- Checks: `node --test server/vihaan/simulate.test.mjs` (also confirms `market.mjs` matches `data.js`).
- Local test: `npm run build`, then `wrangler pages dev --port 8790` and open `http://localhost:8790/vihaan/`
  (`npm run dev` does not serve these pages at `/vihaan/` or run the API).
