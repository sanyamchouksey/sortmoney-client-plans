/* Moving to a screen (and a tab or section on it). */

import { render } from '@/ui/render';
import { folds, setAppendix, setView } from '@/ui/state/store';

export function goTo(v,o={}){setView(v);if(o.tab)setAppendix(o.tab);if(o.fold)folds[o.fold]=true;try{history.replaceState(null,'','#'+v)}catch(e){}render();window.scrollTo(0,0);if(o.fold)document.querySelector(`[data-fold="${o.fold}"]`)?.scrollIntoView({block:'start'})}
