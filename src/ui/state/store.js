/* The plan as it stands now (saved on this device), plus the page's shared state: the open screen and tab,
   the planning month, which sections are open, and what a dialog or list is editing.
   Other files read these values directly, but change them only through the setters at the bottom. */

import { clone } from '@/engine/helpers';
import { SEED, CLIENT } from '@/plan/seed';
import { validate } from '@/plan/validate';
import { toast } from '@/ui/utils/dom';

/* ============================ State ============================ */
export const key='sort.money.plan.v2.'+(SEED.exportId||'karwa');
export let state=clone(SEED),scenario=null,view=['dash','cash','own','protect','goals','proj','funds','next','appendix'].includes(location.hash.slice(1))?location.hash.slice(1):SEED.inv?.stp?'next':SEED.investOnly?'funds':'dash',appendix='review',cashTab='plan',month=(()=>{const d=new Date(),m=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');return m>='2026-11'&&m<='2028-10'?m:'2026-11'})(),pending=null;
export const folds={'ds-high':true,'gl-own':true,'gl-protect':true,'gl-goals':true,'gl-proj':true,'ds-setup':!CLIENT,'ds-cash':true,'ds-net':true,'ds-goals':true,'ds-prot':false,'ds-risk':false,pjall:true,pjret:true,setup:!CLIENT,cdetails:false,fill:!CLIENT,monthly:true,yearly:false,transfers:CLIENT,mfsplit:true,mfsteps:false,how:false,own:true,owe:true,pem:true,pterm:false,phealth:false,hx:false,pchecks:false,risk:false,alloc:true,gret:false};try{Object.assign(folds,JSON.parse(localStorage.getItem(key+'.folds')||'{}'))}catch(e){}
/* Investment-only plans: every section on the greyed sample screens starts closed on each visit (a client opens what they want to see) */
if(SEED.investOnly)for(const k in folds)folds[k]=false;
try{let saved=localStorage.getItem(key);if(saved)state=validate(JSON.parse(saved))}catch(e){}
/* Investment-only plans: the greyed screens are read-only samples, so their figures always come from the plan file
   (an update to the file shows even on a device that saved the plan before); only the client's own parts are kept. */
export function forPlan(s){if(!SEED.investOnly)return s;const own={inv:s.inv,done:s.done,step:s.step,stepOn:s.stepOn},n=clone(SEED);for(const k in own)if(own[k]!==undefined)n[k]=own[k];return n}
state=forPlan(state);
if(SEED.investOnly&&!state.inv)state.inv=clone(SEED.inv);
/* editing: the goal or document a dialog is editing; editL: the list in edit mode; gsim: each goal's what-if slider values */
export let editing=null,editL='',gsim={};
/* persist: saves on this device, then tells online saving (src/ui/state/sync.js) that the plan changed */
export function persist(){try{localStorage.setItem(key,JSON.stringify(state))}catch(e){toast('We could not save on this device. Please download a backup.')}window.dispatchEvent(new Event('sm-change'))}
/* syncNote: the save status in the sidebar, set by sync.js */
export let syncNote='Changes save on this device.';

/* Setters: other files change these shared values through these functions */
export const setState = v => (state = v);
export const setScenario = v => (scenario = v);
export const setView = v => (view = v);
export const setAppendix = v => (appendix = v);
export const setCashTab = v => (cashTab = v);
export const setMonth = v => (month = v);
export const setPending = v => (pending = v);
export const setEditing = v => (editing = v);
export const setEditL = v => (editL = v);
export const setGsim = v => (gsim = v);
export const setSyncNote = v => (syncNote = v);
