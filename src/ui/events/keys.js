/* Keyboard: Escape closes a dialog, and Tab stays inside an open dialog. */

import { $ } from '@/ui/utils/dom';

document.addEventListener('keydown',e=>{if(e.key==='Escape')$('.modalback')?.remove();if(e.key==='Tab'&&$('.modalback')){let a=[...$('.modalback').querySelectorAll('button,input,select,textarea,a[href]')].filter(x=>!x.disabled),first=a[0],last=a.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
