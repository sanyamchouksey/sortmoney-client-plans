/* Appendix → Records & exports → "Download this HTML": one file holding the whole plan as it is now (the figures,
   the page code and the styles). It opens on its own from a computer or phone, with no website, which is how a plan
   reaches a client while this project is not online. The copy is saved on its own on the device it is opened on
   (a new exportId), so it never mixes with the changes saved for this one.
   The page code comes from /plan-app.js (src/app/plan-app.js/route.js). Inside a downloaded copy it is already in
   the page, so a copy can make a copy. */

import { FAVICON } from '@/config/brand';
import { clone } from '@/engine/helpers';
import { download } from '@/ui/records/download';
import { state } from '@/ui/state/store';
import { esc, toast } from '@/ui/utils/dom';

export async function downloadHTML(){let app=document.getElementById('plan-app')?.textContent;
 if(!app){try{const r=await fetch('/plan-app.js',{cache:'no-store'});if(!r.ok)throw Error('status '+r.status);app=await r.text()}catch(e){toast('The page code could not be loaded, so no file was made. Please try again.');return}}
 const css=[...document.querySelectorAll('style[data-sm]')].map(s=>s.textContent).join('\n'),s=clone(state);s.exportId=Date.now().toString(36);
 const html=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="A clear monthly money plan, protection review and interactive retirement simulator.">
<meta name="robots" content="noindex">
<title>${esc(s.name)} · financial plan · sort.money</title>
<link rel="icon" href="${FAVICON}">
<style data-sm="1">${css}</style>
</head>
<body>
<div id="app"></div>
<script id="seed" type="application/json">${JSON.stringify(s).replace(/</g,'\\u003c')}<\/script>
<script id="plan-app">${app.replace(/<\/script/gi,'<\\/script')}<\/script>
</body>
</html>
`;download('sort_money_client_planner.html',html,'text/html')}
