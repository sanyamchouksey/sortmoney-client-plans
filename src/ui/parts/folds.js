/* Drop-down sections: the folds on each screen and the dashboard sections. The page remembers which are open. */

import { folds } from '@/ui/state/store';
import { QUIET } from '@/ui/parts/quiet';

export function fold(id,title,sub,amt,body){return`<details class="fold" data-fold="${id}" ${folds[id]?'open':''}><summary><span>${title}${QUIET||!sub?'':`<small>${sub}</small>`}</span><span class="amt">${amt}</span></summary><div class="foldbody">${body}</div></details>`}
export function dsec(id,title,right,body,cls=''){return`<details class="dsec ${cls}" data-fold="${id}" ${folds[id]?'open':''}><summary><h2>${title}</h2><span class="dright">${right}</span></summary><div class="dbody">${body}</div></details>`}
export function bare(html){return html.replace(/^<div class="sectionhead">.*?<\/div>/,'')}
