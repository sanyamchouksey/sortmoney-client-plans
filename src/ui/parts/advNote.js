/* The advisor's note at the top of each group of funds: how the funds work together and what the risk is.
   Written on the page and saved with the plan. A written note reads as text with an Edit link; an empty one is a box.
   kind/id say where it is saved: 'advnote' + a group key (state.advNote, full plans) or 'inv' + 'note' (state.inv.note). */

import { render } from '@/ui/render';
import { persist, state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';

const area = (kind, id, text) => `<textarea data-${kind}="${esc(id)}" rows="${Math.min(10, Math.max(3, Math.ceil((text || '').length / 90) + (text || '').split('\n').length - 1))}" placeholder="How these funds work together, and the risk. Use **double stars** for bold.">${esc(text || '')}</textarea>`;
/* Shows a written comment as it was typed, with the important words in bold: anything between **double stars**,
   a label at the start of a sentence (Risk:, Why:, Note: …) and the exact name of any fund in the plan. */
/* The fund colours, from the logo: each fund gets one by its number, on both screens. */
export const FUNDC = ['#8629ec', '#00b2d4', '#ff2782', '#ff9e1b', '#00b886', '#5b6cff', '#d44fd0', '#3a9d23'];
export const fundC = i => FUNDC[i % FUNDC.length];
export const fnum = i => `<span class="fnum" style="--c:${fundC(i)}">${i + 1}</span>`;
export function fmtNote(text, names = []) {
  let h = esc(text || '').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  h = h.replace(/(^|[.!?]\s+|\n\s*)([A-Z][A-Za-z&' ]{1,22}):(?=\s)/g, (m, pre, w) => (pre ? pre.replace(/\s+$/, '') + '<br>' : '') + `<b class="nl">${w}:</b>`);
  const ns = [...new Set(names.filter(n => n && n.trim().length > 3))].sort((a, b) => b.length - a.length);
  if (ns.length) {
    const re = new RegExp('(' + ns.map(n => esc(n.trim()).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')).join('|') + ')', 'gi');
    h = h.split(/(<[^>]+>)/).map((part, i, all) => part.startsWith('<') || all.slice(0, i).filter(x => x === '<b>' || x.startsWith('<b ')).length > all.slice(0, i).filter(x => x === '</b>').length ? part : part.replace(re, '<b class="fn">$1</b>')).join('');
  }
  return h;
}
export function advNoteBox(kind, id, text, open = false, names = []) {
  if (!open && !text) return `<div class="adv adv-empty" data-advkind="${kind}" data-advid="${esc(id)}"><button class="fr-edit" data-advedit>+ Add an advisor’s note</button></div>`;
  return `<div class="adv" data-advkind="${kind}" data-advid="${esc(id)}"><span class="adv-h">Advisor’s note</span>${open || !text ? area(kind, id, text) + '<small class="note">Saves when you click away.</small>' : `<p>${fmtNote(text, names)}</p><button class="fr-edit" data-advedit>Edit</button>`}</div>`;
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-advedit]'); if (!b) return;
  const box = b.closest('.adv'), kind = box.dataset.advkind, id = box.dataset.advid;
  const text = kind === 'inv' ? state.inv?.note : state.advNote?.[id];
  box.outerHTML = advNoteBox(kind, id, text, true);
  const ta = document.querySelector(`.adv[data-advid="${CSS.escape(id)}"] textarea`); if (!ta) return;
  ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
  ta.addEventListener('blur', () => setTimeout(render, 0), { once: true });
});
document.addEventListener('change', e => {
  const id = e.target.dataset.advnote; if (id === undefined) return;
  state.advNote = { ...(state.advNote || {}), [id]: e.target.value.slice(0, 3000) }; persist(); setTimeout(render, 0);
});
