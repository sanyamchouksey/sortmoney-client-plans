/* Dashboard → "At a glance": the four numbers that matter most, then what needs attention and what is going well,
   each linking to the place to act on it. Built from the same calculations as the screens, so it is never out of date.
   Colours follow the accounts (src/styles/29-money-flow.css): income purple, spending green, investing orange. */

import { goalPlan, unallocated } from '@/engine/goals';
import { statusOf } from '@/engine/helpers';
import { P } from '@/engine/parameters';
import { projection } from '@/engine/projection';
import { protection } from '@/engine/protection';
import { savings, standing } from '@/engine/standing';
import { totals } from '@/engine/totals';
import { state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { money, pct } from '@/ui/utils/format';

/* [level, title, detail, action]: level 'bad' (act on it), 'warn' (worth a look), 'good' (going well) */
export function highlightItems(s = state) {
  const t = totals(s), st = standing(s), sv = savings(s), p = protection(s), pr = projection(s), ul = unallocated(s), out = [];
  if (t.gross <= 0) return [['warn', 'Add income to begin', 'Fill in income under Cashflow → Personal details.', 'inputs']];
  if (t.buffer < -1) out.push(['bad', 'Spending and investing are above income', money(-t.buffer) + ' a month more than comes in. Trim the plan or lower monthly investing.', 'budget']);
  if (ul < -1) out.push(['bad', 'Monthly investing is over-allocated', 'Retirement and the goals take ' + money(-ul) + ' a month more than is invested.', 'alloc']);
  else if (ul > 1) out.push(['warn', money(ul) + ' a month has no job yet', 'Give it to a goal or to retirement.', 'alloc']);
  if (sv.left < -1) out.push(['bad', 'Savings are given out twice', 'The jobs add up to ' + money(-sv.left) + ' more than the savings listed.', 'alloc']);
  else if (sv.left > 1) out.push(['warn', money(sv.left) + ' of savings has no job yet', 'Set it aside for a goal or for retirement.', 'alloc']);

  const retOk = pr.atRetirement >= pr.target;
  out.push(retOk ? ['good', 'Retirement is on course', money(pr.target) + ' needed at age ' + s.retire + '.', 'gret']
    : ['bad', 'Retirement has a gap', money(pr.target - pr.atRetirement) + ' short at age ' + s.retire + '. A little more each month closes it.', 'gret']);
  s.goals.map((g, i) => ({ g, i, p: goalPlan(g, s) })).sort((a, b) => a.g.year - b.g.year).forEach(({ g, i, p: q }) => {
    const want = q.suggest ?? q.need, short = want !== null ? want - g.monthly : 0;
    out.push(q.ok ? ['good', esc(g.name) + ' is on track', 'For ' + g.year + ', with ' + money(g.monthly) + ' a month.', 'gopen|' + i]
      : [q.share >= P.NEARLY ? 'warn' : 'bad', esc(g.name) + ': ' + Math.round(q.share) + '% of the way', (short > 1 ? 'About ' + money(short) + ' a month more' : 'A little more') + ' gets it there by ' + g.year + '.', 'gopen|' + i]);
  });

  [['Emergency money', s.emergencyCash, p.emergency, 'pem', 'set aside'], ['Term cover', s.existingTerm, s.rec.term.amount ?? p.term, 'pterm', 'held'], ['Health cover', s.healthBase, s.rec.health.amount, 'phealth', 'held']].forEach(([l, have, need, f, verb]) => {
    const [, lv] = statusOf(have, need);
    if (lv === 'good') out.push(['good', l + ' is in place', money(have) + ' ' + verb + '.', 'popen|' + f]);
    else if (lv) out.push([lv, l + (lv === 'bad' ? ' is well short' : ' is partly in place'), money(have || 0) + ' ' + verb + ' of ' + money(need) + ' needed.', 'popen|' + f]);
    else out.push(['warn', l + ' to confirm', have == null ? 'What is held today still needs confirming.' : 'The amount needed is still to come.', 'popen|' + f]);
  });
  if (s.loans.length) out.push(st.emiLoad >= P.EMI.high ? ['bad', 'EMIs are high', pct(st.emi, t.gross) + ' of income goes to EMIs.', 'owe'] : st.emiLoad >= P.EMI.watch ? ['warn', 'EMIs are worth watching', pct(st.emi, t.gross) + ' of income goes to EMIs.', 'owe'] : ['good', 'EMIs are comfortable', 'Only ' + pct(st.emi, t.gross) + ' of income.', 'owe']);
  if (!s.risk.profile) out.push(['warn', 'Risk profile to complete', 'It sets how much of each goal can sit in equity.', 'risk']);
  return out;
}

export function highlights(s = state) {
  const t = totals(s), st = standing(s), items = highlightItems(s), rank = { bad: 0, warn: 1 };
  const look = items.filter(x => x[0] !== 'good').sort((a, b) => rank[a[0]] - rank[b[0]]), well = items.filter(x => x[0] === 'good');
  const tile = (cls, label, value, sub, action) => `<button class="hl-tile ${cls}" data-action="${action}"><span>${label}</span><b>${value}</b><small>${sub}</small></button>`;
  const item = ([lv, title, detail, action]) => `<li><button class="hl-item ${lv}" data-action="${action}"><i aria-hidden="true">${lv === 'good' ? '✓' : '!'}</i><span><strong>${title}</strong><small>${detail}</small></span><em aria-hidden="true">→</em></button></li>`;
  const list = (title, cls, a, empty, max) => `<div class="hl-list ${cls}"><h3>${title} <span>${a.length}</span></h3>${a.length ? `<ul>${a.slice(0, max).map(item).join('')}</ul>${a.length > max ? `<p class="note">And ${a.length - max} more.</p>` : ''}` : `<p class="note">${empty}</p>`}</div>`;
  return `<div class="hl-tiles">
   ${tile('c-salary', 'Income after tax', money(t.available, true), 'a month', 'inputs')}
   ${tile('c-basic', 'Spending', money(t.spending, true), 'monthly list and pots', 'cash')}
   ${tile('c-invest', 'Investing', money(s.invest, true), pct(s.invest, t.gross) + ' of income', 'goals')}
   ${tile('c-net', 'Net worth', money(st.net, true), money(st.assets, true) + ' owned · ' + money(st.loans, true) + ' owed', 'own')}
  </div><div class="hl-lists">${list('Needs attention', 'look', look, 'Nothing right now. Everything is where it should be.', 5)}${list('Going well', 'well', well, 'Nothing to show yet.', 5)}</div>`;
}
