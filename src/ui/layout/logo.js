/* The sort.money logo, drawn inline so the pebbles can move (shapes: src/config/brand.js, motion: src/styles/26-pebble-logo.css).
   The same logo and motion as risk.sortmoney.co. Each pebble sits inside the one below it (drop > land > idle groups,
   turning around the point where it rests), so upper stones ride the lower ones. The page re-draws #app after every
   change, so each drawing is told how long the page has been open (--shift): the arrival plays once per visit and the
   idle ripple carries on in step.
   Two layouts: 'row' (pebbles beside "sort.money": the side panel and the phone top bar) and 'stacked'
   (big pebbles, "sort.money" centred below). */

import { LOGO_ART } from '@/config/brand';

const STACK_MARK=0.8,STACK_GAP=16;   // stacked: pebbles 80% as wide as the wordmark, 16 units of space between
let opened=0;
const stack=(i=0)=>{const p=LOGO_ART.pebbles[i];if(!p)return'';const o=`transform-origin:${p.pivot[0]}px ${p.pivot[1]}px`;
 return`<g class="lg-drop" style="--i:${i}"><g class="lg-land" style="${o};--i:${i}"><g class="lg-idle" style="${o};--i:${i}"><path class="lg-peb" style="${o};--i:${i}" fill="${p.fill}" d="${p.d}"/>${stack(i+1)}</g></g></g>`};
const wordmark=()=>{const w=LOGO_ART.wordmark;return`<g transform="${w.transform}">${w.paths.map(p=>`<path fill="${p.fill}" d="${p.d}"/>`).join('')}</g>`};
const box=b=>b.join(' ');

/* The full logo (pebbles + wordmark). The pebbles sit in their own nested <svg> so the motion keeps pebble units. */
export function logoHTML(cls='',layout='row'){if(!opened)opened=performance.now();const shift=-((performance.now()-opened)/1000).toFixed(2);
 const [,,mw,mh]=LOGO_ART.mark,[wx,wy,ww,wh]=LOGO_ART.word,attrs=`role="img" aria-label="sort.money" style="--shift:${shift}s"`;
 if(layout!=='stacked')return`<svg class="logo-svg ${cls}" viewBox="${LOGO_ART.viewBox}" ${attrs}><svg overflow="visible" width="${mw}" height="${mh}" viewBox="0 0 ${mw} ${mh}">${stack()}</svg>${wordmark()}</svg>`;
 const s=STACK_MARK*ww/mw,pw=mw*s,ph=mh*s;
 return`<svg class="logo-svg stacked ${cls}" viewBox="0 0 ${ww.toFixed(1)} ${(ph+STACK_GAP+wh).toFixed(1)}" ${attrs}><svg overflow="visible" x="${((ww-pw)/2).toFixed(1)}" y="0" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" viewBox="0 0 ${mw} ${mh}">${stack()}</svg><svg x="0" y="${(ph+STACK_GAP).toFixed(1)}" width="${ww}" height="${wh}" viewBox="${box(LOGO_ART.word)}">${wordmark()}</svg></svg>`}
