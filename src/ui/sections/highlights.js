/* "At a glance": the numbers that matter most, then what needs attention and what is going well, each linking to the
   place to act on it. The dashboard shows it for the whole plan; Savings & loans, Protection, Goals & investing and
   Projections each show it for their own part. Built from the same calculations as the screens, so it is never out
   of date. Colours follow the accounts (src/styles/29-money-flow.css) and the status pills: pink act on it, amber
   worth a look, green going well. */

import { goalPlan, unallocated } from '@/engine/goals';
import { statusOf } from '@/engine/helpers';
import { P } from '@/engine/parameters';
import { projection } from '@/engine/projection';
import { protection } from '@/engine/protection';
import { savings, standing } from '@/engine/standing';
import { totals } from '@/engine/totals';
import { LOCKED } from '@/plan/lists';
import { state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { money, pct } from '@/ui/utils/format';

export const CHECKS = 8;   // the yearly protection check (src/ui/screens/protection.js)

/* [level, title, detail, action, areas]: level 'bad' | 'warn' | 'good'; areas = the screens it shows on
   ('dash' is the dashboard; most items show there too) */
export function highlightItems(s = state) {
  const t = totals(s), st = standing(s), sv = savings(s), p = protection(s), pr = projection(s), ul = unallocated(s), out = [];
  const add = (lv, title, detail, action, ...areas) => out.push([lv, title, detail, action, areas]);
  if (t.gross <= 0) { add('warn', 'Add income to begin', 'Fill in income under Cashflow → Personal details.', 'inputs', 'dash', 'goals', 'proj'); return out; }
  if (t.buffer < -1) add('bad', 'Spending and investing are above income', money(-t.buffer) + ' a month more than comes in. Trim the plan or lower monthly investing.', 'budget', 'dash', 'goals');
  if (ul < -1) add('bad', 'Monthly investing is over-allocated', 'Retirement and the goals take ' + money(-ul) + ' a month more than is invested.', 'alloc', 'dash', 'goals');
  else if (ul > 1) add('warn', money(ul) + ' a month has no job yet', 'Give it to a goal or to retirement.', 'alloc', 'dash', 'goals');
  else add('good', 'All monthly investing has a job', money(s.invest) + ' a month, split between retirement and the goals.', 'alloc', 'goals');
  if (sv.left < -1) add('bad', 'Savings are given out twice', 'The jobs add up to ' + money(-sv.left) + ' more than the savings listed.', 'alloc', 'dash', 'goals', 'own');
  else if (sv.left > 1) add('warn', money(sv.left) + ' of savings has no job yet', 'Set it aside for a goal or for retirement.', 'alloc', 'dash', 'goals', 'own');
  else if (sv.free > 0) add('good', 'Every rupee of savings has a job', money(sv.free) + ' given to emergency money, retirement and the goals.', 'alloc', 'own', 'goals');
  const loose = s.balances.filter(b => b.purpose === 'Not assigned yet' && !LOCKED.includes(b.kind));
  if (loose.length) add('warn', money(loose.reduce((a, b) => a + b.amount, 0)) + ' has no purpose yet', loose.length + ' account' + (loose.length > 1 ? 's' : '') + ' not marked as emergency, everyday, retirement or goals.', 'own', 'own');

  const retOk = pr.atRetirement >= pr.target;
  add(retOk ? 'good' : 'bad', retOk ? 'Retirement is on course' : 'Retirement has a gap', retOk ? money(pr.target) + ' needed at age ' + s.retire + '.' : money(pr.target - pr.atRetirement) + ' short at age ' + s.retire + '. A little more each month closes it.', 'gret', 'dash', 'goals', 'proj');
  if (pr.firstGap) add('bad', 'Money runs short at age ' + pr.firstGap.age, 'In ' + pr.firstGap.year + ', investments no longer cover spending and goal costs.', 'future', 'proj');
  else if (retOk) add('good', 'Money lasts to age ' + s.end, 'Investments cover spending every year of the plan.', 'future', 'proj');
  s.goals.map((g, i) => ({ g, i, q: goalPlan(g, s) })).sort((a, b) => a.g.year - b.g.year).forEach(({ g, i, q }) => {
    if (g.hold) return;
    const want = q.suggest ?? q.need, short = want !== null ? want - g.monthly : 0;
    if (q.ok) add('good', esc(g.name) + ' is on track', 'For ' + g.year + ', with ' + money(g.monthly) + ' a month.', 'gopen|' + i, 'dash', 'goals', 'proj');
    else add(q.share >= P.NEARLY ? 'warn' : 'bad', esc(g.name) + ': ' + Math.round(q.share) + '% of the way', (short > 1 ? 'About ' + money(short) + ' a month more' : 'A little more') + ' gets it there by ' + g.year + '.', 'gopen|' + i, 'dash', 'goals', 'proj');
  });

  protectItems(s, p).forEach(([l, have, need, f, verb]) => {
    const [, lv] = statusOf(have, need);
    if (lv === 'good') add('good', l + ' is in place', money(have) + ' ' + verb + '.', 'popen|' + f, 'dash', 'protect');
    else if (lv) add(lv, l + (lv === 'bad' ? ' is well short' : ' is partly in place'), money(have || 0) + ' ' + verb + ' of ' + money(need) + ' needed.', 'popen|' + f, 'dash', 'protect');
    else add('warn', l + ' to confirm', have == null ? 'What is held today still needs confirming.' : 'The amount needed is still to come.', 'popen|' + f, 'dash', 'protect');
  });
  const ticked = Array.from({ length: CHECKS }, (_, i) => s.done['check-' + i]).filter(Boolean).length;
  add(ticked === CHECKS ? 'good' : 'warn', ticked === CHECKS ? 'Yearly check done' : 'Yearly check: ' + ticked + ' of ' + CHECKS + ' looked at', ticked === CHECKS ? 'Every question has been looked at this year.' : 'Nominees, will, dependants and the rest.', 'checks', 'protect');
  if (s.loans.length) add(st.emiLoad >= P.EMI.high ? 'bad' : st.emiLoad >= P.EMI.watch ? 'warn' : 'good', st.emiLoad >= P.EMI.high ? 'EMIs are high' : st.emiLoad >= P.EMI.watch ? 'EMIs are worth watching' : 'EMIs are comfortable', pct(st.emi, t.gross) + ' of income goes to EMIs.', 'owe', 'dash', 'own');
  if (!s.risk.profile) add('warn', 'Risk profile to complete', 'It sets how much of each goal can sit in equity.', 'risk', 'dash', 'goals');
  return out;
}

/* emergency money, term cover and health cover: [name, have, need, fold, verb] */
export const protectItems = (s, p = protection(s)) => [['Emergency money', s.emergencyCash, p.emergency, 'pem', 'set aside'], ['Term cover', s.existingTerm, s.rec.term.amount ?? p.term, 'pterm', 'held'], ['Health cover', s.healthBase, s.rec.health.amount, 'phealth', 'held']];

export const attentionCount = (area, s = state) => highlightItems(s).filter(x => x[0] !== 'good' && x[4].includes(area)).length;

/* a key-number tile: cls is an account colour (c-salary, c-basic, c-yearly, c-invest, c-net) or a status (s-good,
   s-warn, s-bad, s-none) */
export const tile = (cls, label, value, sub, action) => `<button class="hl-tile ${cls}" data-action="${action}"><span>${label}</span><b>${value}</b><small>${sub}</small></button>`;
export const statusTile = lv => lv === 'good' ? 's-good' : lv === 'warn' ? 's-warn' : lv === 'bad' ? 's-bad' : 's-none';

export function glance(area, tiles, s = state) {
  const items = highlightItems(s).filter(x => x[4].includes(area)), rank = { bad: 0, warn: 1 };
  const look = items.filter(x => x[0] !== 'good').sort((a, b) => rank[a[0]] - rank[b[0]]), well = items.filter(x => x[0] === 'good');
  const item = ([lv, title, detail, action]) => `<li><button class="hl-item ${lv}" data-action="${action}"><i aria-hidden="true">${lv === 'good' ? '✓' : '!'}</i><span><strong>${title}</strong><small>${detail}</small></span><em aria-hidden="true">→</em></button></li>`;
  const list = (title, cls, a, empty, max) => `<div class="hl-list ${cls}"><h3>${title} <span class="${a.length?'':'zero'}">${a.length}</span></h3>${a.length ? `<ul>${a.slice(0, max).map(item).join('')}</ul>${a.length > max ? `<p class="note">And ${a.length - max} more.</p>` : ''}` : `<p class="note">${empty}</p>`}</div>`;
  if (area !== 'dash') return `<div class="hl-tiles">${tiles.join('')}</div>`;   // the tiles carry the status; the lists only on the dashboard
  return `<div class="hl-tiles">${tiles.join('')}</div><div class="hl-lists">${list('Needs attention', 'look', look, 'Nothing right now. Everything here is where it should be.', 5)}${list('Going well', 'well', well, 'Nothing to show yet.', 5)}</div>`;
}

/* the dashboard's version: the whole plan */
export function highlights(s = state) {
  const t = totals(s), st = standing(s);
  return glance('dash', [
    tile('c-salary', 'Income after tax', money(t.available, true), 'a month', 'inputs'),
    tile('c-basic', 'Spending', money(t.spending, true), 'monthly list and pots', 'cash'),
    tile('c-invest', 'Investing', money(s.invest, true), pct(s.invest, t.gross) + ' of income', 'goals'),
    tile('c-net', 'Net worth', money(st.net, true), money(st.assets, true) + ' owned, ' + money(st.loans, true) + ' owed', 'own')], s);
}
