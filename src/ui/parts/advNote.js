/* The advisor's note at the top of each group of funds: how the funds work together and what the risk is.
   Written on the page and saved with the plan. A written note reads as text with an Edit link; an empty one is a box.
   kind/id say where it is saved: 'advnote' + a group key (state.advNote, full plans) or 'inv' + 'note' (state.inv.note). */

import { render } from '@/ui/render';
import { persist, state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';

const area = (kind, id, text) => `<textarea data-${kind}="${esc(id)}" rows="${Math.min(10, Math.max(3, Math.ceil((text || '').length / 90) + (text || '').split('\n').length - 1))}" placeholder="How these funds work together, and what the risk is: how much they could fall in a bad year, and why that is all right for this goal.">${esc(text || '')}</textarea>`;
export function advNoteBox(kind, id, text, open = false) {
  if (!open && !text) return `<div class="adv adv-empty" data-advkind="${kind}" data-advid="${esc(id)}"><button class="fr-edit" data-advedit>+ Add an advisor’s note</button><small>how these funds work together, and the risk</small></div>`;
  return `<div class="adv" data-advkind="${kind}" data-advid="${esc(id)}"><span class="adv-h">Advisor’s note</span>${open || !text ? area(kind, id, text) + '<small class="note">Saves when you click away.</small>' : `<p>${esc(text)}</p><button class="fr-edit" data-advedit>Edit</button>`}</div>`;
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
