/* Online saving. On sortmoney.co every change is saved to the plan's online copy (server/plans.js, behind the same
   password), a moment after the last edit, so the plan is the same on every device. This device keeps its own copy
   too, so the page still works offline and catches up when it is back online.
   - Opening the page (or coming back to its tab) loads the online copy if it is newer than this device's.
   - The first time a plan is opened after online saving starts, a copy already edited on this device is uploaded.
   - If another device saved first, its newer version is shown and the change made here is not saved (a message says so).
   Outside sortmoney.co (the downloaded HTML file, a local preview without the server) it stays off, and changes are
   saved on this device only, as before. */

import { withUpdates } from '@/plan/updates';
import { validate } from '@/plan/validate';
import { render } from '@/ui/render';
import { forPlan, key, persist, setState, setSyncNote, state } from '@/ui/state/store';
import { toast } from '@/ui/utils/dom';

const WAIT = 1200;   // ms after the last edit
const id = location.pathname.split('/')[1] || '', url = '/' + id + '/data';
const possible = /^https?:$/.test(location.protocol) && /^[a-z0-9-]+$/.test(id);
const read = k => { try { return localStorage.getItem(key + k); } catch (e) { return null; } };
const write = (k, v) => { try { v === null ? localStorage.removeItem(key + k) : localStorage.setItem(key + k, v); } catch (e) {} };

let on = false, ver = +read('.ver') || 0, dirty = read('.dirty') === '1', edits = 0, timer = null, busy = false, auto = false;

/* sort.money's plan updates (src/plan/updates.js): applied to the plan on screen and saved like any other change */
function update() { const next = withUpdates(state); if (!next) return false; setState(next); persist(); render(); return true; }

function note(text) { setSyncNote(text); document.querySelectorAll('[data-sync]').forEach(el => (el.textContent = text)); }
const when = iso => { const d = iso ? new Date(iso) : new Date(); return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); };
function setVer(v) { ver = v; write('.ver', String(v)); }
function setDirty(v) { dirty = v; write('.dirty', v ? '1' : null); }

/* show a copy from the server and keep it on this device */
function apply(copy) {
  let next;
  try { next = forPlan(validate(copy.data)); } catch (e) { note('The online copy could not be read. Changes save on this device.'); on = false; return false; }
  setState(next);
  try { localStorage.setItem(key, JSON.stringify(next)); } catch (e) {}
  setVer(copy.version); setDirty(false);
  render();
  note('Saved online · ' + when(copy.savedAt));
  update();
  return true;
}

async function push() {
  if (!on || !dirty || busy) return;
  busy = true; clearTimeout(timer); note('Saving…');
  const sent = edits, body = JSON.stringify({ version: ver, data: state });
  try {
    const r = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body, credentials: 'same-origin', cache: 'no-store', keepalive: body.length < 60000 });
    if (r.status === 409) {
      const latest = await r.json();
      setDirty(false);
      if (latest.version) { apply(latest); toast('This plan was changed on another device, so its latest version is shown. Please make your last change again.'); }
    } else if (r.ok) {
      const j = await r.json();
      setVer(j.version);
      if (edits === sent) { setDirty(false); note('Saved online · ' + when(j.savedAt)); }
    } else if (r.status === 401) {
      note('Please open the plan again to keep saving online. Changes are saved on this device.');
    } else {
      note('Not saved online yet. Changes are saved on this device.');
    }
  } catch (e) {
    note('Offline. Changes are saved on this device and will be saved online when you’re back.');
  }
  busy = false;
  if (dirty && edits !== sent) timer = setTimeout(push, WAIT);
}

/* load the online copy if it is newer than this device's */
async function pull(first) {
  if (busy) return;
  let r;
  try { r = await fetch(url, { credentials: 'same-origin', cache: 'no-store' }); } catch (e) { if (on) note('Offline. Changes are saved on this device.'); return; }
  if (!r.ok || !(r.headers.get('Content-Type') || '').includes('json')) return;   // no online saving here: stay on this device
  const copy = await r.json(), wasAuto = auto;
  on = true; auto = false;
  if (!copy.version) {                                   // nothing online yet: upload this device's copy if it was edited here
    if (read('') !== null) { setDirty(true); return push(); }
    note('Changes save online.');
    return;
  }
  if (copy.version === ver) { if (dirty) return push(); note('Saved online · ' + when(copy.savedAt)); return; }
  // a newer copy was saved on another device: it wins
  if (first && ver === 0 && read('') !== null) write('.before-online', read(''));   // this device's own edits, kept aside
  const lost = dirty && ver !== 0 && !wasAuto;
  if (apply(copy) && lost) toast('This plan was changed on another device, so its latest version is shown. Please make your last change again.');
}

export function startSync() {
  if (!possible) { update(); return; }
  window.addEventListener('sm-change', () => { edits++; setDirty(true); if (!on) return; note('Saving…'); clearTimeout(timer); timer = setTimeout(push, WAIT); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') push(); else pull(false); });
  window.addEventListener('online', () => pull(false));
  const was = dirty;
  if (update() && !was) auto = true;   // only an update changed this device's copy: no "changed on another device" message
  pull(true);
}
