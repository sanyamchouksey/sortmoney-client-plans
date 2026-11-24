/* Dashboard → the set-up steps, each with its button. */

import { setupSteps } from '@/plan/setupSteps';
import { btn } from '@/ui/parts/basics';
import { state } from '@/ui/state/store';

export function setupRows(){let st=setupSteps(state),next=st.findIndex(x=>!x[2]);return`<div class="setup">${st.map(([l,d,ok,v,f],i)=>`<div class="srow ${ok?'ok':i===next?'now':''}"><span class="sno">${ok?'✓':i+1}</span><span><strong>${l}</strong><small>${d}</small></span>${btn(ok?'Open':i===next?'Start here':'Open','step:'+i,!(i===next),true)}</div>`).join('')}</div>`}
