/* The what-if boxes on Projections: typed figures change the scenario (retirement) or the goal's what-if, never the
   saved plan, until "Save as my plan" or "Keep these numbers". Applied when the box is left or Enter is pressed. */

import { clone, currentAge } from '@/engine/helpers';
import { render } from '@/ui/render';
import { gsim, scenario, setScenario, state } from '@/ui/state/store';
import { toast } from '@/ui/utils/dom';
import { amt } from '@/ui/utils/format';

const again = sel => { render(); if (sel) document.querySelector(sel)?.focus(); };
document.addEventListener('change', e => {
  const el = e.target, k = el.dataset.scen, g = el.dataset.gsimbox; if (!k && !g) return;
  const v = amt(el.value), next = document.activeElement !== el && document.activeElement?.id ? '#' + CSS.escape(document.activeElement.id) : null;
  if (!Number.isFinite(v) || v < 0) { toast('Please enter zero or a positive number. You can type 1.5L or 2cr.'); return again(next); }
  if (k) {
    const s = scenario || state;
    if (k === 'retire' && (v < currentAge(s) || v >= s.end)) { toast('Please choose an age between ' + currentAge(s) + ' and ' + (s.end - 1) + '.'); return again(next); }
    if (k === 'spend' && v > 150) { toast('Please keep spending after retirement at 150% or less.'); return again(next); }
    setScenario(clone(s)); scenario[k] = k === 'retire' ? Math.round(v) : v; return again(next);
  }
  const [i, f] = g.split('|');
  if (f === 'year' && (v < 2027 || v > 2126)) { toast('Please choose a year from 2027.'); return again(next); }
  gsim[i] = { ...(gsim[i] || {}), [f]: f === 'year' ? Math.round(v) : v }; again(next);
});
