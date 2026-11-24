/* What happens on a click (screens, tabs, buttons, copy amount), and remembering which sections are open. */

import { action } from '@/ui/flow/action';
import { render } from '@/ui/render';
import { folds, key, setAppendix, setCashTab, setView, view } from '@/ui/state/store';
import { toast } from '@/ui/utils/dom';

document.addEventListener('click',async e=>{let b=e.target.closest('[data-view],[data-tab],[data-ctab],[data-action],[data-copy]');if(!b)return;if(b.dataset.view){setView(b.dataset.view);try{history.replaceState(null,'','#'+view)}catch(e){}render();window.scrollTo(0,0)}else if(b.dataset.tab){setAppendix(b.dataset.tab);render()}else if(b.dataset.ctab){setCashTab(b.dataset.ctab);render()}else if(b.dataset.copy){try{await navigator.clipboard.writeText(b.dataset.copy);toast('Amount copied.')}catch(e){toast('Amount: ₹'+b.dataset.copy)}}else await action(b.dataset.action)});
document.addEventListener('toggle',e=>{let k=e.target.dataset?.fold;if(k){folds[k]=e.target.open;try{localStorage.setItem(key+'.folds',JSON.stringify(folds))}catch(x){}}},true);
