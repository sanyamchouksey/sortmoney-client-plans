/* Adding and removing rows in the in-page lists (spending, pots, assets, loans, funds). */

import { render } from '@/ui/render';
import { folds, persist, setEditL, state } from '@/ui/state/store';
import { toast } from '@/ui/utils/dom';

export function listOf(k){return k==='monthly'||k==='yearly'||k==='budget'?state.budget:k==='assets'?state.balances:k==='loans'?state.loans:k==='f:r'?state.retFunds:k.startsWith('f:')?state.goals[+k.slice(2)].funds:null}
export function foldOf(k){return k==='assets'?'own':k==='loans'?'owe':k==='f:r'?'gret':k.startsWith('f:')?'g'+k.slice(2):k}
export function addItem(k){const L=listOf(k),uniq=base=>{let n=base,j=2;while(L.some(x=>x.name.toLowerCase()===n.toLowerCase()))n=base+' '+j++;return n};let idx;
 if(k==='monthly'||k==='yearly'){let x={name:uniq(k==='yearly'?'New pot':'New item'),priority:'Required',current:0,amount:0,annual:k==='yearly',account:k==='yearly'?'Yearly spends account':'Basic spends account',fund:''};L.push(x);if(x.annual)state.pots[x.name]={opening:null,due:''};idx=L.length-1}
 else if(k==='assets'){L.push({name:uniq('New account'),amount:0,kind:'Bank account',purpose:'Not assigned yet',date:'',note:''});idx=L.length-1}
 else if(k==='loans'){L.push({name:uniq('New loan'),amount:0,emi:0,rate:0});idx=L.length-1}
 else{L.push({name:uniq('New fund'),kind:'Equity',monthly:0,value:0,note:''});idx=L.length-1}
 setEditL(k);folds[foldOf(k)]=true;persist();render();const el=document.querySelector(`[data-li="${k==='monthly'||k==='yearly'?'budget':k}|${idx}|name"]`);if(el){el.focus();el.select();el.scrollIntoView({block:'center'})}}
export function delItem(k,i){const L=listOf(k),x=L[i];if(!x)return;if((k==='monthly'||k==='yearly')&&state.budget.length<=1){toast('Keep at least one row in the spending plan.');return}L.splice(i,1);if(k==='monthly'||k==='yearly')delete state.pots[x.name];persist();render();toast('Removed '+x.name+'.')}
