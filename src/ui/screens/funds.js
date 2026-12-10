/* Screen 6: Suggested funds, every fund in the plan grouped by the job it does, with why we picked it.
   Built from the plan itself (the pot funds, emergency money, each goal's funds and the retirement funds), so it
   follows any change made on the other screens. The reasons come from the client's figures (SEED.fundNotes),
   falling back to the note kept with each fund. */

import { fromFunds, fundsRet, hasRange, preOf, sum } from '@/engine/helpers';
import { advNoteBox, fmtNote, fnum, fundC } from '@/ui/parts/advNote';
let NUM = 0;   // funds are numbered down the page, 1, 2, 3 …
let ALLNAMES = [];   // every fund name on the page, set by fundsView, so comments can bold them
import { goalRate, mixReturn } from '@/engine/goals';
import { render } from '@/ui/render';
import { amt, fmtIn } from '@/ui/utils/format';
import { moneyFlow } from '@/engine/flow';
import { effective } from '@/engine/totals';
import { SEED } from '@/plan/seed';
import { head } from '@/ui/layout/pageHeader';
import { btn } from '@/ui/parts/basics';
import { fold } from '@/ui/parts/folds';
import { editL, folds, month, persist, state } from '@/ui/state/store';
import { mIn, xBtn } from '@/ui/parts/rows';
import { esc } from '@/ui/utils/dom';
import { money } from '@/ui/utils/format';

const key = n => String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const NOTES = Object.fromEntries(Object.entries(SEED.fundNotes || {}).map(([k, v]) => [key(k), v]));
export const fundNote = name => NOTES[key(name)] || {};

/* One fund per row: name and kind, then the figures in fixed columns, then why we picked it as plain text.
   "Edit" turns the reason into a box to type in; it saves when the box loses focus. */
const infoOf = name => state.fundInfo?.[key(name)] || {};
const whyOf = f => { const n = fundNote(f.name); return state.fundWhy?.[key(f.name)] ?? (n.why || f.note || ''); };
const rin = (f, k, l) => `<input data-fret="${f.src}" data-ff="${k}" inputmode="decimal" value="${Number.isFinite(f[k]) ? esc(fmtIn(f[k])) : ''}" placeholder="${(k === 'ret' ? f.fallback : Number.isFinite(f.ret) ? f.ret : f.fallback).toFixed(1)}" aria-label="${l} return for ${esc(f.name)}, % a year">`;
function row(f, tot, cols) {
  const no = NUM++;
  const n = { ...fundNote(f.name), ...infoOf(f.name) }, kind = n.kind || f.kind || '', why = whyOf(f);
  const cell = (on, v, l, cls = '') => on ? `<div class="fr-c ${cls}"><b>${v}</b><small>${l}</small></div>` : `<div class="fr-c fr-empty"></div>`;
  return `<article class="fr fr-c1" style="--c:${fundC(no)}">
   <div class="fr-top">
    <div class="fr-name">${fnum(no)}<div class="fr-nm"><h4>${esc(f.name)}</h4><span>${esc(kind)}${f.for ? ' for ' + esc(f.for) : ''}</span></div></div>
    ${cell(true, f.monthly > 0 ? money(f.monthly, true) : money(f.lump || 0, true), f.monthly > 0 ? 'a month' : 'kept here')}
    ${cell(cols.share && f.monthly > 0 && tot > 0, Math.round((f.monthly || 0) / (tot || 1) * 100) + '%', 'of the SIP')}
    ${cell(!!n.size, esc(n.size || ''), 'fund size', 'fr-size')}
    ${cols.ret ? `<div class="fr-c fr-range"><span class="fc-lab">Return range</span><div class="rbox">${rin(f, 'lo', 'low')}<span class="rbox-to">–</span>${rin(f, 'hi', 'high')}<span class="rbox-pc">%</span></div></div><div class="fr-c fr-ret"><span class="fc-lab">Realistic return</span><span class="iv-in fc-real">${rin(f, 'ret', 'realistic')}<i>%</i></span></div>` : '<div class="fr-c fr-empty"></div><div class="fr-c fr-empty"></div>'}
   </div>
   <div class="fr-why" data-whybox="${esc(key(f.name))}"><span>Why we picked it</span>${why ? `<p>${fmtNote(why, ALLNAMES)}</p>` : '<p class="muted">No reason written yet.</p>'}<button class="fr-edit" data-whyedit="${esc(key(f.name))}">${why ? 'Edit' : 'Write one'}</button></div>
  </article>`;
}

/* Edit mode for a group: name, type, amount and fund size in boxes; goal and retirement funds can be added or removed.
   Goal and retirement funds use the same boxes as Goals & investing (data-li), so the two screens stay in step. */
const editKey = id => id === 'fd-long' ? 'f:r' : id.startsWith('fd-g') ? 'f:' + id.slice(4) : id;
function editRow(f) {
  const no = NUM++, k = key(f.name), n = { ...fundNote(f.name), ...infoOf(f.name) }, txt = (attr, v, l, ph = '') => `<input ${attr} maxlength="80" autocomplete="off" value="${esc(v || '')}" placeholder="${esc(ph)}" aria-label="${esc(l)}">`;
  const src = f.src ? f.src.split('|') : null, lk = src ? (src[0] === 'r' ? 'f:r|' + src[1] : 'f:' + src[1] + '|' + src[2]) : '';
  const name = src ? txt(`data-li="${lk}|name"`, f.name, 'Fund name') : f.pot ? txt(`data-liqname="${esc(f.pot.name)}"`, f.name, 'Fund for the ' + f.pot.name + ' pot') : txt('data-emfund', f.name, 'Emergency fund');
  const amount = src ? mIn(`data-li="${lk}|monthly"`, f.monthly, f.name + ' monthly') : f.em ? mIn('data-alloc="emergency"', f.lump, 'Emergency money kept') : `<span class="fe-fixed">${money(f.monthly, true)}</span>`;
  return `<div class="fe-row" style="--c:${fundC(no)}">${fnum(no)}${name}${txt(`data-finfo="${esc(k)}|kind"`, n.kind || f.kind, f.name + ' type', 'Type')}${amount}${txt(`data-finfo="${esc(k)}|size"`, n.size, f.name + ' fund size', 'Fund size')}${src ? xBtn(src[0] === 'r' ? 'f:r' : 'f:' + src[1], +(src[0] === 'r' ? src[1] : src[2]), f.name) : '<span></span>'}</div>`;
}
const GC = { 'fd-pots': '#00b2d2', 'fd-emergency': '#00b886', 'fd-long': '#8629ec' }, GOALC = ['#ff9e1b', '#ff2782', '#5b6cff'];
const gcOf = id => GC[id] || GOALC[(+id.slice(4) || 0) % GOALC.length];
function group(id, title, sub, purpose, kindWhy, funds, go, ret, nk) {
  if (!funds.length) return '';
  const m = sum(funds, f => f.monthly || 0), l = sum(funds, f => f.lump || 0), cols = { share: funds.length > 1 && m > 0, ret: !!ret }, ek = editKey(id), ed = editL === ek, canAdd = ek.startsWith('f:');
  const editBtn = btn(ed ? 'Done' : 'Edit funds', 'edit|' + ek, !ed, true), addBtn = ed && canAdd ? btn('Add a fund', 'add|' + ek, true, true) : '';
  const list = ed ? `<div class="fe-list"><div class="fe-row fe-head"><span></span><span>Fund</span><span>Type</span><span>${funds.some(f => f.monthly > 0) ? 'Monthly ₹' : 'Kept ₹'}</span><span>Fund size</span><span></span></div>${funds.map(editRow).join('')}</div>` : `<div class="fr-list">${funds.map(f => row(f, m, cols)).join('')}</div>`;
  return fold(id, title, sub, [m ? money(m, true) + ' a month' : '', l ? money(l, true) + ' kept' : ''].filter(Boolean).join(', '),
    advNoteBox('advnote', nk, state.advNote?.[nk], false, ALLNAMES) + `<div class="fr-bar"><details class="fd-more"><summary>What it is for${kindWhy ? ', and why this kind of fund' : ''}</summary><div class="fd-purpose"><div><span class="fd-label">What it is for</span><p>${purpose}</p></div>${kindWhy ? `<div><span class="fd-label">Why this kind of fund</span><p>${kindWhy}</p></div>` : ''}<div class="fd-go">${btn(go[0], go[1], true, true)}</div></div></details>
     ${ret ? `<p class="fr-retline"><span>Realistic return</span><b>${ret[0].toFixed(1)}% a year</b>${ret[2] ? `<span>range</span><b>${ret[2][0].toFixed(1)}% to ${ret[2][1].toFixed(1)}%</b>` : ''}</p>` : ''}<span class="fe-btns">${addBtn}${editBtn}</span></div>
     ${cols.ret && !ed ? `<div class="fcols fr-cols"><span>Fund</span><span>Amount</span><span>Share</span><span>Fund size</span><span>Return range</span><span>Realistic return</span></div>` : ''}${list}`).replace('<details class="fold"', `<details class="fold fd-grp" style="--gc:${gcOf(id)}"`);
}

export function fundsView() {
  const s = state, mf = moneyFlow(effective(s, month)), G = [];
  const pots = mf.funds.filter(x => x.scheme || x.monthly > 0).map(x => ({ name: x.scheme || x.name + ' liquid fund', kind: 'Money market fund', monthly: x.monthly, note: '', pot: x, for: x.pots.map(p => p.name).join(', ') }));
  if (pots.length) G.push(['fd-pots', 'Pots for yearly spends', 'travel, gadgets and shopping',
    'Money for bills that come a few times a year: ' + mf.funds.filter(x => x.monthly > 0).map(x => `<b>${x.pots.map(p => esc(p.name)).join(', ')}</b>`).join('; ') + '. Each goes in by SIP from account 2 on the 1st, and is taken out back to account 2 when its bill is due.',
    'These bills are months away, not years, so the money must not fall in value. Money market funds hold short loans of up to a year to banks and large companies: very low risk, and usually a little more than a savings account. Using a different fund house for each pot spreads the risk.',
    pots, ['See it in Money flow', 'flowfold|mfsplit'], null, 'pots']);
  if (s.emergencyFund) G.push(['fd-emergency', 'Emergency money', 'for a job loss or a medical bill',
    'A cushion of ' + money(s.emergencyCash || 0) + ' for a job loss, a medical bill or an urgent repair, kept apart from everything else so it is never spent by accident.',
    'It has to be there at a day’s notice, whatever the markets are doing. Liquid funds hold loans of up to 91 days only, so the value barely moves; money usually reaches the bank the next working day, and up to ₹50,000 can be taken out instantly.',
    s.emergencyFund ? [{ name: s.emergencyFund, kind: 'Liquid fund', lump: s.emergencyCash || 0, em: true }] : [], ['See it in Protection', 'popen|pem'], null, 'emergency']);
  s.goals.forEach((g, i) => { if (g.hold) return; const f = (g.funds || []).filter(x => x.name); if (!f.length) return;
    G.push(['fd-g' + i, esc(g.name), 'needs ' + money(g.amount) + ' by ' + g.year, (fundNote(f[0].name).goal || 'Money building up for ' + esc(g.name.toLowerCase())) + ', aiming for ' + money(g.amount) + ' by ' + g.year + '.', fundNote(f[0].name).purpose || '', f.map(x => ({ ...x, lump: x.value, src: 'g|' + i + '|' + g.funds.indexOf(x), fallback: mixReturn(g.mix) })), ['See the goal', 'gopen|' + i], [goalRate(g), fromFunds(g.funds) ? 'weighted by each fund’s SIP, used for this goal' : 'from the goal’s asset mix, until each fund’s return is typed in', hasRange(g.funds) ? [goalRate(g, 'lo'), goalRate(g, 'hi')] : null], 'goal:' + key(g.name)]); });
  const rf = (s.retFunds || []).filter(x => x.name);
  if (rf.length) G.push(['fd-long', 'Long-term investing', 'retirement and wealth, 10 years and more',
    'Money you will not need for 10 years or more, to grow well ahead of inflation for retirement.',
    'Over 10 years and more, shares have grown faster than anything else, and there is time to ride out the falls. Spreading across company sizes (large, mid and small) and across countries (India and the US) means no single fund or market decides the outcome.',
    rf.map(x => ({ ...x, lump: x.value, src: 'r|' + s.retFunds.indexOf(x), fallback: s.pre })), ['See it in Goals & investing', 'gret'], [preOf(s), fromFunds(s.retFunds) ? 'weighted by each fund’s SIP, used for the retirement projection' : 'the plan’s assumption, until each fund’s return is typed in', hasRange(s.retFunds) ? [preOf({ ...s, retCase: 'lo' }), preOf({ ...s, retCase: 'hi' })] : null], 'long']);
  ALLNAMES = G.flatMap(g => g[5].map(f => f.name)); NUM = 0;
  G.forEach(g => { if (folds[g[0]] === undefined) folds[g[0]] = true; });
  const all = G.flatMap(g => g[5]), m = sum(all, f => f.monthly || 0);
  const sumRow = `<div class="fd-sum">${G.map(g => `<button data-action="fdjump|${g[0]}" style="--gc:${gcOf(g[0])}"><span>${g[1]}</span><b>${g[5].length} fund${g[5].length > 1 ? 's' : ''}</b><small>${sum(g[5], f => f.monthly || 0) ? money(sum(g[5], f => f.monthly || 0), true) + ' a month' : money(sum(g[5], f => f.lump || 0), true) + ' kept'}</small></button>`).join('')}</div>`;
  return head('', 'Suggested funds', '', '') +
    (G.length ? sumRow + G.map(g => group(...g)).join('') : `<section class="panel"><p class="note">The funds will be listed here once we have chosen them together.</p></section>`) +
    `<p class="note" style="margin-top:14px">Fund sizes as of November 2026. Past returns do not guarantee future returns.</p>`;
}

/* "Why we picked it" is typed straight into the card and saved with the plan (state.fundWhy, keyed by fund name). */
document.addEventListener('change', e => {
  const k = e.target.dataset.fundwhy; if (k === undefined) return;
  state.fundWhy = { ...(state.fundWhy || {}), [k]: e.target.value.slice(0, 1000) }; persist(); if (e.target.closest('.fr-why')) setTimeout(render, 0);
});

/* Expected return typed on a goal or retirement fund: saved on the fund, and the projections follow it.
   Left blank, the fund counts at the plan's assumption (shown faintly in the box). */
document.addEventListener('change', e => {
  const k = e.target.dataset.fret; if (k === undefined) return;
  const [w, a, b] = k.split('|'), f = w === 'r' ? state.retFunds[+a] : state.goals[+a]?.funds?.[+b], ff = e.target.dataset.ff || 'ret'; if (!f) return;
  const raw = e.target.value.trim(), v = amt(raw);
  if (raw === '') delete f[ff]; else if (Number.isFinite(v) && v >= -50 && v <= 100) f[ff] = Math.round(v * 100) / 100; else { render(); return; }
  const a2 = document.activeElement, nx = a2?.dataset?.fret, nf = a2?.dataset?.ff; persist(); render(); if (nx) document.querySelector(`[data-fret="${CSS.escape(nx)}"][data-ff="${nf || 'ret'}"]`)?.focus();
});

/* "Edit" on a reason: swap the text for a box to type in, right where it is */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-whyedit]'); if (!b) return;
  const k = b.dataset.whyedit, box = b.closest('.fr-why'), txt = state.fundWhy?.[k] ?? box.querySelector('p:not(.muted)')?.textContent ?? '';
  box.innerHTML = `<span>Why we picked it</span><textarea data-fundwhy="${esc(k)}" rows="${Math.min(8, Math.max(3, Math.ceil(txt.length / 80)))}" placeholder="Type why this fund is in the plan.">${esc(txt)}</textarea><small class="note">Saves when you click away.</small>`;
  const ta = box.querySelector('textarea'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
  ta.addEventListener('blur', () => setTimeout(render, 0), { once: true });
});

/* Edit mode on Suggested funds: a fund's type and size (state.fundInfo, by fund name), the fund each pot is kept in
   (state.liquidNames) and the emergency fund. Amounts and goal or retirement funds save through the usual boxes. */
document.addEventListener('change', e => {
  const d = e.target.dataset, v = e.target.value.trim().slice(0, 80);
  if (d.finfo !== undefined) { const [k, f] = d.finfo.split('|'); state.fundInfo = { ...(state.fundInfo || {}), [k]: { ...(state.fundInfo?.[k] || {}), [f]: v } }; }
  else if (d.liqname !== undefined) { if (!v) { render(); return; } state.liquidNames = { ...(state.liquidNames || {}), [d.liqname]: v }; }
  else if (d.emfund !== undefined) { if (!v) { render(); return; } state.emergencyFund = v; }
  else return;
  const a = document.activeElement, sel = a && a !== e.target && a.dataset ? Object.keys(a.dataset).map(k => `[data-${k.replace(/[A-Z]/g, m => '-' + m.toLowerCase())}="${CSS.escape(a.dataset[k])}"]`).join('') : '';
  persist(); render(); if (sel) document.querySelector(sel)?.focus();
});
