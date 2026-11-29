/* Buttons that move to a screen or section, open a set-up step, or edit a list in place. */

import { DOCP } from '@/plan/lists';
import { setupSteps } from '@/plan/setupSteps';
import { openItem } from '@/ui/dialogs/item';
import { addItem, delItem } from '@/ui/flow/lists';
import { goTo } from '@/ui/flow/navigation';
import { render } from '@/ui/render';
import { editL, gsim, persist, setEditL, state } from '@/ui/state/store';
import { toast } from '@/ui/utils/dom';

export function planAction(a){const R={stand:['dash'],dash:['dash'],cash:['cash'],own:['own'],future:['proj'],protection:['protect'],pots:['cash',{fold:'yearly'}],budget:['cash',{fold:'monthly'}],checks:['protect',{fold:'pchecks'}],calculations:['appendix',{tab:'calculations'}],goals:['goals'],alloc:['goals',{fold:'alloc'}],review:['appendix',{tab:'review'}],docs:['appendix',{tab:'docs'}]};
 if(R[a]){goTo(...R[a]);return true}
 if(a.startsWith('step:')){let x=setupSteps(state)[+a.slice(5)];if(x[3]==='proj'){state.done.projSeen=true;persist()}goTo(x[3],x[4]?{fold:x[4]}:{});return true}
 if(a.startsWith('doc-new:')){openItem('doc',-1,{purpose:DOCP[+a.slice(8)][0]});return true}
 return false}
export function planAction2(a){
 if(a==='inputs'){goTo('cash',{fold:'cdetails'});return true}
 if(a==='gret'){goTo('goals',{fold:'gret'});return true}
 if(a==='owe'){goTo('own',{fold:'owe'});return true}
 if(a.startsWith('gopen|')){goTo('goals',{fold:'g'+a.slice(6)});return true}
 if(a.startsWith('flowfold|')){goTo('cash',{fold:a.slice(9)});return true}
 if(a.startsWith('fdjump|')){goTo('funds',{fold:a.slice(7)});return true}
 if(a.startsWith('popen|')){goTo('protect',{fold:a.slice(6)});return true}
 if(a.startsWith('edit|')){const k=a.slice(5);setEditL(editL===k?'':k);render();return true}
 if(a.startsWith('add|')){addItem(a.slice(4));return true}
 if(a.startsWith('del|')){const p=a.split('|');delItem(p[1],+p[2]);return true}
 if(a.startsWith('gsim-reset|')){delete gsim[a.split('|')[1]];render();return true}
 if(a.startsWith('gsim-keep|')){const i=+a.split('|')[1],g=state.goals[i];if(g&&gsim[i]){Object.assign(g,gsim[i]);delete gsim[i];persist();render();toast('Saved to the goal.')}return true}
 return false}
