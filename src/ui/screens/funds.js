/* Screen 6: Suggested funds, every fund in the plan grouped by the job it does, with why we picked it.
   Built from the plan itself (the pot funds, emergency money, each goal's funds and the retirement funds), so it
   follows any change made on the other screens. The reasons come from the client's figures (SEED.fundNotes),
   falling back to the note kept with each fund. */

import { sum } from '@/engine/helpers';
import { moneyFlow } from '@/engine/flow';
import { effective } from '@/engine/totals';
import { SEED } from '@/plan/seed';
import { head } from '@/ui/layout/pageHeader';
import { btn } from '@/ui/parts/basics';
import { fold } from '@/ui/parts/folds';
import { folds, month, persist, state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { money } from '@/ui/utils/format';

const key = n => String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const NOTES = Object.fromEntries(Object.entries(SEED.fundNotes || {}).map(([k, v]) => [key(k), v]));
export const fundNote = name => NOTES[key(name)] || {};

function card(f) {
  const n = fundNote(f.name), why = n.why || f.note || '', kind = n.kind || f.kind || '';
  return `<article class="fd-card"><header><h4>${esc(f.name)}</h4>${kind ? `<span class="fd-kind">${esc(kind)}</span>` : ''}</header>
   <div class="fd-nums">${f.monthly > 0 ? `<div><b>${money(f.monthly, true)}</b><small>a month</small></div>` : ''}${f.lump > 0 ? `<div><b>${money(f.lump, true)}</b><small>kept here</small></div>` : ''}${n.size ? `<div class="fd-size"><b>${esc(n.size)}</b><small>fund size</small></div>` : ''}</div>
   <label class="iv-why"><span>Why we picked it</span><textarea data-fundwhy="${esc(key(f.name))}" rows="${Math.min(8, Math.max(3, Math.ceil(String(state.fundWhy?.[key(f.name)] ?? why).length / 42)))}" placeholder="Type why this fund is in the plan. It saves when you click away.">${esc(state.fundWhy?.[key(f.name)] ?? why)}</textarea></label></article>`;
}

function group(id, title, sub, purpose, kindWhy, funds, go) {
  if (!funds.length) return '';
  const m = sum(funds, f => f.monthly || 0), l = sum(funds, f => f.lump || 0);
  return fold(id, title, sub, [m ? money(m, true) + ' a month' : '', l ? money(l, true) + ' kept' : ''].filter(Boolean).join(', '),
    `<details class="fd-more"><summary>What it is for${kindWhy ? ', and why this kind of fund' : ''}</summary><div class="fd-purpose"><div><span class="fd-label">What it is for</span><p>${purpose}</p></div>${kindWhy ? `<div><span class="fd-label">Why this kind of fund</span><p>${kindWhy}</p></div>` : ''}<div class="fd-go">${btn(go[0], go[1], true, true)}</div></div></details>
     <div class="fd-grid">${funds.map(card).join('')}</div>`);
}

export function fundsView() {
  const s = state, mf = moneyFlow(effective(s, month)), G = [];
  const pots = mf.funds.filter(x => x.scheme || x.monthly > 0).map(x => ({ name: x.scheme || x.name + ' liquid fund', kind: 'Money market fund', monthly: x.monthly, note: '', pot: x }));
  if (pots.length) G.push(['fd-pots', 'Pots for yearly spends', 'travel, gadgets and shopping',
    'Money for bills that come a few times a year: ' + mf.funds.filter(x => x.monthly > 0).map(x => `<b>${x.pots.map(p => esc(p.name)).join(', ')}</b>`).join('; ') + '. Each goes in by SIP from account 2 on the 1st, and is taken out back to account 2 when its bill is due.',
    'These bills are months away, not years, so the money must not fall in value. Money market funds hold short loans of up to a year to banks and large companies: very low risk, and usually a little more than a savings account. Using a different fund house for each pot spreads the risk.',
    pots, ['See it in Money flow', 'flowfold|mfsplit']]);
  if (s.emergencyFund) G.push(['fd-emergency', 'Emergency money', 'for a job loss or a medical bill',
    'A cushion of ' + money(s.emergencyCash || 0) + ' for a job loss, a medical bill or an urgent repair, kept apart from everything else so it is never spent by accident.',
    'It has to be there at a day’s notice, whatever the markets are doing. Liquid funds hold loans of up to 91 days only, so the value barely moves; money usually reaches the bank the next working day, and up to ₹50,000 can be taken out instantly.',
    s.emergencyFund ? [{ name: s.emergencyFund, kind: 'Liquid fund', lump: s.emergencyCash || 0 }] : [], ['See it in Protection', 'popen|pem']]);
  s.goals.forEach((g, i) => { if (g.hold) return; const f = (g.funds || []).filter(x => x.name); if (!f.length) return;
    G.push(['fd-g' + i, esc(g.name), 'needs ' + money(g.amount) + ' by ' + g.year, (fundNote(f[0].name).goal || 'Money building up for ' + esc(g.name.toLowerCase())) + ', aiming for ' + money(g.amount) + ' by ' + g.year + '.', fundNote(f[0].name).purpose || '', f.map(x => ({ ...x, lump: x.value })), ['See the goal', 'gopen|' + i]]); });
  const rf = (s.retFunds || []).filter(x => x.name);
  if (rf.length) G.push(['fd-long', 'Long-term investing', 'retirement and wealth, 10 years and more',
    'Money you will not need for 10 years or more, to grow well ahead of inflation for retirement.',
    'Over 10 years and more, shares have grown faster than anything else, and there is time to ride out the falls. Spreading across company sizes (large, mid and small) and across countries (India and the US) means no single fund or market decides the outcome.',
    rf.map(x => ({ ...x, lump: x.value })), ['See it in Goals & investing', 'gret']]);
  G.forEach(g => { if (folds[g[0]] === undefined) folds[g[0]] = true; });
  const all = G.flatMap(g => g[5]), m = sum(all, f => f.monthly || 0);
  const sumRow = `<div class="fd-sum">${G.map(g => `<button data-action="fdjump|${g[0]}"><span>${g[1]}</span><b>${g[5].length} fund${g[5].length > 1 ? 's' : ''}</b><small>${sum(g[5], f => f.monthly || 0) ? money(sum(g[5], f => f.monthly || 0), true) + ' a month' : money(sum(g[5], f => f.lump || 0), true) + ' kept'}</small></button>`).join('')}</div>`;
  return head('', 'Suggested funds', 'Every fund in your plan, grouped by the job it does, with why we picked it. ' + (all.length ? all.length + ' funds, ' + money(m, true) + ' a month by SIP.' : ''), '') +
    (G.length ? sumRow + G.map(g => group(...g)).join('') : `<section class="panel"><p class="note">The funds will be listed here once we have chosen them together.</p></section>`) +
    `<p class="note" style="margin-top:14px">Fund sizes are as of November 2026. Past returns don’t promise future ones; we review these funds with you every year.</p>`;
}

/* "Why we picked it" is typed straight into the card and saved with the plan (state.fundWhy, keyed by fund name). */
document.addEventListener('change', e => {
  const k = e.target.dataset.fundwhy; if (k === undefined) return;
  state.fundWhy = { ...(state.fundWhy || {}), [k]: e.target.value.slice(0, 1000) }; persist();
});
