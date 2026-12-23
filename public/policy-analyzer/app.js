(()=>{var c=document.getElementById("hdr"),n=document.getElementById("menubtn"),d=[...document.querySelectorAll(".dd")],o=(e,t)=>{e.classList.toggle("open",t),e.querySelector(".ddbtn").setAttribute("aria-expanded",String(t))},l=e=>{c.classList.toggle("open",e),n.textContent=e?"Close":"Menu",n.setAttribute("aria-expanded",String(e))},s=()=>d.forEach(e=>o(e,!1));d.forEach(e=>e.querySelector(".ddbtn").addEventListener("click",()=>{let t=!e.classList.contains("open");s(),o(e,t)}));n.addEventListener("click",()=>l(!c.classList.contains("open")));document.addEventListener("click",e=>{e.target.closest(".dd")||s()});document.addEventListener("keydown",e=>{e.key==="Escape"&&(s(),l(!1))});})();

(function(){const $ = s => document.querySelector(s), MAX = 15 * 1024 * 1024, MAXN = 4, f = $('#f'), msg = $('#msg');
let picked = [];
const show = () => { const l = $('#list'); l.replaceChildren(...picked.map((x, i) => { const li = document.createElement('li'), n = document.createElement('span'), b = document.createElement('button');
  n.textContent = `${x.name} (${Math.max(.1, x.size / 1048576).toFixed(1)} MB)`; b.type = 'button'; b.textContent = 'Remove'; b.setAttribute('aria-label', 'Remove ' + x.name); b.onclick = () => { picked.splice(i, 1); show(); }; li.append(n, b); return li; })); };
const say = (t, el) => { msg.textContent = t; el?.focus(); };
const add = list => { msg.textContent = ''; for (const x of list) { if (!/\.pdf$/i.test(x.name)) say(`${x.name} is not a PDF.`); else if (picked.length >= MAXN) say(`Up to ${MAXN} files, please.`); else if (!picked.some(p => p.name === x.name && p.size === x.size)) picked.push(x); } show(); };
$('#files').addEventListener('change', e => { add([...e.target.files]); e.target.value = ''; });
const drop = $('#drop');
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.toggle('on', t.startsWith('drage') || t === 'dragover'); if (t === 'drop') add([...e.dataTransfer.files]); }));
const later = $('#later'), label = () => later.checked ? 'Send my details' : 'Send my policy';
const showLater = () => { drop.hidden = $('#list').hidden = later.checked; $('#send').textContent = label(); msg.textContent = ''; };   // files already picked come back if the box is unticked
later.addEventListener('change', showLater); showLater();   // the browser can restore the tick on reload
f.addEventListener('submit', async e => {
  e.preventDefault(); msg.textContent = '';
  if (!f.elements.name.value.trim()) return say('Please enter your name.', f.elements.name);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.elements.email.value.trim())) return say('Please enter a valid email.', f.elements.email);
  if (f.elements.phone.value.replace(/\D/g, '').length < 10) return say('Please enter a 10-digit mobile number.', f.elements.phone);
  if (!later.checked && !picked.length) return say('Please upload your policy, or tick that you will share it later.', $('#files'));
  if (!later.checked && picked.reduce((a, x) => a + x.size, 0) > MAX) return say('The files add up to more than 15 MB. Please remove one.');
  if (!f.elements.consent.checked) return say('Please tick the box to agree.', f.elements.consent);
  const fd = new FormData(f); if (!later.checked) picked.forEach(x => fd.append('files', x, x.name));
  const btn = $('#send'); btn.disabled = true; btn.textContent = 'Sending…';
  try {
    const r = await fetch('/policy-request', { method: 'POST', body: fd }), j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.error || 'Something went wrong. Please try again.');
    $('#ref').textContent = j.ref; if (later.checked) { $('#doneh').textContent = 'We have your details'; $('#donelater').hidden = false; } f.hidden = true; $('#done').hidden = false; $('#done').focus();
  } catch (err) { say(err instanceof TypeError ? 'No connection. Please try again.' : err.message); btn.disabled = false; btn.textContent = label(); }
});
})();