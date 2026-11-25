/* What happens while a slider moves: the retirement scenario and each goal's what-if. */

import { clone } from '@/engine/helpers';
import { render } from '@/ui/render';
import { goalSimInner } from '@/ui/sections/goalSim';
import { gsim, scenario, setScenario, state } from '@/ui/state/store';
import { $ } from '@/ui/utils/dom';
import { amt, money } from '@/ui/utils/format';
import { freeText } from '@/ui/dialogs/item';

document.addEventListener('input',e=>{let k=e.target.dataset.scenario;if(k){setScenario(clone(scenario||state));scenario[k]=Number(e.target.value);render();$('#'+k)?.focus()}});
export function simInput(e){const el=e.target,k=el.dataset.gsim;if(!k)return;const [i,f]=k.split('|');gsim[i]={...(gsim[i]||{}),[f]:Number(el.value)};const o=el.parentElement.querySelector('output');if(o)o.textContent=el.dataset.m==='1'?money(Number(el.value)):el.value;const box=document.getElementById('gsim-'+i);if(box)box.innerHTML=goalSimInner(state.goals[+i],+i)}
document.addEventListener('input',simInput);
/* the add-goal box: how much monthly investing stays free while the amount is typed */
document.addEventListener('input',e=>{if(e.target.id!=='f-monthly')return;const o=document.getElementById('f-monthly-left');if(!o)return;const v=amt(e.target.value);o.innerHTML=freeText(+o.dataset.free,Number.isFinite(v)?v:null)});
