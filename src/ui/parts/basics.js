/* Building blocks used everywhere: buttons, links, notes, status pills and the "Next step" line. */

import { state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';

export const btn=(text,action,light=true,sm=false)=>`<button class="btn ${light?'light':''} ${sm?'sm':''}" data-action="${action}">${text}</button>`,link=(url,text,cls='btn light sm')=>!url?'':`<a class="${cls}" href="${url}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`,note=t=>`<p class="note">${t}</p>`;
export function pill(st){return`<span class="pill ${st[1]}">${st[0]}</span>`}
export function nextStep(k){return state.next[k]?`<div class="nextstep"><span class="note">Next step</span>${esc(state.next[k])}</div>`:''}
